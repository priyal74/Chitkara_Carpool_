const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { fileUrl } = require('../utils/helpers');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 2, maxlength: 60 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-zA-Z0-9._%+-]+@chitkara\.edu\.in$/, 'Use your @chitkara.edu.in email']
    },
    // select:false => the hash is NOT returned by queries unless we ask for it with .select('+password')
    password: { type: String, required: [true, 'Password is required'], minlength: 6, select: false },

    // AUTHORIZATION: every user has a role
    role: { type: String, enum: ['student', 'admin'], default: 'student' },

    // Profile fields (same as the Edit Profile form)
    phone: { type: String, default: '' },
    department: { type: String, default: '' },
    year: { type: String, default: '' },
    gender: { type: String, default: '' },
    address: { type: String, default: '', maxlength: 200 },
    studentId: { type: String, default: '' },
    photo: { type: String, default: '' }, // relative path of the file saved by Multer

    // Forgot-password support (only a HASH of the 6-digit code is stored)
    
// Forgot-password support (only a HASH of the 6-digit code is stored)
resetCodeHash: { type: String, select: false },
resetCodeExpires: { type: Date, select: false },

// Change-email verification support
pendingEmail: { type: String, lowercase: true, trim: true, select: false },
emailChangeCodeHash: { type: String, select: false },
emailChangeCodeExpires: { type: Date, select: false },

// Session security
passwordChangedAt: { type: Date }

  },
  { timestamps: true }
);

// Runs automatically before every save(): hash the password if it was set/changed.
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
  if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000);
});

userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

// Shape sent to the frontend (never includes the password).
userSchema.methods.toClient = function (req) {
  const photo = fileUrl(req, this.photo);
  return {
    id: this._id,
    name: this.name,
    fullName: this.name,
    email: this.email,
    role: this.role,
    phone: this.phone,
    phoneNumber: this.phone,
    department: this.department,
    year: this.year,
    gender: this.gender,
    address: this.address,
    studentId: this.studentId,
    studentID: this.studentId,
    photo: photo,
    profilePhoto: photo,
    createdAt: this.createdAt
  };
};

module.exports = mongoose.model('User', userSchema);
