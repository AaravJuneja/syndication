import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { discordApp } from "./discord-app.mjs";

let secretsDir;
try {
  const dryRun = process.argv.includes("--dry-run");
  const args = ["bun", "run", "cf", "deploy"];
  if (dryRun) {
    args.push("--dry-run");
  } else {
    const turso = process.env.TURSO_URL || "";
    const domain = (process.env.DOMAIN || "https://go.squeakyfiddlepro.me").replace(/\/$/, "");
    const admins = (process.env.ALLOWED_USERS || "").split(",").map((id) => id.trim()).filter(Boolean);
    const url = new URL(turso.replace(/^libsql:\/\//, "https://"));
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) {
      throw new Error("Set TURSO_URL to the remote libsql:// or https:// database URL, without credentials.");
    }
    if (!admins.length || admins.some((id) => !/^\d{17,20}$/.test(id))) {
      throw new Error("Set ALLOWED_USERS to comma-separated Discord admin IDs.");
    }
    const app = await discordApp();
    if (app.endpoint && app.endpoint !== domain + "/interactions") {
      throw new Error("Discord's interaction endpoint does not match DOMAIN.");
    }
    const config = { TURSO_URL: turso, DOMAIN: domain, ALLOWED_USERS: admins.join(","), DISCORD_PUBLIC_KEY: app.publicKey };
    secretsDir = await mkdtemp(join(tmpdir(), "syndication-deploy-"));
    const secretsFile = join(secretsDir, "bindings.json");
    await writeFile(secretsFile, JSON.stringify(config), { mode: 0o600 });
    args.push("--secrets-file", secretsFile);
  }
  const deploy = Bun.spawn(args, { stdio: ["inherit", "inherit", "inherit"] });
  process.exitCode = await deploy.exited;
} catch (error) {
  console.error(error instanceof Error && error.code !== "ERR_INVALID_URL" ? error.message : "Set TURSO_URL to the deployed remote database URL.");
  process.exitCode = 1;
} finally {
  if (secretsDir) await rm(secretsDir, { recursive: true });
}
