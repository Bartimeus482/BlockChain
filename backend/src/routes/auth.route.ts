import express, { Request, Response } from 'express';
import { AuthService } from '../services/AuthService';
import { UserManagerService } from '../services/UserManagerService';
import { authenticateToken } from '../middleware/middleware';
import { BlockchainService } from '../services/BlockchainService';
const router = express.Router();


//const blockchain = new (require('../services/BlockchainService').BlockchainService)();
const blockchain = new BlockchainService();
const userManager = new UserManagerService(blockchain);
const authService = new AuthService(blockchain, userManager);

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Enregistrement d'un utilisateur
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       '201':
 *         description: Utilisateur créé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       '400':
 *         description: Requête invalide
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/register', async (req: Request, res: Response) => {
    console.log('Register request received:', req.body);
    try {
        const result = await authService.register(req.body);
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
 * @openapi
 * /auth/login:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Connexion (email / password)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       '200':
 *         description: Connexion réussie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       '401':
 *         description: Identifiants invalides
 */
router.post('/auth/login', async (req: Request, res: Response) => {
    try {
        const result = await authService.login(req.body);
        const status = result.success ? 200 : 401;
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
 * @openapi
 * /auth/siwe/verify:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Vérification SIWE (Sign-In With Ethereum)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SiweVerifyRequest'
 *     responses:
 *       '200':
 *         description: SIWE vérifié
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       '401':
 *         description: Signature invalide
 */
router.post('/auth/siwe/verify', async (req: Request, res: Response) => {
    try {
        const result = await authService.siweVerify(req.body);
        const status = result.success ? 200 : 401;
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
 * @openapi
 * /auth/otp:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Demander un OTP
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/OtpRequest'
 *     responses:
 *       '200':
 *         description: OTP envoyé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/OtpResponse'
 */
router.post('/auth/otp', async (req: Request, res: Response) => {
    try {
        const { phoneNumber } = req.body;
        const result = await authService.sendOtp(phoneNumber);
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
 * @openapi
 * /auth/otp/verify:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Vérifier l'OTP
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/OtpVerifyRequest'
 *     responses:
 *       '200':
 *         description: OTP valide
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 */
router.post('/auth/otp/verify', async (req: Request, res: Response) => {
    try {
        const { token, code } = req.body;
        const result = await authService.verifyOtp(token, code);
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
 * @openapi
 * /me:
 *   get:
 *     tags:
 *       - User
 *     summary: Récupérer l'utilisateur connecté
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Informations utilisateur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MeResponse'
 */
router.get('/me', authenticateToken, async (req: any, res: Response) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader.split(' ')[1];
        const result = await authService.getMe(token);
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
 * @openapi
 * /kyc/submit:
 *   post:
 *     tags:
 *       - User
 *     summary: Soumettre KYC
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/KycSubmitRequest'
 *     responses:
 *       '200':
 *         description: KYC soumis
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/GenericSuccess'
 */
router.post('/kyc/submit', authenticateToken, async (req: any, res: Response) => {
    try {
        const userId = req.user.id;
        const result = await authService.submitKyc(userId, req.body);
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

export { router as authRouter };