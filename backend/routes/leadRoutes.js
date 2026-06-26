import express from 'express';
import {
  getLeads,
  getLeadById,
  createLead,
  updateLead,
  deleteLead,
  importLeads,
  exportLeads,
  getLeadActivity,
  createLeadCapturedExternally,
} from '../controllers/leadController.js';
import { authMiddleware, managerMiddleware, agentMiddleware } from '../middleware/authMiddleware.js';
import { leadValidator } from '../validators/leadValidator.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import upload from '../services/uploadService.js';

const router = express.Router();

router.post('/capture', leadValidator, validateRequest, createLeadCapturedExternally);

router.get('/', authMiddleware, agentMiddleware, getLeads);
router.get('/export', authMiddleware, managerMiddleware, exportLeads);
router.get('/:id', authMiddleware, agentMiddleware, getLeadById);
router.get('/:id/activity', authMiddleware, agentMiddleware, getLeadActivity);
router.post('/', authMiddleware, agentMiddleware, leadValidator, validateRequest, createLead);
router.put('/:id', authMiddleware, agentMiddleware, leadValidator, validateRequest, updateLead);
router.delete('/:id', authMiddleware, managerMiddleware, deleteLead);
router.post('/import', authMiddleware, managerMiddleware, upload.single('file'), importLeads);

export default router;
