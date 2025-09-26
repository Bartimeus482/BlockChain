const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Tests d'intégration", function () {
    let token, userManager, multiWallet, treasury, exchange, escrow;
    let owner, user1, user2;

    beforeEach(async function () {
        [owner, user1, user2] = await ethers.getSigners();

        // Déploiement des contrats (même code que précédemment)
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

    describe("Workflow complet", function () {
        it("Devrait permettre un transfert avec escrow", async function () {
            // 1. Enregistrer les utilisateurs
            await userManager.connect(user1).registerUser(
                "user1@test.com", "FR", "phone1", "metadata1"
            );
            await userManager.connect(user2).registerUser(
                "user2@test.com", "US", "phone2", "metadata2"
            );

            // 2. Créer des wallets
            await multiWallet.connect(user1).createWallet(
                "Wallet User1", 0, "EUR", ethers.parseEther("1000"), "meta1"
            );
            await multiWallet.connect(user2).createWallet(
                "Wallet User2", 0, "USD", ethers.parseEther("1000"), "meta2"
            );

            // 3. Distribuer des tokens
            const amount = ethers.parseEther("100");
            await token.transfer(user1.address, amount);
            
            // 4. Créer un escrow
            const secret = "123456";
            const secretHash = ethers.keccak256(ethers.toUtf8Bytes(secret));
            
            await token.connect(user1).approve(await escrow.getAddress(), amount);
            const escrowId = await escrow.connect(user1).createEscrow(
                user2.address, amount, secretHash
            );

            // 5. Libérer l'escrow
            await escrow.connect(user2).release(1, secret);
            
            const finalBalance = await token.balanceOf(user2.address);
            expect(finalBalance).to.equal(amount);
        });

        it("Devrait calculer les frais d'exchange", async function () {
            // Configurer l'exchange
            await exchange.setExchangeRate("USD", ethers.parseEther("1.1")); // 1 EUR = 1.1 USD
            await exchange.setSpread("USD", 100); // 1% de frais
            
            // Test de conversion (simulation - nécessite plus de logique)
            // Vous devrez implémenter la logique de conversion dans vos contrats
        });
    });
});