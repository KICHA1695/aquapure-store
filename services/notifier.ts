// Framework-free notification helpers: EmailJS (email), TextBee (SMS), Expo Push (FCM on Android).
// The admin panel (../admin/index.html) has its own small browser version of the same email/SMS/push logic.
// Every channel is optional: when its keys are missing it reports "skipped"; with dryRun it logs and reports "dry-run".

export type NotifyConfig = {
  dryRun: boolean;
  email?: { serviceId: string; templateId: string; publicKey: string };
  sms?: { apiKey: string; deviceId: string };
};
export type NotifyStatus = "sent" | "skipped" | "dry-run" | "failed";
export type NotifyResult = { channel: "email" | "sms" | "push"; status: NotifyStatus; detail?: string };

export type NotifyOrder = {
  id: string; userName: string; userEmail: string; phone: string; total: number; address: string;
  status: string; paymentStatus?: string; items: Array<{ name: string; quantity: number }>;
};
export type NotifyUser = { name: string; email: string; phone: string; expoPushToken?: string };

const inr = (v: number) => `₹${v.toLocaleString("en-IN")}`;

export function createNotifier(cfg: NotifyConfig) {
  const log = (channel: string, payload: unknown) => console.info(`[notify:dry-run] ${channel}`, payload);

  async function email(to: string, subject: string, message: string): Promise<NotifyResult> {
    const c = cfg.email;
    if (!c?.serviceId || !c.templateId || !c.publicKey) return { channel: "email", status: "skipped", detail: "EmailJS keys not set" };
    if (!to) return { channel: "email", status: "skipped", detail: "no recipient" };
    if (cfg.dryRun) { log("email", { to, subject, message }); return { channel: "email", status: "dry-run" }; }
    try {
      const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service_id: c.serviceId, template_id: c.templateId, user_id: c.publicKey, template_params: { to_email: to, subject, message } })
      });
      // EmailJS rejects non-browser callers (React Native) unless "Allow EmailJS API for non-browser applications" is on.
      if (!res.ok) return { channel: "email", status: "failed", detail: `EmailJS ${res.status}: ${(await res.text()).slice(0, 120)}` };
      return { channel: "email", status: "sent" };
    } catch (e) { return { channel: "email", status: "failed", detail: String(e) }; }
  }

  async function sms(to: string, message: string): Promise<NotifyResult> {
    const c = cfg.sms;
    if (!c?.apiKey || !c.deviceId) return { channel: "sms", status: "skipped", detail: "TextBee keys not set" };
    if (!to) return { channel: "sms", status: "skipped", detail: "no recipient" };
    if (cfg.dryRun) { log("sms", { to, message }); return { channel: "sms", status: "dry-run" }; }
    try {
      const res = await fetch(`https://api.textbee.dev/api/v1/gateway/devices/${encodeURIComponent(c.deviceId)}/send-sms`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": c.apiKey },
        body: JSON.stringify({ recipients: [to], message })
      });
      return res.ok ? { channel: "sms", status: "sent" } : { channel: "sms", status: "failed", detail: `TextBee ${res.status}` };
    } catch (e) { return { channel: "sms", status: "failed", detail: String(e) }; }
  }

  // Expo's push service relays to Firebase Cloud Messaging on Android (needs FCM V1 credentials uploaded to EAS).
  async function push(token: string | undefined, title: string, body: string, data?: Record<string, string>): Promise<NotifyResult> {
    if (!token) return { channel: "push", status: "skipped", detail: "user has no push token" };
    if (cfg.dryRun) { log("push", { token, title, body }); return { channel: "push", status: "dry-run" }; }
    try {
      const res = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ to: token, sound: "default", channelId: "orders", title, body, data })
      });
      return res.ok ? { channel: "push", status: "sent" } : { channel: "push", status: "failed", detail: `Expo Push ${res.status}` };
    } catch (e) { return { channel: "push", status: "failed", detail: String(e) }; }
  }

  // ---- trigger hooks ----
  /** Fired right after an order document is created (customer app). */
  const orderCreated = (o: NotifyOrder, u?: NotifyUser) => Promise.all([
    email(o.userEmail, `AquaPure order ${o.id} received`,
      `Hi ${o.userName},\n\nThanks for your order ${o.id}.\nItems: ${o.items.map((i) => `${i.name} x ${i.quantity}`).join(", ")}\nTotal: ${inr(o.total)}\nDelivery: ${o.address}\nPayment: ${o.paymentStatus ?? "n/a"}\n\n- AquaPure`),
    sms(o.phone, `AquaPure order ${o.id} placed. Total ${inr(o.total)}.`),
    push(u?.expoPushToken, "Order placed", `Order ${o.id} · ${inr(o.total)}`)
  ]);

  /** Fired when an admin approves or rejects a dealer (admin panel). */
  const dealerDecision = (d: NotifyUser, status: "approved" | "rejected") => {
    const ok = status === "approved";
    const line = ok ? "Your AquaPure dealer account is approved. Sign in to see wholesale prices." : "Your AquaPure dealer application was not approved. Please contact the AquaPure team.";
    return Promise.all([email(d.email, ok ? "Dealer account approved" : "Dealer application update", `Hi ${d.name},\n\n${line}\n\n- AquaPure`), sms(d.phone, line), push(d.expoPushToken, ok ? "Dealer approved" : "Dealer application update", line)]);
  };

  /** Fired when an admin changes an order's status (admin panel). */
  const orderStatus = (o: NotifyOrder, u?: NotifyUser) => Promise.all([
    push(u?.expoPushToken, "AquaPure order update", `Order ${o.id} is now ${o.status}.`),
    sms(o.phone, `AquaPure: order ${o.id} is now ${o.status}.`)
  ]);

  return { email, sms, push, orderCreated, dealerDecision, orderStatus };
}
