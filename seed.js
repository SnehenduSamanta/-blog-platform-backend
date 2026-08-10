
require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');

const run = async () => {
  await connectDB();

  try {
    const adminEmail = 'admin@blogplatform.com';
    let admin = await User.findOne({ email: adminEmail });

    if (!admin) {
      const hashedPassword = await bcrypt.hash('Admin@12345', 12);
      admin = await User.create({
        name: 'Platform Admin',
        email: adminEmail,
        password: hashedPassword,
        role: 'admin',
        isVerified: true,
        bio: 'Blog Platform administrator account.',
      });
      console.log(`Admin user created: ${adminEmail} / Admin@12345`);
    } else {
      console.log('Admin user already exists, skipping.');
    }

    const sampleCategories = [
      { name: 'Technology', description: 'Articles about software, hardware and IT trends.' },
      { name: 'Lifestyle', description: 'Articles about everyday living, health and wellness.' },
    ];

    for (const cat of sampleCategories) {
      const exists = await Category.findOne({ name: cat.name });
      if (!exists) {
        await Category.create({ ...cat, createdBy: admin._id });
        console.log(`Category created: ${cat.name}`);
      }
    }

    console.log('Seeding complete.');
  } catch (err) {
    console.error(`Seeding failed: ${err.message}`);
  } finally {
    process.exit(0);
  }
};

run();
