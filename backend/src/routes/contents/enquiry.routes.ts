import { Router } from 'express';
import {
  createEnquiry,
  getEnquiries,
  getEnquiryById,
  updateEnquiryStatus,
  deleteEnquiry,
} from '../../controllers/contents/enquiry.controller';
import { authenticateAdmin } from '../../middlewares/admin.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  createEnquirySchema,
  getEnquiriesQuerySchema,
  updateEnquiryStatusSchema,
} from '../../validations/contents/enquiry.validation';

const router = Router();

// Public callback / enquiry submission
router.post('/', validate(createEnquirySchema), createEnquiry);

// Admin enquiry management
router.get('/', authenticateAdmin, validate(getEnquiriesQuerySchema), getEnquiries);
router.get('/:id', authenticateAdmin, getEnquiryById);
router.patch(
  '/:id/status',
  authenticateAdmin,
  validate(updateEnquiryStatusSchema),
  updateEnquiryStatus
);
router.delete('/:id', authenticateAdmin, deleteEnquiry);

export default router;
