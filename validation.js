const Joi = require('joi');

/**
 * Centralized Joi validation schemas.
 * Each schema is used by the `validate` middleware (middleware/validate.js)
 * before a request reaches its controller.
 */

// ---------- AUTH / USER ----------

const signupSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().trim().email().required(),
  password: Joi.string()
    .min(8)
    .max(128)
    .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$'))
    .required()
    .messages({
      'string.pattern.base':
        'Password must contain at least one uppercase letter, one lowercase letter and one number',
    }),
  bio: Joi.string().max(500).allow('', null),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().email().required(),
  password: Joi.string().required(),
});

const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  bio: Joi.string().max(500).allow('', null),
}).min(1); // require at least one field to update

// ---------- CATEGORY ----------

const categorySchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  description: Joi.string().trim().min(5).max(1000).required(),
});

// ---------- POST ----------

const postSchema = Joi.object({
  title: Joi.string().trim().min(3).max(200).required(),
  content: Joi.string().trim().min(10).required(),
  category: Joi.string()
    .trim()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({ 'string.pattern.base': 'category must be a valid Mongo ObjectId' }),
  tags: Joi.alternatives()
    .try(Joi.array().items(Joi.string().trim().max(50)), Joi.string().trim())
    .optional(),
});

const updatePostSchema = Joi.object({
  title: Joi.string().trim().min(3).max(200),
  content: Joi.string().trim().min(10),
  category: Joi.string()
    .trim()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .messages({ 'string.pattern.base': 'category must be a valid Mongo ObjectId' }),
  tags: Joi.alternatives().try(
    Joi.array().items(Joi.string().trim().max(50)),
    Joi.string().trim()
  ),
}).min(1);

// ---------- COMMENT ----------

const commentSchema = Joi.object({
  content: Joi.string().trim().min(1).max(1000).required(),
});

module.exports = {
  signupSchema,
  loginSchema,
  updateProfileSchema,
  categorySchema,
  postSchema,
  updatePostSchema,
  commentSchema,
};
