
import { Router, Request, Response } from 'express';
import { BeneficiaryService } from '../services/BeneficiaryService';

const beneficiaryService = new BeneficiaryService();
const router = Router();
/**
 * @swagger
 * tags:
 *   name: Beneficiaries
 *   description: API endpoints for managing beneficiaries
 */

/**
 * @swagger
 * /beneficiaries:
 *   post:
 *     summary: Create a new beneficiary
 *     tags: [Beneficiaries]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateBeneficiaryRequest'
 *     responses:
 *       201:
 *         description: Beneficiary created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CreateBeneficiaryRequest'
 *       400:
 *         description: Invalid input
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *   get:
*/
router.post('/beneficiaries/:userId', async (req: Request, res: Response) => {
    try {
        const userId = req.params.userId;
        const beneficiary = await beneficiaryService.createBeneficiary(userId, req.body);
        res.status(201).json(beneficiary);
    } catch (error) {
        res.status(400).json({ error: (error as Error).message });
    }
});


/**
 * @swagger
 * /beneficiaries:
 *   get:
 *     summary: Get all beneficiaries
 *     tags: [Beneficiaries]
 *     responses:
 *       200:
 *         description: List of beneficiaries
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/CreateBeneficiaryRequest'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 */
router.get('/beneficiaries/:userId', async (req: Request, res: Response) => {
    try {
        const userId = req.params.userId;
        const beneficiaries = await beneficiaryService.getBeneficiaries(userId);
        res.json(beneficiaries);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

/**
 * @swagger
 * /beneficiaries/{id}:
 *   delete:
 *     summary: Delete a beneficiary by ID
 *     tags: [Beneficiaries]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The beneficiary ID
 *     responses:
 *       204:
 *         description: Beneficiary deleted successfully
 *       404:
 *         description: Beneficiary not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 */
router.delete('/beneficiaries/:userId/beneficiary/:id', async (req: Request, res: Response) => {
    try {
        const userId = req.params.userId;
        await beneficiaryService.deleteBeneficiary(userId, req.params.id);
        res.status(204).send();
    } catch (error) {
        res.status(404).json({ error: (error as Error).message });
    }
});

export default router;