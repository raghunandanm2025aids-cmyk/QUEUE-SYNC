const express = require("express");
const adminController = require("../controller/adminController");
const serviceController = require("../controller/serviceController");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();
const adminOnly = [requireAuth, requireRole("admin")];

router.post("/organizations", ...adminOnly, adminController.createOrganization);
router.post("/services", ...adminOnly, serviceController.create);
router.post("/staff", ...adminOnly, adminController.createStaff);
router.get("/analytics", ...adminOnly, adminController.analytics);

module.exports = router;
