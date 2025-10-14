// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title UserManager
 * @dev Contrat de gestion des utilisateurs pour MC Transfer
 * @author MC Transfer Team
 * @notice Ce contrat gère les utilisateurs, leur authentification, KYC, et profils.
 * Ce contrat gère :
 * - Enregistrement et authentification des utilisateurs
 * - Système KYC simplifié
 * - Profils utilisateurs avec métadonnées
 * - Système de permissions et rôles
 */
contract UserManager is Ownable, ReentrancyGuard, Pausable {
    uint256 private _userIds;
    uint256 private _userIdCounter;

    // ============================================================================
    // STATE VARIABLES
    // ============================================================================

    // Compteur pour les IDs d'utilisateurs

    // Statuts KYC disponibles
    enum KYCStatus {
        NONE,
        PENDING,
        VERIFIED,
        REJECTED,
        SUSPENDED
    }

    // Niveaux d'utilisateurs
    enum UserLevel {
        BASIC,
        VERIFIED,
        PREMIUM,
        BUSINESS
    }

    // Structure représentant un utilisateur
    struct User {
        uint256 userId;
        string email;
        string country;
        string phoneHash;
        KYCStatus kycStatus;
        UserLevel userLevel;
        bool isActive;
        uint256 registrationDate;
        uint256 lastLoginDate;
        uint256 failedLoginAttempts;
        string metadata;
    }

    // Structure pour les limites par niveau d'utilisateur
    struct UserLimits {
        uint256 dailyTransferLimit;
        uint256 monthlyTransferLimit;
        uint256 maxWallets;
        bool canCreateBusinessWallet;
    }

    // ============================================================================
    // MAPPINGS
    // ============================================================================

    // Mapping principal : adresse -> informations utilisateur
    mapping(address => User) public users;

    // Mapping pour vérifier si une adresse est enregistrée
    mapping(address => bool) public isRegistered;

    // Mapping pour les limites par niveau
    mapping(UserLevel => UserLimits) public levelLimits;

    // Mapping pour les utilisateurs autorisés à effectuer du KYC
    mapping(address => bool) public kycVerifiers;

    // Mapping pour suivre les transferts quotidiens/mensuels
    mapping(address => mapping(uint256 => uint256)) public dailyTransfers;
    mapping(address => mapping(uint256 => uint256)) public monthlyTransfers;

    // Mapping pour les emails (pour éviter les doublons)
    mapping(string => bool) public emailExists;

    // Mapping pour les numéros de téléphone (pour éviter les doublons)
    mapping(string => bool) public phoneExists;

    // Liste des adresses d'utilisateurs (pour l'énumération)
    address[] public userAddresses;

    // Adresse du contrat de transfert autorisé à enregistrer les transferts
    address public transferContract;

    // adresses autorisées à créer des users pour d'autres
    mapping(address => bool) public accountCreators;

    // ============================================================================
    // EVENTS
    // ============================================================================

    // Événements d'enregistrement et gestion utilisateur
    event UserRegistered(
        address indexed userAddress,
        uint256 indexed userId,
        string email,
        string country,
        uint256 timestamp
    );

    event UserUpdated(
        address indexed userAddress,
        string email,
        string country,
        uint256 timestamp
    );

    event UserDeactivated(address indexed userAddress, uint256 timestamp);
    event UserReactivated(address indexed userAddress, uint256 timestamp);

    event AccountCreatorAdded(address indexed creator, uint256 timestamp);
    event AccountCreatorRemoved(address indexed creator, uint256 timestamp);

    // Événements KYC
    event KYCStatusUpdated(
        address indexed userAddress,
        KYCStatus oldStatus,
        KYCStatus newStatus,
        address indexed verifier,
        uint256 timestamp
    );

    event KYCVerifierAdded(address indexed verifier, uint256 timestamp);
    event KYCVerifierRemoved(address indexed verifier, uint256 timestamp);

    // Événements de niveau utilisateur
    event UserLevelUpdated(
        address indexed userAddress,
        UserLevel oldLevel,
        UserLevel newLevel,
        uint256 timestamp
    );

    // Événements de sécurité
    event LoginAttempt(
        address indexed userAddress,
        bool success,
        uint256 timestamp
    );
    event AccountLocked(address indexed userAddress, uint256 timestamp);
    event AccountUnlocked(address indexed userAddress, uint256 timestamp);

    // ============================================================================
    // MODIFIERS
    // ============================================================================

    /**
     * @dev Vérifie que l'utilisateur est enregistré
     */
    modifier onlyRegisteredUser() {
        require(isRegistered[msg.sender], "UserManager: User not registered");
        _;
    }

    /**
     * @dev Vérifie que l'utilisateur est actif
     */
    modifier onlyActiveUser() {
        require(isRegistered[msg.sender], "UserManager: User not registered");
        require(
            users[msg.sender].isActive,
            "UserManager: User account deactivated"
        );
        _;
    }

    /**
     * @dev Vérifie que l'appelant est un vérificateur KYC autorisé
     */
    modifier onlyKYCVerifier() {
        require(
            kycVerifiers[msg.sender] || msg.sender == owner(),
            "UserManager: Not authorized KYC verifier"
        );
        _;
    }

    /**
     * @dev Vérifie que l'utilisateur n'est pas verrouillé
     */
    modifier notLocked(address userAddress) {
        require(
            users[userAddress].failedLoginAttempts < 5,
            "UserManager: Account locked"
        );
        _;
    }

    /**
     * seul le compte admin pour créer les comptes
     */
    modifier onlyAccountCreator() {
        require(
            accountCreators[msg.sender] || msg.sender == owner(),
            "UserManager: Not authorized account creator"
        );
        _;
    }

    // ============================================================================
    // CONSTRUCTOR
    // ============================================================================

    constructor() Ownable(msg.sender) ReentrancyGuard() Pausable() {
        // Initialiser les limites par défaut pour chaque niveau d'utilisateur
        _initializeLevelLimits();

        // Le déployeur devient automatiquement un vérificateur KYC
        kycVerifiers[msg.sender] = true;
        emit KYCVerifierAdded(msg.sender, block.timestamp);
    }

    // ============================================================================
    // USER REGISTRATION & MANAGEMENT
    // ============================================================================

    /**
     * @dev Permet à l'owner d'ajouter/retirer des account creators (relayers/admins)
     */
    function setAccountCreator(address _creator, bool _enabled) external onlyOwner {
        require(_creator != address(0), "UserManager: Invalid creator");
        accountCreators[_creator] = _enabled;
        if (_enabled) {
            emit AccountCreatorAdded(_creator, block.timestamp);
        } else {
            emit AccountCreatorRemoved(_creator, block.timestamp);
        }
    }

    function isAccountCreator(address _addr) external view returns (bool) {
        return accountCreators[_addr] || _addr == owner();
    }

    /**
 * @dev Internal user creation helper used by registerUser and createUserFor
 */
    function _createUser(
        address _userAddress,
        string memory _email,
        string memory _country,
        string memory _phoneHash,
        string memory _metadata
    ) internal {
        require(_userAddress != address(0), "UserManager: Invalid user address");
        require(!isRegistered[_userAddress], "UserManager: User already registered");
        require(bytes(_email).length > 0, "UserManager: Email cannot be empty");
        require(bytes(_country).length == 2, "UserManager: Invalid country code");
        require(!emailExists[_email], "UserManager: Email already registered");
        require(!phoneExists[_phoneHash], "UserManager: Phone already registered");

        // Incrémenter le compteur d'ID
        _userIdCounter++;
        uint256 newUserId = _userIdCounter;

        users[_userAddress] = User({
            userId: newUserId,
            email: _email,
            country: _country,
            phoneHash: _phoneHash,
            kycStatus: KYCStatus.NONE,
            userLevel: UserLevel.BASIC,
            isActive: true,
            registrationDate: block.timestamp,
            lastLoginDate: block.timestamp,
            failedLoginAttempts: 0,
            metadata: _metadata
        });

        // Marquer comme enregistré
        isRegistered[_userAddress] = true;
        emailExists[_email] = true;
        phoneExists[_phoneHash] = true;
        userAddresses.push(_userAddress);

        emit UserRegistered(_userAddress, newUserId, _email, _country, block.timestamp);
    }

    /**
     * @dev Enregistrer un nouvel utilisateur
     * @param _email Hash de l'email de l'utilisateur
     * @param _country Code pays de l'utilisateur
     * @param _phoneHash Hash du numéro de téléphone
     * @param _metadata Métadonnées supplémentaires (JSON)
     */
    function registerUser(
        string memory _email,
        string memory _country,
        string memory _phoneHash,
        string memory _metadata
    ) external whenNotPaused {
        _createUser(msg.sender, _email, _country, _phoneHash, _metadata);
//        require(msg.sender != address(0), "UserManager: Invalid user address");
//        require(!isRegistered[msg.sender], "UserManager: User already registered");
//        require(bytes(_email).length > 0, "UserManager: Email cannot be empty");
//        require(bytes(_country).length == 2, "UserManager: Invalid country code");
//        require(!emailExists[_email], "UserManager: Email already registered");
//        require(!phoneExists[_phoneHash], "UserManager: Phone already registered");

        // Incrémenter le compteur d'ID
//        _userIdCounter++;
//        uint256 newUserId = _userIdCounter;
//
//        // Créer le nouvel utilisateur
//        users[_userAddress] = User({
//            userId: newUserId,
//            email: _email,
//            country: _country,
//            phoneHash: _phoneHash,
//            kycStatus: KYCStatus.NONE,
//            userLevel: UserLevel.BASIC,
//            isActive: true,
//            registrationDate: block.timestamp,
//            lastLoginDate: block.timestamp,
//            failedLoginAttempts: 0,
//            metadata: _metadata
//        });
//
//        // Marquer comme enregistré
//        isRegistered[_userAddress] = true;
//        emailExists[_email] = true;
//        phoneExists[_phoneHash] = true;
//        userAddresses.push(_userAddress);
//
//        emit UserRegistered(
//            _userAddress,
//            newUserId,
//            _email,
//            _country,
//            block.timestamp
//        );
    }

    /**
     * @dev Permet aux account creators (owner ou adresses autorisées) de créer un utilisateur pour une adresse donnée.
     *      Utile pour un serveur centralisé ou un relayer qui crée des comptes pour les utilisateurs.
     * @param _userAddress adresse de l'utilisateur à créer
     * @param _email hash/email (selon ton usage)
     * @param _country code pays (2 caractères)
     * @param _phoneHash hash du téléphone
     * @param _metadata métadonnées JSON
     */
    function createUserFor(
        address _userAddress,
        string memory _email,
        string memory _country,
        string memory _phoneHash,
        string memory _metadata
    ) external onlyAccountCreator whenNotPaused {
        // Appel de la logique commune
        _createUser(_userAddress, _email, _country, _phoneHash, _metadata);
    }

    /**
     * @dev Mettre à jour les informations d'un utilisateur
     * @param _email Nouvel email (hash)
     * @param _country Nouveau code pays
     * @param _metadata Nouvelles métadonnées
     */
    function updateUserInfo(
        string memory _email,
        string memory _country,
        string memory _metadata
    ) external onlyActiveUser {
        User storage user = users[msg.sender];

        // Vérifier si le nouvel email est disponible (si différent)
        if (keccak256(bytes(_email)) != keccak256(bytes(user.email))) {
            require(
                !emailExists[_email],
                "UserManager: Email already registered"
            );
            emailExists[user.email] = false;
            emailExists[_email] = true;
        }

        require(
            bytes(_country).length == 2,
            "UserManager: Invalid country code"
        );

        // Mettre à jour les informations
        user.email = _email;
        user.country = _country;
        user.metadata = _metadata;

        emit UserUpdated(msg.sender, _email, _country, block.timestamp);
    }

    /**
     * @dev Désactiver un compte utilisateur
     * @param _userAddress Adresse de l'utilisateur à désactiver
     */
    function deactivateUser(address _userAddress) external onlyOwner {
        require(isRegistered[_userAddress], "UserManager: User not registered");
        require(
            users[_userAddress].isActive,
            "UserManager: User already deactivated"
        );

        users[_userAddress].isActive = false;
        emit UserDeactivated(_userAddress, block.timestamp);
    }

    /**
     * @dev Réactiver un compte utilisateur
     * @param _userAddress Adresse de l'utilisateur à réactiver
     */
    function reactivateUser(address _userAddress) external onlyOwner {
        require(isRegistered[_userAddress], "UserManager: User not registered");
        require(
            !users[_userAddress].isActive,
            "UserManager: User already active"
        );

        users[_userAddress].isActive = true;
        users[_userAddress].failedLoginAttempts = 0; // Reset failed attempts
        emit UserReactivated(_userAddress, block.timestamp);
    }

    // ============================================================================
    // KYC MANAGEMENT
    // ============================================================================

    /**
     * @dev Mettre à jour le statut KYC d'un utilisateur
     * @param _userAddress Adresse de l'utilisateur
     * @param _newStatus Nouveau statut KYC
     */
    function updateKYCStatus(
        address _userAddress,
        KYCStatus _newStatus
    ) external onlyKYCVerifier {
        require(isRegistered[_userAddress], "UserManager: User not registered");

        KYCStatus oldStatus = users[_userAddress].kycStatus;
        users[_userAddress].kycStatus = _newStatus;

        // Mettre à jour le niveau utilisateur selon le statut KYC
        if (
            _newStatus == KYCStatus.VERIFIED &&
            users[_userAddress].userLevel == UserLevel.BASIC
        ) {
            users[_userAddress].userLevel = UserLevel.VERIFIED;
            emit UserLevelUpdated(
                _userAddress,
                UserLevel.BASIC,
                UserLevel.VERIFIED,
                block.timestamp
            );
        }

        emit KYCStatusUpdated(
            _userAddress,
            oldStatus,
            _newStatus,
            msg.sender,
            block.timestamp
        );
    }

    /**
     * @dev Ajouter un vérificateur KYC autorisé
     * @param _verifier Adresse du nouveau vérificateur
     */
    function addKYCVerifier(address _verifier) external onlyOwner {
        require(
            _verifier != address(0),
            "UserManager: Invalid verifier address"
        );
        require(!kycVerifiers[_verifier], "UserManager: Already a verifier");

        kycVerifiers[_verifier] = true;
        emit KYCVerifierAdded(_verifier, block.timestamp);
    }

    /**
     * @dev Retirer un vérificateur KYC
     * @param _verifier Adresse du vérificateur à retirer
     */
    function removeKYCVerifier(address _verifier) external onlyOwner {
        require(kycVerifiers[_verifier], "UserManager: Not a verifier");
        require(_verifier != owner(), "UserManager: Cannot remove owner");

        kycVerifiers[_verifier] = false;
        emit KYCVerifierRemoved(_verifier, block.timestamp);
    }

    // ============================================================================
    // USER LEVEL MANAGEMENT
    // ============================================================================

    /**
     * @dev Changer le niveau d'un utilisateur
     * @param _userAddress Adresse de l'utilisateur
     * @param _newLevel Nouveau niveau
     */
    function updateUserLevel(
        address _userAddress,
        UserLevel _newLevel
    ) external onlyOwner {
        require(isRegistered[_userAddress], "UserManager: User not registered");

        UserLevel oldLevel = users[_userAddress].userLevel;
        users[_userAddress].userLevel = _newLevel;

        emit UserLevelUpdated(
            _userAddress,
            oldLevel,
            _newLevel,
            block.timestamp
        );
    }

    /**
     * @dev Mettre à jour les limites pour un niveau d'utilisateur
     * @param _level Niveau d'utilisateur
     * @param _dailyLimit Nouvelle limite quotidienne
     * @param _monthlyLimit Nouvelle limite mensuelle
     * @param _maxWallets Nombre maximum de wallets
     * @param _canCreateBusinessWallet Peut créer des wallets business
     */
    function updateLevelLimits(
        UserLevel _level,
        uint256 _dailyLimit,
        uint256 _monthlyLimit,
        uint256 _maxWallets,
        bool _canCreateBusinessWallet
    ) external onlyOwner {
        levelLimits[_level] = UserLimits({
            dailyTransferLimit: _dailyLimit,
            monthlyTransferLimit: _monthlyLimit,
            maxWallets: _maxWallets,
            canCreateBusinessWallet: _canCreateBusinessWallet
        });
    }

    // ============================================================================
    // AUTHENTICATION & SECURITY
    // ============================================================================

    /**
     * @dev Enregistrer une tentative de connexion
     * @param _success Succès de la connexion
     */
    function recordLoginAttempt(bool _success) external onlyRegisteredUser {
        User storage user = users[msg.sender];

        if (_success) {
            user.lastLoginDate = block.timestamp;
            user.failedLoginAttempts = 0;
        } else {
            user.failedLoginAttempts++;

            // Verrouiller le compte après 5 tentatives échouées
            if (user.failedLoginAttempts >= 5) {
                emit AccountLocked(msg.sender, block.timestamp);
            }
        }

        emit LoginAttempt(msg.sender, _success, block.timestamp);
    }

    /**
     * @dev Débloquer un compte utilisateur
     * @param _userAddress Adresse de l'utilisateur à débloquer
     */
    function unlockAccount(address _userAddress) external onlyOwner {
        require(isRegistered[_userAddress], "UserManager: User not registered");

        users[_userAddress].failedLoginAttempts = 0;
        emit AccountUnlocked(_userAddress, block.timestamp);
    }

    // ============================================================================
    // TRANSFER LIMITS TRACKING
    // ============================================================================

    /**
     * @dev Enregistrer un transfert pour le suivi des limites
     * @param _userAddress Adresse de l'utilisateur
     * @param _amount Montant du transfert
     */
    function recordTransfer(address _userAddress, uint256 _amount) external {
        // Cette fonction sera appelée par le contrat Transfer
        require(
            msg.sender == transferContract,
            "UserManager: Not authorized"
        );

        uint256 today = block.timestamp / 1 days;
        uint256 thisMonth = block.timestamp / 30 days;

        dailyTransfers[_userAddress][today] += _amount;
        monthlyTransfers[_userAddress][thisMonth] += _amount;
    }

    /**
     * @dev Définir l'adresse du contrat de transfert autorisé
     * @param _transferContract Adresse du contrat de transfert
     */
    function setTransferContract(address _transferContract) external onlyOwner {
        require(
            _transferContract != address(0),
            "UserManager: Invalid contract address"
        );
        transferContract = _transferContract;
    }

    /**
     * @dev Vérifier si un utilisateur peut effectuer un transfert
     * @param _userAddress Adresse de l'utilisateur
     * @param _amount Montant du transfert
     * @return bool Peut effectuer le transfert
     */
    function canTransfer(
        address _userAddress,
        uint256 _amount
    ) external view returns (bool) {
        if (!isRegistered[_userAddress] || !users[_userAddress].isActive) {
            return false;
        }

        User memory user = users[_userAddress];
        UserLimits memory limits = levelLimits[user.userLevel];

        uint256 today = block.timestamp / 1 days;
        uint256 thisMonth = block.timestamp / 30 days;

        // Vérifier les limites quotidiennes et mensuelles
        if (
            dailyTransfers[_userAddress][today] + _amount >
            limits.dailyTransferLimit
        ) {
            return false;
        }

        if (
            monthlyTransfers[_userAddress][thisMonth] + _amount >
            limits.monthlyTransferLimit
        ) {
            return false;
        }

        return true;
    }

    // ============================================================================
    // VIEW FUNCTIONS
    // ============================================================================

    /**
     * @dev Obtenir les informations complètes d'un utilisateur
     * @param _userAddress Adresse de l'utilisateur
     * @return User Informations de l'utilisateur
     */
    function getUserInfo(
        address _userAddress
    ) external view returns (User memory) {
        require(isRegistered[_userAddress], "UserManager: User not registered");
        return users[_userAddress];
    }

    /**
     * @dev Obtenir les limites d'un utilisateur
     * @param _userAddress Adresse de l'utilisateur
     * @return UserLimits Limites de l'utilisateur
     */
    function getUserLimits(
        address _userAddress
    ) external view returns (UserLimits memory) {
        require(isRegistered[_userAddress], "UserManager: User not registered");
        return levelLimits[users[_userAddress].userLevel];
    }

    /**
     * @dev Obtenir le nombre total d'utilisateurs enregistrés
     * @return uint256 Nombre d'utilisateurs
     */
    function getTotalUsers() external view returns (uint256) {
        return userAddresses.length;
    }

    /**
     * @dev Obtenir la liste des utilisateurs (pagination)
     * @param _offset Décalage
     * @param _limit Limite
     * @return address[] Liste d'adresses
     */
    function getUsers(
        uint256 _offset,
        uint256 _limit
    ) external view returns (address[] memory) {
        require(
            _offset < userAddresses.length,
            "UserManager: Offset out of bounds"
        );

        uint256 end = _offset + _limit;
        if (end > userAddresses.length) {
            end = userAddresses.length;
        }

        address[] memory result = new address[](end - _offset);
        for (uint256 i = _offset; i < end; i++) {
            result[i - _offset] = userAddresses[i];
        }

        return result;
    }

    // ============================================================================
    // EMERGENCY FUNCTIONS
    // ============================================================================

    /**
     * @dev Pause le contrat (urgence)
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
    // PRIVATE FUNCTIONS
    // ============================================================================

    /**
     * @dev Initialiser les limites par défaut pour chaque niveau
     */
    function _initializeLevelLimits() private {
        // Niveau BASIC
        levelLimits[UserLevel.BASIC] = UserLimits({
            dailyTransferLimit: 500 ether, // 500 EUR/jour
            monthlyTransferLimit: 2000 ether, // 2000 EUR/mois
            maxWallets: 2, // 2 wallets max
            canCreateBusinessWallet: false
        });

        // Niveau VERIFIED
        levelLimits[UserLevel.VERIFIED] = UserLimits({
            dailyTransferLimit: 2000 ether, // 2000 EUR/jour
            monthlyTransferLimit: 10000 ether, // 10000 EUR/mois
            maxWallets: 4, // 4 wallets max
            canCreateBusinessWallet: false
        });

        // Niveau PREMIUM
        levelLimits[UserLevel.PREMIUM] = UserLimits({
            dailyTransferLimit: 10000 ether, // 10000 EUR/jour
            monthlyTransferLimit: 50000 ether, // 50000 EUR/mois
            maxWallets: 8, // 8 wallets max
            canCreateBusinessWallet: true
        });

        // Niveau BUSINESS
        levelLimits[UserLevel.BUSINESS] = UserLimits({
            dailyTransferLimit: 100000 ether, // 100000 EUR/jour
            monthlyTransferLimit: 1000000 ether, // 1M EUR/mois
            maxWallets: 20, // 20 wallets max
            canCreateBusinessWallet: true
        });
    }
}
