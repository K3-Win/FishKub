// SPDX-License-Identifier: UNLICENSED
// Proprietary — (c) 2026 Durian. Source-available for verification; not for forking/redeploy.
// Free to USE the canonical deployment. See /LICENSE.
pragma solidity 0.8.24;

import "./IEntropyConsumer.sol";

/// @title  DurianEntropyV21
/// @notice DurianEntropyV2 + a SELF-FUNDING KEEPER MARKET. Same commit-reveal randomness, same
///         "sign once" UX, same ownerless settlement — but the per-request fee now splits into:
///
///           fee(cbGas) = bounty(cbGas) + protocol(cbGas)
///             bounty   = (bountyGas + cbGas) * gasprice          // reimburses WHOEVER reveals (the keeper)
///             protocol = bounty * protocolBps / 10000            // Durian revenue (booked to owner at REQUEST)
///
///         WHY: in V2 the keeper paid reveal gas out of its own pocket and earned nothing, so its hot
///         wallet drained and had to be topped up by hand. Here the requester pre-pays a `bounty` sized
///         to cover the reveal gas; `reveal()` credits it to `msg.sender`. Now ANY keeper (the official
///         one or a third party) is reimbursed for settling — a permissionless keeper market that funds
///         itself and scales horizontally.
///
///         REVENUE IS NOT REDUCED: `protocol` is computed at request time and credited to the owner
///         IMMEDIATELY and irrevocably. The bounty is escrowed separately and only ever pays the
///         revealer (or is reclaimed by the requester if the request expires unsettled). Whatever
///         happens to the bounty can never touch booked protocol revenue. `protocolBps` is an
///         immutable the owner sets at deploy to dial revenue exactly.
///
/// @dev    Inherits V2's three pillars verbatim: (1) permissionless settlement (no keeper REQUIRED —
///         user-fallback / self-crank / anyone can reveal), (2) seal→reveal split (claim anytime within
///         the 256-block blockhash horizon), (3) atomic-grind impossible / NOT a VRF (a single block
///         producer can bias one blockhash; the only mitigation is the consumer's per-block value cap).
contract DurianEntropyV21 {
    string public constant VERSION = "2.1.0";

    uint256 public constant EXPIRY = 256;                 // blockhash() horizon (hard EVM limit)
    uint256 public constant MAX_CALLBACK_GAS = 8_000_000; // fits uint24
    uint256 private constant BPS = 10_000;

    enum Status { NONE, WAITING, READY, EXPIRED, FULFILLED }

    struct Req {
        address requester;   // slot 0: 20 ┐
        uint64  revealBlock; //  8 │
        uint24  cbGas;       //  3 │ callback gas limit (0 = no callback)
        bool    fulfilled;   //  1 ┘ (32)
        address consumer;    // slot 1: 20 ┐
        uint96  bounty;      // 12 ┘ (32)  escrowed keeper reimbursement (0 once paid/reclaimed)
        bytes32 seed;        // slot 2
    }

    mapping(uint256 => Req)     public requests;
    mapping(uint256 => uint256) public results;      // id => randomness (0 until revealed)
    mapping(uint256 => bytes32) public sealedHash;   // id => captured blockhash (0 until sealed)
    mapping(address => uint256) public withdrawable; // pull ledger: protocol fees (owner) + keeper
                                                     //   bounties (revealer) + bounty reclaims + overpay
    uint256 public nextId;

    // ── Immutable fee economics (set once at deploy; ownerless w.r.t. the formula) ──
    // bounty   = markup-free (bountyGas + cbGas) * max(tx.gasprice, minGasPrice) → covers a keeper's
    //            seal+reveal+callback gas so settling is break-even-or-better for any revealer.
    // protocol = bounty * protocolBps / 10000 → Durian's margin (revenue). 10000 = bounty-sized margin.
    uint256 public immutable bountyGas;
    uint256 public immutable protocolBps;
    uint256 public immutable minGasPrice;

    // ── Ownable2Step: the ONLY mutable role. owner == protocol-fee recipient. No other powers. ──
    address public owner;
    address public pendingOwner;

    event Requested(uint256 indexed id, address indexed requester, uint64 revealBlock, bytes32 seed, address consumer);
    event Sealed(uint256 indexed id, bytes32 blockHash);
    event Revealed(uint256 indexed id, address indexed requester, uint256 randomness);
    event CallbackFailed(uint256 indexed id, address indexed consumer);
    event ProtocolFeeCollected(uint256 indexed id, address indexed payer, uint256 amount);
    event BountyPaid(uint256 indexed id, address indexed keeper, uint256 amount);
    event BountyReclaimed(uint256 indexed id, address indexed requester, uint256 amount);
    event Withdrawn(address indexed account, uint256 amount);
    event OwnershipTransferStarted(address indexed previousOwner, address indexed newOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    uint256 private _lock = 1;
    modifier nonReentrant() {
        require(_lock == 1, "reentrant");
        _lock = 2;
        _;
        _lock = 1;
    }

    /// @param initialOwner  Protocol-fee recipient + transferable owner (e.g. the Durian revenue wallet).
    /// @param _bountyGas    Gas the keeper bounty reimburses. MEASURED cost/id (cbGas=0): single seal+reveal
    ///                      ~132k; BATCHED revealBatch(25) ~66k. Recommended on KUB: 120000 — a batching keeper
    ///                      nets a healthy margin (66k cost) while a single/fallback reveal (132k) is ~break-even.
    ///                      Raise toward 150-180k for a profitable 3rd-party single-reveal market; lower toward
    ///                      90-100k for a leaner Durian-only batcher. ≤ 2,000,000.
    /// @param _protocolBps  Durian margin in bps OVER the bounty (revenue). 10000 = margin equal to the
    ///                      bounty (fee = 2× bounty). 0 = at-cost (no revenue). Capped at 100000 (10×).
    /// @param _minGasPrice  Floor gas price (wei) used in the fee, so a lowballed tx.gasprice can't dodge it.
    constructor(address initialOwner, uint256 _bountyGas, uint256 _protocolBps, uint256 _minGasPrice) {
        require(initialOwner != address(0), "owner=0");
        require(_bountyGas != 0 && _bountyGas <= 2_000_000, "bountyGas");
        require(_protocolBps <= 100_000, "protocolBps");
        bountyGas = _bountyGas;
        protocolBps = _protocolBps;
        minGasPrice = _minGasPrice;
        owner = initialOwner;
        emit OwnershipTransferred(address(0), initialOwner);
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // Fee (split view)
    // ─────────────────────────────────────────────────────────────────────────────

    function _gp() private view returns (uint256) {
        return tx.gasprice > minGasPrice ? tx.gasprice : minGasPrice;
    }

    /// @notice The keeper reimbursement reserved for a request with `cbGas` callback gas, at the CURRENT
    ///         gas price. Paid to whoever reveals. This is a gas pass-through, not Durian revenue.
    function bounty(uint32 cbGasLimit) public view returns (uint256) {
        return (bountyGas + uint256(cbGasLimit)) * _gp();
    }

    /// @notice Durian's protocol revenue for a request (booked to the owner at request time).
    function protocol(uint32 cbGasLimit) public view returns (uint256) {
        return (bounty(cbGasLimit) * protocolBps) / BPS;
    }

    /// @notice Total fee to send with a callback request: bounty + protocol. Call it inside your request
    ///         tx (at the tx's gas price) to fund exactly the right amount.
    function fee(uint32 cbGasLimit) public view returns (uint256) {
        uint256 b = bounty(cbGasLimit);
        return b + (b * protocolBps) / BPS;
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // Requesting
    // ─────────────────────────────────────────────────────────────────────────────

    /// @notice V1-compatible free request: no callback, no fee, no bounty. Settle it yourself.
    function request(bytes32 seed) external returns (uint256 id) {
        return _request(seed, address(0), 0, 0);
    }

    /// @notice Sign-once request: pay bounty + protocol, get a callback to `consumer` on reveal. The
    ///         protocol cut is booked to the owner now; the bounty is escrowed and paid to the revealer.
    function requestCallback(bytes32 seed, address consumer, uint32 cbGasLimit)
        external
        payable
        returns (uint256 id)
    {
        require(cbGasLimit <= MAX_CALLBACK_GAS, "cbGas too high");
        uint256 b = bounty(cbGasLimit);
        uint256 prot = (b * protocolBps) / BPS;
        uint256 f = b + prot;
        require(msg.value >= f, "fee");

        if (prot != 0) {
            withdrawable[owner] += prot;                  // revenue booked immediately & irrevocably
            emit ProtocolFeeCollected(nextId, msg.sender, prot); // nextId == the id _request will assign
        }
        uint256 surplus = msg.value - f;
        if (surplus != 0) withdrawable[msg.sender] += surplus; // refund overpay via pull
        return _request(seed, consumer, cbGasLimit, b);        // bounty stays escrowed in the contract
    }

    function _request(bytes32 seed, address consumer, uint32 cbGasLimit, uint256 b) private returns (uint256 id) {
        id = nextId++;
        uint256 rb = block.number + 1;
        require(rb <= type(uint64).max, "block overflow");
        require(b <= type(uint96).max, "bounty overflow"); // defense-in-depth; unreachable at KUB gas prices
        requests[id] = Req({
            requester: msg.sender,
            revealBlock: uint64(rb),
            cbGas: uint24(cbGasLimit),
            fulfilled: false,
            consumer: consumer,
            bounty: uint96(b),
            seed: seed
        });
        emit Requested(id, msg.sender, uint64(rb), seed, consumer);
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // Seal (capture entropy within the 256-block window — cheap, no callback)
    // ─────────────────────────────────────────────────────────────────────────────

    function seal(uint256 id) external {
        require(_seal(id), "cannot seal");
    }

    /// @notice Seal many ids; skips unknown / too early / already sealed-or-done / expired. Never reverts.
    function sealBatch(uint256[] calldata ids) external {
        for (uint256 i = 0; i < ids.length; i++) _seal(ids[i]);
    }

    function _seal(uint256 id) private returns (bool) {
        Req storage q = requests[id];
        if (q.requester == address(0) || q.fulfilled) return false;
        if (sealedHash[id] != bytes32(0)) return false;
        if (block.number <= q.revealBlock) return false;
        bytes32 bh = blockhash(q.revealBlock);
        if (bh == bytes32(0)) return false;
        sealedHash[id] = bh;
        emit Sealed(id, bh);
        return true;
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // Reveal (compute result, fire callback, pay the revealer the bounty)
    // ─────────────────────────────────────────────────────────────────────────────

    /// @notice Settle one request: store randomness, fire the callback, and credit the escrowed bounty
    ///         to `msg.sender` (the keeper). Permissionless + idempotent.
    function reveal(uint256 id) external nonReentrant returns (uint256 randomness) {
        Req memory q = requests[id];
        require(q.requester != address(0), "no request");
        if (q.fulfilled) return results[id];
        bytes32 bh = _effectiveHash(id, q.revealBlock, true);
        return _finalize(id, q, bh, msg.sender);
    }

    /// @notice Best-effort bulk reveal — all bounties go to the caller. Stops early (not reverts) if too
    ///         little gas remains for the next callback, so one greedy high-cbGas consumer can't OOG the batch.
    function revealBatch(uint256[] calldata ids) external nonReentrant {
        address keeper = msg.sender;
        for (uint256 i = 0; i < ids.length; i++) {
            uint256 id = ids[i];
            Req memory q = requests[id];
            if (q.requester == address(0) || q.fulfilled) continue;
            bytes32 bh = _effectiveHash(id, q.revealBlock, false);
            if (bh == bytes32(0)) continue; // not ready / expired-unsealed
            // reserve > one _finalize's cost (V2.1 reveal ~83k at cbGas=0, more than V2 due to bounty
            // accounting) so the loop breaks CLEANLY before OOG mid-finalize, never mid-write.
            if (gasleft() < uint256(q.cbGas) + (uint256(q.cbGas) / 63) + 120_000) break;
            _finalize(id, q, bh, keeper);
        }
    }

    function _effectiveHash(uint256 id, uint64 revealBlock, bool strict) private view returns (bytes32) {
        bytes32 sh = sealedHash[id];
        if (sh != bytes32(0)) return sh;
        if (block.number <= revealBlock) { if (strict) revert("too early"); return bytes32(0); }
        bytes32 bh = blockhash(revealBlock);
        if (bh == bytes32(0)) { if (strict) revert("expired"); return bytes32(0); }
        return bh;
    }

    /// @dev All effects before the single external call (the consumer callback). The bounty is credited
    ///      to the keeper via the pull ledger (no external transfer here) so it can't reenter or revert.
    function _finalize(uint256 id, Req memory q, bytes32 bh, address keeper) private returns (uint256 rng) {
        rng = uint256(keccak256(abi.encodePacked(bh, id, q.requester, q.seed)));
        results[id] = rng;
        requests[id].fulfilled = true;
        if (q.bounty != 0) {
            requests[id].bounty = 0;                  // consume escrow before crediting (idempotent guard)
            withdrawable[keeper] += q.bounty;         // keeper reimbursement (pull)
            emit BountyPaid(id, keeper, q.bounty);
        }
        emit Revealed(id, q.requester, rng);
        if (q.consumer != address(0)) {
            try IEntropyConsumer(q.consumer).onRandomness{gas: q.cbGas}(id, rng) {}
            catch {
                emit CallbackFailed(id, q.consumer);
            }
        }
    }

    /// @notice If a request expired unsettled (no seal within 256 blocks), the requester can reclaim the
    ///         escrowed bounty (the protocol cut was already earned at request time and is NOT refunded).
    function reclaimBounty(uint256 id) external nonReentrant {
        require(status(id) == Status.EXPIRED, "not expired");
        Req storage q = requests[id];
        uint256 b = q.bounty;
        require(b != 0, "nothing to reclaim");
        q.bounty = 0;
        withdrawable[q.requester] += b;
        emit BountyReclaimed(id, q.requester, b);
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // Withdrawals (owner protocol fees + keeper bounties + reclaims + overpay)
    // ─────────────────────────────────────────────────────────────────────────────

    function withdraw() external nonReentrant {
        uint256 amt = withdrawable[msg.sender];
        require(amt != 0, "nothing to withdraw");
        withdrawable[msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: amt}("");
        require(ok, "withdraw failed");
        emit Withdrawn(msg.sender, amt);
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // Ownable2Step (protocol-fee recipient only — no other powers)
    // ─────────────────────────────────────────────────────────────────────────────

    function transferOwnership(address newOwner) external {
        require(msg.sender == owner, "not owner");
        require(newOwner != address(0), "owner=0");
        pendingOwner = newOwner;
        emit OwnershipTransferStarted(owner, newOwner);
    }

    function acceptOwnership() external {
        require(msg.sender == pendingOwner, "not pending owner");
        address prev = owner;
        owner = pendingOwner;
        pendingOwner = address(0);
        emit OwnershipTransferred(prev, owner);
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // Views
    // ─────────────────────────────────────────────────────────────────────────────

    function status(uint256 id) public view returns (Status) {
        Req storage q = requests[id];
        if (q.requester == address(0))                      return Status.NONE;
        if (q.fulfilled)                                    return Status.FULFILLED;
        if (sealedHash[id] != bytes32(0))                   return Status.READY; // sealed = revealable forever
        if (block.number <= q.revealBlock)                  return Status.WAITING;
        if (block.number > uint256(q.revealBlock) + EXPIRY) return Status.EXPIRED;
        return Status.READY;
    }
}
