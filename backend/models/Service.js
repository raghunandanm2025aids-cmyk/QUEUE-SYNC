const mongoose = require("mongoose");

const serviceSchema = new mongoose.Schema({
  organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  prefix: { type: String, required: true, uppercase: true, trim: true, match: /^[A-Z0-9]{1,4}$/ },
  averageServiceMinutes: { type: Number, required: true, min: 1, max: 240, default: 5 },
  nextNumber: { type: Number, default: 1 },
  currentToken: { type: mongoose.Schema.Types.ObjectId, ref: "Token", default: null },
  active: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model("Service", serviceSchema);
