import { Router } from 'express';
import {
  adminLogin,
  refreshAdminToken,
  getAdminProfile,
  adminLogout,
  getDashboardStats,
  createAdmin,
  getAdmins,
  updateAdmin,
  activateAdmin,
  deactivateAdmin,
  deleteAdmin,
  hardDeleteAdmin,
  restoreAdmin,
} from '../../controllers/auth/admin.controller';
import { authenticateAdmin, requireSuperAdmin } from '../../middlewares/admin.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  adminLoginSchema,
  createAdminSchema,
  updateAdminSchema,
} from '../../validations/auth/admin.validation';

const router = Router();

// Public Admin Auth Routes
router.post('/auth/login', validate(adminLoginSchema), adminLogin);
router.post('/auth/refresh-token', refreshAdminToken);
router.post('/auth/logout', adminLogout);

// Protected Admin Routes (Require Admin Auth)
router.use(authenticateAdmin);

router.get('/auth/me', getAdminProfile);
router.get('/dashboard/stats', getDashboardStats);

// Admin Staff Management Routes (Super Admin Only)
router.post('/admins', requireSuperAdmin, validate(createAdminSchema), createAdmin);
router.get('/admins', requireSuperAdmin, getAdmins);
router.patch('/admins/:adminId', requireSuperAdmin, validate(updateAdminSchema), updateAdmin);
router.patch('/admins/:adminId/activate', requireSuperAdmin, activateAdmin);
router.patch('/admins/:adminId/deactivate', requireSuperAdmin, deactivateAdmin);
router.delete('/admins/:adminId/hard', requireSuperAdmin, hardDeleteAdmin);
router.delete('/admins/:adminId', requireSuperAdmin, deleteAdmin);
router.patch('/admins/:adminId/restore', requireSuperAdmin, restoreAdmin);

export default router;
