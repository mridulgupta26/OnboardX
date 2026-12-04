const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema({
  projectName: String,
  description: String,
  technology: String,
  startDate: String,
  endDate: String,

  assignedIntern: {
    type: String,
  },

  managerEmail: {
    type: String,
  },

  status: {
    type: String,
    default: "Assigned",
  },
});

module.exports = mongoose.model("Project", projectSchema);