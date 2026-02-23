import * as path from "path";
import * as fs from "fs";
import "dotenv/config";
import { getDb, seedFirestore } from "../store/firestore";

function ensureCredentials(): boolean {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) return true;
  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!credPath) {
    console.error("Set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT_JSON");
    return false;
  }
  const resolved =
    path.isAbsolute(credPath) || credPath.startsWith("file:")
      ? credPath
      : path.resolve(process.cwd(), credPath);
  if (!fs.existsSync(resolved)) {
    console.error("Credentials file not found:", resolved);
    return false;
  }
  process.env.GOOGLE_APPLICATION_CREDENTIALS = resolved;
  return true;
}

async function main(): Promise<void> {
  if (!ensureCredentials()) {
    process.exit(1);
  }
  getDb();
  await seedFirestore(true);
  console.log("Seed completed.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
