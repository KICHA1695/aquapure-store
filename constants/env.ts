// Empty values and "<paste ...>" placeholders count as "not configured".
// Each variable is read by its full name so that Expo can inline it.
const clean = (value?: string) => {
  const text = value?.trim() ?? "";
  return text.startsWith("<") ? "" : text;
};

export const env = {
  firebase: {
    apiKey: clean(process.env.EXPO_PUBLIC_FIREBASE_API_KEY),
    authDomain: clean(process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN),
    projectId: clean(process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID),
    appId: clean(process.env.EXPO_PUBLIC_FIREBASE_APP_ID),
    messagingSenderId: clean(process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID)
  },
  cloudinaryCloudName: clean(process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME),
  razorpayKeyId: clean(process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID),
  geoapifyKey: clean(process.env.EXPO_PUBLIC_GEOAPIFY_KEY),
  emailServiceId: clean(process.env.EXPO_PUBLIC_EMAILJS_SERVICE_ID),
  emailTemplateId: clean(process.env.EXPO_PUBLIC_EMAILJS_TEMPLATE_ID),
  emailPublicKey: clean(process.env.EXPO_PUBLIC_EMAILJS_PUBLIC_KEY),
  textbeeApiKey: clean(process.env.EXPO_PUBLIC_TEXTBEE_API_KEY),
  textbeeDeviceId: clean(process.env.EXPO_PUBLIC_TEXTBEE_DEVICE_ID)
};
