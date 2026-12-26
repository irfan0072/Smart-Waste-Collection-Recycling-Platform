import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Area } from '../models/Area.js';
import { RecyclingCenter } from '../models/RecyclingCenter.js';
import { CollectionRequest } from '../models/Request.js';
import { Payment } from '../models/Payment.js';
import { Notification } from '../models/Notification.js';

async function seed() {
  await connectDB();
  console.log('🌱 Seeding EcoLoop database...');

  // 1. Seed Users (Admin, Operator, Customer)
  const [adminHash, operatorHash, customerHash] = await Promise.all([
    bcrypt.hash(env.adminPassword, 12),
    bcrypt.hash('Operator@123', 12),
    bcrypt.hash('Customer@123', 12),
  ]);

  const admin = await User.findOneAndUpdate(
    { email: env.adminEmail },
    {
      $setOnInsert: {
        name: 'EcoLoop Admin',
        email: env.adminEmail,
        passwordHash: adminHash,
        phone: '+1-555-0100',
        role: 'admin',
        city: 'Dhaka',
        provider: 'credentials',
        isActive: true,
      },
    },
    { upsert: true, new: true }
  );

  const operator = await User.findOneAndUpdate(
    { email: 'operator@ecoloop.demo' },
    {
      $setOnInsert: {
        name: 'Rafiq Hasan',
        email: 'operator@ecoloop.demo',
        passwordHash: operatorHash,
        phone: '+1-555-0101',
        role: 'operator',
        city: 'Dhaka',
        provider: 'credentials',
        isActive: true,
      },
    },
    { upsert: true, new: true }
  );

  const customer = await User.findOneAndUpdate(
    { email: 'customer@ecoloop.demo' },
    {
      $setOnInsert: {
        name: 'Nadia Rahman',
        email: 'customer@ecoloop.demo',
        passwordHash: customerHash,
        phone: '+1-555-0102',
        role: 'customer',
        address: 'House 24, Road 7, Dhanmondi',
        city: 'Dhaka',
        provider: 'credentials',
        isActive: true,
      },
    },
    { upsert: true, new: true }
  );

  // 2. Seed Waste Categories
  const categorySeed = [
    {
      name: 'Plastic',
      slug: 'plastic',
      description: 'Clean household and commercial plastics sorted for pelletizing and remanufacturing.',
      image: '/images/cat-plastic.jpg',
      examples: ['PET water bottles', 'HDPE detergent jugs', 'Clean food tubs', 'Bubble wrap'],
      pricePerKg: 1.5,
      isActive: true,
    },
    {
      name: 'Paper & Cardboard',
      slug: 'paper-cardboard',
      description: 'Dry newspapers, office paper, magazines, and flattened corrugated cardboard boxes.',
      image: '/images/cat-paper.jpg',
      examples: ['Shipping boxes', 'Office sheets', 'Newspapers', 'Paper bags'],
      pricePerKg: 0.9,
      isActive: true,
    },
    {
      name: 'Glass',
      slug: 'glass',
      description: 'Clear, green, and amber glass bottles and jars ready for endless closed-loop melting.',
      image: '/images/cat-glass.jpg',
      examples: ['Beverage bottles', 'Food jars', 'Sauce containers'],
      pricePerKg: 1.1,
      isActive: true,
    },
    {
      name: 'Metal',
      slug: 'metal',
      description: 'Aluminum drink cans, steel food tins, and small sorted scrap metal pieces.',
      image: '/images/cat-metal.svg',
      examples: ['Aluminum cans', 'Tin cans', 'Clean foil trays', 'Copper wire'],
      pricePerKg: 2.2,
      isActive: true,
    },
    {
      name: 'Organic',
      slug: 'organic',
      description: 'Compostable kitchen scraps, coffee grounds, and garden trimmings turned into rich soil.',
      image: '/images/cat-organic.svg',
      examples: ['Fruit & veggie peels', 'Coffee grounds', 'Yard leaves', 'Eggshells'],
      pricePerKg: 0.6,
      isActive: true,
    },
    {
      name: 'E-Waste',
      slug: 'e-waste',
      description: 'Responsible collection and certified dismantling of obsolete electronics and cables.',
      image: '/images/cat-ewaste.svg',
      examples: ['Old phones', 'Chargers & cables', 'Keyboards', 'Small appliances'],
      pricePerKg: 3.5,
      isActive: true,
    },
  ];

  const categories = [];
  for (const cat of categorySeed) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true }
    );
    categories.push(doc);
  }

  // 3. Seed Service Areas
  const areaSeed = [
    { name: 'Dhanmondi', city: 'Dhaka', description: 'Residential & café recycling route (Mon–Sat).' },
    { name: 'Gulshan', city: 'Dhaka', description: 'Commercial offices & apartment pickup zone.' },
    { name: 'Banani', city: 'Dhaka', description: 'High-frequency mixed recycling corridor.' },
    { name: 'Uttara', city: 'Dhaka', description: 'Northern residential sectors 1–14.' },
    { name: 'Mirpur', city: 'Dhaka', description: 'Scheduled neighborhood waste recovery route.' },
  ];

  const areas = [];
  for (const a of areaSeed) {
    const doc = await Area.findOneAndUpdate(
      { name: a.name, city: a.city },
      { $setOnInsert: { ...a, isActive: true } },
      { upsert: true, new: true }
    );
    areas.push(doc);
  }

  // 4. Seed Recycling Centers
  const centerSeed = [
    {
      name: 'GreenPulse Recovery Hub',
      city: 'Dhaka',
      address: 'Plot 12, Tejgaon Industrial Area',
      contactPhone: '+1-555-0201',
      acceptedCategories: ['Plastic', 'Metal', 'Glass'],
      capacityKgPerDay: 2500,
    },
    {
      name: 'EcoFiber Paper & Compost Mill',
      city: 'Dhaka',
      address: 'Sector 8, Tongi Green Park',
      contactPhone: '+1-555-0202',
      acceptedCategories: ['Paper & Cardboard', 'Organic'],
      capacityKgPerDay: 1800,
    },
    {
      name: 'CircuitSafe E-Waste Facility',
      city: 'Dhaka',
      address: 'Block C, Savar Eco Zone',
      contactPhone: '+1-555-0203',
      acceptedCategories: ['E-Waste', 'Metal'],
      capacityKgPerDay: 600,
    },
  ];

  const centers = [];
  for (const c of centerSeed) {
    const doc = await RecyclingCenter.findOneAndUpdate(
      { name: c.name },
      { $setOnInsert: { ...c, isActive: true } },
      { upsert: true, new: true }
    );
    centers.push(doc);
  }

  // 5. Seed Sample Requests if collection is empty
  const existingRequests = await CollectionRequest.countDocuments();
  if (existingRequests === 0) {
    const plastic = categories.find((c) => c.slug === 'plastic')!;
    const paper = categories.find((c) => c.slug === 'paper-cardboard')!;
    const glass = categories.find((c) => c.slug === 'glass')!;
    const metal = categories.find((c) => c.slug === 'metal')!;
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 12);

    const completedReq = await CollectionRequest.create({
      requestNumber: 'EL-2026-DEMO01',
      customerId: customer._id,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      assignedOperatorId: operator._id,
      assignedOperatorName: operator.name,
      assignedOperatorEmail: operator.email,
      items: [
        {
          categoryId: plastic._id,
          categoryName: plastic.name,
          categoryImage: plastic.image,
          unitPricePerKg: plastic.pricePerKg,
          estimatedWeightKg: 12,
          actualWeightKg: 14,
          recyclableWeightKg: 11,
          nonRecyclableWeightKg: 3,
          recyclingCenterId: centers[0]._id,
          recyclingCenterName: centers[0].name,
          processingStatus: 'PROCESSED',
          processedAt: lastMonth,
        },
        {
          categoryId: paper._id,
          categoryName: paper.name,
          categoryImage: paper.image,
          unitPricePerKg: paper.pricePerKg,
          estimatedWeightKg: 10,
          actualWeightKg: 10,
          recyclableWeightKg: 9,
          nonRecyclableWeightKg: 1,
          recyclingCenterId: centers[1]._id,
          recyclingCenterName: centers[1].name,
          processingStatus: 'PROCESSED',
          processedAt: lastMonth,
        },
      ],
      areaId: areas[0]._id,
      areaName: areas[0].name,
      city: areas[0].city,
      pickupAddress: 'House 24, Road 7, Dhanmondi',
      preferredPickupDate: lastMonth,
      preferredTimeSlot: '09:00 - 12:00',
      confirmedPickupDate: lastMonth,
      confirmedTimeSlot: '09:00 - 12:00',
      estimatedFee: 27,
      finalFee: 30,
      totalEstimatedWeightKg: 22,
      totalActualWeightKg: 24,
      totalRecyclableWeightKg: 20,
      totalNonRecyclableWeightKg: 4,
      status: 'COMPLETED',
      paymentStatus: 'PAID',
      collectedAt: lastMonth,
      paidAt: lastMonth,
      completedAt: lastMonth,
      createdAt: lastMonth,
      statusHistory: [
        { status: 'REQUESTED', note: 'Submitted by customer', timestamp: lastMonth },
        { status: 'APPROVED', note: `Assigned to ${operator.name}`, timestamp: lastMonth },
        { status: 'SCHEDULED', note: 'Pickup confirmed', timestamp: lastMonth },
        { status: 'COLLECTED', note: 'Actual weight recorded: 24 kg', timestamp: lastMonth },
        { status: 'AWAITING_PAYMENT', note: 'Final fee: $30.00', timestamp: lastMonth },
        { status: 'PAID', note: 'Payment verified', timestamp: lastMonth },
        { status: 'COMPLETED', note: '20 kg recycled, 4 kg non-recyclable', timestamp: lastMonth },
      ],
    });

    await Payment.create({
      requestId: completedReq._id,
      requestNumber: completedReq.requestNumber,
      customerId: customer._id,
      customerName: customer.name,
      customerEmail: customer.email,
      amount: 30,
      currency: 'usd',
      gateway: 'stripe_test_sim',
      transactionId: 'TXN-DEMO-0001',
      status: 'PAID',
      paymentMethod: 'Stripe Test Card',
      verifiedAt: lastMonth,
      createdAt: lastMonth,
    });

    await CollectionRequest.create({
      requestNumber: 'EL-2026-DEMO02',
      customerId: customer._id,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      assignedOperatorId: operator._id,
      assignedOperatorName: operator.name,
      assignedOperatorEmail: operator.email,
      items: [
        {
          categoryId: glass._id,
          categoryName: glass.name,
          categoryImage: glass.image,
          unitPricePerKg: glass.pricePerKg,
          estimatedWeightKg: 8,
          actualWeightKg: 10,
          processingStatus: 'PENDING',
        },
        {
          categoryId: metal._id,
          categoryName: metal.name,
          categoryImage: metal.image,
          unitPricePerKg: metal.pricePerKg,
          estimatedWeightKg: 5,
          actualWeightKg: 5,
          processingStatus: 'PENDING',
        },
      ],
      areaId: areas[1]._id,
      areaName: areas[1].name,
      city: areas[1].city,
      pickupAddress: 'Apartment 5B, Road 55, Gulshan',
      preferredPickupDate: now,
      preferredTimeSlot: '13:00 - 16:00',
      confirmedPickupDate: now,
      confirmedTimeSlot: '13:00 - 16:00',
      estimatedFee: 19.8,
      finalFee: 22,
      totalEstimatedWeightKg: 13,
      totalActualWeightKg: 15,
      status: 'AWAITING_PAYMENT',
      paymentStatus: 'UNPAID',
      collectedAt: now,
      statusHistory: [
        { status: 'REQUESTED', note: 'Submitted by customer', timestamp: now },
        { status: 'APPROVED', note: `Assigned to ${operator.name}`, timestamp: now },
        { status: 'SCHEDULED', note: 'Pickup confirmed', timestamp: now },
        { status: 'COLLECTED', note: 'Collected 15 kg actual waste', timestamp: now },
        { status: 'AWAITING_PAYMENT', note: 'Final fee ready: $22.00', timestamp: now },
      ],
    });

    await CollectionRequest.create({
      requestNumber: 'EL-2026-DEMO03',
      customerId: customer._id,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      items: [
        {
          categoryId: plastic._id,
          categoryName: plastic.name,
          categoryImage: plastic.image,
          unitPricePerKg: plastic.pricePerKg,
          estimatedWeightKg: 6,
          processingStatus: 'PENDING',
        },
      ],
      areaId: areas[2]._id,
      areaName: areas[2].name,
      city: areas[2].city,
      pickupAddress: 'House 11, Road 19, Banani',
      preferredPickupDate: new Date(now.getTime() + 2 * 86400000),
      preferredTimeSlot: '09:00 - 12:00',
      estimatedFee: 9,
      totalEstimatedWeightKg: 6,
      status: 'REQUESTED',
      paymentStatus: 'UNPAID',
      statusHistory: [
        { status: 'REQUESTED', note: 'Waiting for admin review & operator assignment', timestamp: now },
      ],
    });

    await Notification.insertMany([
      {
        userId: customer._id,
        title: 'Payment Ready for EL-2026-DEMO02',
        message: 'Your waste has been collected (15 kg). Please pay $22.00 to start recycling.',
        type: 'AWAITING_PAYMENT',
        link: '/dashboard/requests',
      },
      {
        userId: admin._id,
        title: 'New Collection Request',
        message: 'Nadia Rahman submitted request EL-2026-DEMO03 (6 kg est.).',
        type: 'NEW_REQUEST',
        link: '/admin/requests',
      },
      {
        userId: operator._id,
        title: 'Recycling Record Pending',
        message: 'Check your recycling queue for paid pickups.',
        type: 'SYSTEM',
        link: '/operator/recycling',
      },
    ]);
  }

  console.log('✅ EcoLoop seed completed successfully!');
  console.log(`   Admin:    ${env.adminEmail} / ${env.adminPassword}`);
  console.log('   Operator: operator@ecoloop.demo / Operator@123');
  console.log('   Customer: customer@ecoloop.demo / Customer@123');
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
