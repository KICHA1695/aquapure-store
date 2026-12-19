import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { Animated, BackHandler, Easing, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useTheme } from "../constants/theme";
import { useStyles } from "../hooks/useStyles";
import type { UserProfile } from "../services/firebase";

export type Section = "Shop" | "Cart" | "Orders" | "Service" | "Profile";
type Icon = React.ComponentProps<typeof Ionicons>["name"];
const ITEMS: Array<{ key: Section; label: string; icon: Icon }> = [
  { key: "Shop", label: "Shop", icon: "storefront-outline" },
  { key: "Cart", label: "Cart", icon: "cart-outline" },
  { key: "Orders", label: "Orders", icon: "receipt-outline" },
  { key: "Service", label: "Book a Service", icon: "construct-outline" },
  { key: "Profile", label: "Profile", icon: "person-outline" }
];
const native = Platform.OS !== "web";

/** Top header, always visible: brand on the left, cart (with count) and menu on the right. */
export function AppHeader({ isDealer, cartCount, menuOpen, onMenu, onCart }: { isDealer: boolean; cartCount: number; menuOpen: boolean; onMenu: () => void; onCart: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.topbar}>
      <View style={styles.brand} accessibilityRole="header">
        <View style={styles.brandMark}><Ionicons name="water" size={20} color={colors.onPrimary} /></View>
        <View><Text style={styles.logo}>AquaPure</Text>{isDealer && <Text style={styles.brandSub}>Dealer</Text>}</View>
      </View>
      <View style={styles.headerActions}>
        <Pressable style={styles.iconBtn} onPress={onCart} accessibilityRole="button" accessibilityLabel={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}>
          <Ionicons name="cart-outline" size={27} color={colors.textStrong} />
          {cartCount > 0 && <View style={styles.countBadge}><Text style={styles.countText}>{cartCount > 99 ? "99+" : cartCount}</Text></View>}
        </Pressable>
        <Pressable style={styles.iconBtn} onPress={onMenu} accessibilityRole="button" accessibilityLabel="Open menu" accessibilityState={{ expanded: menuOpen }}>
          <Ionicons name="menu" size={30} color={colors.textStrong} />
        </Pressable>
      </View>
    </View>
  );
}

/** Side drawer that slides in from the right, under the hamburger. Closes via X, scrim tap, or Android back. */
export function MenuDrawer({ open, onClose, current, user, cartCount, onSelect, onSignOut }: { open: boolean; onClose: () => void; current: Section; user: UserProfile; cartCount: number; onSelect: (s: Section) => void; onSignOut: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const w = Math.min(320, Math.round(width * 0.86));
  const p = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) { setMounted(true); Animated.timing(p, { toValue: 1, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start(); }
    else Animated.timing(p, { toValue: 0, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: native }).start(({ finished }) => finished && setMounted(false));
  }, [open, p]);
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { onClose(); return true; });
    return () => sub.remove();
  }, [open, onClose]);
  if (!mounted) return null;

  const dealer = user.role === "Dealer";
  return (
    <>
      <Animated.View style={[styles.scrim, { opacity: p }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close menu" />
      </Animated.View>
      <Animated.View style={[styles.drawer, { width: w, transform: [{ translateX: p.interpolate({ inputRange: [0, 1], outputRange: [w, 0] }) }] }]} accessibilityViewIsModal accessibilityLabel="Main menu">
        <View style={styles.drawerHead}>
          <Text style={styles.sectionTitle} accessibilityRole="header">Menu</Text>
          <Pressable style={styles.iconBtn} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close menu"><Ionicons name="close" size={28} color={colors.textStrong} /></Pressable>
        </View>
        <ScrollView>
          <View style={styles.drawerUser}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{(user.name || "?").trim().charAt(0).toUpperCase()}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle} numberOfLines={1}>{user.name}</Text>
              <View style={styles.pill}><Text style={styles.pillText}>{dealer ? "Dealer · Wholesale" : "Customer"}</Text></View>
            </View>
          </View>
          {ITEMS.map((it) => {
            const active = it.key === current;
            return (
              <Pressable key={it.key} onPress={() => onSelect(it.key)} style={[styles.navRow, active && styles.navRowActive]} accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={`${it.label}${active ? ", current section" : ""}`}>
                <Ionicons name={it.icon} size={24} color={active ? colors.primary : colors.muted} />
                <Text style={[styles.navLabel, active && styles.navLabelActive]}>{it.label}</Text>
                {it.key === "Cart" && cartCount > 0 && <View style={styles.navCount}><Text style={styles.countText}>{cartCount}</Text></View>}
              </Pressable>
            );
          })}
          <View style={styles.divider} />
          <Pressable onPress={onSignOut} style={styles.navRow} accessibilityRole="button" accessibilityLabel="Sign out">
            <Ionicons name="log-out-outline" size={24} color={colors.error} />
            <Text style={[styles.navLabel, { color: colors.error }]}>Sign Out</Text>
          </Pressable>
        </ScrollView>
      </Animated.View>
    </>
  );
}
