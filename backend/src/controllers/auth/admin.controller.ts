import { Request, Response } from 'express';

import { Admin } from '../../models/auth/admin.model';
import { AdminSession } from '../../models/auth/adminSession.model';
import { User } from '../../models/auth/user.model';

import { comparePassword, hashPassword, hashSecret } from '../../utils/password.util';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../../utils/token.util';
import {
  ADMIN_ACCESS_TOKEN_COOKIE_NAME,
  ADMIN_REFRESH_TOKEN_COOKIE_NAME,
  setAdminAuthCookies,
  clearAdminAuthCookies,
  getAccessTokenCookieOptions,
  parseDurationToMs,
} from '../../utils/cookie.util';
import { config } from '../../config/env';
import { sendSuccess, sendError } from '../../utils/response.util';
import { logger } from '../../utils/logger.util';
import { adminDeletionService } from '../../services/deletion';

/**
 * Admin Login
 * POST /api/admin/auth/login
 */
export const adminLogin = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { email, password } = req.body;

    const admin = await Admin.findOne({ email: email.toLowerCase(), isDeleted: false }).select(
      '+password'
    );

    if (!admin) {
      return sendError(res, 'Invalid admin credentials', 401);
    }

    if (admin.status !== 'active') {
      return sendError(res, `Admin account is ${admin.status}`, 403);
    }

    const isMatch = await comparePassword(password, admin.password || '');
    if (!isMatch) {
      return sendError(res, 'Invalid admin credentials', 401);
    }

    // Generate Admin JWT tokens
    const accessToken = generateAccessToken({
      adminId: admin._id.toString(),
      role: admin.role,
      type: 'admin',
    });

    const refreshToken = generateRefreshToken({
      id: admin._id.toString(),
      type: 'admin',
    });

    const refreshTokenHash = hashSecret(refreshToken);
    const refreshTtlMs = parseDurationToMs(config.jwtRefreshExpiresIn, 30 * 24 * 60 * 60 * 1000);

    // Save admin session
    await AdminSession.create({
      adminId: admin._id,
      refreshTokenHash,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      expiresAt: new Date(Date.now() + refreshTtlMs),
    });

    admin.lastLoginAt = new Date();
    await admin.save();

    setAdminAuthCookies(res, accessToken, refreshToken);

    const adminData = admin.toObject();
    delete adminData.password;

    logger.info(`Admin logged in successfully: ${admin._id}`);

    return sendSuccess(res, 'Admin logged in successfully', {
      admin: adminData,
      accessToken,
      refreshToken,
    });
  } catch (error) {
    logger.error('[AdminController] Admin login error:', error);
    return sendError(res, 'Admin login failed', 500);
  }
};

/**
 * Refresh Admin Access Token using HTTP-only Refresh Token Cookie
 * POST /api/admin/auth/refresh-token
 */
export const refreshAdminToken = async (req: Request, res: Response): Promise<Response> => {
  try {
    const token = req.cookies?.[ADMIN_REFRESH_TOKEN_COOKIE_NAME];
    if (!token) {
      return sendError(res, 'Admin refresh token missing', 401);
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      clearAdminAuthCookies(res);
      return sendError(res, 'Invalid or expired admin refresh token', 401);
    }

    if (!decoded || decoded.type !== 'admin' || !decoded.id) {
      clearAdminAuthCookies(res);
      return sendError(res, 'Invalid admin refresh token payload', 401);
    }

    const refreshTokenHash = hashSecret(token);
    const session = await AdminSession.findOne({
      adminId: decoded.id,
      refreshTokenHash,
      isRevoked: false,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      clearAdminAuthCookies(res);
      return sendError(res, 'Admin session expired or revoked', 401);
    }

    const admin = await Admin.findById(decoded.id);
    if (!admin || admin.isDeleted) {
      clearAdminAuthCookies(res);
      return sendError(res, 'Admin account not found or deleted', 401);
    }

    if (admin.status !== 'active') {
      clearAdminAuthCookies(res);
      return sendError(res, `Admin account is ${admin.status}`, 403);
    }

    session.lastUsedAt = new Date();
    await session.save();

    const newAccessToken = generateAccessToken({
      adminId: admin._id.toString(),
      role: admin.role,
      type: 'admin',
    });

    res.cookie(ADMIN_ACCESS_TOKEN_COOKIE_NAME, newAccessToken, getAccessTokenCookieOptions());

    return sendSuccess(res, 'Admin token refreshed successfully');
  } catch (error) {
    logger.error('[AdminController] Failed to refresh admin token:', error);
    return sendError(res, 'Failed to refresh admin token', 500);
  }
};

/**
 * Get Authenticated Admin Profile
 * GET /api/admin/auth/me
 */
export const getAdminProfile = async (req: Request, res: Response): Promise<Response> => {
  try {
    if (!req.admin) {
      return sendError(res, 'Admin authentication required', 401);
    }

    return sendSuccess(res, 'Admin profile fetched successfully', req.admin);
  } catch (error) {
    logger.error('[AdminController] Failed to fetch admin profile:', error);
    return sendError(res, 'Failed to fetch admin profile', 500);
  }
};

/**
 * Admin Logout
 * POST /api/admin/auth/logout
 */
export const adminLogout = async (req: Request, res: Response): Promise<Response> => {
  try {
    const token = req.cookies?.[ADMIN_REFRESH_TOKEN_COOKIE_NAME];
    if (token) {
      const refreshTokenHash = hashSecret(token);
      await AdminSession.updateMany(
        { refreshTokenHash, isRevoked: false },
        { isRevoked: true }
      );
    } else if (req.admin?._id) {
      await AdminSession.updateMany(
        { adminId: req.admin._id, isRevoked: false },
        { isRevoked: true }
      );
    }

    clearAdminAuthCookies(res);
    return sendSuccess(res, 'Admin logged out successfully');
  } catch (error) {
    logger.error('[AdminController] Admin logout error:', error);
    clearAdminAuthCookies(res);
    return sendSuccess(res, 'Admin logged out successfully');
  }
};

/**
 * Get dashboard statistics
 * GET /api/admin/dashboard/stats
 */
export const getDashboardStats = async (_req: Request, res: Response): Promise<Response> => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [
      totalUsers,
      activeUsers,
      inactiveUsers,
      deletedUsers,
      verifiedUsers,
      pendingUsers,
      newUsersToday,
      newUsersThisMonth,
      totalAdmins,
    ] = await Promise.all([
      User.countDocuments({ isDeleted: false }),
      User.countDocuments({ accountStatus: 'active', isDeleted: false }),
      User.countDocuments({ accountStatus: 'inactive', isDeleted: false }),
      User.countDocuments({ isDeleted: true }),
      User.countDocuments({ profileVerified: true, isDeleted: false }),
      User.countDocuments({ verificationStatus: 'pending', isDeleted: false }),
      User.countDocuments({ createdAt: { $gte: todayStart }, isDeleted: false }),
      User.countDocuments({ createdAt: { $gte: monthStart }, isDeleted: false }),
      Admin.countDocuments({ isDeleted: false }),
    ]);

    return sendSuccess(res, 'Dashboard statistics fetched successfully', {
      totalUsers,
      activeUsers,
      inactiveUsers,
      blockedUsers: inactiveUsers,
      pendingUsers,
      deletedUsers,
      verifiedUsers,
      newUsersToday,
      newUsersThisMonth,
      totalAdmins,
    });
  } catch (error) {
    logger.error('[AdminController] Failed to fetch dashboard stats:', error);
    return sendError(res, 'Failed to fetch dashboard statistics', 500);
  }
};

/**
 * Create new Admin user in Admin model (Super Admin restricted)
 * POST /api/admin/admins
 */
export const createAdmin = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { name, email, password, role } = req.body;

    const existingAdmin = await Admin.findOne({ email: email.toLowerCase(), isDeleted: false });
    if (existingAdmin) {
      return sendError(res, 'Admin with this email already exists', 409);
    }

    // Enforce strictly one Super Admin account limit
    if (role === 'super_admin') {
      const existingSuperAdmin = await Admin.findOne({ role: 'super_admin', isDeleted: false });
      if (existingSuperAdmin) {
        return sendError(res, 'Only one Super Admin account is allowed in the system', 400);
      }
    }

    const hashedPassword = await hashPassword(password);

    const newAdmin = await Admin.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
      status: 'active',
    });

    const result = newAdmin.toObject();
    delete result.password;

    logger.info(`New Admin account created by ${req.admin?._id}: ${newAdmin._id}`);

    return sendSuccess(res, 'Admin account created successfully', result, 201);
  } catch (error) {
    logger.error('[AdminController] Failed to create admin account:', error);
    return sendError(res, 'Failed to create admin account', 500);
  }
};

/**
 * Get all Admin staff users (Super Admin restricted)
 * GET /api/admin/admins
 */
export const getAdmins = async (req: Request, res: Response): Promise<Response> => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 10;
    const skip = (page - 1) * limit;

    const { search, status, role, isDeleted, sortBy = 'createdAt', order = 'desc' } = req.query;

    const query: any = {};

    if (status === 'deleted' || isDeleted === 'true') {
      query.isDeleted = true;
    } else if (status === 'active') {
      query.status = 'active';
      query.isDeleted = false;
    } else if (status === 'inactive') {
      query.status = 'inactive';
      query.isDeleted = false;
    } else if (isDeleted === 'false') {
      query.isDeleted = false;
    }
    // When status is 'all' or isDeleted is 'all', all entries (active, inactive, deleted) are included in normal list!

    if (role && role !== 'all') {
      query.role = role;
    }

    if (search) {
      const searchRegex = new RegExp(search as string, 'i');
      query.$or = [{ name: searchRegex }, { email: searchRegex }];
    }

    const sortOrder = order === 'asc' ? 1 : -1;
    const sortOptions: any = { [sortBy as string]: sortOrder };

    const total = await Admin.countDocuments(query);
    const admins = await Admin.find(query)
      .select('-password')
      .sort(sortOptions)
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(total / limit) || 1;

    return sendSuccess(res, 'Admins list fetched successfully', {
      admins,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (error) {
    logger.error('[AdminController] Failed to fetch admins list:', error);
    return sendError(res, 'Failed to fetch admins list', 500);
  }
};

/**
 * Update Admin staff user (Super Admin restricted)
 * PATCH /api/admin/admins/:adminId
 */
export const updateAdmin = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { adminId } = req.params;
    const { name, role, status } = req.body;

    const adminToUpdate = await Admin.findById(adminId);
    if (!adminToUpdate || adminToUpdate.isDeleted) {
      return sendError(res, 'Admin account not found', 404);
    }

    // Enforce single Super Admin constraint
    if (role === 'super_admin' && adminToUpdate.role !== 'super_admin') {
      const existingSuperAdmin = await Admin.findOne({ role: 'super_admin', isDeleted: false });
      if (existingSuperAdmin) {
        return sendError(res, 'Only one Super Admin account is allowed in the system', 400);
      }
    }

    if (role === 'admin' && adminToUpdate.role === 'super_admin') {
      const superAdminCount = await Admin.countDocuments({ role: 'super_admin', isDeleted: false });
      if (superAdminCount <= 1) {
        return sendError(res, 'Cannot demote the only Super Admin account', 400);
      }
    }

    if (name) adminToUpdate.name = name;
    if (role) adminToUpdate.role = role;
    if (status) adminToUpdate.status = status;

    await adminToUpdate.save();

    if (status === 'inactive') {
      await AdminSession.updateMany({ adminId }, { isRevoked: true });
    }

    const result = adminToUpdate.toObject();
    delete result.password;

    logger.info(`Admin account ${adminId} updated by ${req.admin?._id}`);

    return sendSuccess(res, 'Admin account updated successfully', result);
  } catch (error) {
    logger.error('[AdminController] Failed to update admin account:', error);
    return sendError(res, 'Failed to update admin account', 500);
  }
};

/**
 * Activate Admin staff user
 * PATCH /api/admin/admins/:adminId/activate
 */
export const activateAdmin = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { adminId } = req.params;

    const adminToUpdate = await Admin.findById(adminId);
    if (!adminToUpdate) {
      return sendError(res, 'Admin account not found', 404);
    }

    adminToUpdate.status = 'active';
    adminToUpdate.isDeleted = false;
    adminToUpdate.deletedAt = undefined;
    await adminToUpdate.save();

    if (status === 'inactive') {
      await AdminSession.updateMany({ adminId }, { isRevoked: true });
    }

    logger.info(`Admin account ${adminId} activated by ${req.admin?._id}`);

    return sendSuccess(res, 'Admin account activated successfully');
  } catch (error) {
    logger.error('[AdminController] Failed to activate admin account:', error);
    return sendError(res, 'Failed to activate admin account', 500);
  }
};

/**
 * Deactivate Admin staff user
 * PATCH /api/admin/admins/:adminId/deactivate
 */
export const deactivateAdmin = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { adminId } = req.params;

    if (adminId === req.admin?._id.toString()) {
      return sendError(res, 'Cannot deactivate your own account', 400);
    }

    const adminToUpdate = await Admin.findById(adminId);
    if (!adminToUpdate || adminToUpdate.isDeleted) {
      return sendError(res, 'Admin account not found', 404);
    }

    if (adminToUpdate.role === 'super_admin') {
      const activeSuperAdmins = await Admin.countDocuments({ role: 'super_admin', status: 'active', isDeleted: false });
      if (activeSuperAdmins <= 1) {
        return sendError(res, 'Cannot deactivate the only active Super Admin account', 400);
      }
    }

    adminToUpdate.status = 'inactive';
    await adminToUpdate.save();

    if (status === 'inactive') {
      await AdminSession.updateMany({ adminId }, { isRevoked: true });
    }

    await AdminSession.updateMany({ adminId }, { isRevoked: true });

    logger.info(`Admin account ${adminId} deactivated by ${req.admin?._id}`);

    return sendSuccess(res, 'Admin account deactivated successfully');
  } catch (error) {
    logger.error('[AdminController] Failed to deactivate admin account:', error);
    return sendError(res, 'Failed to deactivate admin account', 500);
  }
};

/**
 * Soft delete Admin staff user (Super Admin restricted)
 * DELETE /api/admin/admins/:adminId
 */
export const deleteAdmin = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { adminId } = req.params;

    if (adminId === req.admin?._id.toString()) {
      return sendError(res, 'Cannot delete your own super admin account', 400);
    }

    const adminToDelete = await Admin.findById(adminId);
    if (!adminToDelete || adminToDelete.isDeleted) {
      return sendError(res, 'Admin account not found', 404);
    }

    if (adminToDelete.role === 'super_admin') {
      const superAdminCount = await Admin.countDocuments({ role: 'super_admin', isDeleted: false });
      if (superAdminCount <= 1) {
        return sendError(res, 'Cannot delete the only Super Admin account', 400);
      }
    }

    adminToDelete.isDeleted = true;
    adminToDelete.status = 'inactive';
    adminToDelete.deletedAt = new Date();
    await adminToDelete.save();

    await AdminSession.updateMany({ adminId }, { isRevoked: true });

    logger.info(`Admin account ${adminId} soft-deleted by ${req.admin?._id}`);

    return sendSuccess(res, 'Admin account deleted successfully');
  } catch (error) {
    logger.error('[AdminController] Failed to delete admin account:', error);
    return sendError(res, 'Failed to delete admin account', 500);
  }
};

/**
 * Hard delete Admin staff user (Super Admin restricted)
 * DELETE /api/admin/admins/:adminId/hard
 */
export const hardDeleteAdmin = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { adminId } = req.params;

    await adminDeletionService.hardDeleteAdminCascade(adminId, req.admin?._id);

    logger.info(`Admin account ${adminId} permanently hard-deleted by ${req.admin?._id}`);

    return sendSuccess(res, 'Admin staff account permanently deleted successfully');
  } catch (error: any) {
    if (error.statusCode === 400 || error.statusCode === 404) {
      return sendError(res, error.message, error.statusCode);
    }
    logger.error('[AdminController] Failed to hard delete admin account:', error);
    return sendError(res, error.message || 'Failed to hard delete admin account', 500);
  }
};

/**
 * Restore soft-deleted Admin staff user (Super Admin restricted)
 * PATCH /api/admin/admins/:adminId/restore
 */
export const restoreAdmin = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { adminId } = req.params;

    const adminToRestore = await Admin.findById(adminId);
    if (!adminToRestore) {
      return sendError(res, 'Admin account not found', 404);
    }

    adminToRestore.isDeleted = false;
    adminToRestore.status = 'active';
    adminToRestore.deletedAt = undefined;
    await adminToRestore.save();

    logger.info(`Admin account ${adminId} restored by ${req.admin?._id}`);

    return sendSuccess(res, 'Admin account restored successfully');
  } catch (error) {
    logger.error('[AdminController] Failed to restore admin account:', error);
    return sendError(res, 'Failed to restore admin account', 500);
  }
};
