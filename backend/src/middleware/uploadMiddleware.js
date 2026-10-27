const multer = require("multer");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const uploadDirectory = path.resolve(__dirname, "../../public/uploads");
fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedMimeTypes = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "image/gif": [".gif"]
};

function createUploadError(message, code) {
  const error = new Error(message);
  error.name = "ImageUploadError";
  error.code = code;
  error.status = 400;
  return error;
}

const storage = multer.diskStorage({
  destination: function (request, file, callback) {
    callback(null, uploadDirectory);
  },
  filename: function (request, file, callback) {
    const originalExtension = path.extname(file.originalname).toLowerCase();
    const mappedExtensions = allowedMimeTypes[file.mimetype] || [];
    const extension = mappedExtensions.includes(originalExtension)
      ? originalExtension
      : (mappedExtensions[0] || ".jpg");
    callback(null, `${crypto.randomUUID()}${extension}`);
  }
});

function fileFilter(request, file, callback) {
  const originalExtension = path.extname(file.originalname).toLowerCase();
  const mappedExtensions = allowedMimeTypes[file.mimetype];
  if (!mappedExtensions || !mappedExtensions.includes(originalExtension)) {
    return callback(createUploadError(
      "Only JPEG, JPG, PNG, WEBP, and GIF images are allowed.",
      "UNSUPPORTED_FILE_TYPE"
    ));
  }

  callback(null, true);
}

const uploadImage = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  }
});

module.exports = uploadImage;
