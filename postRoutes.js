const express = require('express');
const router = express.Router();

const {
  createPost,
  getPosts,
  getPostById,
  updatePost,
  deletePost,
  toggleLike,
} = require('../controllers/postController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { postSchema, updatePostSchema } = require('../helper/validation');
const { uploadPostImage } = require('../middleware/uploadMiddleware');

// POST /api/posts
router.post('/', protect, uploadPostImage, validate(postSchema), createPost);

// GET /api/posts  (sorted by likes, paginated)
router.get('/', getPosts);

// GET /api/posts/:id
router.get('/:id', getPostById);

// PUT /api/posts/:id  (author only)
router.put('/:id', protect, uploadPostImage, validate(updatePostSchema), updatePost);

// DELETE /api/posts/:id  (author or admin only)
router.delete('/:id', protect, deletePost);

// PATCH /api/posts/:id/like  (toggle like)
router.patch('/:id/like', protect, toggleLike);

module.exports = router;
