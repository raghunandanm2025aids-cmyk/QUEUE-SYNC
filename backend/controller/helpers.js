const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { Organization, Service, Token, User } = require("../models");

const activeStatuses = ["waiting", "called", "serving"];

function send(res, data, status = 200) {
  return res.status(status).json({ success: true, data });
}

function fail(res, status, message) {
  return res.status(status).json({ success: false, message });
}

function problem(status, message) {
  return Object.assign(new Error(message), { status });
}

function userData(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    organizationId: user.organization?._id?.toString() || user.organization?.toString() || null,
  };
}

async function getUser(req) {
  const user = await User.findById(req.auth.userId);
  if (!user) throw problem(401, "Account not found.");
  return user;
}

async function getService(user, id) {
  if (!mongoose.isValidObjectId(id)) throw problem(400, "Choose a valid service.");
  const service = await Service.findOne({ _id: id, active: true });
  if (!service) throw problem(404, "Service not found.");
  if (user.role === "staff" && String(user.organization) !== String(service.organization)) {
    throw problem(403, "This service is outside your organization.");
  }
  return service;
}

function notify(req, serviceId) {
  req.app.get("io").to(`service:${serviceId}`).emit("queue:update", { serviceId: String(serviceId) });
}

async function newToken(service, user, customerName = "") {
  const counter = await Service.findOneAndUpdate(
    { _id: service._id, active: true },
    { $inc: { nextNumber: 1 } },
    { new: false },
  );
  if (!counter) throw problem(404, "Service is not available.");
  return Token.create({
    service: service._id,
    organization: service.organization,
    customer: user?._id || null,
    customerName: customerName || user?.name || "",
    number: `${service.prefix}${String(counter.nextNumber).padStart(3, "0")}`,
  });
}

function qrCode(token) {
  return jwt.sign({ sub: String(token._id), type: "queue-pass" }, process.env.JWT_SECRET, { expiresIn: "30d" });
}

async function tokenDetails(token) {
  const serviceId = token.service._id || token.service;
  const average = token.service.averageServiceMinutes || 5;
  const ahead = await Token.countDocuments({
    service: serviceId,
    status: "waiting",
    $or: [
      { createdAt: { $lt: token.createdAt } },
      { createdAt: token.createdAt, _id: { $lt: token._id } },
    ],
  });
  return {
    ...token.toObject(),
    position: token.status === "waiting" ? ahead + 1 : 0,
    estimatedWaitMinutes: token.status === "waiting" ? ahead * average : 0,
    ...(token.status !== "cancelled" ? { qrPayload: qrCode(token) } : {}),
  };
}

module.exports = {
  Organization,
  Service,
  Token,
  User,
  activeStatuses,
  send,
  fail,
  problem,
  userData,
  getUser,
  getService,
  notify,
  newToken,
  tokenDetails,
};
