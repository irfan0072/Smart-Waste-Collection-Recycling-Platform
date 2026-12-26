import mongoose, { Schema, Document } from 'mongoose';

export type PaymentRecordStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED';

export interface IPayment extends Document {
  requestId: mongoose.Types.ObjectId;
  requestNumber: string;
  customerId: mongoose.Types.ObjectId;
  customerName: string;
  customerEmail: string;
  amount: number;
  currency: string;
  gateway: 'stripe' | 'stripe_test_sim';
  stripeSessionId?: string;
  transactionId: string;
  idempotencyKey?: string;
  status: PaymentRecordStatus;
  paymentMethod: string;
  verifiedAt?: Date;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    requestId: { type: Schema.Types.ObjectId, ref: 'CollectionRequest', required: true, index: true },
    requestNumber: { type: String, required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'usd', lowercase: true },
    gateway: { type: String, enum: ['stripe', 'stripe_test_sim'], default: 'stripe' },
    stripeSessionId: { type: String, index: true },
    transactionId: { type: String, required: true, unique: true },
    idempotencyKey: { type: String, unique: true, sparse: true },
    status: {
      type: String,
      enum: ['PENDING', 'PAID', 'FAILED', 'CANCELLED'],
      default: 'PENDING',
      index: true,
    },
    paymentMethod: { type: String, default: 'Card' },
    verifiedAt: { type: Date },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

// Prevent multiple PAID records for the same request at DB level
paymentSchema.index(
  { requestId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'PAID' } }
);

export const Payment = mongoose.model<IPayment>('Payment', paymentSchema);
