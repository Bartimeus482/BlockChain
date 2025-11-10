const { ethers } = require("hardhat");

const OLD_CONTRACT_ADDRESS = "0xE31A5A03e0BeB1AB34265757440d2fcED2a493D6";
const NEW_CONTRACT_ADDRESS = "0x0FF53CCBcF89f42a1088552F3Dbca076FDd3CCf0";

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

  const users = [
    "0x85346db715fA3d6316f0CB4140130576B0aC5e9d",
    "0x89F8997A85E47bB2C7fc33245f79da03FAE9c942",
  ];

  const currencyMap = {
    [ethers.keccak256(ethers.toUtf8Bytes("EUR"))]: "EUR",
    [ethers.keccak256(ethers.toUtf8Bytes("USD"))]: "USD",
    [ethers.keccak256(ethers.toUtf8Bytes("XOF"))]: "XOF",
    [ethers.keccak256(ethers.toUtf8Bytes("BTC"))]: "BTC",
    [ethers.keccak256(ethers.toUtf8Bytes("ETH"))]: "ETH",
  };

  console.log("\n📦 Migration des soldes utilisateurs...");
  for (const user of users) {
    console.log(`➡️ Utilisateur : ${user}`);

    let currencies, balances;
    try {
      [currencies, balances] = await oldContract.getUserCurrencies(user);
    } catch (err) {
      console.error(`❌ Erreur lecture pour ${user}:`, err.message);
      continue;
    }

    for (let i = 0; i < currencies.length; i++) {
      const key = currencies[i];
      const balance = balances[i];
      const currency = currencyMap[key] || key;

      if (balance > 0n) {
        console.log(`  💰 ${currency}: ${ethers.formatUnits(balance, 18)} transféré`);
        try {
          const tx = await newContract.deposit(currency, balance);
          await tx.wait();
          console.log(`  ✅ ${currency} ok`);
        } catch (err) {
          console.error(`  ❌ Erreur dépôt ${currency}:`, err.message);
        }
      }
    }
  }

  console.log("\n✅ Migration terminée !");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
