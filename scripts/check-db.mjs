import mongoose from "mongoose";

async function main() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    console.error("Connection: failed");
    console.error("Error: MONGODB_URI is not defined in the environment.");
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(mongoUri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
    });

    const db = mongoose.connection.db;
    await db.admin().command({ ping: 1 });
    const dbName = mongoose.connection.name;

    console.log("Connection: successful");
    console.log("Database:", dbName);
    console.log("Expected Database Match:", dbName === "leadorbit" ? "yes" : "no");

    if (dbName !== "leadorbit") {
      process.exitCode = 1;
    }
  } catch (error) {
    const safeMessage = String(error?.message || "")
      .replace(/mongodb(?:\+srv)?:\/\/[^\s"'`]+/gi, "[REDACTED_URI]")
      .trim();
    console.error("Connection: failed");
    console.error("Error:", error?.name || "DatabaseError");
    if (safeMessage) {
      console.error("Details:", safeMessage);
    }
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();
