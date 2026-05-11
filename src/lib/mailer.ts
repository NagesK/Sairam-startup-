import nodemailer from "nodemailer";

const smtpHost = process.env.SMTP_HOST;
const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined;
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const emailFrom = process.env.EMAIL_FROM;

function hasMailerConfig() {
  return Boolean(smtpHost && smtpPort && smtpUser && smtpPass && emailFrom);
}

export async function sendCredentialsEmail(params: {
  to: string;
  fullName: string;
  roleLabel: string;
  temporaryPassword: string;
}) {
  if (!hasMailerConfig()) {
    return {
      sent: false,
      reason: "SMTP is not configured.",
    };
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  const subject = "Sri Sairam Startup Tracker - Account Credentials";
  const text = [
    `Hello ${params.fullName},`,
    "",
    `Your ${params.roleLabel} account has been created in Sri Sairam Startup Tracker.`,
    "",
    `Email: ${params.to}`,
    `Temporary Password: ${params.temporaryPassword}`,
    "",
    "Please sign in and change your password immediately on first login.",
  ].join("\n");

  await transporter.sendMail({
    from: emailFrom,
    to: params.to,
    subject,
    text,
  });

  return {
    sent: true,
  };
}
