const { ethers } = require("hardhat");

const OLD_CONTRACT_ADDRESS = "0x0FF53CCBcF89f42a1088552F3Dbca076FDd3CCf0";
const NEW_CONTRACT_ADDRESS = "0x357b211270da0d84C0650650a9d9D523e387296C";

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
  console.log(`👤 Deployer: ${deployer.address}`);

  const provider = ethers.provider;
  const oldContract = new ethers.Contract(OLD_CONTRACT_ADDRESS, oldAbi, provider);
  const newContract = new ethers.Contract(NEW_CONTRACT_ADDRESS, newAbi, deployer);

  // 🔹 Liste des utilisateurs connus (tu peux aussi la récupérer dynamiquement)
  const users = [
    "0x85346db715fA3d6316f0CB4140130576B0aC5e9d",
    "0x89F8997A85E47bB2C7fc33245f79da03FAE9c942"
  ];

  // 🔹 Liste des devises supportées
  const currencies = ["EUR", "USD", "XOF", "BTC", "ETH"];

  const currencyMap = {};
  for (const c of currencies) {
    currencyMap[ethers.keccak256(ethers.toUtf8Bytes(c))] = c;
  }

  // ============================
  // 1️⃣ Migration des taux et spreads
  // ============================
  console.log("\n📊 Migration des taux et spreads...");
  for (const c of currencies) {
    const key = ethers.keccak256(ethers.toUtf8Bytes(c));
    try {
      const rate = await oldContract.exchangeRates(key);
      const spread = await oldContract.spreads(key);

      if (rate > 0n) {
        const txRate = await newContract.setExchangeRate(c, rate);
        await txRate.wait();
        console.log(`  ✅ ${c} - taux: ${ethers.formatUnits(rate, 18)}`);
      } else {
        console.log(`  ⚠️ ${c}: taux absent`);
      }

      if (spread > 0n) {
        const txSpread = await newContract.setSpread(c, spread);
        await txSpread.wait();
        console.log(`     spread: ${spread.toString()} bps`);
      }
    } catch (err) {
      console.error(`  ❌ Erreur migration taux/spread ${c}:`, err.message);
    }
  }

  // ============================
  // 2️⃣ Migration des soldes utilisateurs
  // ============================
  console.log("\n📦 Migration des soldes utilisateurs...");
  for (const user of users) {
    console.log(`\n➡️ Utilisateur : ${user}`);

    let currenciesArr, balancesArr;
    try {
      [currenciesArr, balancesArr] = await oldContract.getUserCurrencies(user);
    } catch (err) {
      console.error(`  ❌ Erreur lecture soldes pour ${user}:`, err.message);
      continue;
    }

    if (!currenciesArr.length) {
      console.log("  ⚠️ Aucun solde trouvé.");
      continue;
    }

    for (let i = 0; i < currenciesArr.length; i++) {
      const key = currenciesArr[i];
      const balance = balancesArr[i];
      const currency = currencyMap[key] || key;

      if (balance > 0n) {
        console.log(
          `  💰 ${currency}: ${ethers.formatUnits(balance, 18)} en cours de dépôt...`
        );
        try {
          const tx = await newContract.deposit(currency, balance);
          await tx.wait();
          console.log(`  ✅ ${currency} transféré`);
        } catch (err) {
          console.error(`  ❌ Erreur dépôt ${currency}:`, err.message);
        }
      } else {
        console.log(`  ⚠️ ${currency}: solde nul`);
      }
    }
  }

  console.log("\n✅ Migration terminée avec succès !");
}

main().catch((error) => {
  console.error("🚨 Erreur critique :", error);
  process.exit(1);
});