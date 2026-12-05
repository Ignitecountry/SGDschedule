// lib/hours.js
import { db } from "../db.js";
import { startOfWeek, endOfWeek, format, addDays } from "date-fns";

export function shiftHours(s, e) {
  const [sh, sm] = s.split(":").map(Number);
  const [eh, em] = e.split(":").map(Number);
  return (eh * 60 + em - (sh * 60 + sm)) / 60;
}

export async function getWeekHours(ref) {
  const ws = startOfWeek(ref, { weekStartsOn: 1 });
  const we = endOfWeek(ref, { weekStartsOn: 1 });
  const rows = await db
    .prepare(
      `SELECT s.*, u.name, u.role AS urole
       FROM shifts s JOIN users u ON u.id=s.user_id
       WHERE s.date BETWEEN ? AND ?`
    )
    .all(format(ws, "yyyy-MM-dd"), format(we, "yyyy-MM-dd"));

  const daily = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(ws, i);
    return { date: format(d, "yyyy-MM-dd"), chefs: 0, servers: 0 };
  });

  const perPerson = new Map();
  for (const r of rows) {
    const h = shiftHours(r.start_time, r.end_time);
    const idx = daily.findIndex((d) => d.date === r.date);
    if (idx >= 0) {
      if (r.urole === "chef") daily[idx].chefs += h;
      else if (r.urole === "server") daily[idx].servers += h;
    }
    const p = perPerson.get(r.user_id) || { id: r.user_id, name: r.name, role: r.urole, hours: 0 };
    p.hours += h;
    perPerson.set(r.user_id, p);
  }

  const weekly = daily.reduce(
    (a, d) => ({ chefs: a.chefs + d.chefs, servers: a.servers + d.servers }),
    { chefs: 0, servers: 0 }
  );

  return {
    weekStart: format(ws, "yyyy-MM-dd"),
    weekEnd: format(we, "yyyy-MM-dd"),
    daily, weekly,
    perPerson: Array.from(perPerson.values()).sort((a, b) =>
      a.role === b.role ? a.name.localeCompare(b.name) : a.role.localeCompare(b.role)
    ),
  };
}