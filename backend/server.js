require("dotenv").config();
const cors = require("cors");
const express = require("express");
const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const serviceRoutes = require("./routes/serviceRoutes");
const tokenRoutes = require("./routes/tokenRoutes");
const staffRoutes = require("./routes/staffRoutes");
const adminRoutes = require("./routes/adminRoutes");
const authController = require("./controller/authController");
const handleError = require("./middleware/errorHandler");
const { authenticateSocket } = require("./middleware/authMiddleware");
const { Service, Token, User } = require("./models");

const port = Number(process.env.PORT || 5000);
const origins = (process.env.FRONTEND_ORIGIN || "http://localhost:5173").split(",").map((origin) => origin.trim());

if (!process.env.MONGODB_URI) throw new Error("Set MONGODB_URI in backend/.env.");
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error("JWT_SECRET must be at least 32 characters.");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: origins } });

app.set("io", io);
app.use(cors({ origin: origins }));
app.use(express.json({ limit: "20kb" }));

app.get("/api/health", (req, res) => res.json({ success: true, data: { status: "ok" } }));
app.use("/api/auth", authRoutes);
app.use("/api", userRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/tokens", tokenRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/admin", adminRoutes);
app.use(handleError);

io.use(authenticateSocket);

io.on("connection", (socket) => {
  socket.on("queue:subscribe", async ({ serviceIds } = {}) => {
    try {
      if (!Array.isArray(serviceIds)) return;
      const ids = [...new Set(serviceIds.filter((id) => mongoose.isValidObjectId(id)))].slice(0, 30);
      const user = await User.findById(socket.data.user.sub).lean();
      if (!user) return;
      const services = await Service.find({ _id: { $in: ids }, active: true }).select("_id organization").lean();
      for (const service of services) {
        const isStaff = user.role === "staff" && String(user.organization) === String(service.organization);
        const isCustomer = user.role === "customer" && await Token.exists({
          customer: user._id,
          service: service._id,
          status: { $in: ["waiting", "called", "serving"] },
        });
        if (user.role === "admin" || isStaff || isCustomer) socket.join(`service:${service._id}`);
      }
    } catch (error) {
      console.error("Could not subscribe to queue updates:", error);
    }
  });
});

async function start() {
  await mongoose.connect(process.env.MONGODB_URI);
  await authController.createAdmin();
  server.listen(port, () => console.log(`QueueSync listening on port ${port}.`));
}

start().catch((error) => {
  console.error("QueueSync failed to start:", error);
  process.exitCode = 1;
});
