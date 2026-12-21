import { formatDate, formatINR } from "./format";
import type { Order } from "./types";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildOrderConfirmationEmail(
  order: Omit<Order, "emailHtml" | "emailStatus" | "emailProviderId">
): string {
  const rows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:14px 0;border-bottom:1px solid #e6e1d9;color:#141413;font-size:14px;">
          <strong>${escapeHtml(item.name)}</strong><br/>
          <span style="color:#6b665e;font-size:12px;">${escapeHtml(item.size)} · Qty ${item.quantity}</span>
        </td>
        <td style="padding:14px 0;border-bottom:1px solid #e6e1d9;color:#141413;font-size:14px;text-align:right;white-space:nowrap;">
          ${formatINR(item.price * item.quantity)}
        </td>
      </tr>`
    )
    .join("");

  const paymentLabel =
    order.paymentStatus === "paid"
      ? "Razorpay (Verified)"
      : order.paymentMethod === "upi"
      ? "UPI / Razorpay (Demo test)"
      : order.paymentMethod === "card"
      ? "Card (Demo test)"
      : "Cash on Delivery";

  const etaText =
    order.deliveryMethod === "express" ? "1–2 business days" : "3–5 business days";

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Order ${escapeHtml(order.orderNumber)} — Kora Skin</title></head>
<body style="margin:0;padding:32px 16px;background:#faf8f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#141413;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e6e1d9;border-radius:16px;overflow:hidden;">
    <div style="padding:28px 32px;background:#f4f1ec;border-bottom:1px solid #e6e1d9;">
      <p style="margin:0;font-size:18px;font-weight:600;letter-spacing:-0.02em;color:#141413;">kora.</p>
      <h1 style="margin:18px 0 6px;font-size:24px;font-weight:500;letter-spacing:-0.02em;line-height:1.2;">Thank you for your order, ${escapeHtml(order.address.fullName.split(" ")[0] || "friend")}.</h1>
      <p style="margin:0;color:#5c5850;font-size:14px;line-height:1.5;">We received order <strong>${escapeHtml(order.orderNumber)}</strong> on ${formatDate(order.createdAt)} and our studio is preparing it for dispatch.</p>
    </div>
    <div style="padding:24px 32px;">
      <table style="width:100%;border-collapse:collapse;">
        ${rows}
      </table>
      <table style="width:100%;border-collapse:collapse;margin-top:16px;font-size:13px;color:#5c5850;">
        <tr>
          <td style="padding:4px 0;">Subtotal</td>
          <td style="padding:4px 0;text-align:right;color:#141413;">${formatINR(order.subtotal)}</td>
        </tr>
        ${
          order.discount > 0
            ? `<tr>
          <td style="padding:4px 0;">Discount${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ""}</td>
          <td style="padding:4px 0;text-align:right;color:#3f5445;">-${formatINR(order.discount)}</td>
        </tr>`
            : ""
        }
        <tr>
          <td style="padding:4px 0;">Shipping (${order.deliveryMethod === "express" ? "Express" : "Standard"})</td>
          <td style="padding:4px 0;text-align:right;color:#141413;">${order.shipping === 0 ? "Free" : formatINR(order.shipping)}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;">GST included (12%)</td>
          <td style="padding:4px 0;text-align:right;color:#5c5850;">${formatINR(order.tax)}</td>
        </tr>
        <tr>
          <td style="padding:12px 0 0;border-top:1px solid #e6e1d9;font-size:15px;font-weight:600;color:#141413;">${order.paymentMethod === "cod" ? "Total due on delivery" : "Total paid"}</td>
          <td style="padding:12px 0 0;border-top:1px solid #e6e1d9;font-size:15px;font-weight:600;color:#141413;text-align:right;">${formatINR(order.total)}</td>
        </tr>
      </table>

      <div style="margin-top:24px;padding:16px;background:#faf8f4;border-radius:10px;font-size:13px;line-height:1.6;color:#5c5850;">
        <p style="margin:0 0 4px;color:#141413;font-weight:600;">Delivering to</p>
        <p style="margin:0;">${escapeHtml(order.address.fullName)} · ${escapeHtml(order.address.phone)}<br/>
        ${escapeHtml(order.address.line1)}${order.address.line2 ? `, ${escapeHtml(order.address.line2)}` : ""}<br/>
        ${escapeHtml(order.address.city)}, ${escapeHtml(order.address.state)} ${escapeHtml(order.address.postalCode)}</p>
        <p style="margin:10px 0 0;color:#141413;"><strong>Estimated arrival:</strong> ${etaText} · <strong>Payment:</strong> ${paymentLabel}</p>
        <p style="margin:4px 0 0;font-size:12px;color:#6b665e;">Reference: ${escapeHtml(order.paymentReference)}</p>
      </div>
    </div>
    <div style="padding:18px 32px;border-top:1px solid #e6e1d9;font-size:12px;color:#6b665e;text-align:center;">
      Kora Skin · Small-batch botanical skincare formulated in Bengaluru
    </div>
  </div>
</body>
</html>`;
}
