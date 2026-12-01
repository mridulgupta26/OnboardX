const mongoose = require("mongoose");

const ktMaterialSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
    },
    files: [
      {
        storedName: { type: String, required: true },
        originalName: { type: String, required: true },
        mimetype: { type: String, default: "" },
        size: { type: Number, default: 0 },
      },
    ],
    assignedInterns: [
      {
        email: { type: String, required: true },
        fullName: { type: String, default: "" },
      },
    ],
    createdByEmail: {
      type: String,
      required: true,
      index: true,
    },
    createdByName: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("KTMaterial", ktMaterialSchema);
