const mongoose = require('mongoose');
const Post = require('../models/Post');
const Category = require('../models/Category');
const Comment = require('../models/Comment');
const apiResponse = require('../helper/apiResponse');
const { deleteFile, buildRelativePath } = require('../helper/fileHelper');


const normalizeTags = (tags) => {
  if (!tags) return [];
  if (Array.isArray(tags)) return tags.map((t) => t.trim()).filter(Boolean);
  return tags
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
};


const createPost = async (req, res, next) => {
  try {
    const { title, content, category, tags } = req.body;

    const categoryExists = await Category.findById(category);
    if (!categoryExists) {
      return apiResponse.error(res, 404, 'Selected category does not exist');
    }

    const postData = {
      title,
      content,
      category,
      tags: normalizeTags(tags),
      author: req.user.id,
    };

    if (req.file) {
      postData.coverImage = buildRelativePath(req.file, 'posts');
    }

    const post = await Post.create(postData);

    return apiResponse.success(res, 201, 'Post created successfully', post);
  } catch (err) {
    next(err);
  }
};


const getPosts = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
    const skip = (page - 1) * limit;

    const posts = await Post.aggregate([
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
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: '$category' },
      {
        $addFields: {
          likesCount: { $size: '$likes' },
        },
      },
      {
        $project: {
          title: 1,
          content: 1,
          tags: 1,
          coverImage: 1,
          likesCount: 1,
          createdAt: 1,
          updatedAt: 1,
          'author._id': 1,
          'author.name': 1,
          'author.email': 1,
          'author.profilePicture': 1,
          'category._id': 1,
          'category.name': 1,
        },
      },
      { $sort: { likesCount: -1, createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
    ]);

    const totalPosts = await Post.countDocuments();

    return apiResponse.success(res, 200, 'Posts retrieved successfully', posts, {
      page,
      limit,
      totalPosts,
      totalPages: Math.ceil(totalPosts / limit),
    });
  } catch (err) {
    next(err);
  }
};


const getPostById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return apiResponse.error(res, 400, 'Invalid post id');
    }

    const postId = new mongoose.Types.ObjectId(id);

    const result = await Post.aggregate([
      { $match: { _id: postId } },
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
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: '$category' },
      {
        $lookup: {
          from: 'comments',
          localField: '_id',
          foreignField: 'post',
          as: 'comments',
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: 'comments.author',
          foreignField: '_id',
          as: 'commentAuthors',
        },
      },
      {
        $addFields: {
          likesCount: { $size: '$likes' },
          comments: {
            $map: {
              input: '$comments',
              as: 'comment',
              in: {
                _id: '$$comment._id',
                content: '$$comment.content',
                createdAt: '$$comment.createdAt',
                author: {
                  $let: {
                    vars: {
                      matchedAuthor: {
                        $first: {
                          $filter: {
                            input: '$commentAuthors',
                            as: 'ca',
                            cond: { $eq: ['$$ca._id', '$$comment.author'] },
                          },
                        },
                      },
                    },
                    in: { _id: '$$matchedAuthor._id', name: '$$matchedAuthor.name' },
                  },
                },
              },
            },
          },
        },
      },
      {
        $project: {
          title: 1,
          content: 1,
          tags: 1,
          coverImage: 1,
          likesCount: 1,
          createdAt: 1,
          updatedAt: 1,
          'author._id': 1,
          'author.name': 1,
          'author.email': 1,
          'author.profilePicture': 1,
          'category._id': 1,
          'category.name': 1,
          comments: 1,
        },
      },
    ]);

    if (!result.length) {
      return apiResponse.error(res, 404, 'Post not found');
    }

    return apiResponse.success(res, 200, 'Post retrieved successfully', result[0]);
  } catch (err) {
    next(err);
  }
};


const updatePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return apiResponse.error(res, 400, 'Invalid post id');
    }

    const post = await Post.findById(id);
    if (!post) {
      return apiResponse.error(res, 404, 'Post not found');
    }

    if (post.author.toString() !== req.user.id) {
      return apiResponse.error(res, 403, 'You are not authorized to edit this post');
    }

    if (req.body.category) {
      const categoryExists = await Category.findById(req.body.category);
      if (!categoryExists) {
        return apiResponse.error(res, 404, 'Selected category does not exist');
      }
    }

    const updates = { ...req.body };
    if (updates.tags) {
      updates.tags = normalizeTags(updates.tags);
    }

    if (req.file) {
      if (post.coverImage) {
        deleteFile(post.coverImage);
      }
      updates.coverImage = buildRelativePath(req.file, 'posts');
    }

    const updatedPost = await Post.findByIdAndUpdate(id, { $set: updates }, {
      new: true,
      runValidators: true,
    });

    return apiResponse.success(res, 200, 'Post updated successfully', updatedPost);
  } catch (err) {
    next(err);
  }
};


const deletePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return apiResponse.error(res, 400, 'Invalid post id');
    }

    const post = await Post.findById(id);
    if (!post) {
      return apiResponse.error(res, 404, 'Post not found');
    }

    if (post.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return apiResponse.error(res, 403, 'You are not authorized to delete this post');
    }

    if (post.coverImage) {
      deleteFile(post.coverImage);
    }

    await Comment.deleteMany({ post: post._id });
    await Post.findByIdAndDelete(id);

    return apiResponse.success(res, 200, 'Post deleted successfully');
  } catch (err) {
    next(err);
  }
};


const toggleLike = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return apiResponse.error(res, 400, 'Invalid post id');
    }

    const post = await Post.findById(id);
    if (!post) {
      return apiResponse.error(res, 404, 'Post not found');
    }

    const userId = req.user.id;
    const alreadyLiked = post.likes.some((likeId) => likeId.toString() === userId);

    const updatedPost = await Post.findByIdAndUpdate(
      id,
      alreadyLiked ? { $pull: { likes: userId } } : { $addToSet: { likes: userId } },
      { new: true }
    );

    return apiResponse.success(
      res,
      200,
      alreadyLiked ? 'Post unliked' : 'Post liked',
      { likesCount: updatedPost.likes.length }
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createPost,
  getPosts,
  getPostById,
  updatePost,
  deletePost,
  toggleLike,
};
