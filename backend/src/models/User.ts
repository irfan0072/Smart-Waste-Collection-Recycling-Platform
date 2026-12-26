import mongoose, { Schema, Document } from 'mongoose';

export type UserRole = 'admin' | 'operator' | 'customer';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash?: string;
  phone: string;
  role: UserRole;
  image?: string;
  address?: string;
  city?: string;
  serviceAreaId?: mongoose.Types.ObjectId;
  provider: 'credentials' | 'google';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, select: false },
    phone: { type: String, default: '', trim: true },
    role: {
      type: String,
      enum: ['admin', 'operator', 'customer'],
      default: 'customer',
      index: true,
    },
    image: { type: String, default: '' },
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    serviceAreaId: { type: Schema.Types.ObjectId, ref: 'Area' },
    provider: { type: String, enum: ['credentials', 'google'], default: 'credentials' },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', userSchema);
