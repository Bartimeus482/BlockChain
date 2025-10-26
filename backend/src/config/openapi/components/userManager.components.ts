// src/swagger/components/userManager.components.ts

/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       description: Informations complètes d'un utilisateur
 *       properties:
 *         userId:
 *           type: string
 *           description: ID unique de l'utilisateur
 *           example: "1"
 *         email:
 *           type: string
 *           format: email
 *           description: Email de l'utilisateur
 *           example: "user@example.com"
 *         country:
 *           type: string
 *           minLength: 2
 *           maxLength: 2
 *           description: Code pays ISO 3166-1 alpha-2
 *           example: "FR"
 *         phoneHash:
 *           type: string
 *           description: Hash du numéro de téléphone
 *           example: "0x1234567890abcdef..."
 *         isActive:
 *           type: boolean
 *           description: Statut actif de l'utilisateur
 *           example: true
 *         registrationDate:
 *           type: string
 *           description: Timestamp d'enregistrement (Unix)
 *           example: "1729000000"
 *         lastLoginDate:
 *           type: string
 *           description: Timestamp dernière connexion (Unix)
 *           example: "1729000000"
 *         failedLoginAttempts:
 *           type: string
 *           description: Nombre de tentatives de connexion échouées
 *           example: "0"
 *         metadata:
 *           type: string
 *           description: Métadonnées JSON de l'utilisateur
 *           example: '{"firstName":"John","lastName":"Doe","dateOfBirth":"1990-01-01"}'
 *       required:
 *         - userId
 *         - email
 *         - country
 *         - phoneHash
 *         - isActive
 *
 *     UserLimits:
 *       type: object
 *       description: Limites de transfert d'un utilisateur
 *       properties:
 *         dailyLimit:
 *           type: string
 *           description: Limite quotidienne en EUR
 *           example: "2000.0"
 *         monthlyLimit:
 *           type: string
 *           description: Limite mensuelle en EUR
 *           example: "10000.0"
 *       required:
 *         - dailyLimit
 *         - monthlyLimit
 *
 *     UserInfo:
 *       type: object
 *       description: Informations complètes d'un utilisateur avec ses limites
 *       properties:
 *         user:
 *           $ref: '#/components/schemas/User'
 *         limits:
 *           $ref: '#/components/schemas/UserLimits'
 *
 *     CreateUserRequest:
 *       type: object
 *       description: Requête pour créer un nouvel utilisateur
 *       required:
 *         - userAddress
 *         - email
 *         - country
 *         - phoneHash
 *       properties:
 *         userAddress:
 *           type: string
 *           pattern: '^0x[a-fA-F0-9]{40}$'
 *           description: Adresse Ethereum de l'utilisateur
 *           example: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
 *         email:
 *           type: string
 *           format: email
 *           description: Email de l'utilisateur
 *           example: "john.doe@example.com"
 *         country:
 *           type: string
 *           minLength: 2
 *           maxLength: 2
 *           description: Code pays ISO 3166-1 alpha-2
 *           example: "FR"
 *           enum: [FR, BE, CH, CA, US, GB, DE, ES, IT, PT, MA, SN, CI, TN, DZ]
 *         phoneHash:
 *           type: string
 *           description: Hash SHA-256 du numéro de téléphone
 *           example: "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"
 *         metadata:
 *           type: string
 *           description: Métadonnées JSON supplémentaires (optionnel)
 *           example: '{"firstName":"John","lastName":"Doe","dateOfBirth":"1990-01-01","nationality":"FR"}'
 *
 *     UpdateUserRequest:
 *       type: object
 *       description: Requête pour mettre à jour un utilisateur
 *       required:
 *         - email
 *         - country
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           description: Nouvel email
 *           example: "newemail@example.com"
 *         country:
 *           type: string
 *           minLength: 2
 *           maxLength: 2
 *           description: Nouveau code pays
 *           example: "BE"
 *         metadata:
 *           type: string
 *           description: Nouvelles métadonnées JSON
 *           example: '{"firstName":"Jane","lastName":"Smith"}'
 *
 *     SetDefaultLimitsRequest:
 *       type: object
 *       description: Requête pour définir les limites par défaut
 *       required:
 *         - dailyLimit
 *         - monthlyLimit
 *       properties:
 *         dailyLimit:
 *           type: string
 *           description: Limite quotidienne en EUR (format string pour précision)
 *           example: "5000"
 *           pattern: '^[0-9]+(\.[0-9]+)?$'
 *         monthlyLimit:
 *           type: string
 *           description: Limite mensuelle en EUR (format string pour précision)
 *           example: "20000"
 *           pattern: '^[0-9]+(\.[0-9]+)?$'
 *
 *     SetCustomLimitsRequest:
 *       type: object
 *       description: Requête pour définir des limites personnalisées
 *       required:
 *         - dailyLimit
 *         - monthlyLimit
 *       properties:
 *         dailyLimit:
 *           type: string
 *           description: Limite quotidienne personnalisée en EUR (0 = utiliser défaut)
 *           example: "10000"
 *           pattern: '^[0-9]+(\.[0-9]+)?$'
 *         monthlyLimit:
 *           type: string
 *           description: Limite mensuelle personnalisée en EUR (0 = utiliser défaut)
 *           example: "50000"
 *           pattern: '^[0-9]+(\.[0-9]+)?$'
 *
 *     AccountCreatorRequest:
 *       type: object
 *       description: Requête pour ajouter/retirer un account creator
 *       required:
 *         - address
 *         - enabled
 *       properties:
 *         address:
 *           type: string
 *           pattern: '^0x[a-fA-F0-9]{40}$'
 *           description: Adresse Ethereum du creator
 *           example: "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65"
 *         enabled:
 *           type: boolean
 *           description: true pour activer, false pour désactiver
 *           example: true
 *
 *     CanTransferRequest:
 *       type: object
 *       description: Requête pour vérifier la capacité de transfert
 *       required:
 *         - amount
 *       properties:
 *         amount:
 *           type: string
 *           description: Montant du transfert en EUR
 *           example: "500"
 *           pattern: '^[0-9]+(\.[0-9]+)?$'
 *
 *     CanTransferResponse:
 *       type: object
 *       description: Réponse de vérification de capacité de transfert
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             canTransfer:
 *               type: boolean
 *               description: true si le transfert est possible, false sinon
 *               example: true
 *
 *     UserRegistrationResponse:
 *       type: object
 *       description: Réponse après enregistrement d'un utilisateur
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             isRegistered:
 *               type: boolean
 *               description: Statut d'enregistrement
 *               example: true
 *
 *     UserListResponse:
 *       type: object
 *       description: Réponse contenant une liste d'utilisateurs
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             total:
 *               type: string
 *               description: Nombre total d'utilisateurs
 *               example: "1250"
 *             offset:
 *               type: integer
 *               description: Offset actuel
 *               example: 0
 *             limit:
 *               type: integer
 *               description: Limite actuelle
 *               example: 100
 *             users:
 *               type: array
 *               description: Liste des adresses utilisateurs
 *               items:
 *                 type: string
 *                 pattern: '^0x[a-fA-F0-9]{40}$'
 *               example:
 *                 - "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
 *                 - "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"
 *
 *     TransactionResponse:
 *       type: object
 *       description: Réponse d'une transaction blockchain
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             transactionHash:
 *               type: string
 *               description: Hash de la transaction
 *               example: "0xabc123def456789..."
 *             blockNumber:
 *               type: integer
 *               description: Numéro du block
 *               example: 12345678
 *             userAddress:
 *               type: string
 *               pattern: '^0x[a-fA-F0-9]{40}$'
 *               description: Adresse de l'utilisateur (si applicable)
 *               example: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
 *
 *     ContractActionResponse:
 *       type: object
 *       description: Réponse d'une action sur le contrat (pause/unpause)
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             transactionHash:
 *               type: string
 *               description: Hash de la transaction
 *               example: "0xabc123def456789..."
 *             blockNumber:
 *               type: integer
 *               description: Numéro du block
 *               example: 12345678
 *             message:
 *               type: string
 *               description: Message de confirmation
 *               example: "Contract paused successfully"
 *
 *     UserInfoResponse:
 *       type: object
 *       description: Réponse complète avec infos utilisateur et limites
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           $ref: '#/components/schemas/UserInfo'
 *
 *     ErrorResponse:
 *       type: object
 *       description: Réponse d'erreur standard
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         error:
 *           type: string
 *           description: Message d'erreur
 *           example: "User not registered"
 *         code:
 *           type: string
 *           description: Code d'erreur (optionnel)
 *           example: "USER_NOT_FOUND"
 *
 *     ValidationError:
 *       type: object
 *       description: Erreur de validation des paramètres
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         error:
 *           type: string
 *           example: "Validation error"
 *         details:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               field:
 *                 type: string
 *                 example: "email"
 *               message:
 *                 type: string
 *                 example: "Invalid email format"
 *
 *   parameters:
 *     UserAddress:
 *       name: address
 *       in: path
 *       required: true
 *       description: Adresse Ethereum de l'utilisateur (format 0x...)
 *       schema:
 *         type: string
 *         pattern: '^0x[a-fA-F0-9]{40}$'
 *       example: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
 *
 *     OffsetParam:
 *       name: offset
 *       in: query
 *       description: Position de départ pour la pagination
 *       schema:
 *         type: integer
 *         minimum: 0
 *         default: 0
 *       example: 0
 *
 *     LimitParam:
 *       name: limit
 *       in: query
 *       description: Nombre d'éléments à retourner
 *       schema:
 *         type: integer
 *         minimum: 1
 *         maximum: 1000
 *         default: 100
 *       example: 10
 *
 *   securitySchemes:
 *     ApiKeyAuth:
 *       type: apiKey
 *       in: header
 *       name: x-api-key
 *       description: Clé API pour les endpoints admin et account creator
 *
 *     BearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *       description: Token JWT pour l'authentification utilisateur
 *
 *   responses:
 *     UnauthorizedError:
 *       description: Non autorisé - API key manquante ou invalide
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ErrorResponse'
 *           example:
 *             success: false
 *             error: "Unauthorized - Invalid API Key"
 *             code: "UNAUTHORIZED"
 *
 *     NotFoundError:
 *       description: Ressource non trouvée
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ErrorResponse'
 *           example:
 *             success: false
 *             error: "User not registered"
 *             code: "USER_NOT_FOUND"
 *
 *     ValidationError:
 *       description: Erreur de validation des paramètres
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ValidationError'
 *
 *     ServerError:
 *       description: Erreur serveur interne
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ErrorResponse'
 *           example:
 *             success: false
 *             error: "Internal server error"
 *             code: "INTERNAL_ERROR"
 *
 *     BlockchainError:
 *       description: Erreur lors de l'interaction avec la blockchain
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ErrorResponse'
 *           example:
 *             success: false
 *             error: "Transaction failed: insufficient funds"
 *             code: "BLOCKCHAIN_ERROR"
 *
 *   examples:
 *     CreateUserExample:
 *       value:
 *         userAddress: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
 *         email: "john.doe@example.com"
 *         country: "FR"
 *         phoneHash: "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"
 *         metadata: '{"firstName":"John","lastName":"Doe","dateOfBirth":"1990-01-01"}'
 *
 *     UserInfoExample:
 *       value:
 *         success: true
 *         data:
 *           user:
 *             userId: "1"
 *             email: "john.doe@example.com"
 *             country: "FR"
 *             phoneHash: "0x1234567890abcdef..."
 *             isActive: true
 *             registrationDate: "1729000000"
 *             lastLoginDate: "1729000000"
 *             failedLoginAttempts: "0"
 *             metadata: '{"firstName":"John","lastName":"Doe"}'
 *           limits:
 *             dailyLimit: "2000.0"
 *             monthlyLimit: "10000.0"
 *
 *     TransactionExample:
 *       value:
 *         success: true
 *         data:
 *           transactionHash: "0xabc123def456789012345678901234567890123456789012345678901234567890"
 *           blockNumber: 12345678
 *           userAddress: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
 */

// Export vide pour que TypeScript traite ce fichier comme un module
export {};