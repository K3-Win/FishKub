// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./entropy/EntropyConsumerV21.sol";
import "./entropy/EntropyLib.sol";

/// @title FishKubXArcade
/// @notice AI Arcade on KUB Mainnet (Chain ID 96):
///         1) Durian Entropy V2.1 provably-fair Mystery Crate
///         2) USDT Mythic Bait purchase (0.1 USDT, 6 decimals, SafeERC20)
///         3) On-chain catch trophy registry (KUB Wallet AA compatible)
contract FishKubXArcade is EntropyConsumerV21, Ownable {
    using SafeERC20 for IERC20;
    using EntropyLib for uint256;

    // Canonical KUB Mainnet (Chain ID 96) addresses
    address public constant KUB_USDT = 0x21CdC3706B8C7B1836Df0E533Dd884069521350B;
    address public constant KUB_DURIAN_ENTROPY = 0xa32236611eC11980B1F15760eB3432f7e25EFdC8;

    uint256 public constant MYTHIC_BAIT_USDT_PRICE = 100_000; // 0.1 USDT (6 decimals)
    uint32 public constant CRATE_CALLBACK_GAS = 150_000;

    address public treasury;
    uint256 public nonce;

    struct CrateRoll {
        address player;
        uint8 zoneId; // 0 = kub-river, 1 = solana-sea
        bool settled;
        uint8 tier; // 2 = rare, 3 = epic, 4 = legendary, 5 = apex (KUB/SOL)
        uint16 weightRatioBps; // 0..10000 within tier weight range
        uint8 speciesSeed; // 0..255 used to select species within tier
    }

    struct TrophyRecord {
        string speciesId;
        uint8 zoneId;
        uint8 tier;
        uint32 weightCg; // weight * 100 (centigrams of kg)
        uint64 timestamp;
    }

    mapping(uint256 => CrateRoll) public crates;
    mapping(address => uint256) public mythicBaitBought;
    mapping(address => uint256) public trophyCount;
    mapping(address => TrophyRecord) public latestTrophy;

    event CrateRequested(uint256 indexed requestId, address indexed player, uint8 zoneId);
    event CrateSettled(
        uint256 indexed requestId,
        address indexed player,
        uint8 zoneId,
        uint8 tier,
        uint16 weightRatioBps,
        uint8 speciesSeed
    );
    event MythicBaitPurchased(address indexed player, uint256 qty, uint256 totalUsdtPaid);
    event TrophyRecorded(
        address indexed player,
        uint256 indexed index,
        string speciesId,
        uint8 zoneId,
        uint8 tier,
        uint32 weightCg
    );
    event TreasuryUpdated(address indexed newTreasury);

    constructor(address initialTreasury)
        EntropyConsumerV21(KUB_DURIAN_ENTROPY)
        Ownable(msg.sender)
    {
        require(initialTreasury != address(0), "zero treasury");
        treasury = initialTreasury;
    }

    function setTreasury(address newTreasury) external onlyOwner {
        require(newTreasury != address(0), "zero treasury");
        treasury = newTreasury;
        emit TreasuryUpdated(newTreasury);
    }

    /// @notice Purchase KUB·SOL Mythic Bait using KUB Mainnet USDT (0.1 USDT each).
    function buyMythicBaitWithUSDT(uint256 qty) external {
        require(qty > 0 && qty <= 100, "invalid qty");
        uint256 totalCost = qty * MYTHIC_BAIT_USDT_PRICE;
        IERC20(KUB_USDT).safeTransferFrom(msg.sender, treasury, totalCost);
        mythicBaitBought[msg.sender] += qty;
        emit MythicBaitPurchased(msg.sender, qty, totalCost);
    }

    /// @notice Open a provably-fair Mystery Crate via Durian Entropy V2.1 (1 player tx).
    function openMysteryCrate(uint8 zoneId) external payable returns (uint256 requestId) {
        require(zoneId <= 1, "invalid zone");
        uint256 feeRequired = entropy.fee(CRATE_CALLBACK_GAS);
        require(msg.value >= feeRequired, "insufficient entropy fee");

        bytes32 seed = keccak256(
            abi.encodePacked(msg.sender, zoneId, block.timestamp, block.prevrandao, nonce++)
        );
        requestId = _roll(seed, CRATE_CALLBACK_GAS);

        crates[requestId] = CrateRoll({
            player: msg.sender,
            zoneId: zoneId,
            settled: false,
            tier: 0,
            weightRatioBps: 0,
            speciesSeed: 0
        });

        emit CrateRequested(requestId, msg.sender, zoneId);

        uint256 surplus = msg.value - feeRequired;
        if (surplus > 0) {
            (bool ok, ) = payable(msg.sender).call{value: surplus}("");
            require(ok, "refund failed");
        }
    }

    /// @notice Record a caught fish trophy on KUB Mainnet (96).
    function recordTrophy(
        string calldata speciesId,
        uint8 zoneId,
        uint8 tier,
        uint32 weightCg
    ) external {
        require(bytes(speciesId).length > 0 && bytes(speciesId).length <= 48, "invalid species");
        require(zoneId <= 1, "invalid zone");
        require(tier <= 5, "invalid tier");

        uint256 idx = trophyCount[msg.sender] + 1;
        trophyCount[msg.sender] = idx;
        latestTrophy[msg.sender] = TrophyRecord({
            speciesId: speciesId,
            zoneId: zoneId,
            tier: tier,
            weightCg: weightCg,
            timestamp: uint64(block.timestamp)
        });

        emit TrophyRecorded(msg.sender, idx, speciesId, zoneId, tier, weightCg);
    }

    /// @dev Provably-fair crate outcome: 10% Apex (KUB/SOL), 20% Legendary, 30% Epic, 40% Rare.
    function _onRandomness(uint256 id, uint256 rng) internal override {
        CrateRoll storage roll = crates[id];
        roll.settled = true;

        uint256 tierRoll = rng.pick(1, 100);
        uint8 tier;
        if (tierRoll < 10) {
            tier = 5; // Apex (KUB / SOL)
        } else if (tierRoll < 30) {
            tier = 4; // Legendary
        } else if (tierRoll < 60) {
            tier = 3; // Epic
        } else {
            tier = 2; // Rare
        }

        uint16 weightRatioBps = uint16(rng.pick(2, 10001));
        uint8 speciesSeed = uint8(rng.pick(3, 256));

        roll.tier = tier;
        roll.weightRatioBps = weightRatioBps;
        roll.speciesSeed = speciesSeed;

        emit CrateSettled(id, roll.player, roll.zoneId, tier, weightRatioBps, speciesSeed);
    }
}
