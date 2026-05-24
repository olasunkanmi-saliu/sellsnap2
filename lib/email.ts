import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Send order-paid notification to the seller.
 * Called AFTER the transaction commits — never inside a Prisma transaction.
 */
export async function sendOrderPaidEmail(
  sellerEmail: string,
  sellerName: string,
  productName: string,
  amount: string,
  buyerEmail: string | null,
): Promise<void> {
  try {
    if (process.env.RESEND_API_KEY?.includes("mock")) {
      console.log("📧 Mock Email Sent:", {
        to: sellerEmail,
        subject: `You just got paid for ${productName}!`,
        amount,
      });
      return;
    }

    const safeName = escapeHtml(sellerName);
    const safeProduct = escapeHtml(productName);
    const safeBuyer = buyerEmail ? escapeHtml(buyerEmail) : null;

    await resend.emails.send({
      from: "SellSnap <notifications@sellsnap.dev>",
      to: sellerEmail,
      subject: `You just got paid for ${safeProduct}!`,
      html: `
        <div style="font-family: 'Inter', sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <h1 style="color: #12a150; font-size: 24px; margin-bottom: 16px;">Payment received! 🎉</h1>
          <p style="color: #0d1117; font-size: 16px; line-height: 1.5;">
            Hi ${safeName},
          </p>
          <p style="color: #0d1117; font-size: 16px; line-height: 1.5;">
            Someone just paid <strong>${amount}</strong> for <strong>${safeProduct}</strong>.
          </p>
          ${safeBuyer ? `<p style="color: #5a6472; font-size: 14px;">Buyer email: ${safeBuyer}</p>` : ""}
          <p style="color: #5a6472; font-size: 14px; margin-top: 24px;">
            Check your dashboard for full details.
          </p>
        </div>
      `,
    });
  } catch (error) {
    // Log but don't throw — the order is already paid per flutterwave skill §7.4
    console.error("Failed to send order paid email:", error);
  }
}

/**
 * Send password-reset email with a tokenized link.
 * Caller should always treat this as fire-and-forget — never reveal whether the
 * email exists in the database (timing-attack mitigation lives at the route).
 */
export async function sendPasswordResetEmail(
  recipientEmail: string,
  resetUrl: string,
): Promise<void> {
  try {
    if (process.env.RESEND_API_KEY?.includes("mock")) {
      console.log("📧 Mock Email Sent:", {
        to: recipientEmail,
        subject: "Reset your SellSnap password",
        resetUrl,
      });
      return;
    }

    const safeUrl = escapeHtml(resetUrl);

    await resend.emails.send({
      from: "SellSnap <notifications@sellsnap.dev>",
      to: recipientEmail,
      subject: "Reset your SellSnap password",
      html: `
        <div style="font-family: 'Inter', sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <h1 style="color: #0d1117; font-size: 22px; margin-bottom: 16px;">Reset your password</h1>
          <p style="color: #0d1117; font-size: 16px; line-height: 1.5;">
            We received a request to reset your SellSnap password. Click the button below to choose a new one.
          </p>
          <p style="margin: 24px 0;">
            <a href="${safeUrl}" style="display: inline-block; background: #0a7a37; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">Reset password</a>
          </p>
          <p style="color: #5a6472; font-size: 14px; line-height: 1.5;">
            If the button doesn't work, copy and paste this link into your browser:<br />
            <span style="word-break: break-all;">${safeUrl}</span>
          </p>
          <p style="color: #5a6472; font-size: 14px; line-height: 1.5; margin-top: 24px;">
            This link will expire in 1 hour. If you didn't request this, you can safely ignore this email.
          </p>
        </div>
      `,
    });
  } catch (error) {
    // Log but don't throw — the route always responds 200 to avoid revealing
    // whether an email exists.
    console.error("Failed to send password reset email:", error);
  }
}
