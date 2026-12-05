// server.js
import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import { initSchema, db } from "./db.js";
import { seedIfEmpty } from "./lib/seed.js";
import { currentUser } from "./lib/auth.js";

import authRoutes from "./routes/auth.js";
import calendarRoutes from "./routes/calendar.js";
import hoursRoutes from "./routes/hours.js";
import managerRoutes from "./routes/manager.js";
import requestsRoutes from "./routes/requests.js";
import approvalsRoutes from "./routes/approvals.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Init DB + seed BEFORE starting the server
await initSchema();
await seedIfEmpty();

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Make user available to all views (async middleware)
app.use(async (req, res, next) => {
  res.locals.user = await currentUser(req);
  next();
});

app.get("/", (req, res) => {
  if (res.locals.user) return res.redirect("/calendar");
  res.render("landing");
});

app.use("/", authRoutes);
app.use("/calendar", calendarRoutes);
app.use("/hours", hoursRoutes);
app.use("/manager", managerRoutes);
app.use("/requests", requestsRoutes);
app.use("/approvals", approvalsRoutes);

app.get("/settings", (req, res) => {
  if (!res.locals.user) return res.redirect("/login");
  res.render("settings", { user: res.locals.user });
});

app.post("/settings", async (req, res) => {
  if (!res.locals.user) return res.redirect("/login");
  const emailOn = req.body.email_notifications === "on" ? 1 : 0;
  await db.prepare("UPDATE users SET email_notifications=? WHERE id=?").run(emailOn, res.locals.user.id);
  res.redirect("/settings");
});

app.use((req, res) => res.status(404).render("404", { user: res.locals.user, message: "Page not found" }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => console.log(`🍽  Scheduler running on port ${PORT}`));