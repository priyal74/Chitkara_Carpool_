const path = require('path');
const fs = require('fs');
const multer = require('multer');
const AppError = require('../utils/AppError');

const PROFILE_DIR = path.join(__dirname, '..', 'uploads', 'profiles');
fs.mkdirSync(PROFILE_DIR, { recursive: true });

// MULTER: handles "multipart/form-data" (file uploads), which express.json() cannot read.
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, PROFILE_DIR),
  filename: (req, file, cb) => {
    // we build the name ourselves (never trust the original file name)
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, req.user._id + '-' + Date.now() + ext);
  }
});

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.webp'];

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_TYPES.includes(file.mimetype) && ALLOWED_EXT.includes(ext)) {
    cb(null, true);
  } else {
    cb(new AppError('Only JPG, PNG or WEBP images are allowed.', 400));
  }
}

const uploadProfilePhoto = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 } // 2 MB
}).single('photo'); // the form field must be named "photo"

module.exports = { uploadProfilePhoto, PROFILE_DIR };
