const { ethers } = require("hardhat");

async function main() {
    console.log("Déploiement des contrats...");

    // Récupérer le déployeur
    const [deployer] = await ethers.getSigners();
    console.log("Déploiement avec le compte:", deployer.address);

    // 1. Déployer le token de test
    const Token = await ethers.getContractFactory("TestToken");
    const token = await Token.deploy();
    await token.waitForDeployment();
    console.log("Token déployé à:", await token.getAddress());

    // 2. Déployer UserManager
    const UserManager = await ethers.getContractFactory("UserManager");
    const userManager = await UserManager.deploy();
    await userManager.waitForDeployment();
    console.log("UserManager déployé à:", await userManager.getAddress());

    // 3. Déployer MultiWallet
    const MultiWallet = await ethers.getContractFactory("MultiWallet");
    const multiWallet = await MultiWallet.deploy(await userManager.getAddress());
    await multiWallet.waitForDeployment();
    console.log("MultiWallet déployé à:", await multiWallet.getAddress());

    // 4. Déployer TreasuryContract
    const TreasuryContract = await ethers.getContractFactory("TreasuryContract");
    const treasury = await TreasuryContract.deploy(await token.getAddress());
    await treasury.waitForDeployment();
    console.log("TreasuryContract déployé à:", await treasury.getAddress());

    // 5. Déployer ExchangeContract
    const ExchangeContract = await ethers.getContractFactory("ExchangeContract");
    const exchange = await ExchangeContract.deploy(
        await token.getAddress(),
        await treasury.getAddress()
    );
    await exchange.waitForDeployment();
    console.log("ExchangeContract déployé à:", await exchange.getAddress());

    // 6. Déployer EscrowServiceOTP
    const EscrowServiceOTP = await ethers.getContractFactory("EscrowServiceOTP");
    const escrow = await EscrowServiceOTP.deploy(await token.getAddress());
    await escrow.waitForDeployment();
    console.log("EscrowServiceOTP déployé à:", await escrow.getAddress());

    // Configuration post-déploiement
    console.log("\nConfiguration des contrats...");
    
    // Configurer MultiWallet pour pointer vers un contrat de transfert (optionnel)
    // await multiWallet.setTransferContract(adresseContratTransfer);

    console.log("Déploiement terminé!");
    
    // Sauvegarder les adresses
    const addresses = {
        token: await token.getAddress(),
        userManager: await userManager.getAddress(),
        multiWallet: await multiWallet.getAddress(),
        treasury: await treasury.getAddress(),
        exchange: await exchange.getAddress(),
        escrow: await escrow.getAddress()
    };
    
    console.log("\nAdresses des contrats:");
    console.log(JSON.stringify(addresses, null, 2));
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
