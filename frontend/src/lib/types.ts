export type UserRole = 'admin' | 'operator' | 'customer';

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

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  image?: string;
  address?: string;
  city?: string;
  isActive: boolean;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  examples: string[];
  pricePerKg: number;
  unitLabel: string;
  isActive: boolean;
  createdAt?: string;
}

export interface Area {
  _id: string;
  name: string;
  city: string;
  description: string;
  isActive: boolean;
}

export interface RecyclingCenter {
  _id: string;
  name: string;
  city: string;
  address: string;
  contactPhone: string;
  acceptedCategories: string[];
  capacityKgPerDay: number;
  isActive: boolean;
}

export interface RequestItem {
  _id: string;
  categoryId: string;
  categoryName: string;
  categoryImage?: string;
  unitPricePerKg: number;
  estimatedWeightKg: number;
  actualWeightKg?: number;
  itemDescription?: string;
  wasteImage?: string;
  recyclableWeightKg?: number;
  nonRecyclableWeightKg?: number;
  recyclingCenterId?: string;
  recyclingCenterName?: string;
  processingNotes?: string;
  processingStatus: 'PENDING' | 'PROCESSED';
  processedAt?: string;
}

export interface StatusHistoryEntry {
  status: RequestStatus;
  note?: string;
  timestamp: string;
}

export interface CollectionRequest {
  _id: string;
  requestNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  assignedOperatorId?: string;
  assignedOperatorName?: string;
  assignedOperatorEmail?: string;
  items: RequestItem[];
  areaId: string;
  areaName: string;
  city: string;
  pickupAddress: string;
  preferredPickupDate: string;
  preferredTimeSlot: string;
  confirmedPickupDate?: string;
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
  collectedAt?: string;
  paidAt?: string;
  completedAt?: string;
  statusHistory: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  _id: string;
  requestId: string;
  requestNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  amount: number;
  currency: string;
  gateway: string;
  stripeSessionId?: string;
  transactionId: string;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED';
  paymentMethod: string;
  verifiedAt?: string;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface OperatorWithStats extends AuthUser {
  _id?: string;
  stats: {
    assignedCount: number;
    completedCount: number;
    totalCollectedKg: number;
  };
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
