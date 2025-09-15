const hre = require("hardhat");
const { ethers, upgrades } = require("hardhat");

async function main() {
  console.log("Déploiement des contrats AfriTransfer...");

  // Déployer UserManager
  const UserManager = await ethers.getContractFactory("UserManager");
  const userManager = await UserManager.deploy();
  await userManager.deployed();
  console.log("UserManager déployé à:", userManager.address);

  // Déployer MultiWallet
  const MultiWallet = await ethers.getContractFactory("MultiWallet");
  const multiWallet = await MultiWallet.deploy(userManager.address);
  await multiWallet.deployed();
  console.log("MultiWallet déployé à:", multiWallet.address);

  // Sauvegarder les adresses
  const addresses = {
    UserManager: userManager.address,
    MultiWallet: multiWallet.address,
    network: hre.network.name
  };

  console.log("Adresses des contrats:", addresses);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });