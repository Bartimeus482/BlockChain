const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Système de contrats", function () {
    let token, userManager, multiWallet, treasury, exchange, escrow;
    let owner, user1, user2;

    beforeEach(async function () {
        [owner, user1, user2] = await ethers.getSigners();

        // Déployer tous les contrats
        const Token = await ethers.getContractFactory("TestToken");
        token = await Token.deploy();

        const UserManager = await ethers.getContractFactory("UserManager");
        userManager = await UserManager.deploy();

        const MultiWallet = await ethers.getContractFactory("MultiWallet");
        multiWallet = await MultiWallet.deploy(await userManager.getAddress());

        const TreasuryContract = await ethers.getContractFactory("TreasuryContract");
        treasury = await TreasuryContract.deploy(await token.getAddress());

        const ExchangeContract = await ethers.getContractFactory("ExchangeContract");
        exchange = await ExchangeContract.deploy(
            await token.getAddress(),
            await treasury.getAddress()
        );

        const EscrowServiceOTP = await ethers.getContractFactory("EscrowServiceOTP");
        escrow = await EscrowServiceOTP.deploy(await token.getAddress());
    });

    describe("UserManager", function () {
        it("Devrait permettre l'enregistrement d'un utilisateur", async function () {
            await userManager.connect(user1).registerUser(
                "test@email.com",
                "FR",
                "phoneHash123",
                "metadata"
            );

            expect(await userManager.isRegistered(user1.address)).to.be.true;
        });
    });

    describe("MultiWallet", function () {
        it("Devrait créer un wallet après enregistrement", async function () {
            // D'abord enregistrer l'utilisateur
            await userManager.connect(user1).registerUser(
                "test@email.com",
                "FR",
                "phoneHash123",
                "metadata"
            );

            // Ensuite créer un wallet
            await multiWallet.connect(user1).createWallet(
                "Mon Wallet",
                0, // PERSONAL
                "EUR",
                1000,
                "metadata"
            );

            const wallets = await multiWallet.getUserWallets(user1.address);
            expect(wallets.length).to.equal(1);
        });
    });

    describe("Exchange", function () {
        it("Devrait permettre de définir un taux de change", async function () {
            await exchange.setExchangeRate("USD", ethers.parseEther("1.1"));
            await exchange.setSpread("USD", 100); // 1%
        });
    });
});