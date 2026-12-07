const User = require('../models/User');

const seedFaculty = async () => {
  try {
    // Delete legacy admin user to avoid stale credentials
    await User.deleteMany({ username: 'admin' });

    const exists = await User.findOne({ username: 'superadmin' });
    if (!exists) {
      await User.create({
        role:     'admin',
        username: 'superadmin',
        name:     'ICTAK Administrator',
        email:    'admin@ictak.org',
        password: 'Admin@123',
      });
      console.log('🌱 Faculty superadmin admin account created: superadmin / Admin@123');
    } else if (exists.role !== 'admin') {
      exists.role = 'admin';
      await exists.save();
      console.log('🌱 Superadmin account role successfully updated to admin');
    }

  } catch (err) {
    console.error('Seed error:', err.message);
  }
};

module.exports = seedFaculty;
