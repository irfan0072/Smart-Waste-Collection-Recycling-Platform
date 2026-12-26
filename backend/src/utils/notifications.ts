import mongoose from 'mongoose';
import { Notification, type NotificationType } from '../models/Notification.js';
import { User } from '../models/User.js';

interface CreateNotificationInput {
  userId: string | mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: NotificationType;
  link?: string;
}

export async function createNotification(input: CreateNotificationInput): Promise<void> {
  try {
    await Notification.create({
      userId: input.userId,
      title: input.title,
      message: input.message,
      type: input.type,
      link: input.link || '',
    });
  } catch (err) {
    console.error('Failed to create notification:', err);
  }
}

export async function notifyAdmins(
  title: string,
  message: string,
  type: NotificationType,
  link = '/admin/requests'
): Promise<void> {
  try {
    const admins = await User.find({ role: 'admin', isActive: true }).select('_id').lean();
    if (admins.length === 0) return;
    await Notification.insertMany(
      admins.map((admin) => ({
        userId: admin._id,
        title,
        message,
        type,
        link,
      }))
    );
  } catch (err) {
    console.error('Failed to notify admins:', err);
  }
}
