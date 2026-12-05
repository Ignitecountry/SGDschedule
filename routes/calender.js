// routes/calendar.js
import { Router } from "express";
import { db } from "../db.js";
import { requireUser } from "../lib/auth.js";
import { startOfWeek, endOfWeek, format, addDays } from "date-fns";

const router = Router();

router.get("/", requireUser, async (req, res) => {
  const ref = req.query.week ? new Date(req.query.week) : new Date();
  const ws = startOfWeek(ref, { weekStartsOn: 1 });
  const startStr = format(ws, "yyyy-MM-dd");
  const endStr = format(endOfWeek(ws, { weekStartsOn: 1 }), "yyyy-MM-dd");

  const shifts = await db
    .prepare(
      `SELECT s.*, u.name AS uname FROM shifts s
       JOIN users u ON u.id=s.user_id
       WHERE s.date BETWEEN ? AND ? ORDER BY s.start_time`
    )
    .all(startStr, endStr);

  const events = await db
    .prepare("SELECT * FROM events WHERE date BETWEEN ? AND ?")
    .all(startStr, endStr);

  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));

  res.render("calendar", {
    user: req.user,
    weekStart: ws,
    weekStartStr: startStr,
    days, shifts, events,
    prevWeek: format(addDays(ws, -7), "yyyy-MM-dd"),
    nextWeek: format(addDays(ws, 7), "yyyy-MM-dd"),
    format,
  });
});

export default router;