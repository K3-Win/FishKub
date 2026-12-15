require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      // KUB Mainnet (Chain ID 96) is pre-Shanghai: PUSH0 / MCOPY / TLOAD are rejected
      evmVersion: "istanbul",
    },
  },
  networks: {
    hardhat: {
      hardfork: "istanbul",
    },
    kub: {
      url: process.env.KUB_RPC_URL || "https://rpc.bitkubchain.io",
      chainId: 96,
      accounts: process.env.DEPLOYER_PRIVATE_KEY
        ? [process.env.DEPLOYER_PRIVATE_KEY]
        : [],
    },
  },
};
