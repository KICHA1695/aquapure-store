import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  type ImageStyle,
  type StyleProp,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { MapAddressPicker } from "../components/MapAddressPicker";
import { RazorpayCheckout } from "../components/RazorpayCheckout";
import { env } from "../constants/env";
import { localProductImages } from "../constants/productImages";
import { products, type Category, type Product } from "../constants/products";
import {
  createOrder,
  createServiceRequest,
  firebaseReady,
  login,
  logout,
  notifyCustomer,
  register,
  restoreSession,
  loadProducts,
  saveProfile,
  savePushToken,
  updateDealerStatus,
  updateOrderStatus,
  updateServiceStatus,
  watchDealers,
  watchOrders,
  watchProfile,
  watchServices,
  type StoreOrder,
  type UserProfile
} from "../services/firebase";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { StatusBar } from "expo-status-bar";

type CartLine = { product: Product; quantity: number };
type Tab = "Shop" | "Cart" | "Orders" | "Service" | "Profile";

const categories: Array<"All" | Category> = ["All", "Purifiers", "Dispensers", "Pumps", "Filters", "Spares"];
const money = (value: number) => `₹${value.toLocaleString("en-IN")}`;
const onlinePayment = !!env.razorpayKeyId && Platform.OS !== "web";
const cleanPhone = (value: string) => value.replace(/[\s()-]/g, "");
const validPhone = (value: string) => /^\+?\d{10,15}$/.test(value);

// Alert.alert does nothing in the browser build.
function notify(title: string, message: string) {
  if (Platform.OS === "web") window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

// Expo Go on Android dropped remote-push support (SDK 53+); use a development build for push.
const inExpoGo = Constants.executionEnvironment === "storeClient";
if (Platform.OS !== "web" && !(inExpoGo && Platform.OS === "android")) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false })
  });
}

function isFutureDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date.getMonth() === month - 1 && date.getDate() === day && date >= today;
}

export default function HomeScreen() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [registerMode, setRegisterMode] = useState(false);
  const [roleChoice, setRoleChoice] = useState<"customer" | "dealer">("customer");
  const [portal, setPortal] = useState<"customer" | "dealer" | "admin">("customer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("Shop");
  const [category, setCategory] = useState<"All" | Category>("All");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [dealers, setDealers] = useState<UserProfile[]>([]);
  const [serviceRows, setServiceRows] = useState<Array<Record<string, string>>>([]);
  const [catalog, setCatalog] = useState(products);
  const [address, setAddress] = useState("");
  const [showMap, setShowMap] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [serviceType, setServiceType] = useState("Installation");
  const [serviceDate, setServiceDate] = useState("");
  const [adminTab, setAdminTab] = useState<"Orders" | "Dealers" | "Service">("Orders");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  // Blocks double taps from creating duplicate accounts, orders or requests.
  async function once(task: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try { await task(); }
    finally { busyRef.current = false; setBusy(false); }
  }

  const isDealer = user?.role === "dealer";
  const isAdmin = user?.role === "admin";
  const visibleProducts = useMemo(() => catalog.filter((product) =>
    (category === "All" || product.category === category)
    && product.name.toLowerCase().includes(search.toLowerCase())
  ), [catalog, category, search]);
  const total = cart.reduce((sum, line) => sum + line.quantity * (isDealer ? line.product.wholesalePrice : line.product.retailPrice), 0);

  useEffect(() => {
    loadProducts().then(setCatalog).catch((caught: unknown) =>
      setError(caught instanceof Error ? caught.message : "Could not load products.")
    );
  }, []);

  useEffect(() => {
    restoreSession().then((profile) => { if (profile) openSession(profile); }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    const showError = (message: string) => setError(message);
    const stopOrders = watchOrders(setOrders, showError);
    const stopDealers = watchDealers(setDealers, showError);
    const stopServices = watchServices(setServiceRows, showError);
    return () => { stopOrders(); stopDealers(); stopServices(); };
  }, [user]);

  useEffect(() => {
    if (!user || user.role !== "dealer" || user.dealerStatus === "approved") return;
    return watchProfile(user.uid, (profile) => {
      setUser((current) => current?.dealerStatus === profile.dealerStatus ? current : profile);
    }, (message) => setError(message));
  }, [user]);

  useEffect(() => {
    if (!user || user.role === "admin") return;
    return watchOrders(setOrders, (message) => setError(message), user.uid);
  }, [user]);

  function openSession(profile: UserProfile) {
    setUser(profile);
    setName(profile.name);
    setPhone(profile.phone);
    setPassword("");
    setTab(profile.role === "admin" ? "Orders" : "Shop");
    // A push failure must not look like a failed sign-in.
    if (profile.role !== "admin") enablePush(profile).catch((caught) => console.warn("Push setup failed", caught));
  }

  async function signInOrRegister() {
    setError("");
    if (registerMode && (!name.trim() || !validPhone(cleanPhone(phone)))) {
      setError("Enter your name and a valid phone number with country code.");
      return;
    }
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    await once(async () => {
    try {
      const profile = registerMode
        ? await register(email.trim(), password, name.trim(), cleanPhone(phone), roleChoice)
        : await login(email.trim(), password);
      if (!registerMode && profile.role !== portal) {
        await logout();
        setError(`This is a ${profile.role} account. Choose the ${profile.role === "admin" ? "Admin" : profile.role === "dealer" ? "Dealer" : "Customer"} login above.`);
        return;
      }
      openSession(profile);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sign in.");
    }
    });
  }

  async function enablePush(profile: UserProfile) {
    if (!firebaseReady || Platform.OS === "web" || (inExpoGo && Platform.OS === "android")) return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return;
    // Android 13+ needs a channel before it will show the permission prompt.
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("orders", { name: "Order updates", importance: Notifications.AndroidImportance.HIGH });
    }
    const permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return;
    const result = await Notifications.getExpoPushTokenAsync({ projectId });
    await savePushToken(profile.uid, result.data);
  }

  function addToCart(product: Product, quantity = 1) {
    setCart((current) => {
      const found = current.find((line) => line.product.id === product.id);
      if (!found) return [...current, { product, quantity: Math.min(quantity, product.stock) }];
      return current.map((line) => line.product.id === product.id ? { ...line, quantity: Math.min(line.quantity + quantity, product.stock) } : line);
    });
    setSelected(null);
    setTab("Cart");
  }

  function changeQuantity(productId: string, delta: number) {
    setCart((current) => current
      .map((line) => line.product.id === productId ? { ...line, quantity: Math.min(line.product.stock, Math.max(0, line.quantity + delta)) } : line)
      .filter((line) => line.quantity > 0));
  }

  // Everything the order needs is checked before any money is taken.
  function readyToOrder() {
    if (!user || cart.length === 0) return false;
    if (!address.trim()) {
      notify("Delivery address needed", "Choose or enter a delivery address before checkout.");
      return false;
    }
    if (!validPhone(cleanPhone(user.phone))) {
      notify("Phone number needed", "Add a valid phone number in Profile before checkout.");
      return false;
    }
    return true;
  }

  function onPayment(paymentId: string | null) {
    setPaymentOpen(false);
    if (paymentId) placeOrder(paymentId);
    else notify("Payment not completed", "Your order was not placed.");
  }

  async function placeOrder(paymentId?: string) {
    if (!user || !readyToOrder()) return;
    await once(async () => {
    try {
      const order = await createOrder({
        userId: user.uid,
        userName: user.name,
        userEmail: user.email,
        phone: user.phone,
        items: cart.map((line) => ({
          productId: line.product.id,
          name: line.product.name,
          quantity: line.quantity,
          price: isDealer ? line.product.wholesalePrice : line.product.retailPrice
        })),
        total,
        address: address.trim(),
        paymentStatus: paymentId ? "Paid (unverified)" : "Demo (not charged)",
        ...(paymentId ? { paymentId } : {}),
        status: "Pending",
        createdAt: new Date().toISOString()
      });
      setCart([]);
      setTab("Orders");
      notify("Order placed", `Your order ID is ${order.id}.`);
      sendOrderMessages(order).catch(() => setError("Order saved, but an email or SMS notification could not be sent."));
    } catch (caught) {
      const reason = caught instanceof Error ? caught.message : "Please try again.";
      notify("Order could not be saved", paymentId ? `${reason}\n\nYou were charged. Contact us with payment ID ${paymentId}.` : reason);
    }
    });
  }

  async function sendOrderMessages(order: StoreOrder) {
    const emailEnv = { service: env.emailServiceId, template: env.emailTemplateId, key: env.emailPublicKey };
    const smsKey = env.textbeeApiKey;
    const device = env.textbeeDeviceId;
    const tasks: Promise<unknown>[] = [];
    if (emailEnv.service && emailEnv.template && emailEnv.key) {
      tasks.push(fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: emailEnv.service,
          template_id: emailEnv.template,
          user_id: emailEnv.key,
          template_params: {
            to_email: order.userEmail,
            customer_name: order.userName,
            order_id: order.id,
            product_name: order.items.map((item) => item.name).join(", "),
            quantity: String(order.items.reduce((total, item) => total + item.quantity, 0)),
            total_amount: money(order.total),
            delivery_address: order.address,
            payment_status: order.paymentStatus
          }
        })
      }).then((response) => {
        if (!response.ok) throw new Error(`Email delivery failed (${response.status}).`);
      }));
    }
    if (smsKey && device && order.phone) {
      tasks.push(fetch(`https://api.textbee.dev/api/v1/gateway/devices/${device}/send-sms`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": smsKey },
        body: JSON.stringify({ recipients: [order.phone], message: `AquaPure order ${order.id} placed. Total ${money(order.total)}.` })
      }).then((response) => {
        if (!response.ok) throw new Error(`SMS delivery failed (${response.status}).`);
      }));
    }
    const results = await Promise.allSettled(tasks);
    const failed = results.filter((result) => result.status === "rejected");
    if (failed.length) setError("Order saved, but an email or SMS notification could not be sent.");
  }

  async function submitService() {
    if (!user || !serviceType.trim() || !address.trim()) {
      notify("Missing details", "Enter a service type and an address.");
      return;
    }
    if (!isFutureDate(serviceDate.trim())) {
      notify("Check the date", "Enter today or a later date as YYYY-MM-DD.");
      return;
    }
    await once(async () => {
    try {
      await createServiceRequest({
        userId: user.uid, userName: user.name, phone: user.phone,
        type: serviceType.trim(), date: serviceDate.trim(), address: address.trim(),
        status: "New", createdAt: new Date().toISOString()
      });
      notify("Request sent", "Your service request is now with our team.");
      setServiceDate("");
    } catch (caught) {
      notify("Request could not be sent", caught instanceof Error ? caught.message : "Please try again.");
    }
    });
  }

  async function changeOrderStatus(order: StoreOrder, status: string) {
    try {
      setError("");
      await updateOrderStatus(order, status);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update order.");
      return;
    }
    try {
      await notifyCustomer(order.userId, "AquaPure order update", `Order ${order.id} is now ${status}.`);
    } catch {
      setError("Status updated, but the push notification could not be sent.");
    }
  }

  async function changeDealer(uid: string, status: "approved" | "rejected") {
    try { await updateDealerStatus(uid, status); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Could not update dealer."); }
  }

  async function changeService(row: Record<string, string>, status: string) {
    try { await updateServiceStatus(row.id, status); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Could not update request."); }
  }

  async function signOutUser() {
    await logout();
    setUser(null);
    setOrders([]);
    setCart([]);
    setEmail("");
    setName("");
    setPhone("");
    setAddress("");
    setError("");
    setTab("Shop");
    setAdminTab("Orders");
    setSelected(null);
    setSearch("");
    setCategory("All");
    setServiceDate("");
    setShowMap(false);
    setPaymentOpen(false);
    setDealers([]);
    setServiceRows([]);
    setRegisterMode(false);
    setRoleChoice("customer");
    setPassword("");
  }

  async function saveProfileChanges() {
    if (!user) return;
    if (!validPhone(cleanPhone(phone))) {
      notify("Check the number", "Enter a valid phone number with country code.");
      return;
    }
    try {
      await saveProfile(user.uid, name.trim() || user.name, cleanPhone(phone));
      setUser({ ...user, name: name.trim() || user.name, phone: cleanPhone(phone) });
      notify("Profile saved", "Your profile has been updated.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save your profile.");
    }
  }

  if (!user) {
    return (
      <View style={styles.page}>
        <StatusBar style="dark" />
        <View style={styles.authCard}>
          <Text style={styles.logo}>AquaPure</Text>
          <Text style={styles.subtitle}>Pure water. Simple living.</Text>
          <Text style={styles.heading}>{registerMode ? "Create your account" : "Welcome back"}</Text>
          {registerMode && <>
            <Input placeholder="Your name" value={name} onChangeText={setName} />
            <Input placeholder="Phone number (with country code)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <View style={styles.row}>
              <Choice label="Customer" selected={roleChoice === "customer"} onPress={() => setRoleChoice("customer")} />
              <Choice label="Dealer" selected={roleChoice === "dealer"} onPress={() => setRoleChoice("dealer")} />
            </View>
          </>}
          {!registerMode && <View style={styles.row}>
            <Choice label="Customer" selected={portal === "customer"} onPress={() => setPortal("customer")} />
            <Choice label="Dealer" selected={portal === "dealer"} onPress={() => setPortal("dealer")} />
            <Choice label="Admin" selected={portal === "admin"} onPress={() => setPortal("admin")} />
          </View>}
          <Input placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <Input placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
          {!registerMode && !firebaseReady && <Text style={styles.hint}>Mock admin: choose Admin, then admin@aquapure.demo (any password)</Text>}
          {!firebaseReady && <Text style={styles.hint}>Demo mode — add Firebase values in .env to enable accounts and live data.</Text>}
          {!!error && <Text style={styles.error}>{error}</Text>}
          <Button label={busy ? "Please wait…" : registerMode ? "Create account" : "Sign in"} onPress={signInOrRegister} />
          <Pressable onPress={() => { setError(""); setRegisterMode(!registerMode); }}>
            <Text style={styles.link}>{registerMode ? "Already registered? Sign in" : "New here? Create an account"}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (isDealer && user.dealerStatus !== "approved") {
    return (
      <View style={styles.page}>
        <View style={styles.authCard}>
          <Text style={styles.logo}>AquaPure Dealer</Text>
          <Text style={styles.heading}>{user.dealerStatus === "rejected" ? "Application declined" : "Application pending"}</Text>
          <Text style={styles.bodyText}>{user.dealerStatus === "rejected" ? "Please contact the AquaPure team for more information." : "Your account will be ready as soon as an admin approves it."}</Text>
          <Button label="Sign out" onPress={signOutUser} />
        </View>
      </View>
    );
  }

  if (isAdmin) {
    return (
      <View style={styles.page}>
        <View style={styles.topbar}>
          <View><Text style={styles.logo}>AquaPure Admin</Text><Text style={styles.hint}>Live operations dashboard</Text></View>
          <Pressable onPress={signOutUser}><Text style={styles.link}>Sign out</Text></Pressable>
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <View style={styles.row}>{(["Orders", "Dealers", "Service"] as const).map((value) =>
          <Choice key={value} label={value} selected={adminTab === value} onPress={() => setAdminTab(value)} />)}</View>
        <ScrollView contentContainerStyle={styles.content}>
          {adminTab === "Orders" && <>
            <Text style={styles.heading}>Orders <Text style={styles.count}>({orders.length})</Text></Text>
            {orders.length === 0 && <Empty text="New customer orders appear here automatically." />}
            {orders.map((order) => <View key={order.id} style={styles.adminCard}>
              <Text style={styles.cardTitle}>{order.id} · {money(order.total)}</Text>
              <Text style={styles.bodyText}>{order.userName} · {order.phone || order.userEmail}</Text>
              <Text style={styles.bodyText}>{order.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}</Text>
              <Text style={styles.hint}>{order.address} · {order.status}</Text>
              <Text style={styles.hint}>Payment: {order.paymentStatus ?? "Not recorded"}{order.paymentId ? ` · ${order.paymentId}` : ""}</Text>
              <View style={styles.row}>{["Confirmed", "Shipped", "Delivered"].map((status) =>
                <Choice key={status} label={status} selected={order.status === status} onPress={() => changeOrderStatus(order, status)} />)}</View>
            </View>)}
          </>}
          {adminTab === "Dealers" && <>
            <Text style={styles.heading}>Dealer applications</Text>
            {dealers.length === 0 && <Empty text="No dealer applications yet." />}
            {dealers.map((dealer) => <View key={dealer.uid} style={styles.adminCard}>
              <Text style={styles.cardTitle}>{dealer.name} · {dealer.dealerStatus ?? "pending"}</Text>
              <Text style={styles.bodyText}>{dealer.email} · {dealer.phone}</Text>
              <View style={styles.row}><Button label="Approve" onPress={() => changeDealer(dealer.uid, "approved")} /><Button label="Reject" secondary onPress={() => changeDealer(dealer.uid, "rejected")} /></View>
            </View>)}
          </>}
          {adminTab === "Service" && <>
            <Text style={styles.heading}>Service desk</Text>
            {serviceRows.length === 0 && <Empty text="Service requests will appear here." />}
            {serviceRows.map((row) => <View key={row.id} style={styles.adminCard}>
              <Text style={styles.cardTitle}>{row.type} · {row.status}</Text>
              <Text style={styles.bodyText}>{row.userName} · {row.phone}</Text>
              <Text style={styles.hint}>{row.date} · {row.address}</Text>
              <View style={styles.row}>{["Scheduled", "Complete"].map((status) =>
                <Choice key={status} label={status} selected={row.status === status} onPress={() => changeService(row, status)} />)}</View>
            </View>)}
          </>}
        </ScrollView>
      </View>
    );
  }

  const greeting = isDealer ? "Dealer catalogue" : "Good water starts here";
  return (
    <View style={styles.page}>
      <View style={styles.topbar}>
        <View><Text style={styles.logo}>AquaPure</Text><Text style={styles.hint}>{greeting}</Text></View>
        <Pressable style={styles.cartBadge} onPress={() => setTab("Cart")}><Text style={styles.cartBadgeText}>Cart · {cart.reduce((sum, line) => sum + line.quantity, 0)}</Text></Pressable>
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
      <ScrollView contentContainerStyle={styles.content}>
        {selected ? <ProductDetail product={selected} dealer={!!isDealer} onBack={() => setSelected(null)} onAdd={addToCart} /> : <>
          {tab === "Shop" && <>
            <Text style={styles.hero}>Clean water,{"\n"}delivered home.</Text>
            <Text style={styles.bodyText}>{isDealer ? "Dealer wholesale prices · Bulk quantities welcome" : "Find the right purifier and care essentials."}</Text>
            <Input placeholder="Search products" value={search} onChangeText={setSearch} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
              {categories.map((item) => <Choice key={item} label={item} selected={category === item} onPress={() => setCategory(item)} />)}
            </ScrollView>
            <FlatList
              data={visibleProducts}
              keyExtractor={(item) => item.id}
              numColumns={2}
              scrollEnabled={false}
              columnWrapperStyle={styles.productRow}
              contentContainerStyle={styles.productGrid}
              renderItem={({ item }) => <ProductCard product={item} price={isDealer ? item.wholesalePrice : item.retailPrice} onPress={() => setSelected(item)} />}
            />
          </>}
          {tab === "Cart" && <>
            <Text style={styles.heading}>Your cart</Text>
            {cart.length === 0 ? <Empty text="Your cart is waiting for something good." /> : cart.map(({ product, quantity }) =>
              <View key={product.id} style={styles.cartLine}>
                <View style={{ flex: 1 }}><Text style={styles.cardTitle}>{product.name}</Text><Text style={styles.hint}>{money(isDealer ? product.wholesalePrice : product.retailPrice)} each</Text></View>
                <View style={styles.row}><Pressable onPress={() => changeQuantity(product.id, -1)}><Text style={styles.quantityButton}>−</Text></Pressable><Text>{quantity}</Text><Pressable onPress={() => changeQuantity(product.id, 1)}><Text style={styles.quantityButton}>+</Text></Pressable></View>
              </View>
            )}
            {cart.length > 0 && <>
              <View style={styles.totalRow}><Text style={styles.cardTitle}>Total</Text><Text style={styles.price}>{money(total)}</Text></View>
              <Text style={styles.sectionTitle}>Delivery address</Text>
              <Input placeholder="Address" value={address} onChangeText={setAddress} />
              <Button label={showMap ? "Hide map" : "Pick address on map"} secondary onPress={() => setShowMap(!showMap)} />
              {showMap && Platform.OS !== "web" && <MapAddressPicker onSelect={(value) => { setAddress(value); setShowMap(false); }} />}
              {showMap && Platform.OS === "web" && <Text style={styles.hint}>Use the address field on web. Map picking is available in the Android app.</Text>}
              {onlinePayment
                ? <Button label={busy ? "Please wait…" : "Pay with Razorpay"} onPress={() => { if (!busyRef.current && readyToOrder()) setPaymentOpen(true); }} />
                : <Button label={busy ? "Please wait…" : "Place demo order"} onPress={() => placeOrder()} />}
              {!onlinePayment && <Text style={styles.hint}>Demo order: you will not be charged.</Text>}
            </>}
          </>}
          {tab === "Orders" && <>
            <Text style={styles.heading}>Order history</Text>
            {orders.filter((order) => order.userId === user.uid).length === 0
              ? <Empty text="Your orders will show here after checkout." />
              : orders.filter((order) => order.userId === user.uid).map((order) => <View key={order.id} style={styles.adminCard}>
                <Text style={styles.cardTitle}>{order.id} · {money(order.total)}</Text>
                <Text style={styles.bodyText}>{order.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}</Text>
                <Text style={styles.hint}>{order.status} · {order.address}</Text>
              </View>)}
          </>}
          {tab === "Service" && <>
            <Text style={styles.heading}>Book a service</Text>
            <Text style={styles.bodyText}>Tell us what you need and when you are available.</Text>
            <Input placeholder="Service type (e.g. installation)" value={serviceType} onChangeText={setServiceType} />
            <Input placeholder="Preferred date (YYYY-MM-DD)" value={serviceDate} onChangeText={setServiceDate} />
            <Input placeholder="Service address" value={address} onChangeText={setAddress} />
            <Button label={showMap ? "Hide map" : "Pick address on map"} secondary onPress={() => setShowMap(!showMap)} />
            {showMap && Platform.OS !== "web" && <MapAddressPicker onSelect={(value) => { setAddress(value); setShowMap(false); }} />}
            <Button label="Submit service request" onPress={submitService} />
          </>}
          {tab === "Profile" && <>
            <Text style={styles.heading}>Your profile</Text>
            <View style={styles.adminCard}>
              <Text style={styles.bodyText}>{user.email}</Text>
              <Input placeholder="Your name" value={name} onChangeText={setName} />
              <Input placeholder="Phone number (with country code)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              <Text style={styles.hint}>Account type: {user.role}</Text>
              <Button label="Save profile" onPress={saveProfileChanges} />
            </View>
            <Button label="Sign out" secondary onPress={signOutUser} />
          </>}
        </>}
      </ScrollView>
      <View style={styles.bottomNav}>
        {(["Shop", "Cart", "Orders", "Service", "Profile"] as Tab[]).map((item) =>
          <Pressable key={item} onPress={() => { setSelected(null); setTab(item); setShowMap(false); }} style={styles.navItem}>
            <Text style={[styles.navText, tab === item && styles.navActive]}>{item}</Text>
          </Pressable>)}
      </View>
      {paymentOpen && <View style={styles.paymentOverlay}>
        <View style={styles.paymentHeader}><Text style={styles.cardTitle}>Razorpay test checkout</Text><Pressable onPress={() => setPaymentOpen(false)}><Text style={styles.link}>Close</Text></Pressable></View>
        <RazorpayCheckout amount={total} email={user.email} phone={user.phone} onComplete={onPayment} />
      </View>}
    </View>
  );
}

// Uses the Cloudinary URL when it loads, otherwise the bundled image made for this exact product.
function ProductImage({ product, style }: { product: Product; style: StyleProp<ImageStyle> }) {
  const [failed, setFailed] = useState(false);
  const source = product.imageUrl && !failed ? { uri: product.imageUrl } : localProductImages[product.id];
  return <Image source={source} style={style} resizeMode="cover" onError={() => setFailed(true)} />;
}

function ProductCard({ product, price, onPress }: { product: Product; price: number; onPress: () => void }) {
  return <Pressable style={styles.productCard} onPress={onPress}>
    <ProductImage product={product} style={styles.productImage} />
    <Text style={styles.categoryLabel}>{product.category}</Text>
    <Text style={styles.productName} numberOfLines={2}>{product.name}</Text>
    <Text style={styles.price}>{money(price)}</Text>
  </Pressable>;
}

function ProductDetail({ product, dealer, onBack, onAdd }: {
  product: Product; dealer: boolean; onBack: () => void; onAdd: (product: Product, quantity: number) => void;
}) {
  const [quantity, setQuantity] = useState(dealer ? "10" : "1");
  const price = dealer ? product.wholesalePrice : product.retailPrice;
  return <View style={{ gap: 14 }}>
    <Pressable onPress={onBack}><Text style={styles.link}>‹ Back to catalogue</Text></Pressable>
    <ProductImage product={product} style={styles.detailImage} />
    <Text style={styles.categoryLabel}>{product.category}</Text>
    <Text style={styles.heading}>{product.name}</Text>
    <Text style={styles.bodyText}>{product.description}</Text>
    <Text style={styles.price}>{money(price)}</Text>
    <Text style={styles.hint}>{product.stock} in stock</Text>
    <Input placeholder="Quantity" value={quantity} onChangeText={(text) => setQuantity(text.replace(/[^0-9]/g, ""))} keyboardType="number-pad" />
    {dealer && <View style={styles.row}>{[10, 25, 50].map((n) => <Choice key={n} label={`Bulk ${n}`} selected={quantity === String(n)} onPress={() => setQuantity(String(n))} />)}</View>}
    <Button label={dealer ? "Add bulk order to cart" : "Add to cart"} onPress={() => onAdd(product, Math.max(1, Number(quantity) || 1))} />
  </View>;
}

function Input(props: React.ComponentProps<typeof TextInput>) {
  return <TextInput {...props} placeholderTextColor="#94a3b8" style={[styles.input, props.style]} />;
}

function Button({ label, onPress, secondary = false }: { label: string; onPress: () => void; secondary?: boolean }) {
  return <Pressable onPress={onPress} style={[styles.button, secondary && styles.buttonSecondary]}>
    <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{label}</Text>
  </Pressable>;
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[styles.choice, selected && styles.choiceSelected]}>
    <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
  </Pressable>;
}

function Empty({ text }: { text: string }) {
  return <View style={styles.empty}><Text style={styles.bodyText}>{text}</Text></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f5f8f8", paddingTop: Platform.OS === "web" ? 22 : 48 },
  authCard: { alignSelf: "center", width: "90%", maxWidth: 440, marginTop: 40, padding: 24, gap: 14, backgroundColor: "#fff", borderRadius: 20 },
  topbar: { paddingHorizontal: 20, paddingBottom: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderColor: "#e5eeee" },
  logo: { fontSize: 22, fontWeight: "800", color: "#087f8c" },
  subtitle: { color: "#64748b", marginBottom: 8 },
  heading: { fontSize: 24, fontWeight: "700", color: "#132e35", marginVertical: 8 },
  hero: { fontSize: 34, lineHeight: 40, fontWeight: "800", color: "#123b43", marginTop: 8 },
  sectionTitle: { fontWeight: "700", color: "#173d45", marginTop: 8 },
  bodyText: { color: "#52666c", lineHeight: 21 },
  hint: { fontSize: 12, color: "#71838a", lineHeight: 18 },
  link: { color: "#087f8c", fontWeight: "700", textAlign: "center", paddingVertical: 8 },
  error: { color: "#b42318", paddingHorizontal: 18, paddingVertical: 8 },
  input: { borderWidth: 1, borderColor: "#d8e3e5", borderRadius: 10, paddingHorizontal: 13, paddingVertical: 12, backgroundColor: "#fff", color: "#132e35", minHeight: 46, width: "100%" },
  button: { backgroundColor: "#087f8c", borderRadius: 10, paddingHorizontal: 16, paddingVertical: 13, alignItems: "center", marginVertical: 4 },
  buttonSecondary: { backgroundColor: "#e7f2f2", borderColor: "#c5e1e2", borderWidth: 1 },
  buttonText: { color: "#fff", fontWeight: "700" },
  buttonTextSecondary: { color: "#087f8c" },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginVertical: 5 },
  choice: { borderRadius: 20, backgroundColor: "#fff", borderColor: "#d8e3e5", borderWidth: 1, paddingHorizontal: 13, paddingVertical: 8 },
  choiceSelected: { backgroundColor: "#087f8c", borderColor: "#087f8c" },
  choiceText: { color: "#52666c", fontSize: 13 },
  choiceTextSelected: { color: "#fff", fontWeight: "700" },
  count: { color: "#73868b", fontSize: 16 },
  cartBadge: { backgroundColor: "#e7f2f2", paddingHorizontal: 13, paddingVertical: 9, borderRadius: 18 },
  cartBadgeText: { color: "#087f8c", fontWeight: "700" },
  content: { padding: 18, paddingBottom: 34, gap: 12, width: "100%", maxWidth: 980, alignSelf: "center" },
  productRow: { gap: 12, justifyContent: "flex-start" },
  productGrid: { gap: 12, paddingVertical: 8 },
  productCard: { flex: 1, maxWidth: "49%", minWidth: 150, backgroundColor: "#fff", borderRadius: 14, padding: 10, marginBottom: 2 },
  productImage: { width: "100%", height: 125, borderRadius: 10, backgroundColor: "#e5eeee" },
  detailImage: { width: "100%", height: 250, borderRadius: 16, backgroundColor: "#e5eeee" },
  categoryLabel: { color: "#087f8c", fontSize: 11, fontWeight: "700", textTransform: "uppercase", marginTop: 8 },
  productName: { color: "#18343b", fontWeight: "700", minHeight: 38, marginTop: 4 },
  price: { color: "#0d5860", fontSize: 16, fontWeight: "800", marginTop: 5 },
  cartLine: { backgroundColor: "#fff", padding: 14, borderRadius: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  quantityButton: { color: "#087f8c", fontSize: 24, paddingHorizontal: 8 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderTopWidth: 1, borderColor: "#d8e3e5" },
  adminCard: { backgroundColor: "#fff", borderRadius: 14, padding: 15, marginVertical: 5, gap: 5, borderColor: "#e4ecee", borderWidth: 1 },
  cardTitle: { color: "#173d45", fontWeight: "700", fontSize: 15 },
  empty: { backgroundColor: "#fff", borderRadius: 14, padding: 20, marginVertical: 8 },
  bottomNav: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 10, paddingBottom: Platform.OS === "web" ? 10 : 24, backgroundColor: "#fff", borderTopWidth: 1, borderColor: "#e5eeee" },
  navItem: { alignItems: "center", paddingHorizontal: 4 },
  navText: { color: "#71838a", fontSize: 12 },
  navActive: { color: "#087f8c", fontWeight: "800" },
  paymentOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "#f5f8f8", paddingTop: Platform.OS === "web" ? 22 : 48, paddingHorizontal: 16 },
  paymentHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10 }
});
