const User = require('../models/User');
const { comparePassword } = require('../middleware/hashPassword');
const { generateAuthToken, generateVerificationToken, hashToken } = require('../helper/tokenHelper');
const { sendVerificationEmail } = require('../helper/emailHelper');
const apiResponse = require('../helper/apiResponse');


const signup = async (req, res, next) => {
  try {
    const { name, email, password, bio } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return apiResponse.error(res, 409, 'An account with this email already exists');
    }

    const { rawToken, hashedToken, expiresAt } = generateVerificationToken();

    const user = await User.create({
      name,
      email,
      password, // already hashed by hashPassword middleware
      bio: bio || '',
      verificationToken: hashedToken,
      verificationTokenExpires: expiresAt,
    });

    await sendVerificationEmail(user.email, user.name, rawToken);

    return apiResponse.success(
      res,
      201,
      'Signup successful. Please check your email to verify your account.',
      {
        id: user._id,
        name: user.name,
        email: user.email,
      }
    );
  } catch (err) {
    next(err);
  }
};


const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;

    if (!token) {
      return apiResponse.error(res, 400, 'Verification token is required');
    }

    const hashedToken = hashToken(token);

    const user = await User.findOne({
      verificationToken: hashedToken,
      verificationTokenExpires: { $gt: new Date() },
    }).select('+verificationToken +verificationTokenExpires');

    if (!user) {
      return apiResponse.error(res, 400, 'Verification link is invalid or has expired');
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();

    return apiResponse.success(res, 200, 'Email verified successfully. You can now log in.');
  } catch (err) {
    next(err);
  }
};


const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return apiResponse.error(res, 401, 'Invalid email or password');
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return apiResponse.error(res, 401, 'Invalid email or password');
    }

    if (!user.isVerified) {
      return apiResponse.error(res, 403, 'Please verify your email before logging in');
    }

    const token = generateAuthToken(user._id.toString(), user.role);

    return apiResponse.success(res, 200, 'Login successful', {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { signup, verifyEmail, login };
