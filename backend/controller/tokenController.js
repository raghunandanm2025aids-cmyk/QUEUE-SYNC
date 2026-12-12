const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const asyncRoute = require("../middleware/asyncRoute");
const {
  Service,
  Token,
  activeStatuses,
  fail,
  getService,
  getUser,
  newToken,
  notify,
  send,
  tokenDetails,
} = require("./helpers");

const book = asyncRoute(async (req, res) => {
  const user = await getUser(req);
  const service = await getService(user, req.body.serviceId);
  const token = await newToken(service, user);
  const detailed = await Token.findById(token.id)
    .populate("service", "name prefix averageServiceMinutes")
    .populate("organization", "name branchName")
    .populate("customer", "name email");
  notify(req, service.id);
  return send(res, { token: await tokenDetails(detailed) }, 201);
});

const mine = asyncRoute(async (req, res) => {
  const tokens = await Token.find({ customer: req.auth.userId })
    .populate("service", "name prefix averageServiceMinutes")
    .populate("organization", "name branchName")
    .sort({ createdAt: -1 })
    .limit(50);
  return send(res, { tokens: await Promise.all(tokens.map(tokenDetails)) });
});

const staffQueue = asyncRoute(async (req, res) => {
  const service = await getService(await getUser(req), req.query.serviceId);
  const tokens = await Token.find({ service: service.id, status: { $in: activeStatuses } })
    .populate("customer", "name email")
    .sort({ createdAt: 1, _id: 1 })
    .limit(200)
    .lean();
  return send(res, { tokens });
});

const walkIn = asyncRoute(async (req, res) => {
  const service = await getService(await getUser(req), req.body.serviceId);
  const name = typeof req.body.customerName === "string" ? req.body.customerName.trim() : "";
  if (name.length > 80) return fail(res, 400, "Customer name must be 80 characters or fewer.");
  const token = await newToken(service, null, name);
  notify(req, service.id);
  return send(res, { token }, 201);
});

const callNext = asyncRoute(async (req, res) => {
  const service = await getService(await getUser(req), req.body.serviceId);
  const active = await Token.exists({ _id: service.currentToken, status: { $in: ["called", "serving"] } });
  if (active) return fail(res, 409, "Complete the current visit first.");
  const next = await Token.findOne({ service: service.id, status: "waiting" }).sort({ createdAt: 1, _id: 1 });
  if (!next) return send(res, { token: null, message: "No one is waiting." });
  const claimed = await Service.findOneAndUpdate(
    { _id: service.id, currentToken: null },
    { $set: { currentToken: next.id } },
    { new: true },
  );
  if (!claimed) return fail(res, 409, "Another staff member just called a token.");
  const token = await Token.findOneAndUpdate(
    { _id: next.id, status: "waiting" },
    { $set: { status: "called", calledAt: new Date() } },
    { new: true },
  ).populate("customer", "name email");
  if (!token) {
    await Service.updateOne({ _id: service.id, currentToken: next.id }, { $set: { currentToken: null } });
    return fail(res, 409, "Token is no longer waiting.");
  }
  notify(req, service.id);
  return send(res, { token });
});

const startService = asyncRoute(async (req, res) => {
  const token = await Token.findById(req.params.tokenId);
  if (!token) return fail(res, 404, "Token not found.");
  const service = await getService(await getUser(req), token.service);
  if (String(service.currentToken) !== String(token.id) || token.status !== "called") return fail(res, 409, "Token is not currently called.");
  token.status = "serving";
  token.startedAt = new Date();
  await token.save();
  notify(req, service.id);
  return send(res, { token, message: `Started ${token.number}.` });
});

const completeService = asyncRoute(async (req, res) => {
  const token = await Token.findById(req.params.tokenId);
  if (!token) return fail(res, 404, "Token not found.");
  const service = await getService(await getUser(req), token.service);
  if (String(service.currentToken) !== String(token.id) || token.status !== "serving") return fail(res, 409, "Token is not in service.");
  token.status = "completed";
  token.completedAt = new Date();
  await token.save();
  await Service.updateOne({ _id: service.id, currentToken: token.id }, { $set: { currentToken: null } });
  notify(req, service.id);
  return send(res, { token, message: `Completed ${token.number}.` });
});

const verify = asyncRoute(async (req, res) => {
  const user = await getUser(req);
  let payload;
  try {
    payload = jwt.verify(String(req.body.qrPayload || ""), process.env.JWT_SECRET);
  } catch {
    return fail(res, 400, "QR code is invalid or expired.");
  }
  if (payload.type !== "queue-pass" || !mongoose.isValidObjectId(payload.sub)) return fail(res, 400, "This is not a QueueSync token.");
  const token = await Token.findById(payload.sub)
    .populate("customer", "name email")
    .populate("service", "name prefix averageServiceMinutes")
    .populate("organization", "name branchName");
  if (!token) return fail(res, 404, "Token not found.");
  if (user.role === "staff" && String(user.organization) !== String(token.organization.id)) return fail(res, 403, "Token belongs to another organization.");
  return send(res, { token });
});

module.exports = { book, mine, staffQueue, walkIn, callNext, startService, completeService, verify };
