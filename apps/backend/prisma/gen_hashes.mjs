import bcrypt from "bcryptjs";

const passwords = ["admin@2026", "student@1", "student@2"];
for (const p of passwords) {
  const hash = await bcrypt.hash(p, 12);
  console.log(hash);
}
