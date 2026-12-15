// Legacy Tether ABI: approve/transfer/transferFrom omit `returns (bool)`
export const USDT_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function approve(address spender, uint256 value)',
  'function transfer(address to, uint256 value)',
] as const

export const DURIAN_ENTROPY_ABI = [
  'function fee(uint32 cbGas) view returns (uint256)',
  'function status(uint256 id) view returns (uint8)',
  'function results(uint256 id) view returns (uint256)',
  'function seal(uint256 id)',
  'function reveal(uint256 id)',
] as const

export const FISHKUBX_ARCADE_ABI = [
  'function MYTHIC_BAIT_USDT_PRICE() view returns (uint256)',
  'function CRATE_CALLBACK_GAS() view returns (uint32)',
  'function mythicBaitBought(address player) view returns (uint256)',
  'function trophyCount(address player) view returns (uint256)',
  'function crates(uint256 id) view returns (address player, uint8 zoneId, bool settled, uint8 tier, uint16 weightRatioBps, uint8 speciesSeed)',
  'function buyMythicBaitWithUSDT(uint256 qty)',
  'function openMysteryCrate(uint8 zoneId) payable returns (uint256 requestId)',
  'function recordTrophy(string speciesId, uint8 zoneId, uint8 tier, uint32 weightCg)',
  'function settle(uint256 id)',
  'event CrateRequested(uint256 indexed requestId, address indexed player, uint8 zoneId)',
  'event CrateSettled(uint256 indexed requestId, address indexed player, uint8 zoneId, uint8 tier, uint16 weightRatioBps, uint8 speciesSeed)',
  'event MythicBaitPurchased(address indexed player, uint256 qty, uint256 totalUsdtPaid)',
  'event TrophyRecorded(address indexed player, uint256 indexed index, string speciesId, uint8 zoneId, uint8 tier, uint32 weightCg)',
] as const

export const KUBLERX_ROUTER_ABI = [
  'function exactInputSingle((address tokenIn, address tokenOut, uint24 fee, address recipient, uint256 deadline, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96) params) payable returns (uint256 amountOut)',
] as const

export const KUBLERX_QUOTER_ABI = [
  'function quoteExactInputSingle((address tokenIn, address tokenOut, uint256 amountIn, uint24 fee, uint160 sqrtPriceLimitX96) params) returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)',
] as const
