const bcrypt = require('bcryptjs');


const hashPassword = async (req, res, next) => {
  try {
    if (!req.body.password) {
      return next(); // nothing to hash (e.g. login route re-uses same router chain in some setups)
    }

    const SALT_ROUNDS = 12;
    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    const hashed = await bcrypt.hash(req.body.password, salt);

    req.body.password = hashed;
    next();
  } catch (err) {
    console.error(`hashPassword middleware error: ${err.message}`);
    return res.status(500).json({
      success: false,
      message: 'Failed to process password',
    });
  }
};


const comparePassword = async (plainPassword, hashedPassword) => {
  return bcrypt.compare(plainPassword, hashedPassword);
};

module.exports = { hashPassword, comparePassword };
