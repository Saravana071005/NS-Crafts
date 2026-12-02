import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import Admin from '../models/Admin.js';
import Category from '../models/Category.js';

const DEFAULT_CATEGORIES = [
  {
    name: 'Crochet Keychains',
    slug: 'crochet-keychains',
    description: 'Pocket-sized handmade crochet charms and floral keyrings.',
  },
  {
    name: 'Crochet Blooms & Bouquets',
    slug: 'crochet-blooms-bouquets',
    description: 'Everlasting handcrafted flower stems and curated bouquets.',
  },
  {
    name: 'Plushies & Amigurumi',
    slug: 'plushies-amigurumi',
    description: 'Soft bunny buddies, desk companions, and adorable amigurumi.',
  },
  {
    name: 'Customized Gifts',
    slug: 'customized-gifts',
    description: 'Personalized handmade keepsakes crafted for special occasions.',
  },
];

async function seed() {
  await connectDatabase();

  const email = (process.env.ADMIN_SEED_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_SEED_PASSWORD || '';
  const name = process.env.ADMIN_SEED_NAME || 'NS Craft Admin';

  if (!email || !password) {
    throw new Error(
      'Set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD in backend-api/.env before seeding.'
    );
  }

  const existingAdmin = await Admin.findOne({ email });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(password, 12);
    await Admin.create({
      name,
      email,
      passwordHash,
      role: 'super_admin',
      isActive: true,
    });
    console.log(`Seeded super_admin account: ${email}`);
  } else {
    console.log(`Admin already exists: ${email}`);
  }

  const categoryCount = await Category.countDocuments();
  if (categoryCount === 0) {
    await Category.insertMany(DEFAULT_CATEGORIES);
    console.log('Seeded initial craft categories.');
  } else {
    console.log(`Skipped category seed (${categoryCount} categories already exist).`);
  }

  await mongoose.disconnect();
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
  });
