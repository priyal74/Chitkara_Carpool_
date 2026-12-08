const express = require('express');
const user = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { uploadProfilePhoto } = require('../middleware/upload');

const router = express.Router();
router.use(protect); // every route below needs a valid token

router.get('/me', user.getProfile);
router.put('/me', user.updateProfile);
// order matters: protect (who are you?) -> multer (save the file) -> controller
router.put('/me/photo', uploadProfilePhoto, user.uploadPhoto);
router.delete('/me/photo', user.deletePhoto);

module.exports = router;
