// lib/seed.js
import { db } from "../db.js";

export async function seedIfEmpty() {
  const count = await db.prepare("SELECT COUNT(*) c FROM users").get();
  if (Number(count.c) > 0) return;

  const ins = db.prepare("INSERT INTO users (name,email,role) VALUES (?,?,?)");
  await ins.run("Manager Sam", "sam@restaurant.test", "manager");
  const chefs = ["Marco", "Lena", "Priya", "Diego", "Nina"];
  const servers = [
    "Alex", "Bella", "Carlos", "Dana", "Eli", "Fiona", "Gus",
    "Hana", "Ivan", "Jade", "Kai", "Luna", "Milo", "Nora",
  ];
  for (let i = 0; i < chefs.length; i++) {
    await ins.run(chefs[i], `chef${i}@restaurant.test`, "chef");
  }
  for (let i = 0; i < servers.length; i++) {
    await ins.run(servers[i], `server${i}@restaurant.test`, "server");
  }
  console.log("✅ Seeded 20 users");
}