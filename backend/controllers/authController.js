const jwt = require('jsonwebtoken');
const User = require('../models/User');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// POST /api/auth/register  — students only
exports.register = async (req, res, next) => {
  try {
    const { studentId, name, email, password, batchNo, domain } = req.body;
    if (!studentId || !name || !email || !password)
      return res.status(400).json({ message: 'All fields are required' });

    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: 'Email already registered' });

    const user = await User.create({ 
      role: 'student', 
      studentId, name, email, password, 
      batchNo, domain 
    });

    const token = signToken(user._id);
    res.status(201).json({ 
      token, 
      user: { id: user._id, name: user.name, email: user.email, role: user.role, studentId: user.studentId, batchNo: user.batchNo, domain: user.domain } 
    });
  } catch (err) { next(err); }
};

// POST /api/auth/login  — student or faculty
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body; // 'email' field acts as identifier (email or username)
    if (!email || !password)
      return res.status(400).json({ message: 'Identifier and password required' });

    // Find by email OR username
    const user = await User.findOne({ 
      $or: [{ email: email.toLowerCase() }, { username: email }] 
    }).select('+password');

    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ message: 'Invalid credentials' });

    const token = signToken(user._id);
    res.json({ 
      token, 
      user: { id: user._id, name: user.name, email: user.email, username: user.username, role: user.role, studentId: user.studentId, batchNo: user.batchNo, domain: user.domain } 
    });
  } catch (err) { next(err); }
};


// POST /api/auth/change-password
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    
    if (!user || !(await user.comparePassword(currentPassword))) {
      return res.status(401).json({ message: 'Current password incorrect' });
    }

    user.password = newPassword;
    await user.save();
    
    res.json({ message: 'Password updated successfully' });
  } catch (err) { next(err); }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  res.json({ user: req.user });
};

