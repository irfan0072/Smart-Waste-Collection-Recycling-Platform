import mongoose, { Schema, Document } from 'mongoose';

export interface IRecyclingCenter extends Document {
  name: string;
  city: string;
  address: string;
  contactPhone: string;
  acceptedCategories: string[];
  capacityKgPerDay: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const recyclingCenterSchema = new Schema<IRecyclingCenter>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    address: { type: String, required: true, trim: true, maxlength: 240 },
    contactPhone: { type: String, default: '', trim: true },
    acceptedCategories: { type: [String], default: [] },
    capacityKgPerDay: { type: Number, default: 1000, min: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const RecyclingCenter = mongoose.model<IRecyclingCenter>(
  'RecyclingCenter',
  recyclingCenterSchema
);
