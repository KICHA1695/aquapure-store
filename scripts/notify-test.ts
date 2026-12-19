// Safe test helper: `npm run notify:test` (dry-run by default) prints what the order/dealer hooks would send.
// Use `NOTIFY_LIVE=1 npm run notify:test` with real keys in .env to fire one real email + SMS to the addresses below.
import "dotenv/config";
import { createNotifier } from "../services/notifier";

const live = process.env.NOTIFY_LIVE === "1";
const n = createNotifier({
  dryRun: !live,
  email: { serviceId: process.env.EXPO_PUBLIC_EMAILJS_SERVICE_ID ?? "dry", templateId: process.env.EXPO_PUBLIC_EMAILJS_TEMPLATE_ID ?? "dry", publicKey: process.env.EXPO_PUBLIC_EMAILJS_PUBLIC_KEY ?? "dry" },
  sms: { apiKey: process.env.EXPO_PUBLIC_TEXTBEE_API_KEY ?? "dry", deviceId: process.env.EXPO_PUBLIC_TEXTBEE_DEVICE_ID ?? "dry" }
});
const to = { email: process.env.NOTIFY_TEST_EMAIL ?? "test@example.com", phone: process.env.NOTIFY_TEST_PHONE ?? "+919999999999" };

(async () => {
  console.log(live ? "LIVE mode" : "DRY-RUN mode (nothing is sent)");
  console.log("order created ->", await n.orderCreated({ id: "TEST-1", userName: "Test", userEmail: to.email, phone: to.phone, total: 1490, address: "Saidapet, Chennai", status: "Pending", items: [{ name: "AquaPure Booster 100 GPD", quantity: 1 }] }));
  console.log("dealer approved ->", await n.dealerDecision({ name: "Test Dealer", email: to.email, phone: to.phone }, "approved"));
})();
