const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
  const [scheme, token] = (req.get("authorization") || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ success: false, message: "Please sign in." });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.auth = { userId: payload.sub, role: payload.role };
    return next();
  } catch {
    return res.status(401).json({ success: false, message: "Your session has expired. Please sign in again." });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (roles.includes(req.auth?.role)) return next();
    return res.status(403).json({ success: false, message: "You do not have permission to do that." });
  };
}

function authenticateSocket(socket, next) {
  try {
    socket.data.user = jwt.verify(socket.handshake.auth?.token || "", process.env.JWT_SECRET);
    return next();
  } catch {
    return next(new Error("Please sign in again."));
  }
}

module.exports = { requireAuth, requireRole, authenticateSocket };
