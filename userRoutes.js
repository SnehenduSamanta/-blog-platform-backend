const express = require('express');
const router = express.Router();

const { getProfile, updateProfile } = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateProfileSchema } = require('../helper/validation');
const { uploadProfilePicture } = require('../middleware/uploadMiddleware');

// GET /api/users/profile
router.get('/profile', protect, getProfile);

// PUT /api/users/profile  (multipart/form-data: fields + optional profilePicture file)
router.put('/profile', protect, uploadProfilePicture, validate(updateProfileSchema), updateProfile);

module.exports = router;
