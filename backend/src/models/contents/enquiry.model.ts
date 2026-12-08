import { Schema, model, Document, Types } from 'mongoose';

export const ENQUIRY_CATEGORIES = [
  'Account & Login',
  'Listing Related',
  'Property Enquiry',
  'Report a Listing',
  'Technical Support',
  'Business & Partnerships',
  'Other',
] as const;

export type EnquiryCategory = (typeof ENQUIRY_CATEGORIES)[number];

export const ENQUIRY_STATUSES = [
  'new',
  'read',
  'in_progress',
  'resolved',
  'closed',
] as const;

export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export interface IEnquiry extends Document {
  _id: Types.ObjectId;
  name: string;
  countryCode: string;
  countryIso2?: string;
  mobile: string;
  email?: string;
  category: EnquiryCategory;
  message: string;
  agreedToContact: boolean;
  status: EnquiryStatus;
  adminNotes?: string;
  readAt?: Date;
  resolvedBy?: Types.ObjectId;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const enquirySchema = new Schema<IEnquiry>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [120, 'Name cannot exceed 120 characters'],
    },
    countryCode: {
      type: String,
      required: [true, 'Country code is required'],
      trim: true,
      default: '+91',
    },
    countryIso2: {
      type: String,
      trim: true,
      lowercase: true,
      default: 'in',
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    category: {
      type: String,
      enum: ENQUIRY_CATEGORIES,
      required: [true, 'Enquiry category is required'],
      index: true,
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    agreedToContact: {
      type: Boolean,
      required: [true, 'Consent to be contacted is required'],
      default: true,
    },
    status: {
      type: String,
      enum: ENQUIRY_STATUSES,
      default: 'new',
      index: true,
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Admin notes cannot exceed 2000 characters'],
    },
    readAt: {
      type: Date,
    },
    resolvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'Admin',
    },
    resolvedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

enquirySchema.index({ status: 1, createdAt: -1 });
enquirySchema.index({ category: 1, createdAt: -1 });
enquirySchema.index({ createdAt: -1 });

export const Enquiry = model<IEnquiry>('Enquiry', enquirySchema);
