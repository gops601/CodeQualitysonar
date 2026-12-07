const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    role:      { type: String, enum: ['student', 'faculty', 'admin'], required: true },
    studentId: { type: String, sparse: true }, // Only for students
    username:  { type: String, unique: true, sparse: true, trim: true }, // For faculty/admin
    batchNo:   { type: String, trim: true },   // e.g. Batch 1, Batch 2
    domain:    { type: String, trim: true },   // e.g. Cyber Security, AI, Full Stack
    name:      { type: String, required: true, trim: true },
    email:     { type: String, unique: true, lowercase: true, trim: true },
    password:  { type: String, required: true, select: false },
    isBlocked: { type: Boolean, default: false },
    assignedBatches: [{ type: String, trim: true }],



  },
  { timestamps: true }
);

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password
userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
