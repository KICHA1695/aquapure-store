import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Button, Choice, FadeIn, Stepper, StockTag, money } from "../components/ui";
import { Lightbox } from "../components/Lightbox";
import { ProductImage } from "../components/ProductImage";
import { DEALER_BULK_PRESETS, DEALER_MIN_QTY } from "../constants/dealer";
import type { Product } from "../constants/products";
import { useTheme } from "../constants/theme";
import { useStyles } from "../hooks/useStyles";

export function ProductDetail({ product, dealer, onBack, onAdd }: { product: Product; dealer: boolean; onBack: () => void; onAdd: (p: Product, qty: number) => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const out = product.stock <= 0;
  const min = dealer ? DEALER_MIN_QTY : 1;
  const [qty, setQty] = useState(Math.min(dealer ? DEALER_BULK_PRESETS[0] : 1, Math.max(product.stock, 1)));
  const [zoom, setZoom] = useState(false);
  const price = dealer ? product.wholesalePrice : product.retailPrice;
  const tooFew = dealer && qty < DEALER_MIN_QTY;
  const notEnough = dealer && product.stock < DEALER_MIN_QTY;
  const blocked = out || tooFew || notEnough;

  return (
    <FadeIn style={{ gap: 14 }}>
      <Pressable onPress={onBack} style={{ flexDirection: "row", alignItems: "center", minHeight: 44 }} accessibilityRole="button" accessibilityLabel="Back to shop">
        <Ionicons name="chevron-back" size={22} color={colors.primary} /><Text style={styles.link}>Back to shop</Text>
      </Pressable>
      <Pressable onPress={() => setZoom(true)} accessibilityRole="imagebutton" accessibilityLabel={`${product.name}. Open image full screen`}>
        <ProductImage product={product} style={styles.detailImage} />
        <View style={{ position: "absolute", right: 12, bottom: 12, flexDirection: "row", gap: 4, alignItems: "center", backgroundColor: colors.card, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 }}>
          <Ionicons name="expand-outline" size={16} color={colors.primary} /><Text style={[styles.hint, { color: colors.primary, fontWeight: "700" }]}>Zoom</Text>
        </View>
      </Pressable>
      <Lightbox product={zoom ? product : null} onClose={() => setZoom(false)} />

      <View>
        <Text style={styles.categoryLabel}>{product.category}</Text>
        <Text style={styles.heading} accessibilityRole="header">{product.name}</Text>
        <StockTag stock={product.stock} showCount />
      </View>

      <View style={styles.card}>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
          <Text style={[styles.price, { fontSize: 28, marginTop: 0 }]}>{money(price)}</Text>
          {dealer && <Text style={styles.strike}>Retail {money(product.retailPrice)}</Text>}
        </View>
        {dealer && <Text style={[styles.hint, { color: colors.success, fontWeight: "700" }]}>Wholesale price · you save {money(product.retailPrice - product.wholesalePrice)} per unit</Text>}
      </View>

      <Text style={styles.bodyText}>{product.description}</Text>
      {!!product.features && <View style={styles.card}>
        <Text style={styles.sectionTitle}>Features</Text>
        {product.features.split(";").map((f) => (
          <View key={f} style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
            <Ionicons name="checkmark-circle" size={20} color={colors.accent} style={{ marginTop: 1 }} /><Text style={[styles.bodyText, { flex: 1 }]}>{f.trim()}</Text>
          </View>
        ))}
      </View>}

      {!out && <View style={styles.card}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={styles.sectionTitle}>Quantity</Text>
          <Stepper value={qty} onChange={setQty} min={min} max={product.stock} step={dealer ? 5 : 1} label={product.name} />
        </View>
        {dealer && <>
          <View style={styles.row}>{DEALER_BULK_PRESETS.filter((n) => n <= product.stock).map((n) => <Choice key={n} label={`Bulk ${n}`} selected={qty === n} onPress={() => setQty(n)} />)}</View>
          <Text style={tooFew || notEnough ? styles.error : styles.hint}>{notEnough ? `Only ${product.stock} in stock, below the ${DEALER_MIN_QTY}-unit dealer minimum.` : `Dealer orders need at least ${DEALER_MIN_QTY} units per product.`}</Text>
        </>}
      </View>}

      <Button label={out ? "Currently out of stock" : `${dealer ? "Add bulk order" : "Add to cart"} · ${money(price * qty)}`} disabled={blocked} onPress={() => onAdd(product, qty)} />
    </FadeIn>
  );
}
