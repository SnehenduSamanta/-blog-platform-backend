const fs = require('fs');
const path = require('path');




const deleteFile = (relativePath) => {
  if (!relativePath) return;

  try {
    const absolutePath = path.join(process.cwd(), relativePath);
    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }
  } catch (err) {
    // Do not throw - failing to delete an old file should not break the request
    console.error(`fileHelper.deleteFile error: ${err.message}`);
  }
};

/**
 * Builds a relative storage path from a multer file object.
 * @param {Express.Multer.File} file
 * @param {string} subfolder - e.g. "profile" or "posts"
 */
const buildRelativePath = (file, subfolder) => {
  if (!file) return null;
  return path.join('uploads', subfolder, file.filename).replace(/\\/g, '/');
};

/**
 * Builds a full public URL for a stored file.
 * @param {string} relativePath
 */
const buildPublicUrl = (relativePath) => {
  if (!relativePath) return null;
  const base = process.env.BASE_URL || '';
  return `${base}/${relativePath}`.replace(/([^:]\/)\/+/g, '$1');
};

module.exports = {
  deleteFile,
  buildRelativePath,
  buildPublicUrl,
};
