import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { Button, Empty, FadeIn, StatusBadge, money } from "../components/ui";
import { useTheme } from "../constants/theme";
import { useStyles } from "../hooks/useStyles";
import type { StoreOrder } from "../services/firebase";

export function OrdersScreen({ orders, isDealer, onShop }: { orders: StoreOrder[]; isDealer: boolean; onShop?: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <>
      <Text style={styles.heading} accessibilityRole="header">{isDealer ? "Dealer orders" : "Your orders"}</Text>
      {orders.length === 0 ? <Empty icon="receipt-outline" title="No orders yet" text="Your orders and their delivery status will appear here after checkout."
        action={onShop ? <Button label="Start shopping" onPress={onShop} /> : undefined} /> : orders.map((o, i) => (
        <FadeIn key={o.id} index={i} style={styles.card}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <Text style={[styles.cardTitle, { flex: 1 }]} numberOfLines={1}>Order {o.id}</Text>
            <StatusBadge status={o.status} />
          </View>
          <Text style={styles.hint}>{new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</Text>
          <View style={{ gap: 4, marginVertical: 4 }}>{o.items.map((it, n) => <Text key={n} style={styles.bodyText}>{it.quantity} × {it.name}</Text>)}</View>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
            <Ionicons name="location-outline" size={18} color={colors.hint} style={{ marginTop: 1 }} /><Text style={[styles.hint, { flex: 1 }]}>{o.address}</Text>
          </View>
          <View style={[styles.totalRow, { borderTopWidth: 1, borderColor: colors.borderSoft, marginTop: 4 }]}>
            <Text style={styles.bodyText}>Total</Text><Text style={[styles.price, { marginTop: 0 }]}>{money(o.total)}</Text>
          </View>
        </FadeIn>
      ))}
    </>
  );
}
