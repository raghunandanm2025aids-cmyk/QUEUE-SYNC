const asyncRoute = require("../middleware/asyncRoute");
const { Organization, getUser, send, userData } = require("./helpers");

const currentUser = asyncRoute(async (req, res) => {
  return send(res, { user: userData(await getUser(req)) });
});

const organizations = asyncRoute(async (req, res) => {
  const list = await Organization.find({ active: true }).sort({ name: 1 }).lean();
  return send(res, { organizations: list });
});

module.exports = { currentUser, organizations };
