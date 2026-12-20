import { cpSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const frontendRoot = resolve(here, "..");
const source = resolve(frontendRoot, "demo-assets");
const publicDir = resolve(frontendRoot, "public");

if (!existsSync(source)) {
  console.error("Missing frontend/demo-assets. Run `scripts/build_demo_assets.sh` first.");
  process.exit(1);
}

cpSync(source, publicDir, { recursive: true, force: true });
console.log("Prepared demo assets (ctf catalogs, write-ups snapshot, demo-data.json) in frontend/public.");
