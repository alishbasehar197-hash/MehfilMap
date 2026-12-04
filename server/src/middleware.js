import jwt from "jsonwebtoken";
import { readDb } from "./db.js";

export function auth(required = true) {
  return (req, res, next) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return required ? res.status(401).json({ message: "Please log in to continue." }) : next();
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = readDb().users.find((u) => u.id === payload.id);
      if (!user) return res.status(401).json({ message: "Account not found." });
      req.user = { id: user.id, name: user.name, email: user.email, role: user.role };
      next();
    } catch {
      return res.status(401).json({ message: "Your session has expired. Please log in again." });
    }
  };
}

export function allow(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ message: "You do not have permission to do that." });
    next();
  };
}
