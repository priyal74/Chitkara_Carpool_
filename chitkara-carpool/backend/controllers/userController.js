const fs = require('fs');
const path = require('path');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { PROFILE_DIR } = require('../middleware/upload');

// Removes an old profile picture from disk (ignores errors if the file is already gone).
function removePhotoFile(relativePath) {
  if (!relativePath) return;
  const file = path.join(PROFILE_DIR, path.basename(relativePath)); // basename => no path tricks
  fs.unlink(file, () => {});
}

// GET /api/users/me
exports.getProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toClient(req) });
});

// PUT /api/users/me
exports.updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'phone', 'department', 'year', 'gender', 'address', 'studentId'];
  const user = req.user;

  // Only whitelisted fields are copied. email / role / password cannot be changed here.
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) user[field] = String(req.body[field]).trim();
  });

  if (!user.name) throw new AppError('Please enter your full name.', 400);
  if (user.phone && !/^[0-9]{10}$/.test(user.phone)) throw new AppError('Phone number must contain 10 digits.', 400);

  await user.save();
  res.json({ success: true, message: 'Profile updated successfully.', user: user.toClient(req) });
});

// PUT /api/users/me/photo   (multipart/form-data, field name "photo")
exports.uploadPhoto = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Please choose an image to upload.', 400);

  const oldPhoto = req.user.photo;
  req.user.photo = '/uploads/profiles/' + req.file.filename;
  await req.user.save();
  removePhotoFile(oldPhoto);

  res.json({ success: true, message: 'Profile photo updated.', user: req.user.toClient(req) });
});

// DELETE /api/users/me/photo
exports.deletePhoto = asyncHandler(async (req, res) => {
  removePhotoFile(req.user.photo);
  req.user.photo = '';
  await req.user.save();
  res.json({ success: true, message: 'Profile photo removed.', user: req.user.toClient(req) });
});
