// lib/auth.js
import { db } from "../db.js";

export async function currentUser(req) {
  const id = req.cookies.userId;
  if (!id) return null;
  const user = await db
    .prepare("SELECT id,name,email,role,email_notifications FROM users WHERE id=?")
    .get(Number(id));
  return user || null;
}

export async function requireUser(req, res, next) {
  const u = await currentUser(req);
  if (!u) return res.redirect("/login");
  req.user = u;
  next();
}

export async function requireManager(req, res, next) {
  const u = await currentUser(req);
  if (!u) return res.redirect("/login");
  if (u.role !== "manager") {
    return res.status(403).render("404", { user: u, message: "Managers only" });
  }
  req.user = u;
  next();
}