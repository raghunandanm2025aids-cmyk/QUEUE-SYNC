const express = require("express");
const tokenController = require("../controller/tokenController");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", requireAuth, requireRole("customer"), tokenController.book);
router.get("/mine", requireAuth, requireRole("customer"), tokenController.mine);

module.exports = router;
