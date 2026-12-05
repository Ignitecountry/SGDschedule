// routes/approvals.js
import { Router } from "express";
import { db } from "../db.js";
import { requireManager } from "../lib/auth.js";
import { emailStaff } from "../lib/email.js";

const router = Router();

router.get("/", requireManager, async (req, res) => {
  const timeOff = await db
    .prepare(
      `SELECT t.*, u.name FROM time_off_requests t
       JOIN users u ON u.id=t.user_id
       WHERE t.status='pending' ORDER BY t.created_at`
    )
    .all();

  const swaps = await db
    .prepare(
      `SELECT sr.*, s.date, s.start_time, s.end_time,
              u1.name AS rname, u2.name AS cname
       FROM swap_requests sr
       JOIN shifts s ON s.id=sr.target_shift_id
       JOIN users u1 ON u1.id=sr.requester_id
       JOIN users u2 ON u2.id=sr.claimed_by_id
       WHERE sr.status='pending_manager'`
    )
    .all();

  res.render("approvals", { user: req.user, timeOff, swaps });
});

router.post("/timeoff/:id/approve", requireManager, async (req, res) => {
  await db
    .prepare("UPDATE time_off_requests SET status='approved', reviewed_by=?, reviewed_at=now()::text WHERE id=?")
    .run(req.user.id, Number(req.params.id));
  res.redirect("/approvals");
});

router.post("/timeoff/:id/deny", requireManager, async (req, res) => {
  await db
    .prepare("UPDATE time_off_requests SET status='denied', reviewed_by=?, reviewed_at=now()::text WHERE id=?")
    .run(req.user.id, Number(req.params.id));
  res.redirect("/approvals");
});

router.post("/swaps/:id/approve", requireManager, async (req, res) => {
  const swap = await db
    .prepare("SELECT * FROM swap_requests WHERE id=?")
    .get(Number(req.params.id));

  if (swap && swap.status === "pending_manager") {
    await db
      .prepare("UPDATE shifts SET user_id=? WHERE id=?")
      .run(swap.claimed_by_id, swap.target_shift_id);
    await db
      .prepare("UPDATE swap_requests SET status='approved', reviewed_by=?, reviewed_at=now()::text WHERE id=?")
      .run(req.user.id, swap.id);
    emailStaff("Schedule updated", "<p>A shift swap was approved.</p>").catch(() => {});
  }
  res.redirect("/approvals");
});

router.post("/swaps/:id/deny", requireManager, async (req, res) => {
  await db
    .prepare("UPDATE swap_requests SET status='denied', reviewed_by=?, reviewed_at=now()::text WHERE id=?")
    .run(req.user.id, Number(req.params.id));
  res.redirect("/approvals");
});

export default router;