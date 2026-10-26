const multer = require("multer");
const path = require("node:path");
const crypto = require("node:crypto");

const uploadDirectory = path.resolve(__dirname, "../../public/uploads");

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
]);

const storage = multer.diskStorage({
  destination: function (request, file, callback) {
    callback(null, uploadDirectory);
  },
  filename: function (request, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${crypto.randomUUID()}${extension}`);
  }
});

function fileFilter(request, file, callback) {
  if (!allowedMimeTypes.has(file.mimetype)) {
    return callback(new Error("Only JPEG, PNG, WEBP, and GIF images are allowed."));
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