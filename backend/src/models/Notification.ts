import mongoose, { Schema, Document } from 'mongoose';

export type NotificationType =
  | 'NEW_REQUEST'
  | 'REQUEST_APPROVED'
  | 'REQUEST_REJECTED'
  | 'REQUEST_ASSIGNED'
  | 'PICKUP_SCHEDULED'
  | 'WASTE_COLLECTED'
  | 'AWAITING_PAYMENT'
  | 'PAYMENT_COMPLETED'
  | 'RECYCLING_COMPLETED'
  | 'REQUEST_CANCELLED'
  | 'SYSTEM';

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: NotificationType;
  link?: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, maxlength: 140 },
    message: { type: String, required: true, maxlength: 500 },
    type: {
      type: String,
      enum: [
        'NEW_REQUEST',
        'REQUEST_APPROVED',
        'REQUEST_REJECTED',
        'REQUEST_ASSIGNED',
        'PICKUP_SCHEDULED',
        'WASTE_COLLECTED',
        'AWAITING_PAYMENT',
        'PAYMENT_COMPLETED',
        'RECYCLING_COMPLETED',
        'REQUEST_CANCELLED',
        'SYSTEM',
      ],
      default: 'SYSTEM',
    },
    link: { type: String, default: '' },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
