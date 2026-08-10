const mongoose = require('mongoose');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const apiResponse = require('../helper/apiResponse');


const addComment = async (req, res, next) => {
  try {
    const { postId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return apiResponse.error(res, 400, 'Invalid post id');
    }

    const post = await Post.findById(postId);
    if (!post) {
      return apiResponse.error(res, 404, 'Post not found');
    }

    const comment = await Comment.create({
      post: postId,
      author: req.user.id,
      content: req.body.content,
    });

    return apiResponse.success(res, 201, 'Comment added successfully', comment);
  } catch (err) {
    next(err);
  }
};


const getCommentsForPost = async (req, res, next) => {
  try {
    const { postId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return apiResponse.error(res, 400, 'Invalid post id');
    }

    const comments = await Comment.aggregate([
      { $match: { post: new mongoose.Types.ObjectId(postId) } },
      {
        $lookup: {
          from: 'users',
          localField: 'author',
          foreignField: '_id',
          as: 'author',
        },
      },
      { $unwind: '$author' },
      {
        $project: {
          content: 1,
          createdAt: 1,
          'author._id': 1,
          'author.name': 1,
          'author.profilePicture': 1,
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    return apiResponse.success(res, 200, 'Comments retrieved successfully', comments);
  } catch (err) {
    next(err);
  }
};


const deleteComment = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return apiResponse.error(res, 400, 'Invalid comment id');
    }

    const comment = await Comment.findById(id);
    if (!comment) {
      return apiResponse.error(res, 404, 'Comment not found');
    }

    if (comment.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return apiResponse.error(res, 403, 'You are not authorized to delete this comment');
    }

    await Comment.findByIdAndDelete(id);

    return apiResponse.success(res, 200, 'Comment deleted successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = { addComment, getCommentsForPost, deleteComment };
