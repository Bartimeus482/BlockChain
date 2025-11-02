const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");
const OLD_CONTRACT_ADDRESS = "0x13959489b368f99bbad9f5cB08850603CAd7A329"; // ⬅️ ancien contrat
const NEW_CONTRACT_ADDRESS = "0xE31A5A03e0BeB1AB34265757440d2fcED2a493D6"; // ⬅️ nouveau contrat

// --- ABI minimale nécessaire pour lire l'ancien contrat ---
const oldAbi = [
    "function getUserCurrencies(address user) view returns (bytes32[] memory, uint256[] memory)",
    "function exchangeRates(bytes32 key) view returns (uint256)",
    "function spreads(bytes32 key) view returns (uint256)",
];

const newAbi = [
    "function deposit(string memory currency, uint256 amount) external",
    "function setExchangeRate(string memory currency, uint256 rate) external",
    "function setSpread(string memory currency, uint256 bps) external",
];

async function main() {
    const [deployer] = await ethers.getSigners();

    console.log("👤 Deployer:", deployer.address);
    const provider = ethers.provider;

    const oldContract = new ethers.Contract(OLD_CONTRACT_ADDRESS, oldAbi, provider);
    const newContract = new ethers.Contract(NEW_CONTRACT_ADDRESS, newAbi, deployer);

    // 🧩 Liste des utilisateurs à migrer (tu peux automatiser ou fournir manuellement)
    const users = [
        "0x85346db715fA3d6316f0CB4140130576B0aC5e9d",
        "0x89F8997A85E47bB2C7fc33245f79da03FAE9c942"
    ];

    // --- 1️⃣ Migration des soldes utilisateurs ---
    for (const user of users) {
        console.log(`\n📦 Migration du wallet de ${user}...`);
        const [currencies, balances] = await oldContract.getUserCurrencies(user);

        const currencyMap = {
            [ethers.keccak256(ethers.toUtf8Bytes("EUR"))]: "EUR",
            [ethers.keccak256(ethers.toUtf8Bytes("USD"))]: "USD",
            [ethers.keccak256(ethers.toUtf8Bytes("XOF"))]: "XOF",
            [ethers.keccak256(ethers.toUtf8Bytes("BTC"))]: "BTC",
            [ethers.keccak256(ethers.toUtf8Bytes("ETH"))]: "ETH",
        };

        for (let i = 0; i < currencies.length; i++) {
            const key = currencies[i];
            const balance = balances[i];
            const currency = currencyMap[key] || key;

            if (balance > 0n) {
                console.log(`  -> ${currency}: ${ethers.formatUnits(balance, 18)} transféré`);

                // Effectuer le dépôt sur le nouveau contrat
                const tx = await newContract.deposit(currency, balance);
                await tx.wait();
            }
        }
    }

    // --- 2️⃣ Migration des taux de change ---
    console.log("\n🔄 Migration des taux de change...");

    const currenciesList = ["EUR", "USD", "XOF", "BTC", "ETH"]; // adapte selon ton ancien contrat
    for (const c of currenciesList) {
        const key = ethers.keccak256(ethers.toUtf8Bytes(c));
        const rate = await oldContract.exchangeRates(key);
        const spread = await oldContract.spreads(key);

        if (rate > 0n) {
            const tx1 = await newContract.setExchangeRate(c, rate);
            await tx1.wait();
            console.log(`✅ Taux ${c}: ${rate}`);
        }

        if (spread > 0n) {
            const tx2 = await newContract.setSpread(c, spread);
            await tx2.wait();
            console.log(`✅ Spread ${c}: ${spread} bps`);
        }
    }

    console.log("\n✅ Migration complète !");
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
