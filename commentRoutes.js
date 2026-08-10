const express = require('express');
const router = express.Router();

const { addComment, getCommentsForPost, deleteComment } = require('../controllers/commentController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { commentSchema } = require('../helper/validation');

// POST /api/comments/:postId
router.post('/:postId', protect, validate(commentSchema), addComment);

// GET /api/comments/post/:postId
router.get('/post/:postId', getCommentsForPost);

// DELETE /api/comments/:id
router.delete('/:id', protect, deleteComment);

module.exports = router;
