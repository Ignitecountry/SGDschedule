import db from "../db.js";

export function seedIfEmpty() {
  if (db.prepare("SELECT COUNT(*) c FROM users").get().c > 0) return;
  const ins = db.prepare("INSERT INTO users (name,email,role) VALUES (?,?,?)");
  ins.run("Manager Sam", "sam@restaurant.test", "manager");
  ["Marco", "Lena", "Priya", "Diego", "Nina"]
    .forEach((n, i) => ins.run(n, `chef${i}@restaurant.test`, "chef"));
  ["Alex", "Bella", "Carlos", "Dana", "Eli", "Fiona", "Gus", "Hana", "Ivan", "Jade", "Kai", "Luna", "Milo", "Nora"]
    .forEach((n, i) => ins.run(n, `server${i}@restaurant.test`, "server"));
  console.log("✅ Seeded 20 users (1 manager, 5 chefs, 14 servers)");
}
