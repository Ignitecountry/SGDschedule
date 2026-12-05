// routes/manager.js
import { Router } from "express";
import { db } from "../db.js";
import { requireManager } from "../lib/auth.js";
import { emailStaff } from "../lib/email.js";
import { startOfWeek, endOfWeek, format } from "date-fns";

const router = Router();

router.get("/", requireManager, async (req, res) => {
  const ref = req.query.week ? new Date(req.query.week) : new Date();
  const ws = startOfWeek(ref, { weekStartsOn: 1 });
  const startStr = format(ws, "yyyy-MM-dd");
  const endStr = format(endOfWeek(ws, { weekStartsOn: 1 }), "yyyy-MM-dd");

  const users = await db
    .prepare("SELECT id,name,role FROM users WHERE role!='manager' ORDER BY role,name")
    .all();

  const shifts = await db
    .prepare("SELECT * FROM shifts WHERE date BETWEEN ? AND ? ORDER BY date,start_time")
    .all(startStr, endStr);

  res.render("manager", { user: req.user, users, shifts, weekStartStr: startStr });
});

router.post("/shifts", requireManager, async (req, res) => {
  const { userId, date, start_time, end_time } = req.body;
  const u = await db.prepare("SELECT role FROM users WHERE id=?").get(Number(userId));
  await db
    .prepare("INSERT INTO shifts (user_id,date,start_time,end_time,role) VALUES (?,?,?,?,?)")
    .run(Number(userId), date, start_time, end_time, u.role);
  emailStaff("Schedule updated", "<p>The schedule has been updated.</p>").catch(() => {});
  res.redirect("/manager");
});

router.post("/shifts/:id/delete", requireManager, async (req, res) => {
  await db.prepare("DELETE FROM shifts WHERE id=?").run(Number(req.params.id));
  res.redirect("/manager");
});

router.post("/events", requireManager, async (req, res) => {
  const { title, description, date } = req.body;
  await db
    .prepare("INSERT INTO events (title,description,date,created_by) VALUES (?,?,?,?)")
    .run(title, description || "", date, req.user.id);
  emailStaff("New calendar event", `<p>${title} was added to the calendar.</p>`).catch(() => {});
  res.redirect("/manager");
});

export default router;