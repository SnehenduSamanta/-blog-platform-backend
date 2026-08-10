const mongoose = require('mongoose');
const User = require('../models/User');
const apiResponse = require('../helper/apiResponse');
const { deleteFile, buildRelativePath } = require('../helper/fileHelper');


const getProfile = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    const result = await User.aggregate([
      { $match: { _id: userId } },
      {
        // Aggregate post count for this user directly via $lookup,
        // demonstrating pipeline usage even on a single-document fetch.
        $lookup: {
          from: 'posts',
          localField: '_id',
          foreignField: 'author',
          as: 'posts',
        },
      },
      {
        $project: {
          name: 1,
          email: 1,
          bio: 1,
          profilePicture: 1,
          role: 1,
          isVerified: 1,
          createdAt: 1,
          updatedAt: 1,
          totalPosts: { $size: '$posts' },
        },
      },
    ]);

    if (!result.length) {
      return apiResponse.error(res, 404, 'User not found');
    }

    return apiResponse.success(res, 200, 'Profile retrieved successfully', result[0]);
  } catch (err) {
    next(err);
  }
};


const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const updates = { ...req.body }; // already validated (name/bio) by Joi

    const currentUser = await User.findById(userId);
    if (!currentUser) {
      return apiResponse.error(res, 404, 'User not found');
    }

    if (req.file) {
      const newPicturePath = buildRelativePath(req.file, 'profile');

      // Remove old profile picture from disk if one exists
      if (currentUser.profilePicture) {
        deleteFile(currentUser.profilePicture);
      }

      updates.profilePicture = newPicturePath;
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('name email bio profilePicture role isVerified createdAt updatedAt');

    return apiResponse.success(res, 200, 'Profile updated successfully', updatedUser);
  } catch (err) {
    next(err);
  }
};

module.exports = { getProfile, updateProfile };
