const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const uploadsDirectory = path.resolve(__dirname, "..", "uploads");
const allowedExtensions = new Set([
  ".pdf",
  ".ppt",
  ".pptx",
  ".doc",
  ".docx",
]);

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    fs.mkdir(uploadsDirectory, { recursive: true }, (error) => {
      callback(error, uploadsDirectory);
    });
  },
  filename: (_req, file, callback) => {
    callback(
      null,
      `${Date.now()}-${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`
    );
  },
});

module.exports = multer({
  storage,
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.has(extension)) {
      callback(new Error("Only PDF, PPT, PPTX, DOC, and DOCX files are supported."));
      return;
    }

    callback(null, true);
  },
});
