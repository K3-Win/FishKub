const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  if (!deployer) {
    throw new Error("Missing DEPLOYER_PRIVATE_KEY in blockchain/.env");
  }

  const treasury = process.env.TREASURY_ADDRESS || deployer.address;
  const feeData = await ethers.provider.getFeeData();
  const gasPrice = feeData.gasPrice || ethers.parseUnits("30", "gwei");

  console.log("Deploying FishKubXArcade to KUB Mainnet (96)...");
  console.log("Deployer:", deployer.address);
  console.log("Treasury:", treasury);
  console.log("GasPrice (gwei):", ethers.formatUnits(gasPrice, "gwei"));

  const Factory = await ethers.getContractFactory("FishKubXArcade");
  const contract = await Factory.deploy(treasury, {
    type: 0,
    gasPrice,
  });

  await contract.waitForDeployment();
  const addr = await contract.getAddress();
  console.log("FishKubXArcade deployed at:", addr);
  console.log("KUBScan:", `https://www.kubscan.com/address/${addr}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
