import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { AppHeader, MenuDrawer, type Section } from "../components/AppHeader";
import { DealerStatus } from "../components/DealerStatus";
import { Ionicons } from "@expo/vector-icons";
import { money } from "../components/ui";
import { RazorpayCheckout } from "../components/RazorpayCheckout";
import { validateCartForRole } from "../constants/dealer";
import { env } from "../constants/env";
import { products, type Product } from "../constants/products";
import { useTheme } from "../constants/theme";
import { useStyles } from "../hooks/useStyles";
import { AuthScreen, validPhone } from "../screens/AuthScreen";
import { CartScreen, type CartLine } from "../screens/CartScreen";
import { OrdersScreen } from "../screens/OrdersScreen";
import { ProductDetail } from "../screens/ProductDetail";
import { ProfileScreen } from "../screens/ProfileScreen";
import { ServiceScreen } from "../screens/ServiceScreen";
import { ShopScreen } from "../screens/ShopScreen";
import {
  createOrder, createServiceRequest, firebaseReady, loadProducts, logout, restoreSession, saveProfile, savePushToken, setMarketingOptIn,
  watchLatestPost, watchMyServices, watchOrders, watchProfile, type ServiceRequest, type SocialPost, type StoreOrder, type UserProfile
} from "../services/firebase";
import { createNotifier } from "../services/notifier";

type Tab = Section;
const cleanPhone = (v: string) => v.replace(/[\s()-]/g, "");

const notifier = createNotifier({ dryRun: env.notifyDryRun, email: env.email, sms: env.sms });

// Alert.alert does nothing in the browser build.
function toast(title: string, message: string) {
  if (Platform.OS === "web") window.alert(`${title}\n\n${message}`); else Alert.alert(title, message);
}

// Expo Go on Android dropped remote-push support (SDK 53+); use a development build for push.
const inExpoGo = Constants.executionEnvironment === "storeClient";
const pushSupported = Platform.OS !== "web" && !(inExpoGo && Platform.OS === "android");
if (pushSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false })
  });
}

export default function HomeScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [tab, setTab] = useState<Tab>("Shop");
  const [selected, setSelected] = useState<Product | null>(null);
  const [catalog, setCatalog] = useState<Product[]>(products);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [services, setServices] = useState<ServiceRequest[]>([]);
  const [featured, setFeatured] = useState<SocialPost | null | undefined>(undefined); // undefined = loading
  const [address, setAddress] = useState("");
  const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const busyRef = useRef(false);

  const isDealer = user?.role === "Dealer";
  const unit = (p: Product) => (isDealer ? p.wholesalePrice : p.retailPrice);
  const total = useMemo(() => cart.reduce((s, l) => s + l.quantity * unit(l.product), 0), [cart, isDealer]); // eslint-disable-line react-hooks/exhaustive-deps

  // Blocks double taps from creating duplicate orders or requests.
  async function once(task: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true);
    try { await task(); } finally { busyRef.current = false; setBusy(false); }
  }

  useEffect(() => { loadProducts().then(setCatalog).catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load products.")).finally(() => setCatalogLoading(false)); }, []);
  useEffect(() => { restoreSession().then((p) => { if (p && p.role !== "Admin") openSession(p); }).catch(() => undefined); }, []);

  // Pending dealer: the moment an admin approves, this snapshot flips the account into the wholesale catalogue.
  useEffect(() => {
    if (!user || user.role !== "Dealer" || user.dealerStatus === "approved") return;
    return watchProfile(user.uid, (p) => setUser((cur) => (cur && cur.dealerStatus === p.dealerStatus ? cur : { ...cur, ...p })), setError);
  }, [user?.uid, user?.role, user?.dealerStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live order history + service requests (status changes made in the admin panel appear without refresh).
  useEffect(() => {
    if (!user || (user.role === "Dealer" && user.dealerStatus !== "approved")) return;
    const a = watchOrders(user.uid, setOrders, setError);
    const b = watchMyServices(user.uid, setServices, setError);
    return () => { a(); b(); };
  }, [user?.uid, user?.dealerStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  // Newest Instagram post, live. Only customers and approved dealers; never pending/declined dealers or admins.
  // Non-critical: a failure just hides the card (no error banner).
  const canSeePosts = !!user && (user.role === "Customer" || (user.role === "Dealer" && user.dealerStatus === "approved"));
  useEffect(() => {
    if (!canSeePosts) { setFeatured(undefined); return; }
    setFeatured(undefined);
    return watchLatestPost(setFeatured, (e) => { console.warn("Instagram post feed unavailable", e); setFeatured(null); });
  }, [canSeePosts, user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  function openSession(profile: UserProfile) {
    setUser(profile); setName(profile.name); setPhone(profile.phone); setTab("Shop");
    enablePush(profile).catch((e) => console.warn("Push setup failed", e)); // push failure must not look like a failed sign-in
  }

  async function enablePush(profile: UserProfile) {
    if (!firebaseReady || !pushSupported) return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return;
    if (Platform.OS === "android") await Notifications.setNotificationChannelAsync("orders", { name: "Order updates", importance: Notifications.AndroidImportance.HIGH });
    const permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await savePushToken(profile.uid, token);
    setUser((cur) => (cur ? { ...cur, expoPushToken: token } : cur));
  }

  function addToCart(product: Product, quantity: number) {
    setCart((cur) => {
      const found = cur.find((l) => l.product.id === product.id);
      if (!found) return [...cur, { product, quantity: Math.min(quantity, product.stock) }];
      return cur.map((l) => (l.product.id === product.id ? { ...l, quantity: Math.min(l.quantity + quantity, product.stock) } : l));
    });
    setSelected(null); setTab("Cart");
  }
  const changeQty = (id: string, delta: number) =>
    setCart((cur) => cur.map((l) => (l.product.id === id ? { ...l, quantity: Math.min(l.product.stock, Math.max(0, l.quantity + delta)) } : l)).filter((l) => l.quantity > 0));

  // Everything the order needs is checked before any money is taken.
  function readyToOrder() {
    if (!user || cart.length === 0) return false;
    if (!address.trim()) { toast("Delivery address needed", "Choose or enter a delivery address before checkout."); return false; }
    if (!validPhone(cleanPhone(user.phone))) { toast("Phone number needed", "Add a valid phone number in Profile before checkout."); return false; }
    const problem = validateCartForRole(cart.map((l) => ({ name: l.product.name, quantity: l.quantity, stock: l.product.stock })), !!isDealer);
    if (problem) { toast(isDealer ? "Bulk order check" : "Cart check", problem); return false; }
    return true;
  }

  async function placeOrder(paymentId?: string) {
    if (!user || !readyToOrder()) return;
    await once(async () => {
      try {
        const order = await createOrder({
          userId: user.uid, userName: user.name, userEmail: user.email, phone: user.phone,
          items: cart.map((l) => ({ productId: l.product.id, name: l.product.name, quantity: l.quantity, price: unit(l.product) })),
          total, address: address.trim(), placedByRole: user.role,
          paymentStatus: paymentId ? "Paid (test, unverified)" : "Demo (not charged)",
          ...(paymentId ? { paymentId } : {}),
          status: "Pending", createdAt: new Date().toISOString()
        });
        setCart([]); setTab("Orders");
        toast("Order placed", `Your order ID is ${order.id}.`);
        // Notification hooks: EmailJS + TextBee + push. Never block or fail the order itself.
        notifier.orderCreated(order, user).then((results) => {
          const bad = results.filter((r) => r.status === "failed");
          if (bad.length) setError(`Order saved, but ${bad.map((r) => `${r.channel} (${r.detail})`).join(", ")} could not be sent.`);
        });
        if (pushSupported) Notifications.scheduleNotificationAsync({ content: { title: "Order placed", body: `Order ${order.id} · ${money(order.total)}` }, trigger: null }).catch(() => undefined);
      } catch (e) {
        const reason = e instanceof Error ? e.message : "Please try again.";
        toast("Order could not be saved", paymentId ? `${reason}\n\nYou were charged (test mode). Contact us with payment ID ${paymentId}.` : reason);
      }
    });
  }

  async function submitService(type: string, date: string) {
    if (!user) return false;
    let ok = false;
    await once(async () => {
      try {
        await createServiceRequest({ userId: user.uid, userName: user.name, phone: user.phone, type, date, address: address.trim(), status: "New", createdAt: new Date().toISOString() });
        toast("Request sent", "Your service request is now with our team."); ok = true;
      } catch (e) { toast("Request could not be sent", e instanceof Error ? e.message : "Please try again."); }
    });
    return ok;
  }

  async function saveProfileChanges() {
    if (!user) return;
    if (!validPhone(cleanPhone(phone))) return toast("Check the number", "Enter a valid phone number with country code.");
    try {
      await saveProfile(user.uid, name.trim() || user.name, cleanPhone(phone));
      setUser({ ...user, name: name.trim() || user.name, phone: cleanPhone(phone) });
      toast("Profile saved", "Your profile has been updated.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save your profile."); }
  }

  async function changeMarketing(value: boolean) {
    if (!user) return;
    await setMarketingOptIn(user.uid, value); // throws on failure; ProfileScreen shows the result
    setUser((cur) => (cur ? { ...cur, marketingOptIn: value } : cur));
  }

  async function signOutUser() {
    await logout();
    setFeatured(undefined); setUser(null); setOrders([]); setServices([]); setCart([]); setAddress(""); setError(""); setTab("Shop"); setSelected(null); setPaymentOpen(false); setMenuOpen(false);
  }

  if (!user) return <AuthScreen onAuthed={openSession} />;

  if (isDealer && user.dealerStatus !== "approved") {
    return <DealerStatus rejected={user.dealerStatus === "rejected"} name={user.name} onSignOut={signOutUser} />;
  }

  const cartCount = cart.reduce((s, l) => s + l.quantity, 0);
  const go = (t: Tab) => { setSelected(null); setTab(t); setMenuOpen(false); };
  return (
    <View style={styles.page}>
      <AppHeader isDealer={!!isDealer} cartCount={cartCount} menuOpen={menuOpen} onMenu={() => setMenuOpen(true)} onCart={() => go("Cart")} />
      {!!error && (
        <Pressable style={styles.banner} onPress={() => setError("")} accessibilityRole="button" accessibilityLabel="Dismiss message">
          <Ionicons name="alert-circle" size={22} color={colors.error} /><Text style={styles.bannerText}>{error}</Text><Ionicons name="close" size={20} color={colors.hint} />
        </Pressable>
      )}
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {selected ? <ProductDetail key={selected.id} product={selected} dealer={!!isDealer} onBack={() => setSelected(null)} onAdd={addToCart} /> : <>
          {tab === "Shop" && <ShopScreen catalog={catalog} isDealer={!!isDealer} loading={catalogLoading} featured={featured} onOpen={setSelected} />}
          {tab === "Cart" && <CartScreen cart={cart} isDealer={!!isDealer} total={total} address={address} setAddress={setAddress} busy={busy} onChangeQty={changeQty} onBrowse={() => go("Shop")}
            onPlaceOrder={() => placeOrder()} onPay={() => { if (!busyRef.current && readyToOrder()) setPaymentOpen(true); }} />}
          {tab === "Orders" && <OrdersScreen orders={orders} isDealer={!!isDealer} onShop={() => go("Shop")} />}
          {tab === "Service" && <ServiceScreen requests={services} address={address} setAddress={setAddress} busy={busy} onSubmit={submitService} onInvalid={toast} />}
          {tab === "Profile" && <ProfileScreen user={user} name={name} setName={setName} phone={phone} setPhone={setPhone} onSave={saveProfileChanges} onSignOut={signOutUser} onToast={toast} onMarketingChange={changeMarketing} />}
        </>}
      </ScrollView>
      <MenuDrawer open={menuOpen} onClose={() => setMenuOpen(false)} current={tab} user={user} cartCount={cartCount} onSelect={go} onSignOut={signOutUser} />
      {paymentOpen && (
        <View style={styles.paymentOverlay}>
          <View style={styles.paymentHeader}><Text style={styles.cardTitle}>Razorpay test checkout</Text><Pressable onPress={() => setPaymentOpen(false)}><Text style={styles.link}>Close</Text></Pressable></View>
          <RazorpayCheckout amount={total} email={user.email} phone={user.phone} onComplete={(id) => { setPaymentOpen(false); if (id) placeOrder(id); else toast("Payment not completed", "Your order was not placed."); }} />
        </View>
      )}
    </View>
  );
}
