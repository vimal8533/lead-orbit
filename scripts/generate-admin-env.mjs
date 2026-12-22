import crypto from "node:crypto";
import bcrypt from "bcryptjs";

const password = process.argv[2];

if (!password || password.length < 8) {
  console.error("Usage: node scripts/generate-admin-env.mjs <your-admin-password-min-8-chars>");
  process.exit(1);
}

const hash = await bcrypt.hash(password, 12);
const escapedHash = hash.replace(/\$/g, "\\$");
const sessionSecret = crypto.randomBytes(32).toString("hex");

console.log("# Add these lines to your root .env file (never commit them):");
console.log("# Note: $ signs are escaped for Next.js dotenv-expand compatibility.");
console.log(`ADMIN_PASSWORD_HASH="${escapedHash}"`);
console.log(`SESSION_SECRET="${sessionSecret}"`);
