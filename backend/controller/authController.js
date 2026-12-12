const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const asyncRoute = require("../middleware/asyncRoute");
const { User, fail, send, userData } = require("./helpers");

function session(res, user, status = 200) {
  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });
  return send(res, { token, user: userData(user) }, status);
}

const register = asyncRoute(async (req, res) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";
  if (name.length < 2 || name.length > 80) return fail(res, 400, "Name must be 2 to 80 characters.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, 400, "Enter a valid email address.");
  if (password.length < 8 || password.length > 128) return fail(res, 400, "Password must be 8 to 128 characters.");
  if (await User.exists({ email })) return fail(res, 409, "Email is already registered.");
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  return session(res, user, 201);
});

const login = asyncRoute(async (req, res) => {
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return fail(res, 401, "Email or password is incorrect.");
  return session(res, user);
});

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email && !password) return;
  if (!email || !password || password.length < 12) throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters.");
  if (await User.exists({ email })) return;
  await User.create({
    name: (process.env.ADMIN_NAME || "QueueSync Admin").slice(0, 80),
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: "admin",
  });
  console.log(`Created initial administrator: ${email}`);
}

module.exports = { register, login, createAdmin };
