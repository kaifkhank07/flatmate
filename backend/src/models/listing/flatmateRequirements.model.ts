import { Schema, model, Document, Types } from 'mongoose';
import { getDescriptionPlainTextLength } from '../../utils/contactFilter';

export type PostType = 'property' | 'partner';

export type FlatmatePropertyType =
  | 'room'
  | 'flat'
  | 'pg'
  | 'shared_apartment';

export type PropertyType = FlatmatePropertyType;

export type PartnerType =
  | 'roommate'
  | 'flatmate';

export type FlatmatePostedBy = 'owner' | 'flatmate' | 'agent' | 'tenant';

export type FacingDirection =
  | 'east'
  | 'west'
  | 'north'
  | 'south'
  | 'north_east'
  | 'north_west'
  | 'south_east'
  | 'south_west';

export type BedroomConfiguration =
  | '1_rk'
  | '1_bhk'
  | '2_bhk'
  | '3_bhk'
  | '4_bhk'
  | '5_bhk'
  | '5_plus_bhk';

export interface IPropertyDetails {
  floor?: number;
  totalFloors?: number;
  facing?: FacingDirection;
  bedrooms?: BedroomConfiguration;
}

export type FurnishingType =
  | 'fully_furnished'
  | 'semi_furnished'
  | 'unfurnished';

export type GenderPreference = 'male' | 'female' | 'other' | 'any';

export type OccupationPreference =
  | 'student'
  | 'working_professional'
  | 'self_employed'
  | 'business_owner'
  | 'freelancer'
  | 'other'
  | 'any';

export type OccupancyPreference =
  | 'any'
  | 'single'
  | 'shared';

export type MaintenanceFrequency =
  | 'monthly'
  | 'yearly'
  | 'included'
  | 'one_time';

export type PostStatus =
  | 'draft'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'blocked'
  | 'closed'
  | 'expired';

export interface IFlatmateRequirement extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;

  location: Types.ObjectId;

  title: string;
  slug: string;
  description: string;

  postType: PostType;
  propertyType?: FlatmatePropertyType;
  partnerType?: PartnerType;
  propertyDetails?: IPropertyDetails;
  area: number;

  rent: number;
  securityDeposit: number;
  maintenanceCharges: {
    amount: number;
    frequency: MaintenanceFrequency;
  };
  furnishing: FurnishingType;
  parking: boolean;
  brokerage: boolean;
  postedBy?: FlatmatePostedBy;

  availableFrom: Date;
  genderPreference: GenderPreference;
  occupancyPreference?: OccupancyPreference;
  occupationPreference: OccupationPreference;

  userPreferences: Types.ObjectId[];
  amenities: Types.ObjectId[];

  images: Types.ObjectId[];
  videos: Types.ObjectId[];

  status: PostStatus;
  rejectionReason?: string;

  favoriteCount: number;

  approvedAt?: Date;
  publishedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

const flatmateRequirementSchema = new Schema<IFlatmateRequirement>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },

    location: {
      type: Schema.Types.ObjectId,
      ref: 'Location',
      required: [true, 'Location ID is required'],
      index: true,
    },

    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },

    slug: {
      type: String,
      required: [true, 'Slug is required'],
      unique: true,
      trim: true,
      lowercase: true,
    },

    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      validate: {
        validator: (val: string) => !val || getDescriptionPlainTextLength(val) <= 300,
        message: 'Flatmate requirement description cannot exceed 300 characters',
      },
    },

    postType: {
      type: String,
      enum: ['property', 'partner'],
      required: [true, 'Post type is required'],
    },

    propertyType: {
      type: String,
      enum: ['room', 'flat', 'pg', 'shared_apartment'],
    },

    partnerType: {
      type: String,
      enum: ['roommate', 'flatmate'],
    },

    area: {
      type: Number,
      default: 0,
      min: [0, 'Area cannot be negative'],
    },

    rent: {
      type: Number,
      required: [true, 'Rent amount is required'],
      min: [0, 'Rent amount cannot be negative'],
    },

    securityDeposit: {
      type: Number,
      default: 0,
      min: [0, 'Security deposit cannot be negative'],
    },

    maintenanceCharges: {
      amount: {
        type: Number,
        default: 0,
        min: [0, 'Maintenance amount cannot be negative'],
      },
      frequency: {
        type: String,
        enum: ['monthly', 'yearly', 'included', 'one_time'],
        default: 'yearly',
      },
    },

    furnishing: {
      type: String,
      enum: ['fully_furnished', 'semi_furnished', 'unfurnished'],
      default: 'semi_furnished',
    },

    parking: {
      type: Boolean,
      default: false,
    },

    brokerage: {
      type: Boolean,
      default: false,
    },

    postedBy: {
      type: String,
      enum: ['owner', 'flatmate', 'agent', 'tenant'],
      default: 'flatmate',
    },

    availableFrom: {
      type: Date,
      required: [true, 'Available from date is required'],
    },

    genderPreference: {
      type: String,
      enum: ['male', 'female', 'other', 'any'],
      default: 'any',
    },

    occupancyPreference: {
      type: String,
      enum: ['any', 'single', 'shared'],
      default: 'any',
    },

    occupationPreference: {
      type: String,
      enum: [
        'student',
        'working_professional',
        'self_employed',
        'business_owner',
        'freelancer',
        'other',
        'any',
      ],
      default: 'any',
    },

    userPreferences: [
      {
        type: Schema.Types.ObjectId,
        ref: 'UserPreference',
      },
    ],

    amenities: [
      {
        type: Schema.Types.ObjectId,
        ref: 'PropertyAmenity',
      },
    ],

    images: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Image',
      },
    ],

    videos: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Video',
      },
    ],

    status: {
      type: String,
      enum: [
        'draft',
        'pending',
        'approved',
        'rejected',
        'blocked',
        'closed',
        'expired',
      ],
      default: 'pending',
    },

    propertyDetails: {
      floor: {
        type: Number,
        min: [0, 'Floor cannot be negative'],
      },
      totalFloors: {
        type: Number,
        min: [0, 'Total floors cannot be negative'],
      },
      facing: {
        type: String,
        enum: [
          'east',
          'west',
          'north',
          'south',
          'north_east',
          'north_west',
          'south_east',
          'south_west',
        ],
      },
      bedrooms: {
        type: String,
        enum: [
          '1_rk',
          '1_bhk',
          '2_bhk',
          '3_bhk',
          '4_bhk',
          '5_bhk',
          '5_plus_bhk',
        ],
      },
    },

    rejectionReason: {
      type: String,
      trim: true,
    },

    favoriteCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    approvedAt: {
      type: Date,
    },

    publishedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
flatmateRequirementSchema.index({ status: 1 });
flatmateRequirementSchema.index({ rent: 1 });
flatmateRequirementSchema.index({ availableFrom: 1 });
flatmateRequirementSchema.index({ occupancyPreference: 1 });
flatmateRequirementSchema.index({ brokerage: 1 });
flatmateRequirementSchema.index({ postedBy: 1 });
flatmateRequirementSchema.index({ 'propertyDetails.bedrooms': 1 });

export const FlatmateRequirement = model<IFlatmateRequirement>(
  'FlatmateRequirement',
  flatmateRequirementSchema,
);
