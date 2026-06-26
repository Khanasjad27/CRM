import express from 'express';
import {
  getUsers,
  getProfile,
  updateProfile,
  updateUser,
  deleteUser,
} from '../controllers/userController.js';
import { authMiddleware, adminMiddleware, managerMiddleware } from '../middleware/authMiddleware.js';
import upload from '../services/uploadService.js';

const router = express.Router();

router.get('/', authMiddleware, managerMiddleware, getUsers);
router.get('/profile', authMiddleware, getProfile);
router.put('/profile', authMiddleware, upload.single('avatar'), updateProfile);
router.put('/:id', authMiddleware, adminMiddleware, updateUser);
router.delete('/:id', authMiddleware, adminMiddleware, deleteUser);

export default router;
