// routes/hours.js
import { Router } from "express";
import { requireUser } from "../lib/auth.js";
import { getWeekHours } from "../lib/hours.js";

const router = Router();

router.get("/", requireUser, async (req, res) => {
  const ref = req.query.week ? new Date(req.query.week) : new Date();
  const summary = await getWeekHours(ref);
  res.render("hours", { user: req.user, summary });
});

export default router;