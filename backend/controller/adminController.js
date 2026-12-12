const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const asyncRoute = require("../middleware/asyncRoute");
const { Organization, Token, User, fail, send, userData } = require("./helpers");

const createOrganization = asyncRoute(async (req, res) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const type = ["hospital", "bank", "college", "other"].includes(req.body.type) ? req.body.type : "other";
  if (name.length < 2 || name.length > 100) return fail(res, 400, "Organization name must be 2 to 100 characters.");
  const organization = await Organization.create({
    name,
    type,
    branchName: typeof req.body.branchName === "string" ? req.body.branchName.trim().slice(0, 100) : "",
  });
  return send(res, { organization }, 201);
});

const createStaff = asyncRoute(async (req, res) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";
  const organizationId = req.body.organizationId;
  if (name.length < 2 || name.length > 80) return fail(res, 400, "Staff name must be 2 to 80 characters.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, 400, "Enter a valid email.");
  if (password.length < 8 || password.length > 128) return fail(res, 400, "Password must be 8 to 128 characters.");
  if (!mongoose.isValidObjectId(organizationId) || !await Organization.exists({ _id: organizationId, active: true })) return fail(res, 400, "Choose an organization.");
  if (await User.exists({ email })) return fail(res, 409, "Email is already registered.");
  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: "staff",
    organization: organizationId,
  });
  return send(res, { user: userData(user) }, 201);
});

const analytics = asyncRoute(async (req, res) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const [tokensToday, waiting, completedToday, completed] = await Promise.all([
    Token.countDocuments({ createdAt: { $gte: start } }),
    Token.countDocuments({ status: "waiting" }),
    Token.countDocuments({ status: "completed", completedAt: { $gte: start } }),
    Token.find({ status: "completed", completedAt: { $gte: start } }).select("createdAt startedAt").lean(),
  ]);
  const minutes = completed.reduce((total, token) => total + (token.startedAt - token.createdAt), 0);
  return send(res, {
    tokensToday,
    waiting,
    completedToday,
    averageWaitMinutes: completed.length ? Math.round(minutes / completed.length / 60000) : 0,
  });
});

module.exports = { createOrganization, createStaff, analytics };
