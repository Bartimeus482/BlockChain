import express, { Request, Response } from 'express';
import { UserManagerService } from '../services/UserManagerService';
import {BlockchainService} from "../services/BlockchainService";
const blockchain = new BlockchainService();
const userManager = new UserManagerService(blockchain);
const router = express.Router();

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Récupérer tous les utilisateurs
 *     description: Récupère la liste complète de tous les utilisateurs enregistrés dans le système
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des utilisateurs récupérée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         format: uuid
 *                         example: "df82cf87-d057-4d9b-ab67-efd62772aa4a"
 *                       email:
 *                         type: string
 *                         format: email
 *                         example: "user@example.com"
 *                       country:
 *                         type: string
 *                         example: "FR"
 *                       phoneHash:
 *                         type: string
 *                         example: "1db8595cc8af5f7a93ef1a518432bea07a336e9c1264d240798418774280b75d"
 *                       walletAddress:
 *                         type: string
 *                         example: "0x72c4008df8e5f52F316E14D5E73fC110c641479d"
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *                         example: "2025-10-14T10:30:00.000Z"
 *                       updatedAt:
 *                         type: string
 *                         format: date-time
 *                         example: "2025-10-14T10:30:00.000Z"
 *                 timestamp:
 *                   type: number
 *                   example: 1760442016703
 *       401:
 *         description: Non autorisé - Token manquant ou invalide
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: object
 *                   properties:
 *                     message:
 *                       type: string
 *                       example: "Token d'authentification manquant ou invalide"
 *       404:
 *         description: Aucun utilisateur trouvé
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: "Not Found"
 *       400:
 *         description: Erreur lors de la récupération des utilisateurs
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: object
 *                   properties:
 *                     message:
 *                       type: string
 *                       example: "Erreur lors de la récupération des données"
 */
router.get('/', async (req, res) => {
    try {
        const user = await userManager.fetchAllUsers();
        if (user.success) {
            return res.status(200).send(user);
        }
        return res.status(404).send('Not Found');
    } catch (error) {
        res.status(400).send({
            error: {
                message: error,
            }
        });
    }
});

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     summary: Récupérer un utilisateur par son ID
 *     description: Récupère les informations détaillées d'un utilisateur spécifique en utilisant son identifiant unique
 *     tags:
 *       - Users
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: L'identifiant unique de l'utilisateur (UUID)
 *         example: "df82cf87-d057-4d9b-ab67-efd62772aa4a"
 *     responses:
 *       200:
 *         description: Utilisateur récupéré avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       format: uuid
 *                       example: "df82cf87-d057-4d9b-ab67-efd62772aa4a"
 *                     email:
 *                       type: string
 *                       format: email
 *                       example: "user@example.com"
 *                     country:
 *                       type: string
 *                       example: "FR"
 *                     phoneHash:
 *                       type: string
 *                       example: "1db8595cc8af5f7a93ef1a518432bea07a336e9c1264d240798418774280b75d"
 *                     walletAddress:
 *                       type: string
 *                       example: "0x72c4008df8e5f52F316E14D5E73fC110c641479d"
 *                     metadata:
 *                       type: object
 *                       example: {}
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                       example: "2025-10-14T10:30:00.000Z"
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *                       example: "2025-10-14T10:30:00.000Z"
 *                 timestamp:
 *                   type: number
 *                   example: 1760442016703
 *       404:
 *         description: Utilisateur non trouvé
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: "Not Found"
 *       400:
 *         description: Erreur lors de la récupération de l'utilisateur (ID invalide)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: object
 *                   properties:
 *                     message:
 *                       type: string
 *                       example: "Format d'ID invalide"
 */
router.get('/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const response = await userManager.fetchById(id); // ← Correction: fetchById
        if (response.success) {
            return res.status(200).send(response);
        }
        return res.status(404).send('Not Found');
    } catch (error) {
        res.status(400).send({
            error: {
                message: error
            }
        });
    }
});

/**
 * @swagger
 * /api/users/{id}:
 *   put:
 *     summary: Mettre à jour un utilisateur
 *     description: Met à jour les informations d'un utilisateur dans la base de données et sur la blockchain. La transaction est atomique - si la mise à jour blockchain échoue, les modifications en base de données sont annulées.
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: L'identifiant unique de l'utilisateur (UUID)
 *         example: "df82cf87-d057-4d9b-ab67-efd62772aa4a"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Nouvelle adresse email de l'utilisateur
 *                 example: "newemail@example.com"
 *               country:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 2
 *                 description: Code pays ISO 3166-1 alpha-2
 *                 example: "FR"
 *               phoneHash:
 *                 type: string
 *                 description: Hash du numéro de téléphone (SHA-256)
 *                 example: "1db8595cc8af5f7a93ef1a518432bea07a336e9c1264d240798418774280b75d"
 *               metadata:
 *                 type: string
 *                 description: Métadonnées additionnelles au format JSON stringifié
 *                 example: "{\"preference\": \"dark_mode\"}"
 *             example:
 *               email: "updated@example.com"
 *               country: "US"
 *               phoneHash: "2ec9876dd8af6f8b94fe2b629543cfa18b447fa0c2755e352980d291bc86a864"
 *               metadata: "{\"theme\": \"dark\"}"
 *     responses:
 *       200:
 *         description: Utilisateur mis à jour avec succès dans la base de données et sur la blockchain
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           format: uuid
 *                           example: "df82cf87-d057-4d9b-ab67-efd62772aa4a"
 *                         email:
 *                           type: string
 *                           example: "updated@example.com"
 *                         country:
 *                           type: string
 *                           example: "US"
 *                         phoneHash:
 *                           type: string
 *                           example: "2ec9876dd8af6f8b94fe2b629543cfa18b447fa0c2755e352980d291bc86a864"
 *                         walletAddress:
 *                           type: string
 *                           example: "0x72c4008df8e5f52F316E14D5E73fC110c641479d"
 *                         metadata:
 *                           type: string
 *                           example: "{\"theme\": \"dark\"}"
 *                         updatedAt:
 *                           type: string
 *                           format: date-time
 *                           example: "2025-10-14T12:45:30.000Z"
 *                     blockchain:
 *                       type: object
 *                       properties:
 *                         hash:
 *                           type: string
 *                           description: Hash de la transaction blockchain
 *                           example: "0xaa5a6cf2cb704e5a53e46870396aeb352ad3d65b807fdc1236db1488855f118c"
 *                         blockNumber:
 *                           type: number
 *                           description: Numéro du bloc où la transaction a été minée
 *                           example: 9409730
 *                         gasUsed:
 *                           type: string
 *                           description: Quantité de gas utilisée
 *                           example: "30118"
 *                         status:
 *                           type: number
 *                           description: Statut de la transaction (1 = succès, 0 = échec)
 *                           example: 1
 *                 timestamp:
 *                   type: number
 *                   example: 1760442016703
 *       400:
 *         description: Erreur de validation ou erreur lors de la mise à jour
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: object
 *                   properties:
 *                     message:
 *                       type: string
 *                       example: "Blockchain update failed: transaction reverted"
 *       401:
 *         description: Non autorisé - Token manquant ou invalide
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: object
 *                   properties:
 *                     message:
 *                       type: string
 *                       example: "Token d'authentification manquant ou invalide"
 *       404:
 *         description: Utilisateur non trouvé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 error:
 *                   type: string
 *                   example: "User not found"
 *                 timestamp:
 *                   type: number
 *                   example: 1760442016703
 */
router.put('/:id', async (req, res) => {
    try {
        const data = req.body;
        const id = req.params.id;

        const response = await userManager.updateUser(id, data);

        if (response.success) {
            return res.status(200).send(response);
        }

        return res.status(404).send(response);

    } catch (error: any) {
        res.status(400).send({
            error: {
                message: error.message || 'Update failed'
            }
        });
    }
});

export { router as userRouter };