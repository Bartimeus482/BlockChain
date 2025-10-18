// routes/userManager.routes.ts

import { Router } from 'express';
import { UserController } from '../controllers/user.controller';

const router = Router();
const userController = new UserController();

// ============================================================================
// READ ROUTES
// ============================================================================

/**
 * @swagger
 * /api/users/{address}:
 *   get:
 *     tags:
 *       - UserManager - Read
 *     summary: Obtenir les informations d'un utilisateur
 *     description: Récupère les informations complètes d'un utilisateur ainsi que ses limites de transfert
 *     operationId: getUserInfo
 *     parameters:
 *       - $ref: '#/components/parameters/UserAddress'
 *     responses:
 *       '200':
 *         description: Informations utilisateur récupérées avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserInfoResponse'
 *             examples:
 *               success:
 *                 $ref: '#/components/examples/UserInfoExample'
 *       '400':
 *         $ref: '#/components/responses/ValidationError'
 *       '404':
 *         $ref: '#/components/responses/NotFoundError'
 *       '500':
 *         $ref: '#/components/responses/ServerError'
 */
router.get('/:address', userController.getUserInfo);

/**
 * @swagger
 * /api/users/{address}/registered:
 *   get:
 *     tags:
 *       - UserManager - Read
 *     summary: Vérifier si un utilisateur est enregistré
 *     description: Vérifie si une adresse Ethereum est enregistrée dans le système
 *     operationId: checkRegistration
 *     parameters:
 *       - $ref: '#/components/parameters/UserAddress'
 *     responses:
 *       '200':
 *         description: Statut d'enregistrement vérifié
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserRegistrationResponse'
 *             examples:
 *               registered:
 *                 value:
 *                   success: true
 *                   data:
 *                     isRegistered: true
 *               notRegistered:
 *                 value:
 *                   success: true
 *                   data:
 *                     isRegistered: false
 *       '400':
 *         $ref: '#/components/responses/ValidationError'
 *       '500':
 *         $ref: '#/components/responses/ServerError'
 */
router.get('/:address/registered', userController.checkRegistration);

/**
 * @swagger
 * /api/users:
 *   get:
 *     tags:
 *       - UserManager - Read
 *     summary: Obtenir la liste de tous les utilisateurs
 *     description: Récupère une liste paginée de toutes les adresses utilisateurs enregistrées
 *     operationId: getAllUsers
 *     parameters:
 *       - $ref: '#/components/parameters/OffsetParam'
 *       - $ref: '#/components/parameters/LimitParam'
 *     responses:
 *       '200':
 *         description: Liste des utilisateurs récupérée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserListResponse'
 *             examples:
 *               success:
 *                 value:
 *                   success: true
 *                   data:
 *                     total: "1250"
 *                     offset: 0
 *                     limit: 10
 *                     users:
 *                       - "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
 *                       - "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"
 *       '400':
 *         $ref: '#/components/responses/ValidationError'
 *       '500':
 *         $ref: '#/components/responses/ServerError'
 */
router.get('/', userController.getAllUsers);

/**
 * @swagger
 * /api/users/{address}/can-transfer:
 *   post:
 *     tags:
 *       - UserManager - Read
 *     summary: Vérifier si un utilisateur peut effectuer un transfert
 *     description: Vérifie si un utilisateur peut effectuer un transfert d'un montant donné selon ses limites quotidiennes et mensuelles
 *     operationId: checkTransferCapability
 *     parameters:
 *       - $ref: '#/components/parameters/UserAddress'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CanTransferRequest'
 *           examples:
 *             smallAmount:
 *               value:
 *                 amount: "500"
 *               summary: Petit montant (500 EUR)
 *             largeAmount:
 *               value:
 *                 amount: "5000"
 *               summary: Gros montant (5000 EUR)
 *     responses:
 *       '200':
 *         description: Vérification effectuée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CanTransferResponse'
 *             examples:
 *               canTransfer:
 *                 value:
 *                   success: true
 *                   data:
 *                     canTransfer: true
 *                 summary: Transfert autorisé
 *               cannotTransfer:
 *                 value:
 *                   success: true
 *                   data:
 *                     canTransfer: false
 *                 summary: Transfert refusé (limite dépassée)
 *       '400':
 *         $ref: '#/components/responses/ValidationError'
 *       '500':
 *         $ref: '#/components/responses/ServerError'
 */
router.post('/:address/can-transfer', userController.checkTransferCapability);

// ============================================================================
// WRITE ROUTES (ACCOUNT CREATOR)
// ============================================================================

/**
 * @swagger
 * /api/users/create:
 *   post:
 *     tags:
 *       - UserManager - Write
 *     summary: Créer un utilisateur pour une adresse donnée
 *     description: |
 *       Crée un nouvel utilisateur sur la blockchain. Cette opération nécessite les droits Account Creator.
 *
 *       **Important:**
 *       - Le serveur paie les frais de gas
 *       - L'adresse ne doit pas être déjà enregistrée
 *       - L'email et le phoneHash doivent être uniques
 *     operationId: createUserFor
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateUserRequest'
 *           examples:
 *             standard:
 *               $ref: '#/components/examples/CreateUserExample'
 *             minimal:
 *               value:
 *                 userAddress: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"
 *                 email: "jane@example.com"
 *                 country: "BE"
 *                 phoneHash: "0xabcdef1234567890..."
 *               summary: Création minimale (sans metadata)
 *     responses:
 *       '200':
 *         description: Utilisateur créé avec succès sur la blockchain
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TransactionResponse'
 *             examples:
 *               success:
 *                 $ref: '#/components/examples/TransactionExample'
 *       '400':
 *         $ref: '#/components/responses/ValidationError'
 *       '401':
 *         $ref: '#/components/responses/UnauthorizedError'
 *       '500':
 *         $ref: '#/components/responses/BlockchainError'
 */
router.post('/create', userController.createUserFor);

// ============================================================================
// ADMIN ROUTES
// ============================================================================

/**
 * @swagger
 * /api/users/{address}/deactivate:
 *   put:
 *     tags:
 *       - UserManager - Admin
 *     summary: Désactiver un utilisateur
 *     description: Désactive le compte d'un utilisateur. L'utilisateur ne pourra plus effectuer de transferts jusqu'à réactivation.
 *     operationId: deactivateUser
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/UserAddress'
 *     responses:
 *       '200':
 *         description: Utilisateur désactivé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TransactionResponse'
 *       '400':
 *         $ref: '#/components/responses/ValidationError'
 *       '401':
 *         $ref: '#/components/responses/UnauthorizedError'
 *       '404':
 *         $ref: '#/components/responses/NotFoundError'
 *       '500':
 *         $ref: '#/components/responses/BlockchainError'
 */
router.put('/:address/deactivate', userController.deactivateUser);

/**
 * @swagger
 * /api/users/{address}/reactivate:
 *   put:
 *     tags:
 *       - UserManager - Admin
 *     summary: Réactiver un utilisateur
 *     description: Réactive le compte d'un utilisateur précédemment désactivé
 *     operationId: reactivateUser
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/UserAddress'
 *     responses:
 *       '200':
 *         description: Utilisateur réactivé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TransactionResponse'
 *       '400':
 *         $ref: '#/components/responses/ValidationError'
 *       '401':
 *         $ref: '#/components/responses/UnauthorizedError'
 *       '404':
 *         $ref: '#/components/responses/NotFoundError'
 *       '500':
 *         $ref: '#/components/responses/BlockchainError'
 */
router.put('/:address/reactivate', userController.reactivateUser);

/**
 * @swagger
 * /api/users/{address}/unlock:
 *   put:
 *     tags:
 *       - UserManager - Admin
 *     summary: Débloquer un compte utilisateur
 *     description: |
 *       Réinitialise les tentatives de connexion échouées et débloque le compte.
 *
 *       Un compte est verrouillé après 5 tentatives de connexion échouées.
 *     operationId: unlockAccount
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/UserAddress'
 *     responses:
 *       '200':
 *         description: Compte débloqué avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TransactionResponse'
 *       '400':
 *         $ref: '#/components/responses/ValidationError'
 *       '401':
 *         $ref: '#/components/responses/UnauthorizedError'
 *       '404':
 *         $ref: '#/components/responses/NotFoundError'
 *       '500':
 *         $ref: '#/components/responses/BlockchainError'
 */
router.put('/:address/unlock', userController.unlockAccount);

/**
 * @swagger
 * /api/users/limits/default:
 *   put:
 *     tags:
 *       - UserManager - Admin
 *     summary: Définir les limites par défaut
 *     description: |
 *       Configure les limites quotidiennes et mensuelles par défaut pour tous les utilisateurs.
 *
 *       Ces limites s'appliquent à tous les utilisateurs qui n'ont pas de limites personnalisées.
 *     operationId: setDefaultLimits
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SetDefaultLimitsRequest'
 *           examples:
 *             standard:
 *               value:
 *                 dailyLimit: "2000"
 *                 monthlyLimit: "10000"
 *               summary: Limites standard
 *             premium:
 *               value:
 *                 dailyLimit: "10000"
 *                 monthlyLimit: "50000"
 *               summary: Limites premium
 *     responses:
 *       '200':
 *         description: Limites par défaut mises à jour
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TransactionResponse'
 *       '400':
 *         $ref: '#/components/responses/ValidationError'
 *       '401':
 *         $ref: '#/components/responses/UnauthorizedError'
 *       '500':
 *         $ref: '#/components/responses/BlockchainError'
 */
router.put('/limits/default', userController.setDefaultLimits);

/**
 * @swagger
 * /api/users/{address}/limits:
 *   put:
 *     tags:
 *       - UserManager - Admin
 *     summary: Définir des limites personnalisées
 *     description: |
 *       Configure des limites personnalisées pour un utilisateur spécifique.
 *
 *       Pour revenir aux limites par défaut, définissez les deux valeurs à 0.
 *     operationId: setCustomLimits
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/UserAddress'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SetCustomLimitsRequest'
 *           examples:
 *             vip:
 *               value:
 *                 dailyLimit: "50000"
 *                 monthlyLimit: "200000"
 *               summary: Limites VIP
 *             resetToDefault:
 *               value:
 *                 dailyLimit: "0"
 *                 monthlyLimit: "0"
 *               summary: Réinitialiser aux limites par défaut
 *     responses:
 *       '200':
 *         description: Limites personnalisées définies
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TransactionResponse'
 *       '400':
 *         $ref: '#/components/responses/ValidationError'
 *       '401':
 *         $ref: '#/components/responses/UnauthorizedError'
 *       '404':
 *         $ref: '#/components/responses/NotFoundError'
 *       '500':
 *         $ref: '#/components/responses/BlockchainError'
 */
router.put('/:address/limits', userController.setCustomLimits);

/**
 * @swagger
 * /api/users/account-creator:
 *   post:
 *     tags:
 *       - UserManager - Admin
 *     summary: Ajouter/retirer un account creator
 *     description: |
 *       Autorise ou révoque les droits de création de compte pour une adresse.
 *
 *       Les account creators peuvent créer des comptes pour d'autres utilisateurs.
 *     operationId: setAccountCreator
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AccountCreatorRequest'
 *           examples:
 *             add:
 *               value:
 *                 address: "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65"
 *                 enabled: true
 *               summary: Ajouter un account creator
 *             remove:
 *               value:
 *                 address: "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65"
 *                 enabled: false
 *               summary: Retirer un account creator
 *     responses:
 *       '200':
 *         description: Droits mis à jour avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TransactionResponse'
 *       '400':
 *         $ref: '#/components/responses/ValidationError'
 *       '401':
 *         $ref: '#/components/responses/UnauthorizedError'
 *       '500':
 *         $ref: '#/components/responses/BlockchainError'
 */
router.post('/account-creator', userController.setAccountCreator);

/**
 * @swagger
 * /api/users/pause:
 *   post:
 *     tags:
 *       - UserManager - Admin
 *     summary: Mettre en pause le contrat
 *     description: |
 *       Suspend toutes les opérations sur le contrat en cas d'urgence.
 *
 *       ⚠️ **ATTENTION:** Cette action bloque toutes les opérations utilisateurs !
 *     operationId: pauseContract
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       '200':
 *         description: Contrat mis en pause avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ContractActionResponse'
 *             examples:
 *               success:
 *                 value:
 *                   success: true
 *                   data:
 *                     transactionHash: "0xabc123..."
 *                     blockNumber: 12345678
 *                     message: "Contract paused successfully"
 *       '401':
 *         $ref: '#/components/responses/UnauthorizedError'
 *       '500':
 *         $ref: '#/components/responses/BlockchainError'
 */
router.post('/pause', userController.pauseContract);

/**
 * @swagger
 * /api/users/unpause:
 *   post:
 *     tags:
 *       - UserManager - Admin
 *     summary: Reprendre le contrat
 *     description: Réactive le contrat après une pause d'urgence
 *     operationId: unpauseContract
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       '200':
 *         description: Contrat repris avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ContractActionResponse'
 *             examples:
 *               success:
 *                 value:
 *                   success: true
 *                   data:
 *                     transactionHash: "0xabc123..."
 *                     blockNumber: 12345678
 *                     message: "Contract unpaused successfully"
 *       '401':
 *         $ref: '#/components/responses/UnauthorizedError'
 *       '500':
 *         $ref: '#/components/responses/BlockchainError'
 */
router.post('/unpause', userController.unpauseContract);

//export default router;
export { router as userRouter };