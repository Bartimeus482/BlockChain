
/**
 * @swagger
 * components:
 *   schemas:
 *     BankAccount:
 *       type: object
 *       properties:
 *         accountNumber:
 *           type: string
 *           description: The bank account number of the beneficiary.
 *         bankName:
 *           type: string
 *           description: The name of the bank.
 *         swiftCode:
 *           type: string
 *           description: The SWIFT code of the bank.
 *     CreateBeneficiaryRequest:
 *       type: object
 *       required:
 *         - name
 *         - country
 *       properties:
 *         name:
 *           type: string
 *           description: The name of the beneficiary.
 *         email:
 *           type: string
 *           description: The email address of the beneficiary.
 *         phoneNumber:
 *           type: string
 *           description: The phone number of the beneficiary.
 *         address:
 *           type: string
 *           description: The address of the beneficiary.
 *         country:
 *           type: string
 *           description: The country of the beneficiary.
 *         bankAccount:
 *           $ref: '#/components/schemas/BankAccount'
 *         walletAddress:
 *           type: string
 *           description: The wallet address of the beneficiary.
 *         metadata:
 *           type: object
 *           description: Additional metadata for the beneficiary.
 */

