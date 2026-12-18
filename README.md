# AquaPure

A small Expo Router shop for water purifiers and parts. Android is the customer/dealer app; the same React Native app builds to the browser for the admin dashboard. With no `.env`, authentication, cart, orders, dealers, and service requests use in-memory demo data. Email, SMS, remote push, map geocoding, and Razorpay are skipped until configured.

## Files

```text
app/                 Customer, dealer, and admin screens
components/          Map picker and Razorpay WebView
constants/products.ts 60 sample products; assets/products has their images
services/firebase.ts Firebase Auth and Firestore / demo data
scripts/seed-products.ts
firestore.rules
.env.example
```

## 1. Install and start

Install Node.js 20 or newer. In PowerShell, from this folder:

```powershell
Copy-Item .env.example .env
npm install
npm start
```

Scan the Expo QR code with Expo Go on your Android phone. Use `npx expo start --tunnel` if the phone cannot reach your computer. The map and Razorpay checkout use WebViews, so test these on Android (the web build is for the admin).

## 2. Firebase setup

1. Go to [Firebase Console](https://console.firebase.google.com/), create a project, and select the free Spark plan.
2. In **Build → Authentication → Sign-in method**, enable **Email/Password**.
3. In **Build → Firestore Database**, create a database in production mode. Open **Rules**, paste `firestore.rules`, and publish.
4. In **Project settings → General → Your apps**, add a **Web app**. Copy its config values into `.env`:
   - `EXPO_PUBLIC_FIREBASE_API_KEY`
   - `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
   - `EXPO_PUBLIC_FIREBASE_APP_ID`
   - `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
5. Restart Expo after editing `.env` (`Ctrl+C`, then `npm start`).
6. Create the first admin in **Authentication → Users → Add user**. Copy the user's UID and create `users/{UID}` in Firestore with fields `uid`, `email`, `name`, `phone`, and `role: "admin"`. Do not register an admin through the app.
7. For seeding, set `FIREBASE_SEED_EMAIL` and `FIREBASE_SEED_PASSWORD` in your local `.env` to that admin account, then run `npm run seed`. The script uploads 60 product documents to `products`.

The Firestore rules prevent users from making themselves admins. Keep the seed account password private. The demo admin email `admin@aquapure.demo` works only when Firebase is not configured.

## 3. Product images

All 60 products ship with a clean illustrated image that matches its name (`assets/products/<product-id>.png`, mapped in `constants/productImages.ts`). They work offline with no setup. These are illustrations, not photographs.

To host them on Cloudinary (optional):
1. Copy the cloud name to `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME` and create an **unsigned upload preset** (Settings → Upload → Upload presets) for `EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET`.
2. Run `npm run upload-images`. It uploads every image as `aquapure/products/<product-id>`.
3. Run `npm run seed` so Firestore stores the Cloudinary URLs.

If a Cloudinary image is missing or fails to load, the app falls back to the bundled image. To replace an image with a real photo, upload your photo to Cloudinary under the same public ID.

To redraw the bundled images: `npm i -D sharp`, then `node scripts/generate-product-images.mjs ./assets/products`.

## Logins and Expo Go

The sign-in screen has separate **Customer**, **Dealer** and **Admin** logins; an account only signs in through its own role. Dealers see wholesale prices and get bulk quantity shortcuts (10/25/50).

Expo Go on Android does not support remote push (SDK 53+), so push setup is skipped there. Everything else works in Expo Go. For push, use a development build (`eas build -p android --profile preview`). Expo Go must match the project SDK (54); if it says the project is incompatible, install the matching Expo Go from expo.dev/go or upgrade the project with `npx expo install expo@latest --fix`.

## Deploy the admin panel on Vercel

1. Push this folder to GitHub (`.env` is git-ignored).
2. In Vercel choose **Add New → Project**, import the repo, and keep the settings from `vercel.json` (build `npm run build:web`, output `dist`).
3. Under **Settings → Environment Variables** add every `EXPO_PUBLIC_*` value from `.env` (not the `FIREBASE_SEED_*` ones), then redeploy.
4. In Firebase **Authentication → Settings → Authorized domains** add your `*.vercel.app` domain.
5. Open the live URL and use the **Admin** login.

## 4. Optional service keys

Put keys in `.env` only; `.env` is ignored by Git. Expo exposes only `EXPO_PUBLIC_*` values in the client, so use provider restrictions and never put private server credentials there.

| `.env` value | Where to get it / setup |
| --- | --- |
| `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME`, `EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Cloudinary dashboard; see image steps above. |
| `EXPO_PUBLIC_RAZORPAY_KEY_ID` | Razorpay Dashboard → **Account & Settings → API Keys** → generate a **Test Mode** key (`rzp_test_...`). Use test card `4111 1111 1111 1111`, any future expiry, any CVV, and test OTP `1234`. The app uses Checkout.js in a WebView. It does not verify payment signatures on a server, so keep it in test mode. |
| `EXPO_PUBLIC_GEOAPIFY_KEY` | Create a free Geoapify project and copy its API key. The map itself uses OpenStreetMap; Geoapify reverse-geocodes a tapped point. Without this key, the map returns coordinates. |
| `EXPO_PUBLIC_EMAILJS_SERVICE_ID`, `EXPO_PUBLIC_EMAILJS_TEMPLATE_ID`, `EXPO_PUBLIC_EMAILJS_PUBLIC_KEY` | Create an EmailJS service and template, then copy their IDs and the public key. The template receives `to_email`, `customer_name`, `order_id`, `product_name`, `quantity`, `total_amount`, `delivery_address`, and `payment_status`. Restrict the key to your app/site. |
| `EXPO_PUBLIC_TEXTBEE_API_KEY`, `EXPO_PUBLIC_TEXTBEE_DEVICE_ID` | Create a TextBee account/device and copy its API key and device ID. Add the customer's phone with country code to their profile. |
| `EXPO_PUBLIC_FIREBASE_*` | Firebase web-app config from the Firebase setup above. |
| `FIREBASE_SEED_EMAIL`, `FIREBASE_SEED_PASSWORD` | Local-only credentials for the admin account used by `npm run seed`; do not add these to Vercel. |

For remote push, create an EAS project (`npx eas-cli@latest init`), set its project ID in `app.json` under `expo.extra.eas.projectId`, and add Firebase Android FCM v1 credentials in the Expo/EAS project credentials. Build and install the app as described below; remote notifications are not supported in every Expo Go configuration. The admin changes an order status and sends a push through Expo's push service to a customer's registered token. No server or Cloud Function is included.

## 5. Android APK

1. Install EAS CLI: `npm install --global eas-cli`.
2. Sign in and link the project: `eas login`, then `eas build:configure`.
3. For push, complete the EAS project/FCM setup above. For Firebase, create an Android app only if you need native Firebase configuration; the Firebase JS SDK uses the web config.
4. `.env` is not uploaded to EAS, so add each `EXPO_PUBLIC_*` value as an EAS environment variable (`eas env:create`, or the project page on expo.dev) and set `"environment": "preview"` / `"production"` on the matching profile in `eas.json`. Without this the APK starts in demo mode.

5. Build an installable preview APK:

   ```powershell
   eas build --platform android --profile preview
   ```

6. Open the build URL EAS prints, download the APK on your phone, and install it. To run locally instead, use `npx expo start --android` with USB debugging/Android Studio configured.

## 6. Deploy the admin web build to Vercel

1. Push this folder to your GitHub repository.
2. In Vercel, choose **Add New → Project**, import the repository, and keep the settings from `vercel.json` (`npm run build:web`, output folder `dist`).
3. In **Settings → Environment Variables**, add the `EXPO_PUBLIC_FIREBASE_*` values. Also add the Cloudinary name if you want its images. Do not add seed credentials. Add any client-side EmailJS/TextBee/Razorpay/Geoapify values only if you intentionally need those customer-app features on web.
4. Deploy. Future pushes to the selected branch redeploy automatically.

Alternatively, deploy from PowerShell with `npm install --global vercel`, `vercel`, and then `vercel --prod`. Add the environment variables in the Vercel project before the production build.

## Test checklist

Complete real-provider checks only after configuring the corresponding keys and Firebase. With no keys, demo checkout creates an in-memory order; email/SMS/push are intentionally skipped.

a. Register/login as customer, browse, add to cart.  
b. Pick address on the map, pay with a Razorpay test card.  
c. Order appears in the Admin panel instantly and in Firestore with the same order ID.  
d. Email, SMS and push arrive.  
e. Dealer signs up, Admin approves, dealer sees wholesale prices and places a bulk order.  
f. Service booking appears in the Admin service desk.
