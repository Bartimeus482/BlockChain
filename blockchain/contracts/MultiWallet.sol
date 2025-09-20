// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

// Interface du contrat UserManager
interface IUserManager {
    enum UserLevel { BASIC, VERIFIED, PREMIUM, BUSINESS }
    
    struct UserLimits {
        uint256 dailyTransferLimit;
        uint256 monthlyTransferLimit;
        uint256 maxWallets;
        bool canCreateBusinessWallet;
    }
    
    function isRegistered(address user) external view returns (bool);
    function users(address user) external view returns (
        uint256 userId,
        string memory email,
        string memory country,
        string memory phoneHash,
        uint8 kycStatus,
        uint8 userLevel,
        bool isActive,
        uint256 registrationDate,
        uint256 lastLoginDate,
        uint256 failedLoginAttempts,
        string memory metadata
    );
    function getUserLimits(address user) external view returns (UserLimits memory);
    function canTransfer(address user, uint256 amount) external view returns (bool);
    function recordTransfer(address user, uint256 amount) external;
}

/**
 * @title MultiWallet
 * @dev Contrat de gestion des wallets multiples pour AfriTransfer
 * @author AfriTransfer Team
 * 
 * Ce contrat gère :
 * - Création et gestion de wallets multiples par utilisateur
 * - Balances séparées par wallet et par devise
 * - Limites de dépenses par wallet
 * - Types de wallets (Personnel, Famille, Business, Épargne)
 * - Intégration avec UserManager pour permissions
 */
contract MultiWallet is Ownable, ReentrancyGuard, Pausable {
    //using SafeMath for uint256;

    // ============================================================================
    // STATE VARIABLES
    // ============================================================================

    // Référence vers le contrat UserManager
    IUserManager public userManager;

    // Adresse du contrat de transfert autorisé à modifier les balances
    address public transferContract;

    // Compteur pour les IDs de wallets
    uint256 private _walletIdCounter;

    // Types de wallets prédéfinis
    enum WalletType {
        PERSONAL,
        FAMILY,
        BUSINESS,
        SAVINGS,
        CUSTOM
    }

    // Statut d'un wallet
    enum WalletStatus {
        ACTIVE,      // Wallet actif
        FROZEN,      // Wallet gelé (lecture seule)
        CLOSED       // Wallet fermé (inactif)
    }

    // Structure représentant un wallet
    struct Wallet {
        uint256 walletId;           // ID unique du wallet
        address owner;              // Propriétaire du wallet
        string label;               // Nom/label du wallet
        WalletType walletType;      // Type de wallet
        string currency;            // Devise principale (EUR, USD, CFA, etc.)
        uint256 balance;            // Balance actuelle (en wei pour les calculs)
        uint256 dailySpentLimit;    // Limite de dépenses quotidiennes
        uint256 dailySpent;         // Montant dépensé aujourd'hui
        uint256 lastSpendDate;      // Dernière date de dépense (pour reset quotidien)
        WalletStatus status;        // Statut du wallet
        uint256 createdAt;          // Date de création
        uint256 lastActivity;       // Dernière activité
        string metadata;            // Métadonnées additionnelles (JSON)
    }

    // Structure pour les balances multi-devises
    struct CurrencyBalance {
        uint256 balance;
        uint256 lastUpdated;
    }

    // ============================================================================
    // MAPPINGS
    // ============================================================================

    // Mapping principal : walletId -> informations du wallet
    mapping(uint256 => Wallet) public wallets;

    // Mapping : user -> liste des IDs de ses wallets
    mapping(address => uint256[]) public userWallets;

    // Mapping : user -> walletId -> true (pour vérification rapide)
    mapping(address => mapping(uint256 => bool)) public isUserWallet;

    // Mapping : user -> wallet actif (par défaut)
    mapping(address => uint256) public activeWallet;

    // Balances multi-devises : walletId -> currency -> balance
    mapping(uint256 => mapping(string => CurrencyBalance)) public currencyBalances;

    // Mapping pour les devises supportées par wallet
    mapping(uint256 => string[]) public walletCurrencies;

    // Historique des transactions par wallet
    mapping(uint256 => uint256[]) public walletTransactions;

    // Compteurs par utilisateur et type de wallet
    mapping(address => mapping(WalletType => uint256)) public userWalletTypeCount;

    // Labels utilisés par un utilisateur (éviter les doublons)
    mapping(address => mapping(string => bool)) public userUsedLabels;

    // ============================================================================
    // EVENTS
    // ============================================================================

    // Événements de gestion des wallets
    event WalletCreated(
        address indexed owner,
        uint256 indexed walletId,
        string label,
        WalletType walletType,
        string currency,
        uint256 timestamp
    );

    event WalletUpdated(
        uint256 indexed walletId,
        string newLabel,
        uint256 newDailyLimit,
        uint256 timestamp
    );

    event WalletStatusChanged(
        uint256 indexed walletId,
        WalletStatus oldStatus,
        WalletStatus newStatus,
        uint256 timestamp
    );

    event ActiveWalletChanged(
        address indexed user,
        uint256 oldWalletId,
        uint256 newWalletId,
        uint256 timestamp
    );

    // Événements de balances
    event BalanceUpdated(
        uint256 indexed walletId,
        string currency,
        uint256 oldBalance,
        uint256 newBalance,
        uint256 timestamp
    );

    event CurrencyAdded(
        uint256 indexed walletId,
        string currency,
        uint256 timestamp
    );

    event CurrencyRemoved(
        uint256 indexed walletId,
        string currency,
        uint256 timestamp
    );

    // Événements de dépenses
    event DailySpendingUpdated(
        uint256 indexed walletId,
        uint256 amount,
        uint256 totalDailySpent,
        uint256 timestamp
    );

    event DailyLimitExceeded(
        uint256 indexed walletId,
        uint256 attemptedAmount,
        uint256 availableLimit,
        uint256 timestamp
    );

    // ============================================================================
    // MODIFIERS
    // ============================================================================

    /**
     * @dev Vérifie que l'utilisateur est enregistré dans UserManager
     */
    modifier onlyRegisteredUser() {
        require(userManager.isRegistered(msg.sender), "MultiWallet: User not registered");
        _;
    }

    /**
     * @dev Vérifie que le wallet appartient à l'utilisateur
     */
    modifier onlyWalletOwner(uint256 _walletId) {
        require(wallets[_walletId].owner == msg.sender, "MultiWallet: Not wallet owner");
        _;
    }

    /**
     * @dev Vérifie que le wallet existe et est actif
     */
    modifier walletExists(uint256 _walletId) {
        require(wallets[_walletId].walletId != 0, "MultiWallet: Wallet does not exist");
        require(wallets[_walletId].status == WalletStatus.ACTIVE, "MultiWallet: Wallet not active");
        _;
    }

    /**
     * @dev Vérifie que la devise est valide
     */
    modifier validCurrency(string memory _currency) {
        require(bytes(_currency).length >= 3 && bytes(_currency).length <= 10, "MultiWallet: Invalid currency");
        _;
    }

    // ============================================================================
    // CONSTRUCTOR
    // ============================================================================

    constructor(address _userManagerAddress) Ownable(msg.sender) ReentrancyGuard() Pausable() {
        require(_userManagerAddress != address(0), "MultiWallet: Invalid UserManager address");
        userManager = IUserManager(_userManagerAddress);
    }

    /**
     * @dev Définir l'adresse du contrat de transfert autorisé
     * @param _transferContract Adresse du contrat de transfert
     */
    function setTransferContract(address _transferContract) external onlyOwner {
        require(_transferContract != address(0), "MultiWallet: Invalid contract address");
        transferContract = _transferContract;
    }

    // ============================================================================
    // WALLET CREATION & MANAGEMENT
    // ============================================================================

    /**
     * @dev Créer un nouveau wallet
     * @param _label Nom du wallet
     * @param _walletType Type de wallet
     * @param _currency Devise principale
     * @param _dailySpentLimit Limite de dépenses quotidiennes
     * @param _metadata Métadonnées (JSON)
     */
    function createWallet(
        string memory _label,
        WalletType _walletType,
        string memory _currency,
        uint256 _dailySpentLimit,
        string memory _metadata
    ) external onlyRegisteredUser whenNotPaused validCurrency(_currency) returns (uint256) {
        require(bytes(_label).length > 0, "MultiWallet: Label cannot be empty");
        require(bytes(_label).length <= 50, "MultiWallet: Label too long");
        require(!userUsedLabels[msg.sender][_label], "MultiWallet: Label already used");
        
        // Vérifier les limites utilisateur
        IUserManager.UserLimits memory limits = userManager.getUserLimits(msg.sender);
        require(userWallets[msg.sender].length < limits.maxWallets, "MultiWallet: Max wallets reached");
        
        // Vérifier les permissions pour wallet business
        if (_walletType == WalletType.BUSINESS) {
            require(limits.canCreateBusinessWallet, "MultiWallet: Cannot create business wallet");
        }

        // Incrémenter le compteur d'ID
        _walletIdCounter++;
        uint256 newWalletId = _walletIdCounter;

        // Créer le wallet
        wallets[newWalletId] = Wallet({
            walletId: newWalletId,
            owner: msg.sender,
            label: _label,
            walletType: _walletType,
            currency: _currency,
            balance: 0,
            dailySpentLimit: _dailySpentLimit,
            dailySpent: 0,
            lastSpendDate: 0,
            status: WalletStatus.ACTIVE,
            createdAt: block.timestamp,
            lastActivity: block.timestamp,
            metadata: _metadata
        });

        // Mettre à jour les mappings
        userWallets[msg.sender].push(newWalletId);
        isUserWallet[msg.sender][newWalletId] = true;
        userWalletTypeCount[msg.sender][_walletType]++;
        userUsedLabels[msg.sender][_label] = true;

        // Ajouter la devise principale
        walletCurrencies[newWalletId].push(_currency);
        currencyBalances[newWalletId][_currency] = CurrencyBalance({
            balance: 0,
            lastUpdated: block.timestamp
        });

        // Définir comme wallet actif si c'est le premier
        if (userWallets[msg.sender].length == 1) {
            activeWallet[msg.sender] = newWalletId;
        }

        emit WalletCreated(msg.sender, newWalletId, _label, _walletType, _currency, block.timestamp);
        
        return newWalletId;
    }

    /**
     * @dev Mettre à jour les informations d'un wallet
     * @param _walletId ID du wallet
     * @param _newLabel Nouveau nom
     * @param _newDailyLimit Nouvelle limite quotidienne
     * @param _newMetadata Nouvelles métadonnées
     */
    function updateWallet(
        uint256 _walletId,
        string memory _newLabel,
        uint256 _newDailyLimit,
        string memory _newMetadata
    ) external onlyWalletOwner(_walletId) walletExists(_walletId) {
        Wallet storage wallet = wallets[_walletId];
        
        require(bytes(_newLabel).length > 0, "MultiWallet: Label cannot be empty");
        require(bytes(_newLabel).length <= 50, "MultiWallet: Label too long");
        
        // Vérifier que le nouveau label n'est pas déjà utilisé (sauf si c'est le même)
        if (keccak256(bytes(_newLabel)) != keccak256(bytes(wallet.label))) {
            require(!userUsedLabels[msg.sender][_newLabel], "MultiWallet: Label already used");
            userUsedLabels[msg.sender][wallet.label] = false; // Libérer l'ancien label
            userUsedLabels[msg.sender][_newLabel] = true;     // Réserver le nouveau
        }

        wallet.label = _newLabel;
        wallet.dailySpentLimit = _newDailyLimit;
        wallet.metadata = _newMetadata;
        wallet.lastActivity = block.timestamp;

        emit WalletUpdated(_walletId, _newLabel, _newDailyLimit, block.timestamp);
    }

    /**
     * @dev Changer le statut d'un wallet
     * @param _walletId ID du wallet
     * @param _newStatus Nouveau statut
     */
    function changeWalletStatus(
        uint256 _walletId,
        WalletStatus _newStatus
    ) external onlyWalletOwner(_walletId) {
        require(wallets[_walletId].walletId != 0, "MultiWallet: Wallet does not exist");
        
        WalletStatus oldStatus = wallets[_walletId].status;
        require(oldStatus != _newStatus, "MultiWallet: Same status");
        
        wallets[_walletId].status = _newStatus;
        wallets[_walletId].lastActivity = block.timestamp;

        // Si on ferme le wallet actif, changer pour un autre
        if (_newStatus == WalletStatus.CLOSED && activeWallet[msg.sender] == _walletId) {
            _setNextActiveWallet(msg.sender);
        }

        emit WalletStatusChanged(_walletId, oldStatus, _newStatus, block.timestamp);
    }

    /**
     * @dev Définir le wallet actif d'un utilisateur
     * @param _walletId ID du wallet à activer
     */
    function setActiveWallet(uint256 _walletId) external onlyWalletOwner(_walletId) walletExists(_walletId) {
        uint256 oldActiveWallet = activeWallet[msg.sender];
        activeWallet[msg.sender] = _walletId;
        wallets[_walletId].lastActivity = block.timestamp;

        emit ActiveWalletChanged(msg.sender, oldActiveWallet, _walletId, block.timestamp);
    }

    // ============================================================================
    // CURRENCY MANAGEMENT
    // ============================================================================

    /**
     * @dev Ajouter une nouvelle devise à un wallet
     * @param _walletId ID du wallet
     * @param _currency Code de la devise
     */
    function addCurrency(
        uint256 _walletId,
        string memory _currency
    ) external onlyWalletOwner(_walletId) walletExists(_walletId) validCurrency(_currency) {
        require(currencyBalances[_walletId][_currency].lastUpdated == 0, "MultiWallet: Currency already exists");
        
        walletCurrencies[_walletId].push(_currency);
        currencyBalances[_walletId][_currency] = CurrencyBalance({
            balance: 0,
            lastUpdated: block.timestamp
        });

        wallets[_walletId].lastActivity = block.timestamp;

        emit CurrencyAdded(_walletId, _currency, block.timestamp);
    }

    /**
     * @dev Supprimer une devise d'un wallet (balance doit être 0)
     * @param _walletId ID du wallet
     * @param _currency Code de la devise
     */
    function removeCurrency(
        uint256 _walletId,
        string memory _currency
    ) external onlyWalletOwner(_walletId) walletExists(_walletId) {
        require(currencyBalances[_walletId][_currency].lastUpdated != 0, "MultiWallet: Currency not found");
        require(currencyBalances[_walletId][_currency].balance == 0, "MultiWallet: Currency balance not zero");
        require(keccak256(bytes(_currency)) != keccak256(bytes(wallets[_walletId].currency)), 
                "MultiWallet: Cannot remove main currency");

        // Supprimer de la liste des devises
        string[] storage currencies = walletCurrencies[_walletId];
        for (uint256 i = 0; i < currencies.length; i++) {
            if (keccak256(bytes(currencies[i])) == keccak256(bytes(_currency))) {
                currencies[i] = currencies[currencies.length - 1];
                currencies.pop();
                break;
            }
        }

        // Supprimer la balance
        delete currencyBalances[_walletId][_currency];

        wallets[_walletId].lastActivity = block.timestamp;

        emit CurrencyRemoved(_walletId, _currency, block.timestamp);
    }

    // ============================================================================
    // BALANCE MANAGEMENT
    // ============================================================================

    /**
     * @dev Mettre à jour la balance d'un wallet (fonction interne pour les contrats autorisés)
     * @param _walletId ID du wallet
     * @param _currency Devise
     * @param _amount Nouveau montant
     */
    function updateBalance(
        uint256 _walletId,
        string memory _currency,
        uint256 _amount
    ) external nonReentrant {
        // Cette fonction sera appelée par le contrat Transfer
        require(msg.sender == transferContract, "MultiWallet: Not authorized");
        
        require(wallets[_walletId].walletId != 0, "MultiWallet: Wallet does not exist");
        require(currencyBalances[_walletId][_currency].lastUpdated != 0, "MultiWallet: Currency not supported");

        uint256 oldBalance = currencyBalances[_walletId][_currency].balance;
        currencyBalances[_walletId][_currency].balance = _amount;
        currencyBalances[_walletId][_currency].lastUpdated = block.timestamp;

        // Mettre à jour la balance principale si c'est la devise principale
        if (keccak256(bytes(_currency)) == keccak256(bytes(wallets[_walletId].currency))) {
            wallets[_walletId].balance = _amount;
        }

        wallets[_walletId].lastActivity = block.timestamp;

        emit BalanceUpdated(_walletId, _currency, oldBalance, _amount, block.timestamp);
    }

    /**
     * @dev Incrémenter la balance d'un wallet
     * @param _walletId ID du wallet
     * @param _currency Devise
     * @param _amount Montant à ajouter
     */
    function addToBalance(
        uint256 _walletId,
        string memory _currency,
        uint256 _amount
    ) external nonReentrant {
        require(wallets[_walletId].walletId != 0, "MultiWallet: Wallet does not exist");
        require(_amount > 0, "MultiWallet: Amount must be positive");
        
        CurrencyBalance storage currBalance = currencyBalances[_walletId][_currency];
        require(currBalance.lastUpdated != 0, "MultiWallet: Currency not supported");

        uint256 oldBalance = currBalance.balance;
        uint256 newBalance = oldBalance + _amount;
        
        currBalance.balance = newBalance;
        currBalance.lastUpdated = block.timestamp;

        // Mettre à jour la balance principale si c'est la devise principale
        if (keccak256(bytes(_currency)) == keccak256(bytes(wallets[_walletId].currency))) {
            wallets[_walletId].balance = newBalance;
        }

        wallets[_walletId].lastActivity = block.timestamp;

        emit BalanceUpdated(_walletId, _currency, oldBalance, newBalance, block.timestamp);
    }

    /**
     * @dev Décrémenter la balance d'un wallet
     * @param _walletId ID du wallet
     * @param _currency Devise
     * @param _amount Montant à soustraire
     */
    function subtractFromBalance(
        uint256 _walletId,
        string memory _currency,
        uint256 _amount
    ) external nonReentrant returns (bool) {
        require(wallets[_walletId].walletId != 0, "MultiWallet: Wallet does not exist");
        require(_amount > 0, "MultiWallet: Amount must be positive");
        
        CurrencyBalance storage currBalance = currencyBalances[_walletId][_currency];
        require(currBalance.lastUpdated != 0, "MultiWallet: Currency not supported");
        require(currBalance.balance >= _amount, "MultiWallet: Insufficient balance");

        // Vérifier les limites quotidiennes
        if (!_checkDailySpendingLimit(_walletId, _amount)) {
            emit DailyLimitExceeded(_walletId, _amount, _getRemainingDailyLimit(_walletId), block.timestamp);
            return false;
        }

        uint256 oldBalance = currBalance.balance;
        uint256 newBalance = oldBalance - _amount;

        currBalance.balance = newBalance;
        currBalance.lastUpdated = block.timestamp;

        // Mettre à jour la balance principale si c'est la devise principale
        if (keccak256(bytes(_currency)) == keccak256(bytes(wallets[_walletId].currency))) {
            wallets[_walletId].balance = newBalance;
        }

        // Enregistrer la dépense quotidienne
        _recordDailySpending(_walletId, _amount);

        wallets[_walletId].lastActivity = block.timestamp;

        emit BalanceUpdated(_walletId, _currency, oldBalance, newBalance, block.timestamp);
        
        return true;
    }

    // ============================================================================
    // DAILY SPENDING LIMITS
    // ============================================================================

    /**
     * @dev Vérifier si une dépense respecte la limite quotidienne
     * @param _walletId ID du wallet
     * @param _amount Montant à dépenser
     */
    function _checkDailySpendingLimit(uint256 _walletId, uint256 _amount) private view returns (bool) {
        Wallet memory wallet = wallets[_walletId];
        
        if (wallet.dailySpentLimit == 0) return true; // Pas de limite
        
        uint256 today = block.timestamp / 1 days;
        uint256 lastSpendDay = wallet.lastSpendDate / 1 days;
        
        uint256 todaySpent = (today == lastSpendDay) ? wallet.dailySpent : 0;

        return (todaySpent + _amount <= wallet.dailySpentLimit);
    }

    /**
     * @dev Enregistrer une dépense quotidienne
     * @param _walletId ID du wallet
     * @param _amount Montant dépensé
     */
    function _recordDailySpending(uint256 _walletId, uint256 _amount) private {
        Wallet storage wallet = wallets[_walletId];
        
        uint256 today = block.timestamp / 1 days;
        uint256 lastSpendDay = wallet.lastSpendDate / 1 days;
        
        if (today != lastSpendDay) {
            wallet.dailySpent = _amount;
            wallet.lastSpendDate = block.timestamp;
        } else {
            wallet.dailySpent = wallet.dailySpent + _amount;
        }

        emit DailySpendingUpdated(_walletId, _amount, wallet.dailySpent, block.timestamp);
    }

    /**
     * @dev Obtenir la limite quotidienne restante pour un wallet
     * @param _walletId ID du wallet
     */
    function _getRemainingDailyLimit(uint256 _walletId) private view returns (uint256) {
        Wallet memory wallet = wallets[_walletId];
        
        if (wallet.dailySpentLimit == 0) return type(uint256).max; // Pas de limite
        
        uint256 today = block.timestamp / 1 days;
        uint256 lastSpendDay = wallet.lastSpendDate / 1 days;
        
        uint256 todaySpent = (today == lastSpendDay) ? wallet.dailySpent : 0;

        return wallet.dailySpentLimit > todaySpent ? wallet.dailySpentLimit - todaySpent : 0;
    }

    // ============================================================================
    // VIEW FUNCTIONS
    // ============================================================================

    /**
     * @dev Obtenir les informations complètes d'un wallet
     * @param _walletId ID du wallet
     */
    function getWalletInfo(uint256 _walletId) external view returns (Wallet memory) {
        require(wallets[_walletId].walletId != 0, "MultiWallet: Wallet does not exist");
        return wallets[_walletId];
    }

    /**
     * @dev Obtenir tous les wallets d'un utilisateur
     * @param _user Adresse de l'utilisateur
     */
    function getUserWallets(address _user) external view returns (uint256[] memory) {
        return userWallets[_user];
    }

    /**
     * @dev Obtenir les détails de tous les wallets d'un utilisateur
     * @param _user Adresse de l'utilisateur
     */
    function getUserWalletsDetails(address _user) external view returns (Wallet[] memory) {
        uint256[] memory walletIds = userWallets[_user];
        Wallet[] memory walletsDetails = new Wallet[](walletIds.length);
        
        for (uint256 i = 0; i < walletIds.length; i++) {
            walletsDetails[i] = wallets[walletIds[i]];
        }
        
        return walletsDetails;
    }

    /**
     * @dev Obtenir la balance d'un wallet dans une devise
     * @param _walletId ID du wallet
     * @param _currency Devise
     */
    function getBalance(uint256 _walletId, string memory _currency) external view returns (uint256) {
        return currencyBalances[_walletId][_currency].balance;
    }

    /**
     * @dev Obtenir toutes les devises d'un wallet
     * @param _walletId ID du wallet
     */
    function getWalletCurrencies(uint256 _walletId) external view returns (string[] memory) {
        return walletCurrencies[_walletId];
    }

    /**
     * @dev Obtenir les balances de toutes les devises d'un wallet
     * @param _walletId ID du wallet
     */
    function getAllBalances(uint256 _walletId) external view returns (string[] memory currencies, uint256[] memory balances) {
        string[] memory walletCurr = walletCurrencies[_walletId];
        currencies = new string[](walletCurr.length);
        balances = new uint256[](walletCurr.length);
        
        for (uint256 i = 0; i < walletCurr.length; i++) {
            currencies[i] = walletCurr[i];
            balances[i] = currencyBalances[_walletId][walletCurr[i]].balance;
        }
    }

    /**
     * @dev Obtenir la limite quotidienne restante
     * @param _walletId ID du wallet
     */
    function getRemainingDailyLimit(uint256 _walletId) external view returns (uint256) {
        return _getRemainingDailyLimit(_walletId);
    }

    /**
     * @dev Obtenir le nombre total de wallets
     */
    function getTotalWallets() external view returns (uint256) {
        return _walletIdCounter;
    }

    /**
     * @dev Vérifier si un utilisateur peut créer un nouveau wallet
     * @param _user Adresse de l'utilisateur
     * @param _walletType Type de wallet souhaité
     */
    function canCreateWallet(address _user, WalletType _walletType) external view returns (bool) {
        if (!userManager.isRegistered(_user)) return false;
        
        IUserManager.UserLimits memory limits = userManager.getUserLimits(_user);
        
        // Vérifier le nombre maximum de wallets
        if (userWallets[_user].length >= limits.maxWallets) return false;
        
        // Vérifier les permissions pour wallet business
        if (_walletType == WalletType.BUSINESS && !limits.canCreateBusinessWallet) return false;
        
        return true;
    }

    // ============================================================================
    // ADMIN FUNCTIONS
    // ============================================================================

    /**
     * @dev Mettre à jour l'adresse du contrat UserManager
     * @param _newUserManager Nouvelle adresse
     */
    function updateUserManager(address _newUserManager) external onlyOwner {
        require(_newUserManager != address(0), "MultiWallet: Invalid address");
        userManager = IUserManager(_newUserManager);
    }

    /**
     * @dev Pause le contrat
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @dev Reprendre le contrat
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    // ============================================================================
    // PRIVATE HELPER FUNCTIONS
    // ============================================================================

    /**
     * @dev Définir le prochain wallet actif quand le current est fermé
     * @param _user Utilisateur
     */
    function _setNextActiveWallet(address _user) private {
        uint256[] memory userWalletIds = userWallets[_user];
        
        for (uint256 i = 0; i < userWalletIds.length; i++) {
            if (wallets[userWalletIds[i]].status == WalletStatus.ACTIVE) {
                activeWallet[_user] = userWalletIds[i];
                return;
            }
        }
        
        // Aucun wallet actif trouvé
        activeWallet[_user] = 0;
    }
}
