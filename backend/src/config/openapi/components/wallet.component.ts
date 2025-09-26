/**
 * @swagger
 * tags:
 *   name: Wallets
 *   description: API pour la gestion des wallets utilisateurs
 */

/**
 * @swagger
 * /wallets:
 *   post:
 *     summary: Créer un nouveau wallet
 *     tags: [Wallets]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Wallet'
 *     responses:
 *       201:
 *         description: Wallet créé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Wallet'
 *
 *   get:
 *     summary: Récupérer la liste des wallets
 *     tags: [Wallets]
 *     responses:
 *       200:
 *         description: Liste des wallets
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Wallet'
 */

/**
 * @swagger
 * /wallets/{id}:
 *   get:
 *     summary: Récupérer un wallet par son ID
 *     tags: [Wallets]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID du wallet
 *     responses:
 *       200:
 *         description: Détails du wallet
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Wallet'
 *       404:
 *         description: Wallet non trouvé
 */

/**
 * @swagger
 * /wallets/{id}/label:
 *   post:
 *     summary: Mettre à jour le label d'un wallet
 *     tags: [Wallets]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID du wallet
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               label:
 *                 type: string
 *                 description: Nouveau label du wallet
 *     responses:
 *       200:
 *         description: Label mis à jour avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Wallet'
 *       404:
 *         description: Wallet non trouvé
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Wallet:
 *       type: object
 *       properties:
 *         walletId:
 *           type: integer
 *           description: ID unique du wallet
 *         owner:
 *           type: string
 *           description: Adresse du propriétaire du wallet
 *         label:
 *           type: string
 *           description: Nom ou label du wallet
 *         walletType:
 *           type: string
 *           description: Type de wallet
 *         currency:
 *           type: string
 *           description: Devise principale (EUR, USD, CFA, etc.)
 *         balance:
 *           type: string
 *           description: Balance actuelle (en wei pour les calculs)
 *         dailySpentLimit:
 *           type: string
 *           description: Limite de dépenses quotidiennes
 *         dailySpent:
 *           type: string
 *           description: Montant dépensé aujourd'hui
 *         lastSpendDate:
 *           type: string
 *           description: Dernière date de dépense (timestamp)
 *         status:
 *           type: string
 *           description: Statut du wallet
 *         createdAt:
 *           type: string
 *           description: Date de création (timestamp)
 *         lastActivity:
 *           type: string
 *           description: Dernière activité (timestamp)
 *         metadata:
 *           type: string
 *           description: Métadonnées additionnelles (JSON)
 */