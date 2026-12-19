import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { Button, Empty, FadeIn, Input, Stepper, money } from "../components/ui";
import { MapAddressPicker } from "../components/MapAddressPicker";
import { ProductImage } from "../components/ProductImage";
import { DEALER_MIN_QTY } from "../constants/dealer";
import { env } from "../constants/env";
import type { Product } from "../constants/products";
import { useTheme } from "../constants/theme";
import { useStyles } from "../hooks/useStyles";

export type CartLine = { product: Product; quantity: number };

type Props = {
  cart: CartLine[]; isDealer: boolean; total: number; address: string; setAddress: (a: string) => void; busy: boolean;
  onChangeQty: (id: string, delta: number) => void; onPlaceOrder: () => void; onPay: () => void; onBrowse?: () => void;
};

export function CartScreen({ cart, isDealer, total, address, setAddress, busy, onChangeQty, onPlaceOrder, onPay, onBrowse }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [showMap, setShowMap] = useState(false);
  const [tried, setTried] = useState(false);
  const onlinePayment = !!env.razorpayKeyId && Platform.OS !== "web";
  const unit = (p: Product) => (isDealer ? p.wholesalePrice : p.retailPrice);
  const missingAddress = tried && !address.trim();
  const checkout = (fn: () => void) => { setTried(true); if (address.trim()) fn(); };
  const count = cart.reduce((s, l) => s + l.quantity, 0);

  if (cart.length === 0) return <>
    <Text style={styles.heading} accessibilityRole="header">Your cart</Text>
    <Empty icon="cart-outline" title="Your cart is empty" text="Find a purifier, filter or spare part and add it here. It only takes a moment."
      action={onBrowse ? <Button label="Browse products" onPress={onBrowse} /> : undefined} />
  </>;

  return (
    <>
      <Text style={styles.heading} accessibilityRole="header">Your cart</Text>
      {isDealer && <View style={[styles.banner, styles.bannerInfo, { marginHorizontal: 0, marginTop: 0 }]}>
        <Ionicons name="information-circle" size={22} color={colors.primary} />
        <Text style={styles.bannerText}>Dealer order: wholesale prices apply, with at least {DEALER_MIN_QTY} units per product.</Text>
      </View>}
      {cart.map(({ product, quantity }, i) => {
        const short = isDealer && quantity < DEALER_MIN_QTY;
        return (
          <FadeIn key={product.id} index={i} style={styles.cartLine}>
            <ProductImage product={product} style={styles.thumb} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.cardTitle} numberOfLines={2}>{product.name}</Text>
              <Text style={styles.hint}>{money(unit(product))} each{quantity >= product.stock ? " · max available" : ""}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
                <Stepper value={quantity} min={0} max={product.stock} step={isDealer ? 5 : 1} label={product.name} onChange={(v) => onChangeQty(product.id, v - quantity)} />
                <Text style={styles.price}>{money(unit(product) * quantity)}</Text>
              </View>
              {short && <Text style={styles.error}>Add at least {DEALER_MIN_QTY} units to order this.</Text>}
              <Pressable onPress={() => onChangeQty(product.id, -quantity)} style={{ minHeight: 36, justifyContent: "center" }} accessibilityRole="button" accessibilityLabel={`Remove ${product.name}`}>
                <Text style={[styles.hint, { color: colors.error, fontWeight: "700" }]}>Remove</Text>
              </Pressable>
            </View>
          </FadeIn>
        );
      })}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Delivery address</Text>
        <Input placeholder="House no., street, area, city, PIN" value={address} onChangeText={setAddress} multiline accessibilityLabel="Delivery address"
          style={[{ minHeight: 84, textAlignVertical: "top" }, missingAddress && styles.inputError]} />
        {missingAddress && <Text style={styles.error} accessibilityLiveRegion="polite">Please add where we should deliver your order.</Text>}
        <Button label={showMap ? "Hide map" : "Pick address on map"} secondary onPress={() => setShowMap(!showMap)} />
        {showMap && Platform.OS !== "web" && <MapAddressPicker onSelect={(v) => { setAddress(v); setShowMap(false); }} />}
        {showMap && Platform.OS === "web" && <Text style={styles.hint}>Type the address on web. Map picking works in the Android app.</Text>}
      </View>

      <View style={styles.card}>
        <View style={styles.totalRow}><Text style={styles.bodyText}>Items</Text><Text style={styles.bodyText}>{count}</Text></View>
        <View style={styles.totalRow}><Text style={styles.cardTitle}>Total</Text><Text style={[styles.price, { fontSize: 24, marginTop: 0 }]}>{money(total)}</Text></View>
        {env.razorpayKeyRejected && <Text style={styles.error}>Ignoring EXPO_PUBLIC_RAZORPAY_KEY_ID: only rzp_test_ keys are accepted.</Text>}
        {onlinePayment
          ? <Button label={busy ? "Please wait…" : `Pay ${money(total)} (test mode)`} onPress={() => checkout(onPay)} disabled={busy} />
          : <Button label={busy ? "Please wait…" : `Place order · ${money(total)}`} onPress={() => checkout(onPlaceOrder)} disabled={busy} />}
        <Text style={[styles.hint, { textAlign: "center" }]}>{onlinePayment ? "Test card: 4111 1111 1111 1111, any future expiry, any CVV." : "Demo order: you will not be charged."}</Text>
      </View>
    </>
  );
}
