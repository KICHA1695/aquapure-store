import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApps, initializeApp } from "firebase/app";
import * as FirebaseAuth from "firebase/auth";
import { createUserWithEmailAndPassword, deleteUser, getAuth, signInWithEmailAndPassword, signOut, updateProfile } from "firebase/auth";
import {
  addDoc, collection, doc, getDoc, getDocs, getFirestore, limit, onSnapshot, orderBy, query, setDoc, updateDoc, where, type Unsubscribe
} from "firebase/firestore";
import { Platform } from "react-native";
import { env } from "../constants/env";
import { products, type Product } from "../constants/products";

export type Role = "Customer" | "Dealer" | "Admin";
export type DealerStatus = "pending" | "approved" | "rejected";

export type UserProfile = {
  uid: string; email: string; name: string; phone: string;
  role: Role; dealerStatus?: DealerStatus; expoPushToken?: string;
  referralCode?: string; referredBy?: string; marketingOptIn?: boolean;
};
export type OrderItem = { productId: string; name: string; quantity: number; price: number };
export type StoreOrder = {
  id: string; userId: string; userName: string; userEmail: string; phone: string; items: OrderItem[];
  total: number; address: string; status: string; createdAt: string; paymentStatus?: string; paymentId?: string;
  placedByRole?: Role;
};
/** Written by the n8n Instagram workflow (clients can only read it). The price is never stored: the app shows the live one. */
export type SocialPost = {
  id: string; productId: string; productName: string; caption: string; hashtags: string[]; imageUrl: string;
  igMediaId: string; permalink: string; postedAt: string; source: string; usedFallbackCaption: boolean;
};
export type ServiceRequest = { id: string; userId: string; userName: string; phone: string; type: string; date: string; address: string; status: string; createdAt: string };

/** Accepts legacy lowercase roles ("dealer") and returns the canonical "Dealer". */
export function normalizeRole(role: string | undefined): Role {
  const r = (role ?? "").toLowerCase();
  return r === "admin" ? "Admin" : r === "dealer" ? "Dealer" : "Customer";
}
const toProfile = (data: Record<string, unknown>): UserProfile => ({ ...(data as UserProfile), role: normalizeRole(data.role as string) });

export const firebaseReady = Object.values(env.firebase).every(Boolean);
const app = firebaseReady ? getApps()[0] ?? initializeApp(env.firebase) : null;

function buildAuth() {
  if (!app) return null;
  if (Platform.OS === "web") return getAuth(app);
  // Keep native sessions between launches. getReactNativePersistence only exists in the react-native build of firebase/auth.
  const rnPersistence = (FirebaseAuth as unknown as { getReactNativePersistence?: (s: typeof AsyncStorage) => FirebaseAuth.Persistence }).getReactNativePersistence;
  try {
    return rnPersistence ? FirebaseAuth.initializeAuth(app, { persistence: rnPersistence(AsyncStorage) }) : getAuth(app);
  } catch {
    return getAuth(app); // already initialised (fast refresh)
  }
}
export const auth = buildAuth();
export const db = app ? getFirestore(app) : null;

// ---------- demo mode (no Firebase env): in-memory data for UI work ----------
const mockOrders: StoreOrder[] = [];
const mockServices: ServiceRequest[] = [];
const mockUsers: UserProfile[] = [];
const orderListeners = new Set<() => void>();
const serviceListeners = new Set<() => void>();
const notifyMock = () => { orderListeners.forEach((l) => l()); serviceListeners.forEach((l) => l()); };

// ---------- referral codes ----------
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeReferralCode(name: string) {
  const prefix = (name.replace(/[^a-z]/gi, "").toUpperCase() + "AQUA").slice(0, 3);
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return `${prefix}${suffix}`;
}

export async function register(email: string, password: string, name: string, phone: string, role: "Customer" | "Dealer", referral = ""): Promise<UserProfile> {
  const refCode = referral.trim().toUpperCase();
  if (!auth || !db) {
    if (mockUsers.some((u) => u.email.toLowerCase() === email.toLowerCase())) throw new Error("This email is already registered. Sign in instead.");
    // Demo mode auto-approves dealers so the wholesale UI can be explored without an admin panel.
    const user: UserProfile = { uid: `mock-${Date.now()}`, email, name, phone, role, referralCode: makeReferralCode(name), ...(role === "Dealer" ? { dealerStatus: "approved" as const } : {}) };
    mockUsers.push(user);
    return { ...user };
  }
  let referredBy: string | undefined;
  if (refCode) {
    const snap = await getDoc(doc(db, "referralCodes", refCode)); // public read, works before sign-up
    if (!snap.exists()) throw new Error("That referral code was not found.");
    referredBy = snap.data().uid as string;
  }
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  let referralCode = makeReferralCode(name);
  const profile: UserProfile = {
    uid: credential.user.uid, email, name, phone, role, referralCode,
    ...(role === "Dealer" ? { dealerStatus: "pending" as const } : {}),
    ...(referredBy ? { referredBy } : {})
  };
  try {
    await updateProfile(credential.user, { displayName: name });
    await setDoc(doc(db, "users", profile.uid), profile);
    // Claim the code; on the (unlikely) collision, retry with a new suffix.
    for (let attempt = 0; attempt < 5; attempt++) {
      const ref = doc(db, "referralCodes", referralCode);
      if (!(await getDoc(ref)).exists()) { await setDoc(ref, { uid: profile.uid, createdAt: new Date().toISOString() }); break; }
      referralCode = makeReferralCode(name);
    }
    if (referralCode !== profile.referralCode) { profile.referralCode = referralCode; await updateDoc(doc(db, "users", profile.uid), { referralCode }); }
  } catch (error) {
    // Without a profile the account is unusable and the email stays taken, so remove it.
    await deleteUser(credential.user).catch(() => undefined);
    throw error;
  }
  return profile;
}

export async function login(email: string, password: string): Promise<UserProfile> {
  if (!auth || !db) {
    if (!email || !password) throw new Error("Enter your email and password.");
    const found = mockUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (found) return { ...found };
    return { uid: `mock-${email.toLowerCase()}`, email, name: email.split("@")[0], phone: "", role: "Customer", referralCode: makeReferralCode(email) };
  }
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const snapshot = await getDoc(doc(db, "users", credential.user.uid));
  if (!snapshot.exists()) { await signOut(auth); throw new Error("Your account profile was not found."); }
  return toProfile(snapshot.data());
}

export async function restoreSession(): Promise<UserProfile | null> {
  if (!auth || !db) return null;
  await auth.authStateReady();
  if (!auth.currentUser) return null;
  const snapshot = await getDoc(doc(db, "users", auth.currentUser.uid));
  return snapshot.exists() ? toProfile(snapshot.data()) : null;
}

export async function logout() { if (auth) await signOut(auth); }

/** Live profile (used so a pending dealer is let in the moment an admin approves them). */
export function watchProfile(uid: string, callback: (user: UserProfile) => void, onError: (message: string) => void): Unsubscribe {
  if (!db) return () => undefined;
  return onSnapshot(doc(db, "users", uid), (s) => { if (s.exists()) callback(toProfile(s.data())); }, (e) => onError(e.message));
}

export function watchOrders(userId: string, callback: (orders: StoreOrder[]) => void, onError: (message: string) => void): Unsubscribe {
  if (!db) {
    const push = () => callback(mockOrders.filter((o) => o.userId === userId));
    orderListeners.add(push); push();
    return () => { orderListeners.delete(push); };
  }
  // Sorted client-side: where + orderBy would require a composite index.
  return onSnapshot(query(collection(db, "orders"), where("userId", "==", userId)), (s) => {
    const rows = s.docs.map((d) => ({ ...d.data(), id: d.id } as StoreOrder));
    callback(rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }, (e) => onError(e.message));
}

export function watchMyServices(userId: string, callback: (rows: ServiceRequest[]) => void, onError: (message: string) => void): Unsubscribe {
  if (!db) {
    const push = () => callback(mockServices.filter((r) => r.userId === userId));
    serviceListeners.add(push); push();
    return () => { serviceListeners.delete(push); };
  }
  return onSnapshot(query(collection(db, "serviceRequests"), where("userId", "==", userId)), (s) => {
    const rows = s.docs.map((d) => ({ ...d.data(), id: d.id } as ServiceRequest));
    callback(rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }, (e) => onError(e.message));
}

export async function createOrder(order: Omit<StoreOrder, "id">): Promise<StoreOrder> {
  if (!db) { const saved = { ...order, id: `AP-${Date.now()}` }; mockOrders.unshift(saved); notifyMock(); return saved; }
  const reference = await addDoc(collection(db, "orders"), order);
  return { ...order, id: reference.id };
}

export async function createServiceRequest(request: Omit<ServiceRequest, "id">) {
  if (!db) { mockServices.unshift({ ...request, id: `SR-${Date.now()}` }); notifyMock(); return; }
  await addDoc(collection(db, "serviceRequests"), request);
}

export async function savePushToken(uid: string, token: string) { if (db) await updateDoc(doc(db, "users", uid), { expoPushToken: token }); }

export async function saveProfile(uid: string, name: string, phone: string) {
  if (!db) { const u = mockUsers.find((x) => x.uid === uid); if (u) { u.name = name; u.phone = phone; } return; }
  await updateDoc(doc(db, "users", uid), { name, phone });
}

export async function loadProducts(): Promise<Product[]> {
  if (!db) return products;
  const snapshot = await getDocs(collection(db, "products"));
  if (snapshot.empty) return products;
  // Firestore may lag the bundled catalogue (e.g. before the first seed): fall back to bundled images per product.
  const byId = new Map(products.map((p) => [p.id, p]));
  return snapshot.docs.map((d) => { const data = d.data() as Product; return { ...byId.get(data.id), ...data } as Product; });
}

const text = (v: unknown) => (typeof v === "string" ? v : "");

/**
 * Live newest Instagram post (orderBy postedAt desc, limit 1: a single-field query, no composite index).
 * This feature is optional, so a failure is reported to onError and the caller simply shows nothing.
 * Demo mode (no Firebase) reports "no post".
 */
export function watchLatestPost(onData: (post: SocialPost | null) => void, onError: (error: unknown) => void): Unsubscribe {
  if (!db) { onData(null); return () => undefined; }
  return onSnapshot(query(collection(db, "socialPosts"), orderBy("postedAt", "desc"), limit(1)), (s) => {
    const d = s.docs[0];
    if (!d) return onData(null);
    const x = d.data();
    if (!text(x.productId)) return onData(null);
    onData({
      id: d.id, productId: text(x.productId), productName: text(x.productName), caption: text(x.caption),
      hashtags: Array.isArray(x.hashtags) ? x.hashtags.filter((t): t is string => typeof t === "string") : [],
      imageUrl: text(x.imageUrl), igMediaId: text(x.igMediaId), permalink: text(x.permalink), postedAt: text(x.postedAt),
      source: text(x.source), usedFallbackCaption: x.usedFallbackCaption === true
    });
  }, onError);
}

export async function setMarketingOptIn(uid: string, value: boolean) {
  if (!db) { const u = mockUsers.find((x) => x.uid === uid); if (u) u.marketingOptIn = value; return; }
  await updateDoc(doc(db, "users", uid), { marketingOptIn: value });
}
