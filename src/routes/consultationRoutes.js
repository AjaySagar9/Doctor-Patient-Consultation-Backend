import express from 'express';
import { body } from 'express-validator';
import { 
  createConsultation, 
  getConsultations, 
  getConsultationById, 
  updateConsultationStatus,
  sendMessage,
  getMessages
} from '../controllers/consultationController.js';
import { authenticate, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.use(authenticate);

/**
 * @swagger
 * /consultations:
 *   post:
 *     summary: Create a new consultation
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - doctorId
 *             properties:
 *               doctorId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Created
 */
router.post('/', restrictTo('PATIENT'), validate([
  body('doctorId').notEmpty().withMessage('Doctor ID is required')
]), createConsultation);

/**
 * @swagger
 * /consultations:
 *   get:
 *     summary: Get all consultations for logged in user
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of consultations
 */
router.get('/', getConsultations);

/**
 * @swagger
 * /consultations/{id}:
 *   get:
 *     summary: Get consultation by ID
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Consultation details
 */
router.get('/:id', getConsultationById);

/**
 * @swagger
 * /consultations/{id}/status:
 *   patch:
 *     summary: Update consultation status
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, ACTIVE, COMPLETED]
 *     responses:
 *       200:
 *         description: Status updated
 */
router.patch('/:id/status', restrictTo('DOCTOR'), validate([
  body('status').isIn(['PENDING', 'ACTIVE', 'COMPLETED']).withMessage('Invalid status')
]), updateConsultationStatus);

/**
 * @swagger
 * /consultations/{id}/messages:
 *   post:
 *     summary: Send a message in a consultation
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *     responses:
 *       201:
 *         description: Message sent
 */
router.post('/:id/messages', validate([
  body('message').notEmpty().withMessage('Message is required')
]), sendMessage);

/**
 * @swagger
 * /consultations/{id}/messages:
 *   get:
 *     summary: Get messages for a consultation
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of messages
 */
router.get('/:id/messages', getMessages);

export default router;
