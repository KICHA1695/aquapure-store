import { initializeApp, getApps } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  updateProfile
} from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDocs,
  getDoc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe
} from "firebase/firestore";
import { env } from "../constants/env";
import { products, type Product } from "../constants/products";

export const firebaseReady = Object.values(env.firebase).every(Boolean);
const app = firebaseReady
  ? getApps()[0] ?? initializeApp(env.firebase)
  : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

export type UserProfile = {
  uid: string;
  email: string;
  name: string;
  phone: string;
  role: "customer" | "dealer" | "admin";
  dealerStatus?: "pending" | "approved" | "rejected";
  expoPushToken?: string;
};

export type StoreOrder = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  phone: string;
  items: Array<{ productId: string; name: string; quantity: number; price: number }>;
  total: number;
  address: string;
  status: string;
  createdAt: string;
  paymentStatus?: string;
  paymentId?: string;
};

// Demo records stay in memory and reset on reload when Firebase is not configured.
const mockOrders: StoreOrder[] = [];
const mockServices: Array<Record<string, string>> = [];
const mockUsers: UserProfile[] = [];
const orderListeners = new Set<(orders: StoreOrder[]) => void>();
const dealerListeners = new Set<(users: UserProfile[]) => void>();
const serviceListeners = new Set<(rows: Array<Record<string, string>>) => void>();
const profileListeners = new Map<string, Set<(user: UserProfile) => void>>();

function publishMockData() {
  const recentOrders = [...mockOrders].reverse();
  const dealerRows = mockUsers.filter((user) => user.role === "dealer");
  const recentServices = [...mockServices].reverse();
  mockUsers.forEach((user) => {
    profileListeners.get(user.uid)?.forEach((listener) => listener({ ...user }));
  });
  orderListeners.forEach((listener) => listener(recentOrders));
  dealerListeners.forEach((listener) => listener(dealerRows));
  serviceListeners.forEach((listener) => listener(recentServices));
}

export async function register(email: string, password: string, name: string, phone: string, role: "customer" | "dealer") {
  if (!auth || !db) {
    if (mockUsers.some((item) => item.email.toLowerCase() === email.toLowerCase())) {
      throw new Error("This email is already registered. Sign in instead.");
    }
    const user: UserProfile = {
      uid: `mock-${Date.now()}`, email, name, phone, role,
      ...(role === "dealer" ? { dealerStatus: "pending" as const } : {})
    };
    mockUsers.push(user);
    publishMockData();
    return { ...user };
  }
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const profile: UserProfile = {
    uid: credential.user.uid, email, name, phone, role,
    ...(role === "dealer" ? { dealerStatus: "pending" } : {})
  };
  try {
    await updateProfile(credential.user, { displayName: name });
    await setDoc(doc(db, "users", profile.uid), profile);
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
    if (email.toLowerCase() === "admin@aquapure.demo") {
      return { uid: "mock-admin", email, name: "AquaPure Admin", phone: "", role: "admin" };
    }
    const found = mockUsers.find((user) => user.email.toLowerCase() === email.toLowerCase());
    if (found) return { ...found };
    return { uid: `mock-${email.toLowerCase()}`, email, name: email.split("@")[0], phone: "", role: "customer" };
  }
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const snapshot = await getDoc(doc(db, "users", credential.user.uid));
  if (!snapshot.exists()) {
    await signOut(auth);
    throw new Error("Your account profile was not found.");
  }
  return snapshot.data() as UserProfile;
}

// Returns the profile of a session Firebase kept from last time (web reloads).
export async function restoreSession(): Promise<UserProfile | null> {
  if (!auth || !db) return null;
  await auth.authStateReady();
  if (!auth.currentUser) return null;
  const snapshot = await getDoc(doc(db, "users", auth.currentUser.uid));
  return snapshot.exists() ? snapshot.data() as UserProfile : null;
}

export async function logout() {
  if (auth) await signOut(auth);
}

export function watchProfile(uid: string, callback: (user: UserProfile) => void, onError: (message: string) => void): Unsubscribe {
  if (!db) {
    const listeners = profileListeners.get(uid) ?? new Set<(user: UserProfile) => void>();
    listeners.add(callback);
    profileListeners.set(uid, listeners);
    const user = mockUsers.find((item) => item.uid === uid);
    if (user) callback({ ...user });
    return () => {
      listeners.delete(callback);
      if (listeners.size === 0) profileListeners.delete(uid);
    };
  }
  return onSnapshot(doc(db, "users", uid), (snapshot) => {
    if (snapshot.exists()) callback(snapshot.data() as UserProfile);
  }, (error) => onError(error.message));
}

export function watchOrders(callback: (orders: StoreOrder[]) => void, onError: (message: string) => void, userId?: string): Unsubscribe {
  if (!db) {
    const listener = (rows: StoreOrder[]) => callback(userId ? rows.filter((order) => order.userId === userId) : rows);
    orderListeners.add(listener);
    listener([...mockOrders].reverse());
    return () => { orderListeners.delete(listener); };
  }
  const constraints = userId
    // Sorted below: where + orderBy would need a composite index.
    ? query(collection(db, "orders"), where("userId", "==", userId))
    : query(collection(db, "orders"), orderBy("createdAt", "desc"));
  return onSnapshot(constraints, (snapshot) => {
    const rows = snapshot.docs.map((item) => ({ ...item.data(), id: item.id } as StoreOrder));
    callback(rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }, (error) => onError(error.message));
}

export function watchDealers(callback: (users: UserProfile[]) => void, onError: (message: string) => void): Unsubscribe {
  if (!db) {
    dealerListeners.add(callback);
    callback(mockUsers.filter((user) => user.role === "dealer"));
    return () => { dealerListeners.delete(callback); };
  }
  return onSnapshot(query(collection(db, "users"), where("role", "==", "dealer")), (snapshot) => {
    callback(snapshot.docs.map((item) => item.data() as UserProfile));
  }, (error) => onError(error.message));
}

export function watchServices(callback: (rows: Array<Record<string, string>>) => void, onError: (message: string) => void): Unsubscribe {
  if (!db) {
    serviceListeners.add(callback);
    callback([...mockServices].reverse());
    return () => { serviceListeners.delete(callback); };
  }
  return onSnapshot(query(collection(db, "serviceRequests"), orderBy("createdAt", "desc")), (snapshot) => {
    callback(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Record<string, string>)));
  }, (error) => onError(error.message));
}

export async function createOrder(order: Omit<StoreOrder, "id">) {
  if (!db) {
    const saved = { ...order, id: `AP-${Date.now()}` };
    mockOrders.unshift(saved);
    publishMockData();
    return saved;
  }
  const reference = await addDoc(collection(db, "orders"), order);
  return { ...order, id: reference.id };
}

export async function createServiceRequest(request: Record<string, string>) {
  if (!db) {
    mockServices.unshift({ ...request, id: `SR-${Date.now()}` });
    publishMockData();
    return;
  }
  await addDoc(collection(db, "serviceRequests"), request);
}

export async function updateOrderStatus(order: StoreOrder, status: string) {
  if (!db) {
    const target = mockOrders.find((row) => row.id === order.id);
    if (target) target.status = status;
    publishMockData();
    return;
  }
  await updateDoc(doc(db, "orders", order.id), { status });
}

export async function updateDealerStatus(uid: string, status: "approved" | "rejected") {
  if (!db) {
    const target = mockUsers.find((user) => user.uid === uid);
    if (target) target.dealerStatus = status;
    publishMockData();
    return;
  }
  await updateDoc(doc(db, "users", uid), { dealerStatus: status });
}

export async function updateServiceStatus(id: string, status: string) {
  if (!db) {
    const target = mockServices.find((row) => row.id === id);
    if (target) target.status = status;
    publishMockData();
    return;
  }
  await updateDoc(doc(db, "serviceRequests", id), { status });
}

export async function savePushToken(uid: string, token: string) {
  if (db) await updateDoc(doc(db, "users", uid), { expoPushToken: token });
}

export async function saveProfile(uid: string, name: string, phone: string) {
  if (!db) {
    const user = mockUsers.find((item) => item.uid === uid);
    if (user) {
      user.name = name;
      user.phone = phone;
      publishMockData();
    }
    return;
  }
  await updateDoc(doc(db, "users", uid), { name, phone });
}

export async function notifyCustomer(uid: string, title: string, body: string) {
  if (!db) return;
  const user = await getDoc(doc(db, "users", uid));
  const token = user.data()?.expoPushToken;
  if (!token) return;
  const response = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ to: token, sound: "default", title, body })
  });
  if (!response.ok) throw new Error(`Push notification failed (${response.status}).`);
}

export async function loadProducts(): Promise<Product[]> {
  if (!db) return products;
  const snapshot = await getDocs(collection(db, "products"));
  return snapshot.empty ? products : snapshot.docs.map((item) => item.data() as Product);
}
