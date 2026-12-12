function handleError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.code === 11000) return res.status(409).json({ success: false, message: "That value is already in use." });
  if (error.name === "ValidationError") return res.status(400).json({ success: false, message: error.message });
  if (error.name === "CastError") return res.status(400).json({ success: false, message: "Invalid ID." });
  const status = error.status || 500;
  if (status === 500) console.error(error);
  return res.status(status).json({ success: false, message: status === 500 ? "Server error." : error.message });
}

module.exports = handleError;
