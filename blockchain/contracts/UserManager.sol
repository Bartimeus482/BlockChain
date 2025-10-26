// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title UserManager
 * @notice Gère les utilisateurs avec système de login/logout et création de profil
 * @dev Les utilisateurs sont créés sans wallet, puis peuvent lier leur wallet après
 */
contract UserManager is Ownable, ReentrancyGuard, Pausable {
    uint256 private _userIdCounter;

    struct User {
        bytes32 userId;
        string email;
        string country;
        string phoneHash;
        address walletAddress;
        bool isActive;
        uint256 createdAt;
        uint256 lastLoginDate;
        uint256 failedLoginAttempts;
        string metadata;
    }

    struct Session {
        bool isActive;
        uint256 loginTime;
        uint256 lastActivity;
        string email;
    }

    // User mappings
    mapping(bytes32 => User) public users;
    mapping(bytes32 => bool) public userExists;
    mapping(address => bytes32) public walletToUserId;
    mapping(address => bool) public isWalletLinked;

    // Email/Phone uniqueness
    mapping(string => bool) public emailExists;
    mapping(string => bool) public phoneExists;
    mapping(string => address) private emailToWallet;
    mapping(string => bytes32) private emailToPasswordHash;

    // Sessions
    mapping(address => Session) public activeSessions;

    // Authorization
    mapping(address => bool) public accountCreators;

    // User list for iteration
    bytes32[] public userIds;

    event UserCreated(bytes32 indexed userId, string email, string country, uint256 timestamp);
    event WalletLinkedToUser(bytes32 indexed userId, address indexed walletAddress, uint256 timestamp);
    event UserUpdated(bytes32 indexed userId, string email, string country, uint256 timestamp);
    event UserDeactivated(bytes32 indexed userId, uint256 timestamp);
    event UserReactivated(bytes32 indexed userId, uint256 timestamp);
    event UserLoggedIn(address indexed wallet, string email, uint256 timestamp);
    event UserLoggedOut(address indexed wallet, string email, uint256 timestamp);
    event AccountCreatorAdded(address indexed creator, uint256 timestamp);
    event AccountCreatorRemoved(address indexed creator, uint256 timestamp);
    event LoginAttempt(address indexed wallet, bool success, uint256 timestamp);
    event AccountLocked(address indexed wallet, uint256 timestamp);
    event AccountUnlocked(bytes32 indexed userId, uint256 timestamp);
    event PasswordChanged(address indexed wallet, uint256 timestamp);

    modifier onlyRegisteredUser() {
        bytes32 userId = walletToUserId[msg.sender];
        require(userId != bytes32(0), "UserManager: User not registered");
        require(userExists[userId], "UserManager: User does not exist");
        _;
    }

    modifier onlyActiveUser() {
        bytes32 userId = walletToUserId[msg.sender];
        require(userId != bytes32(0), "UserManager: User not registered");
        require(userExists[userId], "UserManager: User does not exist");
        require(users[userId].isActive, "UserManager: User account deactivated");
        _;
    }

    modifier notLocked() {
        bytes32 userId = walletToUserId[msg.sender];
        require(userId != bytes32(0), "UserManager: User not registered");
        require(
            users[userId].failedLoginAttempts < 5,
            "UserManager: Account locked due to failed login attempts"
        );
        _;
    }

    modifier onlyAccountCreator() {
        require(
            accountCreators[msg.sender] || msg.sender == owner(),
            "UserManager: Not authorized account creator"
        );
        _;
    }

    modifier onlyLoggedIn() {
        require(
            activeSessions[msg.sender].isActive,
            "UserManager: User must be logged in"
        );
        _;
    }

    constructor() Ownable(msg.sender) ReentrancyGuard() Pausable() {}

    /**
     * @notice Définit ou révoque les droits de créateur de compte
     * @param _creator Adresse du créateur
     * @param _enabled True pour activer, false pour désactiver
     */
    function setAccountCreator(address _creator, bool _enabled) external onlyOwner {
        require(_creator != address(0), "UserManager: Invalid creator address");
        accountCreators[_creator] = _enabled;

        if (_enabled) {
            emit AccountCreatorAdded(_creator, block.timestamp);
        } else {
            emit AccountCreatorRemoved(_creator, block.timestamp);
        }
    }

    /**
     * @notice Vérifie si une adresse est un créateur de compte autorisé
     */
    function isAccountCreator(address _addr) external view returns (bool) {
        return accountCreators[_addr] || _addr == owner();
    }


    /**
     * @notice Crée un utilisateur sans wallet (par un account creator)
     * @param _email Email de l'utilisateur
     * @param _country Code pays (2 lettres)
     * @param _phoneHash Hash du numéro de téléphone
     * @param _password Mot de passe de l'utilisateur
     * @param _metadata Métadonnées additionnelles
     * @return userId L'identifiant unique de l'utilisateur créé
     */
    function createUserFor(string memory _email, string memory _country, string memory _phoneHash, string memory _password,
        string memory _metadata
    ) external onlyAccountCreator whenNotPaused returns (bytes32 userId) {
        require(bytes(_email).length > 0, "UserManager: Email cannot be empty");
        require(bytes(_country).length == 2, "UserManager: Invalid country code");
        require(bytes(_password).length >= 8, "UserManager: Password too short");
        require(!emailExists[_email], "UserManager: Email already registered");
        require(!phoneExists[_phoneHash], "UserManager: Phone already registered");

        // Générer un ID unique
        userId = keccak256(abi.encodePacked(_email, block.timestamp, msg.sender, _userIdCounter++));

        // Créer l'utilisateur
        users[userId] = User({
            userId: userId,
            email: _email,
            country: _country,
            phoneHash: _phoneHash,
            walletAddress: address(0),
            isActive: true,
            createdAt: block.timestamp,
            lastLoginDate: 0,
            failedLoginAttempts: 0,
            metadata: _metadata
        });

        userExists[userId] = true;
        emailExists[_email] = true;
        phoneExists[_phoneHash] = true;
        userIds.push(userId);

        // Stocker le hash du mot de passe
        bytes32 passwordHash = keccak256(abi.encodePacked(_password, _email));
        emailToPasswordHash[_email] = passwordHash;

        emit UserCreated(userId, _email, _country, block.timestamp);

        return userId;
    }

    /**
     * @notice Permet à un utilisateur de lier son wallet à son compte
     * @param _email Email du compte
     * @param _password Mot de passe du compte
     */
    function linkWalletToAccount(string memory _email, string memory _password) external whenNotPaused {
        require(bytes(_email).length > 0, "UserManager: Email cannot be empty");
        require(bytes(_password).length > 0, "UserManager: Password cannot be empty");
        require(!isWalletLinked[msg.sender], "UserManager: Wallet already linked");
        require(emailExists[_email], "UserManager: Email not found");

        // Vérifier le mot de passe
        bytes32 passwordHash = keccak256(abi.encodePacked(_password, _email));
        require(
            passwordHash == emailToPasswordHash[_email],
            "UserManager: Invalid credentials"
        );

        // Trouver l'userId correspondant à l'email
        bytes32 userId = _findUserIdByEmail(_email);
        require(userId != bytes32(0), "UserManager: User not found");
        require(users[userId].walletAddress == address(0), "UserManager: Wallet already linked to this account");

        // Lier le wallet
        users[userId].walletAddress = msg.sender;
        walletToUserId[msg.sender] = userId;
        isWalletLinked[msg.sender] = true;
        emailToWallet[_email] = msg.sender;

        emit WalletLinkedToUser(userId, msg.sender, block.timestamp);
    }

    function _findUserIdByEmail(string memory _email) private view returns (bytes32) {
        for (uint256 i = 0; i < userIds.length; i++) {
            if (keccak256(bytes(users[userIds[i]].email)) == keccak256(bytes(_email))) {
                return userIds[i];
            }
        }
        return bytes32(0);
    }

    function login(string memory _email, string memory _password) external whenNotPaused notLocked returns (bool success) {
        require(bytes(_email).length > 0, "UserManager: Email cannot be empty");
        require(bytes(_password).length > 0, "UserManager: Password cannot be empty");

        address userWallet = emailToWallet[_email];
        require(userWallet != address(0), "UserManager: Wallet not linked to this email");
        require(msg.sender == userWallet, "UserManager: Wallet mismatch");

        bytes32 userId = walletToUserId[msg.sender];
        require(userExists[userId], "UserManager: User does not exist");
        require(users[userId].isActive, "UserManager: User is not active");

        bytes32 passwordHash = keccak256(abi.encodePacked(_password, _email));

        if (passwordHash != emailToPasswordHash[_email]) {
            users[userId].failedLoginAttempts++;

            if (users[userId].failedLoginAttempts >= 5) {
                emit AccountLocked(msg.sender, block.timestamp);
            }

            emit LoginAttempt(msg.sender, false, block.timestamp);
            revert("UserManager: Invalid credentials");
        }

        // Login réussi
        users[userId].lastLoginDate = block.timestamp;
        users[userId].failedLoginAttempts = 0;

        activeSessions[msg.sender] = Session({
            isActive: true,
            loginTime: block.timestamp,
            lastActivity: block.timestamp,
            email: _email
        });

        emit LoginAttempt(msg.sender, true, block.timestamp);
        emit UserLoggedIn(msg.sender, _email, block.timestamp);

        return true;
    }

    function logout() external whenNotPaused returns (bool success) {
        Session memory session = activeSessions[msg.sender];
        require(session.isActive, "UserManager: No active session");

        string memory email = session.email;
        delete activeSessions[msg.sender];

        emit UserLoggedOut(msg.sender, email, block.timestamp);

        return true;
    }


    function changePassword(string memory _email, string memory _oldPassword, string memory _newPassword) external onlyRegisteredUser whenNotPaused returns (bool) {
        require(bytes(_newPassword).length >= 8, "UserManager: Password too short");
        require(emailExists[_email], "UserManager: Email not found");

        // Vérifier que l'utilisateur qui appelle est bien lié à cet email
        bytes32 userId = walletToUserId[msg.sender];
        require(userId != bytes32(0), "UserManager: Wallet not linked");
        require(
            keccak256(bytes(users[userId].email)) == keccak256(bytes(_email)),
            "UserManager: Email mismatch"
        );

        // Vérifier l'ancien mot de passe avec l'email passé en paramètre
        bytes32 oldPasswordHash = keccak256(abi.encodePacked(_oldPassword, _email));
        require(
            oldPasswordHash == emailToPasswordHash[_email],
            "UserManager: Invalid old password"
        );

        // Vérifier que le nouveau mot de passe est différent
        bytes32 newPasswordHash = keccak256(abi.encodePacked(_newPassword, _email));
        require(
            newPasswordHash != oldPasswordHash,
            "UserManager: New password must be different"
        );

        // Mettre à jour le mot de passe
        emailToPasswordHash[_email] = newPasswordHash;

        emit PasswordChanged(msg.sender, block.timestamp);

        return true;
    }

    function updateUserInfo(string memory _email, string memory _country, string memory _metadata) external onlyActiveUser onlyLoggedIn {
        bytes32 userId = walletToUserId[msg.sender];
        User storage user = users[userId];

        require(bytes(_country).length == 2, "UserManager: Invalid country code");

        if (keccak256(bytes(_email)) != keccak256(bytes(user.email))) {
            require(!emailExists[_email], "UserManager: Email already registered");
            emailExists[user.email] = false;
            emailExists[_email] = true;
            emailToWallet[_email] = msg.sender;
            delete emailToWallet[user.email];
        }

        user.email = _email;
        user.country = _country;
        user.metadata = _metadata;

        emit UserUpdated(userId, _email, _country, block.timestamp);
    }

    function deactivateUser(bytes32 _userId) external onlyOwner {require(userExists[_userId], "UserManager: User does not exist");
        require(users[_userId].isActive, "UserManager: User already deactivated");

        users[_userId].isActive = false;

        address wallet = users[_userId].walletAddress;
        if (wallet != address(0) && activeSessions[wallet].isActive) {
            delete activeSessions[wallet];
        }

        emit UserDeactivated(_userId, block.timestamp);
    }

    function reactivateUser(bytes32 _userId) external onlyOwner {
        require(userExists[_userId], "UserManager: User does not exist");
        require(!users[_userId].isActive, "UserManager: User already active");

        users[_userId].isActive = true;
        users[_userId].failedLoginAttempts = 0;

        emit UserReactivated(_userId, block.timestamp);
    }

    function unlockAccount(bytes32 _userId) external onlyOwner {
        require(userExists[_userId], "UserManager: User does not exist");

        users[_userId].failedLoginAttempts = 0;

        emit AccountUnlocked(_userId, block.timestamp);
    }

    function isUserLoggedIn(address _wallet) external view returns (bool) {
        return activeSessions[_wallet].isActive;
    }

    function getSession(address _wallet) external view returns (Session memory) {
        return activeSessions[_wallet];
    }

    function getUserInfo(bytes32 _userId) external view returns (User memory) {
        require(userExists[_userId], "UserManager: User does not exist");
        return users[_userId];
    }

    /**
     * @notice Récupère les informations d'un utilisateur par son wallet
     */
    function getUserInfoByWallet(address _wallet) external view returns (User memory) {
        bytes32 userId = walletToUserId[_wallet];
        require(userId != bytes32(0), "UserManager: Wallet not linked");
        require(userExists[userId], "UserManager: User does not exist");
        return users[userId];
    }

    /**
     * @notice Récupère le nombre total d'utilisateurs
     */
    function getTotalUsers() external view returns (uint256) {
        return userIds.length;
    }

    /**
     * @notice Récupère une liste d'IDs utilisateurs avec pagination
     */
    function getUserIds(uint256 _offset, uint256 _limit)
    external
    view
    returns (bytes32[] memory)
    {
        require(_offset < userIds.length, "UserManager: Offset out of bounds");

        uint256 end = _offset + _limit;
        if (end > userIds.length) {
            end = userIds.length;
        }

        bytes32[] memory result = new bytes32[](end - _offset);
        for (uint256 i = _offset; i < end; i++) {
            result[i - _offset] = userIds[i];
        }

        return result;
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }
}