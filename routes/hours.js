import { Router } from "express";
import { requireUser } from "../lib/auth.js";
import { getWeekHours } from "../lib/hours.js";

const router = Router();

router.get("/", requireUser, (req, res) => {
  const ref = req.query.week ? new Date(req.query.week) : new Date();
  res.render("hours", { user: req.user, summary: getWeekHours(ref) });
});

export default router;
