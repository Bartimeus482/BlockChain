const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("=".repeat(60));
    console.log("🚀 Déploiement du contrat UserManager");
    console.log("=".repeat(60));

    // Récupérer le deployer
    const [deployer] = await ethers.getSigners();
    console.log("\n📝 Informations du deployer:");
    console.log("   Adresse:", deployer.address);

    const balance = await ethers.provider.getBalance(deployer.address);
    console.log("   Balance:", ethers.formatEther(balance), "ETH");

    // Récupérer les informations du réseau
    const network = await ethers.provider.getNetwork();
    console.log("\n🌐 Réseau:");
    console.log("   Nom:", network.name);
    console.log("   ChainId:", network.chainId.toString());

    // Déployer UserManager
    console.log("\n📦 Déploiement de UserManager...");
    const UserManager = await ethers.getContractFactory("UserManager");

    // Estimation du gas
    const deployTransaction = UserManager.getDeployTransaction();
    const estimatedGas = await ethers.provider.estimateGas(deployTransaction);
    console.log("   Gas estimé:", estimatedGas.toString());

    const userManager = await UserManager.deploy();
    await userManager.waitForDeployment();

    const userManagerAddress = await userManager.getAddress();
    console.log("\n✅ UserManager déployé avec succès!");
    console.log("   Adresse:", userManagerAddress);

    // Vérifier le déploiement
    console.log("\n🔍 Vérification du déploiement...");
    const owner = await userManager.owner();
    console.log("   Owner:", owner);
    console.log("   Owner vérifié:", owner === deployer.address ? "✅" : "❌");

    // Récupérer la transaction de déploiement
    const deployTx = userManager.deploymentTransaction();
    if (deployTx) {
        console.log("\n📊 Détails de la transaction:");
        console.log("   Hash:", deployTx.hash);
        console.log("   Block:", deployTx.blockNumber);

        const receipt = await deployTx.wait();
        console.log("   Gas utilisé:", receipt.gasUsed.toString());
        console.log("   Gas price:", ethers.formatUnits(deployTx.gasPrice, "gwei"), "gwei");

        const cost = receipt.gasUsed * deployTx.gasPrice;
        console.log("   Coût total:", ethers.formatEther(cost), "ETH");
    }

    // Sauvegarder les adresses des contrats
    const deploymentInfo = {
        network: network.name,
        chainId: network.chainId.toString(),
        deployer: deployer.address,
        contracts: {
            UserManager: userManagerAddress
        },
        timestamp: new Date().toISOString(),
        blockNumber: deployTx ? deployTx.blockNumber : null
    };

    const deploymentsDir = path.join(__dirname, "..", "deployments");
    if (!fs.existsSync(deploymentsDir)) {
        fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    const filename = `deployment-${network.name}-${Date.now()}.json`;
    const filepath = path.join(deploymentsDir, filename);

    fs.writeFileSync(
        filepath,
        JSON.stringify(deploymentInfo, null, 2)
    );

    console.log("\n💾 Informations de déploiement sauvegardées:");
    console.log("   Fichier:", filepath);

    // Sauvegarder aussi dans un fichier "latest"
    const latestFilepath = path.join(deploymentsDir, `deployment-${network.name}-latest.json`);
    fs.writeFileSync(
        latestFilepath,
        JSON.stringify(deploymentInfo, null, 2)
    );

    // Instructions post-déploiement
    console.log("\n" + "=".repeat(60));
    console.log("📋 Prochaines étapes:");
    console.log("=".repeat(60));
    console.log("1. Vérifier le contrat sur Etherscan (si mainnet/testnet):");
    console.log(`   npx hardhat verify --network ${network.name} ${userManagerAddress}`);
    console.log("\n2. Ajouter un account creator:");
    console.log(`   await userManager.setAccountCreator("0x...", true);`);
    console.log("\n3. Tester les fonctionnalités:");
    console.log(`   - Créer un utilisateur: createUserFor()`);
    console.log(`   - Lier un wallet: linkWalletToAccount()`);
    console.log(`   - Se connecter: login()`);

    console.log("\n" + "=".repeat(60));
    console.log("✨ Déploiement terminé avec succès!");
    console.log("=".repeat(60) + "\n");

    return {
        userManager: userManagerAddress,
        deployer: deployer.address
    };
}

// Gestion des erreurs améliorée
main()
    .then((result) => {
        console.log("🎉 Script terminé avec succès");
        process.exit(0);
    })
    .catch((error) => {
        console.error("\n❌ Erreur lors du déploiement:");
        console.error(error);
        process.exit(1);
    });