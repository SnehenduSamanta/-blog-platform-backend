const Category = require('../models/Category');
const apiResponse = require('../helper/apiResponse');


const createCategory = async (req, res, next) => {
  try {
    const { name, description } = req.body;

    const existing = await Category.findOne({ name });
    if (existing) {
      return apiResponse.error(res, 409, 'A category with this name already exists');
    }

    const category = await Category.create({
      name,
      description,
      createdBy: req.user.id,
    });

    return apiResponse.success(res, 201, 'Category created successfully', category);
  } catch (err) {
    next(err);
  }
};


const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.aggregate([
      {
        $lookup: {
          from: 'posts',
          localField: '_id',
          foreignField: 'category',
          as: 'posts',
        },
      },
      {
        // Enrich each post's author info within the same pipeline
        $lookup: {
          from: 'users',
          localField: 'posts.author',
          foreignField: '_id',
          as: 'postAuthors',
        },
      },
      {
        $addFields: {
          totalPosts: { $size: '$posts' },
          posts: {
            $map: {
              input: '$posts',
              as: 'post',
              in: {
                _id: '$$post._id',
                title: '$$post.title',
                content: '$$post.content',
                tags: '$$post.tags',
                likesCount: { $size: '$$post.likes' },
                createdAt: '$$post.createdAt',
                author: {
                  $let: {
                    vars: {
                      matchedAuthor: {
                        $first: {
                          $filter: {
                            input: '$postAuthors',
                            as: 'author',
                            cond: { $eq: ['$$author._id', '$$post.author'] },
                          },
                        },
                      },
                    },
                    in: {
                      _id: '$$matchedAuthor._id',
                      name: '$$matchedAuthor.name',
                      email: '$$matchedAuthor.email',
                    },
                  },
                },
              },
            },
          },
        },
      },
      {
        $project: {
          name: 1,
          description: 1,
          createdBy: 1,
          createdAt: 1,
          updatedAt: 1,
          totalPosts: 1,
          posts: 1,
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    return apiResponse.success(res, 200, 'Categories retrieved successfully', categories);
  } catch (err) {
    next(err);
  }
};

module.exports = { createCategory, getCategories };
