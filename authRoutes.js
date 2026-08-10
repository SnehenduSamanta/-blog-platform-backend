const express = require('express');
const router = express.Router();

const { signup, verifyEmail, login } = require('../controllers/authController');
const validate = require('../middleware/validate');
const { hashPassword } = require('../middleware/hashPassword');
const { signupSchema, loginSchema } = require('../helper/validation');

// POST /api/auth/signup
router.post('/signup', validate(signupSchema), hashPassword, signup);

// GET /api/auth/verify-email/:token
router.get('/verify-email/:token', verifyEmail);

// POST /api/auth/login  (NOTE: no hashPassword here - password must stay
// plain-text so it can be compared against the stored hash)
router.post('/login', validate(loginSchema), login);

module.exports = router;
