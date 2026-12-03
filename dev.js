// "npm start": runs the API and the website together in one terminal.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

if (!existsSync(new URL("./client/node_modules", import.meta.url))) {
  console.error("Run this first: npm run install:all");
  process.exit(1);
}
for (const name of ["server", "client"]) {
  spawn(`npm run dev --prefix ${name}`, { stdio: "inherit", shell: true, cwd: new URL(".", import.meta.url) });
}
