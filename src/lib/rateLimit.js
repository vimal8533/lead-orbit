import { connectToDatabase } from "@/lib/mongodb";
import { LoginAttempt } from "@/models/LoginAttempt";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "unknown";
}

export async function checkLoginRateLimit(key) {
  await connectToDatabase();
  const now = new Date();
  const record = await LoginAttempt.findOne({ key });

  if (!record || record.expiresAt <= now) {
    return { allowed: true, remaining: MAX_ATTEMPTS };
  }

  if (record.count >= MAX_ATTEMPTS) {
    return { allowed: false, remaining: 0 };
  }

  return { allowed: true, remaining: MAX_ATTEMPTS - record.count };
}

export async function recordFailedLogin(key) {
  await connectToDatabase();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + WINDOW_MS);

  const existing = await LoginAttempt.findOne({ key });
  if (!existing || existing.expiresAt <= now) {
    await LoginAttempt.findOneAndUpdate(
      { key },
      { $set: { count: 1, expiresAt } },
      { upsert: true }
    );
    return;
  }

  await LoginAttempt.updateOne({ key }, { $inc: { count: 1 } });
}

export async function clearLoginAttempts(key) {
  await connectToDatabase();
  await LoginAttempt.deleteOne({ key });
}
