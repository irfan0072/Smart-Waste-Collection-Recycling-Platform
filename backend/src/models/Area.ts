import mongoose, { Schema, Document } from 'mongoose';

export interface IArea extends Document {
  name: string;
  city: string;
  description: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const areaSchema = new Schema<IArea>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: '', trim: true, maxlength: 400 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

areaSchema.index({ name: 1, city: 1 }, { unique: true });

export const Area = mongoose.model<IArea>('Area', areaSchema);
