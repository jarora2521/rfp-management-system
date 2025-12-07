const nodemailer = require("nodemailer");

const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASS,
  SMTP_FROM,
} = process.env;

if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
  console.warn(
    "[emailService] SMTP configuration is missing. Email sending will not work until you set SMTP_* env vars."
  );
}

// Create a reusable transporter object using SMTP
const transporter =
  SMTP_HOST && SMTP_USER && SMTP_PASS
    ? nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT) || 587,
        secure: false, // Mailtrap / dev = false
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASS,
        },
      })
    : null;

async function sendEmail({ to, subject, text, html }) {
  if (!transporter) {
    console.warn("[emailService] No transporter configured, skipping send.");
    return;
  }

  const fromAddress = SMTP_FROM || "no-reply@example.com";

  const info = await transporter.sendMail({
    from: fromAddress,
    to,
    subject,
    text,
    html: html || text,
  });

  console.log("[emailService] Email sent:", info.messageId);
}

// Later we'll call this with RFP + vendor data
async function sendRfpEmailToVendor({ vendorEmail, vendorName, rfp }) {
  const subject = `RFP: ${rfp.title}`;
  const text = `
Hi ${vendorName || "Vendor"},

We have a new Request for Proposal (RFP).

Title: ${rfp.title}
Budget: ${rfp.budget ?? "N/A"}
Delivery (days): ${rfp.deliveryDays ?? "N/A"}
Payment terms: ${rfp.paymentTerms ?? "N/A"}
Warranty (months): ${rfp.warrantyMonths ?? "N/A"}

Description:
${rfp.description}

Please reply to this email with your proposal, including:
- total price
- delivery time
- warranty
- payment terms

Thanks,
RFP System
  `.trim();

  await sendEmail({
    to: vendorEmail,
    subject,
    text,
  });
}

module.exports = {
  sendEmail,
  sendRfpEmailToVendor,
};
