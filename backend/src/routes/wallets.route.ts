import { authenticateToken } from "../middleware/middleware";
import express, { Request, Response } from "express";
import { MultiWalletService } from "../services/MultiWalletService";
const router = express.Router();

const blockchain = new (require('../services/BlockchainService').BlockchainService)();
const walletService = new MultiWalletService(blockchain);

/**
 * @swagger
 * tags:
 *   name: Wallets
 *   description: Wallet management
 */

/**
 * @swagger
 * /wallets:
 *   post:
 *     summary: Create a new wallet
 *     tags: [Wallets]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       201:
 *         description: Wallet created successfully
 *       400:
 *         description: Bad request
 *       500:
 *         description: Server error
 */
router.post('/wallets', authenticateToken, async (req: any, res: Response) => {
    try {
        const userId = req.user.id;
        const result = await walletService.createWallet(req.body, userId);
        const status = result.success ? 201 : 400;
        res.status(status).json(result);
    } catch (error: any) {
        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: Date.now()
        });
    }
});

/**
 * @swagger
 * /wallets/{id}/update:
 *   post:
 *     summary: Update a wallet
 *     tags: [Wallets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: Wallet ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               label:
 *                 type: string
 *     responses:
 *       200:
 *         description: Wallet updated successfully
 *       400:
 *         description: Bad request
 *       500:
 *         description: Server error
 */
router.post('/wallets/:id/update', authenticateToken, async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { label } = req.body;
        const result = await walletService.updateWallet(req.body);
        const status = result.success ? 200 : 400;
        res.status(status).json(result);
    } catch (error: any) {
        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: Date.now()
        });
    }
});

/**
 * @swagger
 * /wallets/{id}:
 *   get:
 *     summary: Get wallet info
 *     tags: [Wallets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: Wallet ID
 *     responses:
 *       200:
 *         description: Wallet info retrieved
 *       404:
 *         description: Wallet not found
 *       500:
 *         description: Server error
 */
router.get('/wallets/:id', authenticateToken, async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await walletService.getWalletInfo(id);
        const status = result.success ? 200 : 404;
        res.status(status).json(result);
    } catch (error: any) {
        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: Date.now()
        });
    }
});

/**
 * @swagger
 * /wallets/user/{id}:
 *   get:
 *     summary: Get all wallets for a user
 *     tags: [Wallets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: User ID
 *     responses:
 *       200:
 *         description: Wallets retrieved
 *       404:
 *         description: No wallets found
 *       500:
 *         description: Server error
 */
router.get('/wallets/user/:id', authenticateToken, async (req: any, res: Response) => {
    try {
        const { id } = req.params;
        const result = await walletService.getUserWallets(id);
        const status = result.success ? 200 : 404;
        res.status(status).json(result);
    } catch (error: any) {
        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: Date.now()
        });
    }
});

/**
 * @swagger
 * /wallets/user/{address}/detail:
 *   get:
 *     summary: Get detailed wallets info for a user address
 *     tags: [Wallets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: address
 *         schema:
 *           type: string
 *         required: true
 *         description: User address
 *     responses:
 *       200:
 *         description: Wallet details retrieved
 *       404:
 *         description: No wallet details found
 *       500:
 *         description: Server error
 */
router.get('/wallets/user/:address/detail', authenticateToken, async (req: any, res: Response) => {
    try {
        const { address } = req.params;
        const result = await walletService.getUserWalletsDetails(address);
        const status = result.success ? 200 : 404;
        res.status(status).json(result);
    } catch (error: any) {
        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: Date.now()
        });
    }
});

export default router;





