// routes/requests.js
import { Router } from "express";
import { db } from "../db.js";
import { requireUser } from "../lib/auth.js";
import { emailStaff, emailManagers } from "../lib/email.js";

const router = Router();

router.get("/", requireUser, async (req, res) => {
  const u = req.user;

  const myShifts = await db
    .prepare("SELECT id,date,start_time,end_time FROM shifts WHERE user_id=? ORDER BY date")
    .all(u.id);

  const myTimeOff = await db
    .prepare("SELECT * FROM time_off_requests WHERE user_id=? ORDER BY created_at DESC")
    .all(u.id);

  const openSwaps = await db
    .prepare(
      `SELECT sr.*, s.date, s.start_time, s.end_time, s.role, u.name AS rname
       FROM swap_requests sr
       JOIN shifts s ON s.id=sr.target_shift_id
       JOIN users u ON u.id=sr.requester_id
       WHERE sr.status='open' AND sr.requester_id!=?
         AND s.role=(SELECT role FROM users WHERE id=?)`
    )
    .all(u.id, u.id);

  res.render("requests", { user: u, myShifts, myTimeOff, openSwaps });
});

router.post("/timeoff", requireUser, async (req, res) => {
  const { start_date, end_date, reason } = req.body;
  await db
    .prepare("INSERT INTO time_off_requests (user_id,start_date,end_date,reason) VALUES (?,?,?,?)")
    .run(req.user.id, start_date, end_date, reason || "");
  emailManagers("Time-off request", `<p>${req.user.name} requested time off.</p>`).catch(() => {});
  res.redirect("/requests");
});

router.post("/swaps", requireUser, async (req, res) => {
  const shiftId = Number(req.body.shiftId);
  const shift = await db
    .prepare("SELECT id FROM shifts WHERE id=? AND user_id=?")
    .get(shiftId, req.user.id);
  if (!shift) return res.redirect("/requests");

  await db
    .prepare("INSERT INTO swap_requests (requester_id,target_shift_id) VALUES (?,?)")
    .run(req.user.id, shiftId);
  emailStaff("Shift available to claim", `<p>${req.user.name} posted a shift for swap.</p>`, req.user.id).catch(() => {});
  res.redirect("/requests");
});

router.post("/swaps/:id/claim", requireUser, async (req, res) => {
  const r = await db
    .prepare(
      "UPDATE swap_requests SET status='pending_manager', claimed_by_id=? WHERE id=? AND status='open'"
    )
    .run(req.user.id, Number(req.params.id));

  if (r.changes === 0) return res.redirect("/requests");

  emailManagers("Swap needs approval", `<p>${req.user.name} claimed a swap.</p>`).catch(() => {});
  res.redirect("/requests");
});

export default router;