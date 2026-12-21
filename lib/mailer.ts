import type { EmailStatus } from "./types";

export interface EmailSendResult {
  status: EmailStatus;
  providerId: string | null;
  error?: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim());
}

/**
 * Sends an HTML confirmation email through the Resend REST API when
 * RESEND_API_KEY is configured in .env.local. Falls back cleanly to
 * local HTML preview mode when no key is set.
 */
export async function sendOrderEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() || "Kora Skin <onboarding@resend.dev>";

  if (!apiKey) {
    return { status: "demo_preview", providerId: null };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        status: "failed",
        providerId: null,
        error: text || `Resend returned ${res.status}`,
      };
    }

    const data = (await res.json()) as { id?: string };
    return { status: "sent", providerId: data.id || null };
  } catch (err) {
    return {
      status: "failed",
      providerId: null,
      error: err instanceof Error ? err.message : "Email request failed",
    };
  }
}
