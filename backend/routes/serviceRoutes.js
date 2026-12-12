const express = require("express");
const serviceController = require("../controller/serviceController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", requireAuth, serviceController.list);

module.exports = router;
