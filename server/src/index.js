import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { readDb, writeDb, seedDb } from "./db.js";
import { auth, allow } from "./middleware.js";

const app = express();
const PORT = Number(process.env.PORT || 4000);
if (!process.env.JWT_SECRET) process.env.JWT_SECRET = "local-development-secret-change-before-deploy";
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

const cleanUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });
const slugId = () => randomUUID();

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "MehfilMap API" }));

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, role = "customer" } = req.body || {};
    if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ message: "Name, email and password are required." });
    if (password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters." });
    if (!["customer", "vendor"].includes(role)) return res.status(400).json({ message: "Invalid account type." });
    const db = readDb();
    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email === normalizedEmail)) return res.status(409).json({ message: "An account with this email already exists." });
    const user = { id: slugId(), name: name.trim(), email: normalizedEmail, passwordHash: await bcrypt.hash(password, 12), role, createdAt: new Date().toISOString() };
    db.users.push(user);
    if (role === "vendor") db.vendors.push({
      id: slugId(), userId: user.id, businessName: name.trim(), category: "Other", city: "Multan",
      description: "Add your business description from your vendor dashboard.", phone: "", startingPrice: 0,
      imageUrl: "", packages: [], approved: false, createdAt: new Date().toISOString()
    });
    writeDb(db);
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.status(201).json({ token, user: cleanUser(user), message: role === "vendor" ? "Account created. Your listing will appear after admin approval." : "Account created successfully." });
  } catch { res.status(500).json({ message: "Could not create your account." }); }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  const user = readDb().users.find((u) => u.email === String(email || "").trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password || "", user.passwordHash))) return res.status(401).json({ message: "Email or password is incorrect." });
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.json({ token, user: cleanUser(user) });
});

app.get("/api/auth/me", auth(), (req, res) => res.json({ user: req.user }));

app.get("/api/vendors", (req, res) => {
  const db = readDb();
  const { city = "", category = "", q = "" } = req.query;
  const list = db.vendors.filter((v) => v.approved)
    .filter((v) => !city || v.city.toLowerCase() === String(city).toLowerCase())
    .filter((v) => !category || v.category.toLowerCase() === String(category).toLowerCase())
    .filter((v) => !req.query.eventType || (v.eventTypes || []).some(x => x.toLowerCase() === String(req.query.eventType).toLowerCase()))
    .filter((v) => !q || `${v.businessName} ${v.description} ${v.category} ${v.city} ${(v.eventTypes || []).join(" ")}`.toLowerCase().includes(String(q).toLowerCase()))
    .map(({ userId, ...v }) => v);
  res.json({ vendors: list });
});

app.get("/api/vendors/:id", (req, res) => {
  const vendor = readDb().vendors.find((v) => v.id === req.params.id && v.approved);
  if (!vendor) return res.status(404).json({ message: "Vendor not found." });
  const { userId, ...publicVendor } = vendor;
  res.json({ vendor: publicVendor });
});

app.get("/api/vendor/me", auth(), allow("vendor"), (req, res) => {
  const vendor = readDb().vendors.find((v) => v.userId === req.user.id);
  if (!vendor) return res.status(404).json({ message: "Vendor listing not found." });
  res.json({ vendor });
});

app.put("/api/vendor/me", auth(), allow("vendor"), (req, res) => {
  const db = readDb();
  const vendor = db.vendors.find((v) => v.userId === req.user.id);
  if (!vendor) return res.status(404).json({ message: "Vendor listing not found." });
  const b = req.body || {};
  const allowed = ["businessName", "category", "city", "description", "phone", "imageUrl"];
  for (const key of allowed) if (typeof b[key] === "string") vendor[key] = b[key].trim();
  if (b.startingPrice !== undefined) {
    const price = Number(b.startingPrice);
    if (!Number.isFinite(price) || price < 0) return res.status(400).json({ message: "Starting price must be a valid positive amount." });
    vendor.startingPrice = price;
  }
  if (Array.isArray(b.eventTypes)) vendor.eventTypes = b.eventTypes.slice(0, 25).map(x => String(x).slice(0, 60));
  if (Array.isArray(b.packages)) vendor.packages = b.packages.slice(0, 10).map((p) => ({
    name: String(p.name || "").slice(0, 80), price: Math.max(0, Number(p.price) || 0), details: String(p.details || "").slice(0, 300)
  })).filter((p) => p.name);
  vendor.approved = false;
  writeDb(db);
  res.json({ vendor, message: "Listing saved and sent for admin review." });
});

app.post("/api/bookings", auth(), allow("customer"), (req, res) => {
  const { vendorId, eventType, eventDate, city, message, phone } = req.body || {};
  const db = readDb();
  const vendor = db.vendors.find((v) => v.id === vendorId && v.approved);
  if (!vendor) return res.status(404).json({ message: "This vendor is not available." });
  if (!eventType || !eventDate || !phone?.trim()) return res.status(400).json({ message: "Event type, date and contact number are required." });
  const date = new Date(`${eventDate}T00:00:00`);
  if (Number.isNaN(date.getTime()) || date < new Date(new Date().toDateString())) return res.status(400).json({ message: "Please choose a valid future event date." });
  const booking = { id: slugId(), vendorId, customerId: req.user.id, customerName: req.user.name, eventType, eventDate, city: city || vendor.city, phone: phone.trim(), message: String(message || "").slice(0, 1000), status: "new", createdAt: new Date().toISOString() };
  db.bookings.push(booking);
  writeDb(db);
  res.status(201).json({ booking, message: "Your inquiry has been sent to the vendor." });
});

app.get("/api/bookings/mine", auth(), (req, res) => {
  const db = readDb();
  let bookings = [];
  if (req.user.role === "vendor") {
    const vendor = db.vendors.find((v) => v.userId === req.user.id);
    bookings = vendor ? db.bookings.filter((b) => b.vendorId === vendor.id) : [];
  } else if (req.user.role === "customer") bookings = db.bookings.filter((b) => b.customerId === req.user.id);
  else bookings = db.bookings;
  res.json({ bookings: bookings.map((b) => ({ ...b, vendorName: db.vendors.find((v) => v.id === b.vendorId)?.businessName || "Vendor" })) });
});

app.patch("/api/bookings/:id/status", auth(), allow("vendor", "admin"), (req, res) => {
  const db = readDb();
  const booking = db.bookings.find((b) => b.id === req.params.id);
  if (!booking) return res.status(404).json({ message: "Booking not found." });
  if (req.user.role === "vendor") {
    const vendor = db.vendors.find((v) => v.userId === req.user.id);
    if (!vendor || booking.vendorId !== vendor.id) return res.status(403).json({ message: "Not your booking." });
  }
  const status = req.body?.status;
  if (!["contacted", "confirmed", "declined"].includes(status)) return res.status(400).json({ message: "Invalid booking status." });
  booking.status = status;
  writeDb(db);
  res.json({ booking });
});

app.get("/api/admin/vendors", auth(), allow("admin"), (_req, res) => res.json({ vendors: readDb().vendors }));
app.patch("/api/admin/vendors/:id/approval", auth(), allow("admin"), (req, res) => {
  const db = readDb();
  const vendor = db.vendors.find((v) => v.id === req.params.id);
  if (!vendor) return res.status(404).json({ message: "Vendor not found." });
  vendor.approved = Boolean(req.body?.approved);
  writeDb(db);
  res.json({ vendor, message: vendor.approved ? "Vendor approved." : "Vendor approval removed." });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "An unexpected server error occurred." });
});

await seedDb();
app.listen(PORT, () => console.log(`MehfilMap API running on http://localhost:${PORT}`));
