import { Request, Response } from 'express';
import { Types } from 'mongoose';
import {
  Enquiry,
  ENQUIRY_CATEGORIES,
  ENQUIRY_STATUSES,
  EnquiryStatus,
} from '../../models/contents/enquiry.model';
import { notifyAdmins } from '../../services/notification/notification.service';
import { sendSuccess, sendError } from '../../utils/response.util';
import { logger } from '../../utils/logger.util';

const escapeRegex = (val: string): string =>
  val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Create a callback / support enquiry (Public)
 * POST /api/enquiries
 */
export const createEnquiry = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const {
      name,
      countryCode,
      countryIso2,
      mobile,
      email,
      category,
      message,
      agreedToContact,
    } = req.body;

    const enquiry = await Enquiry.create({
      name: name.trim(),
      countryCode: countryCode || '+91',
      countryIso2: countryIso2 || 'in',
      mobile,
      ...(email ? { email: email.toLowerCase() } : {}),
      category,
      message: message.trim(),
      agreedToContact: Boolean(agreedToContact),
      status: 'new',
    });

    logger.info(
      `[EnquiryController] New enquiry created: ${enquiry._id} (${category})`
    );

    notifyAdmins({
      eventType: 'ADMIN_CONTACT_US_SUBMITTED',
      category: 'ADMINISTRATIVE',
      title: 'New Callback Enquiry Received',
      message: `${enquiry.name} (${enquiry.countryCode} ${enquiry.mobile}) submitted a "${enquiry.category}" enquiry.`,
      actionUrl: '/admin/enquiries',
      data: {
        enquiryId: enquiry._id.toString(),
        name: enquiry.name,
        mobile: `${enquiry.countryCode} ${enquiry.mobile}`,
        email: enquiry.email,
        category: enquiry.category,
      },
      priority: 'HIGH',
    }).catch((err) =>
      logger.warn('[EnquiryController] Failed to notify admins of new enquiry', err)
    );

    return sendSuccess(res, 'Enquiry submitted successfully', enquiry, 201);
  } catch (error: any) {
    logger.error('[EnquiryController] createEnquiry error:', error);
    return sendError(res, 'Failed to submit enquiry', 500);
  }
};

/**
 * Get paginated enquiries with filters & status counts (Admin)
 * GET /api/enquiries
 */
export const getEnquiries = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const status = req.query.status as string | undefined;
    const category = req.query.category as string | undefined;
    const search = req.query.search as string | undefined;

    const page = Math.max(parseInt(req.query.page as string, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit as string, 10) || 20, 1),
      100
    );
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};

    if (status && status !== 'all' && (ENQUIRY_STATUSES as readonly string[]).includes(status)) {
      filter.status = status;
    }

    if (
      category &&
      category !== 'all' &&
      (ENQUIRY_CATEGORIES as readonly string[]).includes(category)
    ) {
      filter.category = category;
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { name: searchRegex },
        { mobile: searchRegex },
        { email: searchRegex },
        { category: searchRegex },
        { message: searchRegex },
      ];
    }

    const [enquiries, total, aggregatedCounts] = await Promise.all([
      Enquiry.find(filter)
        .populate('resolvedBy', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Enquiry.countDocuments(filter),
      Enquiry.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const statusCounts: Record<EnquiryStatus | 'all', number> = {
      all: 0,
      new: 0,
      read: 0,
      in_progress: 0,
      resolved: 0,
      closed: 0,
    };

    for (const row of aggregatedCounts) {
      if (row._id && row._id in statusCounts) {
        statusCounts[row._id as EnquiryStatus] = row.count;
        statusCounts.all += row.count;
      }
    }

    const totalPages = Math.ceil(total / limit) || 1;

    return sendSuccess(res, 'Enquiries fetched successfully', {
      enquiries,
      statusCounts,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error: any) {
    logger.error('[EnquiryController] getEnquiries error:', error);
    return sendError(res, 'Failed to fetch enquiries', 500);
  }
};

/**
 * Get single enquiry details by ID (Admin)
 * GET /api/enquiries/:id
 */
export const getEnquiryById = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid enquiry ID format', 400);
    }

    const enquiry = await Enquiry.findById(id)
      .populate('resolvedBy', 'name email role')
      .lean();

    if (!enquiry) {
      return sendError(res, 'Enquiry not found', 404);
    }

    return sendSuccess(res, 'Enquiry fetched successfully', enquiry);
  } catch (error: any) {
    logger.error('[EnquiryController] getEnquiryById error:', error);
    return sendError(res, 'Failed to fetch enquiry', 500);
  }
};

/**
 * Update enquiry status & optional admin notes (Admin)
 * PATCH /api/enquiries/:id/status
 */
export const updateEnquiryStatus = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid enquiry ID format', 400);
    }

    const { status, adminNotes } = req.body as {
      status: EnquiryStatus;
      adminNotes?: string;
    };

    const enquiry = await Enquiry.findById(id);
    if (!enquiry) {
      return sendError(res, 'Enquiry not found', 404);
    }

    const now = new Date();
    enquiry.status = status;

    if (adminNotes !== undefined) {
      enquiry.adminNotes = adminNotes.trim();
    }

    if (status !== 'new' && !enquiry.readAt) {
      enquiry.readAt = now;
    }

    if (status === 'resolved' || status === 'closed') {
      enquiry.resolvedAt = enquiry.resolvedAt || now;
    } else {
      enquiry.resolvedAt = undefined;
    }

    if (req.admin?._id) {
      enquiry.resolvedBy = req.admin._id;
    }

    await enquiry.save();

    const populated = await Enquiry.findById(enquiry._id)
      .populate('resolvedBy', 'name email role')
      .lean();

    logger.info(
      `[EnquiryController] Enquiry ${id} status updated to ${status} by admin ${req.admin?._id}`
    );

    return sendSuccess(
      res,
      'Enquiry status updated successfully',
      populated || enquiry
    );
  } catch (error: any) {
    logger.error('[EnquiryController] updateEnquiryStatus error:', error);
    return sendError(res, 'Failed to update enquiry status', 500);
  }
};

/**
 * Delete an enquiry (Admin)
 * DELETE /api/enquiries/:id
 */
export const deleteEnquiry = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid enquiry ID format', 400);
    }

    const deleted = await Enquiry.findByIdAndDelete(id);
    if (!deleted) {
      return sendError(res, 'Enquiry not found', 404);
    }

    logger.info(
      `[EnquiryController] Enquiry ${id} deleted by admin ${req.admin?._id}`
    );

    return sendSuccess(res, 'Enquiry deleted successfully');
  } catch (error: any) {
    logger.error('[EnquiryController] deleteEnquiry error:', error);
    return sendError(res, 'Failed to delete enquiry', 500);
  }
};
