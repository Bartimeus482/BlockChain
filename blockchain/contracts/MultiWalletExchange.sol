// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract MultiWalletExchange is Ownable, ReentrancyGuard {
    struct Wallet {
        mapping(bytes32 => uint256) balances; // devise => montant
        bytes32[] currencies;
    }

    mapping(address => Wallet) private userWallets;
    mapping(bytes32 => uint256) public exchangeRates; // keccak("EUR") -> 1200 (base 1 USDT)
    mapping(bytes32 => uint256) public spreads; // marge en bps (100 = 1%)
    uint256 public transferFeeBps = 50; // 0.5% de frais de transfert
    address public treasury;

    event Deposit(address indexed user, string currency, uint256 amount);
    event Withdraw(address indexed user, string currency, uint256 amount);
    event Conversion(
        address indexed user,
        string fromCurrency,
        string toCurrency,
        uint256 amountIn,
        uint256 amountOut
    );
    event Transfer(
        address indexed from,
        address indexed to,
        string currency,
        uint256 amount,
        uint256 fee
    );

    constructor(address _treasury) Ownable(msg.sender) {
        treasury = _treasury;
    }

    // --- DEPOT ---
    function depositFor(
        address user,
        string memory currency,
        uint256 amount
    ) external {
        require(user != address(0), "Invalid user");

        bytes32 key = keccak256(abi.encodePacked(currency));
        Wallet storage w = userWallets[user];

        bool exists = false;
        for (uint256 i = 0; i < w.currencies.length; i++) {
            if (w.currencies[i] == key) {
                exists = true;
                break;
            }
        }

        if (!exists) {
            w.currencies.push(key);
        }

        w.balances[key] += amount;

        emit Deposit(user, currency, amount);
    }

    // --- RETRAIT ---
    // function withdraw(
    //     string memory currency,
    //     uint256 amount
    // ) external nonReentrant {
    //     bytes32 key = keccak256(abi.encodePacked(currency));
    //     Wallet storage w = userWallets[msg.sender];

    //     require(w.balances[key] >= amount, "Fonds insuffisants");

    //     w.balances[key] -= amount;
    //     emit Withdraw(msg.sender, currency, amount);
    // }

    function withdrawFor(
        address user,
        string memory currency,
        uint256 amount
    ) external nonReentrant {
        require(user != address(0), "Invalid user");

        bytes32 key = keccak256(abi.encodePacked(currency));
        Wallet storage w = userWallets[user];

        require(w.balances[key] >= amount, "Fonds insuffisants");

        w.balances[key] -= amount;
        emit Withdraw(user, currency, amount);
    }

    function convertFor(
        address user,
        string memory fromCurrency,
        string memory toCurrency,
        uint256 amountIn,
        uint256 exchangeRate,
        uint256 spread
    ) external nonReentrant {
        require(user != address(0), "Invalid user");

        bytes32 fromKey = keccak256(abi.encodePacked(fromCurrency));
        bytes32 toKey = keccak256(abi.encodePacked(toCurrency));

        require(exchangeRate > 0, "Taux manquant");
        require(spread <= 10000, "Spread invalide");
        require(
            userWallets[user].balances[fromKey] >= amountIn,
            "Solde insuffisant"
        );

        userWallets[user].balances[fromKey] -= amountIn;

        uint256 amountOut = (amountIn * exchangeRate * (10000 - spread)) /
            (10000 * 1e18);

        userWallets[user].balances[toKey] += amountOut;

        emit Conversion(user, fromCurrency, toCurrency, amountIn, amountOut);
    }

    function transferFor(
        address from,
        address to,
        string memory currency,
        uint256 amount
    ) external nonReentrant {
        require(from != address(0), "Invalid sender");
        require(to != address(0), "Invalid receiver");

        bytes32 key = keccak256(abi.encodePacked(currency));

        Wallet storage sender = userWallets[from];
        Wallet storage receiver = userWallets[to];

        require(sender.balances[key] >= amount, "Solde insuffisant");

        uint256 fee = (amount * transferFeeBps) / 10000;
        uint256 netAmount = amount - fee;

        sender.balances[key] -= amount;
        receiver.balances[key] += netAmount;
        userWallets[treasury].balances[key] += fee;

        // Si le destinataire n'avait pas encore cette devise, on l'ajoute à sa liste
        if (receiver.balances[key] == netAmount) {
            receiver.currencies.push(key);
        }

        emit Transfer(from, to, currency, netAmount, fee);
    }

    // --- Lecture ---
    function getBalance(
        address user,
        string memory currency
    ) external view returns (uint256) {
        return
            userWallets[user].balances[keccak256(abi.encodePacked(currency))];
    }

    // --- NOUVELLE FONCTION : LISTE TOUTES LES DEVISES ET SOLDES D’UN UTILISATEUR ---
    function getUserCurrencies(
        address user
    )
        external
        view
        returns (bytes32[] memory currencies, uint256[] memory balances)
    {
        Wallet storage w = userWallets[user];
        uint256 len = w.currencies.length;

        currencies = new bytes32[](len);
        balances = new uint256[](len);

        for (uint256 i = 0; i < len; i++) {
            bytes32 key = w.currencies[i];
            balances[i] = w.balances[key];
            currencies[i] = key;
        }

        return (currencies, balances);
    }

    // --- Convertir bytes32 en string pour affichage propre ---
    function bytes32ToString(
        bytes32 _bytes32
    ) private pure returns (string memory) {
        uint8 i = 0;
        while (i < 32 && _bytes32[i] != 0) {
            i++;
        }
        bytes memory bytesArray = new bytes(i);
        for (uint8 j = 0; j < i; j++) {
            bytesArray[j] = _bytes32[j];
        }
        return string(bytesArray);
    }

    // --- ADMIN : CONFIGURATION DES TAUX ---
    function setExchangeRate(
        string memory currency,
        uint256 rate
    ) external onlyOwner {
        require(rate > 0, "Taux invalide");
        exchangeRates[keccak256(abi.encodePacked(currency))] = rate;
    }

    function setSpread(string memory currency, uint256 bps) external onlyOwner {
        spreads[keccak256(abi.encodePacked(currency))] = bps;
    }
}
