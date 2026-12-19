// Empty values and "<paste ...>" placeholders count as "not configured".
// Each variable is read by its full name so that Expo can inline it.
const clean = (value?: string) => {
  const text = value?.trim() ?? "";
  return text.startsWith("<") ? "" : text;
};

const razorpayRaw = clean(process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID);

export const env = {
  firebase: {
    apiKey: clean(process.env.EXPO_PUBLIC_FIREBASE_API_KEY),
    authDomain: clean(process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN),
    projectId: clean(process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID),
    appId: clean(process.env.EXPO_PUBLIC_FIREBASE_APP_ID),
    messagingSenderId: clean(process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID)
  },
  cloudinaryCloudName: clean(process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME),
  // Test mode only: a live key (rzp_live_...) is ignored so real money can never move from this app.
  razorpayKeyId: razorpayRaw.startsWith("rzp_test_") ? razorpayRaw : "",
  razorpayKeyRejected: !!razorpayRaw && !razorpayRaw.startsWith("rzp_test_"),
  geoapifyKey: clean(process.env.EXPO_PUBLIC_GEOAPIFY_KEY),
  email: {
    serviceId: clean(process.env.EXPO_PUBLIC_EMAILJS_SERVICE_ID),
    templateId: clean(process.env.EXPO_PUBLIC_EMAILJS_TEMPLATE_ID),
    publicKey: clean(process.env.EXPO_PUBLIC_EMAILJS_PUBLIC_KEY)
  },
  sms: {
    apiKey: clean(process.env.EXPO_PUBLIC_TEXTBEE_API_KEY),
    deviceId: clean(process.env.EXPO_PUBLIC_TEXTBEE_DEVICE_ID)
  },
  notifyDryRun: clean(process.env.EXPO_PUBLIC_NOTIFY_DRY_RUN).toLowerCase() === "true",
  adminUrl: clean(process.env.EXPO_PUBLIC_ADMIN_URL)
};
