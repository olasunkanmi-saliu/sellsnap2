import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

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

    await resend.emails.send({
      from: "SellSnap <notifications@sellsnap.dev>",
      to: sellerEmail,
      subject: `You just got paid for ${productName}!`,
      html: `
        <div style="font-family: 'Inter', sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <h1 style="color: #12a150; font-size: 24px; margin-bottom: 16px;">Payment received! 🎉</h1>
          <p style="color: #0d1117; font-size: 16px; line-height: 1.5;">
            Hi ${sellerName},
          </p>
          <p style="color: #0d1117; font-size: 16px; line-height: 1.5;">
            Someone just paid <strong>${amount}</strong> for <strong>${productName}</strong>.
          </p>
          ${buyerEmail ? `<p style="color: #5a6472; font-size: 14px;">Buyer email: ${buyerEmail}</p>` : ""}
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
