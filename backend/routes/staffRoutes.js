const express = require("express");
const tokenController = require("../controller/tokenController");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();
const staffOrAdmin = [requireAuth, requireRole("staff", "admin")];

router.get("/queue", ...staffOrAdmin, tokenController.staffQueue);
router.post("/tokens/walk-in", ...staffOrAdmin, tokenController.walkIn);
router.post("/tokens/call-next", ...staffOrAdmin, tokenController.callNext);
router.post("/tokens/:tokenId/start", ...staffOrAdmin, tokenController.startService);
router.post("/tokens/:tokenId/complete", ...staffOrAdmin, tokenController.completeService);
router.post("/tokens/verify", ...staffOrAdmin, tokenController.verify);

module.exports = router;
