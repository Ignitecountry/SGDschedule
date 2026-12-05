// routes/auth.js
import { Router } from "express";
import { db } from "../db.js";

const router = Router();

router.get("/login", async (req, res) => {
  if (res.locals.user) return res.redirect("/calendar");
  const users = await db
    .prepare("SELECT id,name,role FROM users ORDER BY role,name")
    .all();
  res.render("login", { users });
});

router.post("/login", (req, res) => {
  res.cookie("userId", req.body.userId, { httpOnly: true });
  res.redirect("/calendar");
});

router.post("/logout", (req, res) => {
  res.clearCookie("userId");
  res.redirect("/");
});

export default router;