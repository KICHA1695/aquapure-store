import "dotenv/config";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { doc, getFirestore, setDoc } from "firebase/firestore";
import { env } from "../constants/env";
import { products } from "../constants/products";

const config = env.firebase;

if (Object.values(config).some((value) => !value)) {
  throw new Error("Add the Firebase EXPO_PUBLIC_* values to .env before seeding.");
}

const app = initializeApp(config);
const db = getFirestore(app);

async function seed() {
  const email = process.env.FIREBASE_SEED_EMAIL;
  const password = process.env.FIREBASE_SEED_PASSWORD;
  if (!email || !password) {
    throw new Error("Set FIREBASE_SEED_EMAIL and FIREBASE_SEED_PASSWORD in .env to an admin account.");
  }
  await signInWithEmailAndPassword(getAuth(app), email, password);
  for (const product of products) {
    await setDoc(doc(db, "products", product.id), product);
  }
  console.log(`Uploaded ${products.length} products to Firestore.`);
}

seed().catch((error: unknown) => {
  console.error("Product seed failed:", error);
  process.exitCode = 1;
});
