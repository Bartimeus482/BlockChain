// src/config/components.ts

/**
 * @openapi
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *
 *   schemas:
 *     RegisterRequest:
 *       type: object
 *       required:
 *         - firstName
 *         - lastName
 *         - email
 *         - password
 *         - country
 *         - phoneNumber
 *         - metadata
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           example: user@example.com
 *         password:
 *           type: string
 *           example: strongPassword123
 *         firstName:
 *           type: string
 *           example: John
 *         lastName:
 *           type: string
 *           example: Doe
 *         country:
 *           type: string
 *           example: France
 *         phoneNumber:
 *           type: string
 *           example: "+33612345678"
 *         metadata:
 *           type: object
 *
 *     LoginRequest:
 *       type: object
 *       required:
 *         - email
 *         - password
 *       properties:
 *         email:
 *           type: string
 *         password:
 *           type: string
 *
 *     SiweVerifyRequest:
 *       type: object
 *       required:
 *         - message
 *         - signature
 *       properties:
 *         message:
 *           type: string
 *         signature:
 *           type: string
 *         nonce:
 *           type: string
 *
 *     OtpRequest:
 *       type: object
 *       required:
 *         - phoneNumber
 *       properties:
 *         phoneNumber:
 *           type: string
 *           example: "+33612345678"
 *
 *     OtpVerifyRequest:
 *       type: object
 *       required:
 *         - token
 *         - code
 *       properties:
 *         token:
 *           type: string
 *         code:
 *           type: string
 *
 *     OtpResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         token:
 *           type: string
 *         ttl:
 *           type: integer
 *
 *     AuthResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         token:
 *           type: string
 *         user:
 *           type: object
 *           properties:
 *             id:
 *               type: string
 *             email:
 *               type: string
 *
 *     MeResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         user:
 *           type: object
 *           properties:
 *             id:
 *               type: string
 *             email:
 *               type: string
 *             roles:
 *               type: array
 *               items:
 *                 type: string
 *
 *     KycSubmitRequest:
 *       type: object
 *       required:
 *         - firstName
 *         - lastName
 *       properties:
 *         firstName:
 *           type: string
 *         lastName:
 *           type: string
 *         country:
 *           type: string
 *         documents:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *               url:
 *                 type: string
 *         metadata:
 *           type: object
 *
 *     GenericSuccess:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         message:
 *           type: string
 *
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         error:
 *           type: string
 *         timestamp:
 *           type: integer
 */

export {}; // évite les erreurs TypeScript — fichier présent uniquement pour JSDoc
