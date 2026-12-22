import nodemailer from "nodemailer";
import { connectToDatabase } from "@/lib/mongodb";
import { Lead } from "@/models/Lead";
import { LeadAssignment } from "@/models/LeadAssignment";
import { Notification } from "@/models/Notification";
import { Provider } from "@/models/Provider";
import { Service } from "@/models/Service";

// Ensure referenced Mongoose models are registered on serverless cold starts
void Lead;
void LeadAssignment;
void Provider;
void Service;

function createSmtpTransport() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

/**
 * Process pending and failed email Notification records.
 * Never marks an email as "sent" unless the configured SMTP transport confirms delivery.
 * Never rolls back lead allocations when email delivery fails.
 */
export async function retryEmailNotifications(limit = 20) {
  await connectToDatabase();
  const transport = createSmtpTransport();

  const records = await Notification.find({
    deliveryStatus: { $in: ["pending", "failed"] },
  })
    .populate({
      path: "assignment",
      populate: [
        { path: "lead", populate: { path: "service", select: "name" } },
        { path: "provider", select: "name" },
      ],
    })
    .sort({ createdAt: 1 })
    .limit(limit);

  const summary = {
    checked: records.length,
    sent: 0,
    failed: 0,
    smtpConfigured: Boolean(transport),
  };

  const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER || "no-reply@leadorbit.local";

  for (const record of records) {
    const now = new Date();
    record.attemptCount += 1;
    record.lastAttemptAt = now;

    if (!transport) {
      record.deliveryStatus = "failed";
      record.lastError = "SMTP is not configured (set SMTP_HOST, SMTP_USER, SMTP_PASS).";
      record.nextRetryAt = new Date(now.getTime() + 15 * 60 * 1000);
      await record.save();
      summary.failed += 1;
      continue;
    }

    try {
      const lead = record.assignment?.lead;
      const provider = record.assignment?.provider;
      const serviceName = lead?.service?.name || "Service";

      await transport.sendMail({
        from: fromAddress,
        to: record.recipient,
        subject: `LeadOrbit: New ${serviceName} Lead Assigned`,
        text: [
          `Hello ${provider?.name || "Provider"},`,
          "",
          `A new lead has been assigned to you:`,
          `Customer: ${lead?.customerName || "—"}`,
          `Mobile: ${lead?.mobileNumber || "—"}`,
          `City: ${lead?.city || "—"}`,
          `Service: ${serviceName}`,
          `Description: ${lead?.description || "—"}`,
        ].join("\n"),
      });

      record.deliveryStatus = "sent";
      record.lastError = null;
      record.nextRetryAt = null;
      await record.save();
      summary.sent += 1;
    } catch (error) {
      record.deliveryStatus = "failed";
      record.lastError = String(error?.message || "SMTP delivery failed").slice(0, 240);
      record.nextRetryAt = new Date(now.getTime() + 15 * 60 * 1000);
      await record.save();
      summary.failed += 1;
    }
  }

  return summary;
}
