const mongoose = require("mongoose");
const asyncRoute = require("../middleware/asyncRoute");
const { Organization, Service, fail, send } = require("./helpers");

const list = asyncRoute(async (req, res) => {
  if (!mongoose.isValidObjectId(req.query.organizationId)) return fail(res, 400, "Choose an organization.");
  const services = await Service.find({ organization: req.query.organizationId, active: true })
    .select("name prefix averageServiceMinutes organization")
    .sort({ name: 1 })
    .lean();
  return send(res, { services });
});

const create = asyncRoute(async (req, res) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const prefix = typeof req.body.prefix === "string" ? req.body.prefix.trim().toUpperCase() : "";
  const minutes = Number(req.body.averageServiceMinutes);
  const organizationId = req.body.organizationId;
  if (!mongoose.isValidObjectId(organizationId) || !await Organization.exists({ _id: organizationId, active: true })) return fail(res, 400, "Choose an organization.");
  if (name.length < 2 || name.length > 100) return fail(res, 400, "Service name must be 2 to 100 characters.");
  if (!/^[A-Z0-9]{1,4}$/.test(prefix)) return fail(res, 400, "Prefix must be 1 to 4 letters or numbers.");
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 240) return fail(res, 400, "Service time must be between 1 and 240 minutes.");
  const service = await Service.create({ organization: organizationId, name, prefix, averageServiceMinutes: minutes });
  return send(res, { service }, 201);
});

module.exports = { list, create };
