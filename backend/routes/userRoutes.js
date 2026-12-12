const express = require("express");
const userController = require("../controller/usercontroller");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/organizations", requireAuth, userController.organizations);

module.exports = router;
