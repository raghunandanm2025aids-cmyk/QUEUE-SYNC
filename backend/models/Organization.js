const mongoose = require("mongoose");

const organizationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  type: { type: String, enum: ["hospital", "bank", "college", "other"], default: "other" },
  branchName: { type: String, trim: true, maxlength: 100, default: "" },
  active: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model("Organization", organizationSchema);
