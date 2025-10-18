// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

contract UserManager is Ownable, ReentrancyGuard, Pausable {
    uint256 private _userIdCounter;

    // ============================================================================
    // STATE VARIABLES
    // ============================================================================

    // Structure représentant un utilisateur
    struct User {
        uint256 userId;
        string email;
        string country;
        string phoneHash;
        bool isActive;
        uint256 registrationDate;
        uint256 lastLoginDate;
        uint256 failedLoginAttempts;
        string metadata;
    }

    // ============================================================================
    // MAPPINGS
    // ============================================================================

    // Mapping principal : adresse -> informations utilisateur
    mapping(address => User) public users;

    // Mapping pour vérifier si une adresse est enregistrée
    mapping(address => bool) public isRegistered;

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

    // Limites globales de transfert (peuvent être personnalisées par utilisateur si besoin)
    uint256 public defaultDailyLimit = 2000 ether;
    uint256 public defaultMonthlyLimit = 10000 ether;

    // Limites personnalisées par utilisateur (optionnel)
    mapping(address => uint256) public customDailyLimit;
    mapping(address => uint256) public customMonthlyLimit;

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

    // Événements de sécurité
    event LoginAttempt(
        address indexed userAddress,
        bool success,
        uint256 timestamp
    );
    event AccountLocked(address indexed userAddress, uint256 timestamp);
    event AccountUnlocked(address indexed userAddress, uint256 timestamp);

    // Événements de limites
    event DefaultLimitsUpdated(
        uint256 dailyLimit,
        uint256 monthlyLimit,
        uint256 timestamp
    );

    event CustomLimitsUpdated(
        address indexed userAddress,
        uint256 dailyLimit,
        uint256 monthlyLimit,
        uint256 timestamp
    );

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
        // Aucune initialisation spécifique nécessaire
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


    function registerUser(
        string memory _email,
        string memory _country,
        string memory _phoneHash,
        string memory _metadata
    ) external whenNotPaused {
        _createUser(msg.sender, _email, _country, _phoneHash, _metadata);
    }

    function createUserFor(
        address _userAddress,
        string memory _email,
        string memory _country,
        string memory _phoneHash,
        string memory _metadata
    ) external onlyAccountCreator whenNotPaused {
        _createUser(_userAddress, _email, _country, _phoneHash, _metadata);
    }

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

        user.email = _email;
        user.country = _country;
        user.metadata = _metadata;

        emit UserUpdated(msg.sender, _email, _country, block.timestamp);
    }


    function deactivateUser(address _userAddress) external onlyOwner {
        require(isRegistered[_userAddress], "UserManager: User not registered");
        require(
            users[_userAddress].isActive,
            "UserManager: User already deactivated"
        );

        users[_userAddress].isActive = false;
        emit UserDeactivated(_userAddress, block.timestamp);
    }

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
    // TRANSFER LIMITS MANAGEMENT
    // ============================================================================

    function setDefaultLimits(uint256 _dailyLimit, uint256 _monthlyLimit) external onlyOwner {
        require(_dailyLimit > 0, "UserManager: Daily limit must be positive");
        require(_monthlyLimit > 0, "UserManager: Monthly limit must be positive");
        require(_monthlyLimit >= _dailyLimit, "UserManager: Monthly limit must be >= daily limit");

        defaultDailyLimit = _dailyLimit;
        defaultMonthlyLimit = _monthlyLimit;

        emit DefaultLimitsUpdated(_dailyLimit, _monthlyLimit, block.timestamp);
    }

    function setCustomLimits(
        address _userAddress,
        uint256 _dailyLimit,
        uint256 _monthlyLimit
    ) external onlyOwner {
        require(isRegistered[_userAddress], "UserManager: User not registered");

        if (_dailyLimit > 0 || _monthlyLimit > 0) {
            require(_monthlyLimit >= _dailyLimit, "UserManager: Monthly limit must be >= daily limit");
        }

        customDailyLimit[_userAddress] = _dailyLimit;
        customMonthlyLimit[_userAddress] = _monthlyLimit;

        emit CustomLimitsUpdated(_userAddress, _dailyLimit, _monthlyLimit, block.timestamp);
    }

    function getUserDailyLimit(address _userAddress) public view returns (uint256) {
        uint256 customLimit = customDailyLimit[_userAddress];
        return customLimit > 0 ? customLimit : defaultDailyLimit;
    }

    function getUserMonthlyLimit(address _userAddress) public view returns (uint256) {
        uint256 customLimit = customMonthlyLimit[_userAddress];
        return customLimit > 0 ? customLimit : defaultMonthlyLimit;
    }

    // ============================================================================
    // AUTHENTICATION & SECURITY
    // ============================================================================

    function recordLoginAttempt(bool _success) external onlyRegisteredUser {
        User storage user = users[msg.sender];

        if (_success) {
            user.lastLoginDate = block.timestamp;
            user.failedLoginAttempts = 0;
        } else {
            user.failedLoginAttempts++;

            if (user.failedLoginAttempts >= 5) {
                emit AccountLocked(msg.sender, block.timestamp);
            }
        }

        emit LoginAttempt(msg.sender, _success, block.timestamp);
    }

    function unlockAccount(address _userAddress) external onlyOwner {
        require(isRegistered[_userAddress], "UserManager: User not registered");

        users[_userAddress].failedLoginAttempts = 0;
        emit AccountUnlocked(_userAddress, block.timestamp);
    }

    // ============================================================================
    // TRANSFER LIMITS TRACKING
    // ============================================================================


    function recordTransfer(address _userAddress, uint256 _amount) external {
        require(
            msg.sender == transferContract,
            "UserManager: Not authorized"
        );

        uint256 today = block.timestamp / 1 days;
        uint256 thisMonth = block.timestamp / 30 days;

        dailyTransfers[_userAddress][today] += _amount;
        monthlyTransfers[_userAddress][thisMonth] += _amount;
    }

    function setTransferContract(address _transferContract) external onlyOwner {
        require(
            _transferContract != address(0),
            "UserManager: Invalid contract address"
        );
        transferContract = _transferContract;
    }

    function canTransfer(address _userAddress, uint256 _amount) external view returns (bool) {
        if (!isRegistered[_userAddress] || !users[_userAddress].isActive) {
            return false;
        }

        uint256 today = block.timestamp / 1 days;
        uint256 thisMonth = block.timestamp / 30 days;

        uint256 dailyLimit = getUserDailyLimit(_userAddress);
        uint256 monthlyLimit = getUserMonthlyLimit(_userAddress);

        // Vérifier les limites quotidiennes et mensuelles
        if (dailyTransfers[_userAddress][today] + _amount > dailyLimit) {
            return false;
        }

        if (monthlyTransfers[_userAddress][thisMonth] + _amount > monthlyLimit) {
            return false;
        }

        return true;
    }

    // ============================================================================
    // VIEW FUNCTIONS
    // ============================================================================

    function getUserInfo(
        address _userAddress
    ) external view returns (User memory) {
        require(isRegistered[_userAddress], "UserManager: User not registered");
        return users[_userAddress];
    }

    function getUserLimits(address _userAddress) external view returns (uint256 dailyLimit, uint256 monthlyLimit) {
        require(isRegistered[_userAddress], "UserManager: User not registered");
        dailyLimit = getUserDailyLimit(_userAddress);
        monthlyLimit = getUserMonthlyLimit(_userAddress);
    }

    function getTotalUsers() external view returns (uint256) {
        return userAddresses.length;
    }

    function getUsers(uint256 _offset, uint256 _limit) external view returns (address[] memory) {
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
}