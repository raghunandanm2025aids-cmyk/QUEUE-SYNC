const express = require("express");
const authController = require("../controller/authController");
const userController = require("../controller/usercontroller");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.get("/me", requireAuth, userController.currentUser);

module.exports = router;
