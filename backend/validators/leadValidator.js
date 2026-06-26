import { body } from 'express-validator';
import mongoose from 'mongoose';

export const leadValidator = [
  body('name').notEmpty().withMessage('Lead name is required').trim(),
  body('email').isEmail().withMessage('Must be a valid email address').normalizeEmail(),
  body('phone').optional().trim(),
  body('company').optional().trim(),
  body('source').optional().trim(),
  body('status').optional().isIn(['Cold', 'Cool', 'Hot']).withMessage('Status must be Cold, Cool, or Hot'),
  body('score').optional().isInt({ min: 0, max: 100 }).withMessage('Score must be between 0 and 100'),
  body('assignedTo')
    .optional({ nullable: true })
    .custom((value) => {
      if (value && value !== '' && !mongoose.Types.ObjectId.isValid(value)) {
        throw new Error('Invalid user ID format for assignment');
      }
      return true;
    }),
  body('notes').optional().trim(),
];
