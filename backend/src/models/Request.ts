import mongoose, { Schema, Document } from 'mongoose';

export type RequestStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'SCHEDULED'
  | 'COLLECTED'
  | 'AWAITING_PAYMENT'
  | 'PAID'
  | 'COMPLETED'
  | 'CANCELLED';

export type PaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED';

export type ProcessingStatus = 'PENDING' | 'PROCESSED';

export interface IRequestItem {
  categoryId: mongoose.Types.ObjectId;
  categoryName: string;
  categoryImage?: string;
  unitPricePerKg: number;
  estimatedWeightKg: number;
  actualWeightKg?: number;
  itemDescription?: string;
  wasteImage?: string;
  // Recycling fields (filled after payment)
  recyclableWeightKg?: number;
  nonRecyclableWeightKg?: number;
  recyclingCenterId?: mongoose.Types.ObjectId;
  recyclingCenterName?: string;
  processingNotes?: string;
  processingStatus: ProcessingStatus;
  processedAt?: Date;
}

export interface IStatusHistoryEntry {
  status: RequestStatus;
  note?: string;
  updatedBy?: mongoose.Types.ObjectId;
  timestamp: Date;
}

export interface ICollectionRequest extends Document {
  requestNumber: string;
  customerId: mongoose.Types.ObjectId;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  assignedOperatorId?: mongoose.Types.ObjectId;
  assignedOperatorName?: string;
  assignedOperatorEmail?: string;
  items: IRequestItem[];
  areaId: mongoose.Types.ObjectId;
  areaName: string;
  city: string;
  pickupAddress: string;
  preferredPickupDate: Date;
  preferredTimeSlot: string;
  confirmedPickupDate?: Date;
  confirmedTimeSlot?: string;
  instructions?: string;
  estimatedFee: number;
  finalFee?: number;
  totalEstimatedWeightKg: number;
  totalActualWeightKg: number;
  totalRecyclableWeightKg: number;
  totalNonRecyclableWeightKg: number;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  rejectionReason?: string;
  cancellationReason?: string;
  collectionProofImage?: string;
  collectionNotes?: string;
  collectedAt?: Date;
  paidAt?: Date;
  completedAt?: Date;
  statusHistory: IStatusHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const requestItemSchema = new Schema<IRequestItem>(
  {
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    categoryName: { type: String, required: true },
    categoryImage: { type: String, default: '' },
    unitPricePerKg: { type: Number, required: true, min: 0 },
    estimatedWeightKg: { type: Number, required: true, min: 0.1 },
    actualWeightKg: { type: Number, min: 0 },
    itemDescription: { type: String, default: '', maxlength: 400 },
    wasteImage: { type: String, default: '' },
    recyclableWeightKg: { type: Number, min: 0 },
    nonRecyclableWeightKg: { type: Number, min: 0 },
    recyclingCenterId: { type: Schema.Types.ObjectId, ref: 'RecyclingCenter' },
    recyclingCenterName: { type: String, default: '' },
    processingNotes: { type: String, default: '', maxlength: 500 },
    processingStatus: {
      type: String,
      enum: ['PENDING', 'PROCESSED'],
      default: 'PENDING',
    },
    processedAt: { type: Date },
  },
  { _id: true }
);

const statusHistorySchema = new Schema<IStatusHistoryEntry>(
  {
    status: {
      type: String,
      enum: [
        'REQUESTED',
        'APPROVED',
        'REJECTED',
        'SCHEDULED',
        'COLLECTED',
        'AWAITING_PAYMENT',
        'PAID',
        'COMPLETED',
        'CANCELLED',
      ],
      required: true,
    },
    note: { type: String, default: '' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const collectionRequestSchema = new Schema<ICollectionRequest>(
  {
    requestNumber: { type: String, required: true, unique: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    customerPhone: { type: String, default: '' },
    assignedOperatorId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    assignedOperatorName: { type: String, default: '' },
    assignedOperatorEmail: { type: String, default: '' },
    items: { type: [requestItemSchema], required: true, validate: (v: IRequestItem[]) => v.length > 0 },
    areaId: { type: Schema.Types.ObjectId, ref: 'Area', required: true },
    areaName: { type: String, required: true },
    city: { type: String, required: true },
    pickupAddress: { type: String, required: true, maxlength: 300 },
    preferredPickupDate: { type: Date, required: true },
    preferredTimeSlot: { type: String, required: true },
    confirmedPickupDate: { type: Date },
    confirmedTimeSlot: { type: String },
    instructions: { type: String, default: '', maxlength: 500 },
    estimatedFee: { type: Number, required: true, min: 0 },
    finalFee: { type: Number, min: 0 },
    totalEstimatedWeightKg: { type: Number, required: true, min: 0 },
    totalActualWeightKg: { type: Number, default: 0, min: 0 },
    totalRecyclableWeightKg: { type: Number, default: 0, min: 0 },
    totalNonRecyclableWeightKg: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: [
        'REQUESTED',
        'APPROVED',
        'REJECTED',
        'SCHEDULED',
        'COLLECTED',
        'AWAITING_PAYMENT',
        'PAID',
        'COMPLETED',
        'CANCELLED',
      ],
      default: 'REQUESTED',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['UNPAID', 'PENDING', 'PAID', 'FAILED'],
      default: 'UNPAID',
      index: true,
    },
    rejectionReason: { type: String, default: '' },
    cancellationReason: { type: String, default: '' },
    collectionProofImage: { type: String, default: '' },
    collectionNotes: { type: String, default: '' },
    collectedAt: { type: Date },
    paidAt: { type: Date },
    completedAt: { type: Date },
    statusHistory: { type: [statusHistorySchema], default: [] },
  },
  { timestamps: true }
);

collectionRequestSchema.index({ createdAt: -1 });
collectionRequestSchema.index({ customerId: 1, status: 1 });
collectionRequestSchema.index({ assignedOperatorId: 1, status: 1 });

export const CollectionRequest = mongoose.model<ICollectionRequest>(
  'CollectionRequest',
  collectionRequestSchema
);
