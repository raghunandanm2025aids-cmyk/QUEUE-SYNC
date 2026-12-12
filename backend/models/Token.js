const mongoose = require("mongoose");

const tokenSchema = new mongoose.Schema({
  service: { type: mongoose.Schema.Types.ObjectId, ref: "Service", required: true },
  organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  customerName: { type: String, trim: true, maxlength: 80, default: "" },
  number: { type: String, required: true },
  status: { type: String, enum: ["waiting", "called", "serving", "completed", "cancelled"], default: "waiting" },
  calledAt: Date,
  startedAt: Date,
  completedAt: Date,
}, { timestamps: true });

tokenSchema.index({ service: 1, number: 1 }, { unique: true });

module.exports = mongoose.model("Token", tokenSchema);
