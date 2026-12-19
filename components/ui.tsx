import { useEffect, useRef, type ReactNode } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Animated, Easing, Platform, Pressable, Text, TextInput, View, type ViewStyle, type StyleProp } from "react-native";
import { useStyles } from "../hooks/useStyles";
import { useTheme } from "../constants/theme";

const native = Platform.OS !== "web"; // useNativeDriver is unsupported on web

/** Fades + slides children in. `index` staggers a list. */
export function FadeIn({ children, index = 0, style }: { children: ReactNode; index?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 320, delay: Math.min(index, 8) * 45, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [v, index]);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>{children}</Animated.View>;
}

/** Pressable with a springy scale on press. */
export function Press({ children, onPress, style, disabled }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; disabled?: boolean }) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (n: number) => Animated.spring(s, { toValue: n, useNativeDriver: native, speed: 40, bounciness: 6 }).start();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} onPress={onPress} disabled={disabled} onPressIn={() => to(0.96)} onPressOut={() => to(1)}>
      <Animated.View style={[style, { transform: [{ scale: s }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Input(props: React.ComponentProps<typeof TextInput>) {
  const styles = useStyles();
  const { colors } = useTheme();
  return <TextInput {...props} placeholderTextColor={colors.hint} style={[styles.input, props.style]} />;
}

export function Button({ label, onPress, secondary = false, disabled = false }: { label: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  const styles = useStyles();
  return (
    <Press onPress={onPress} disabled={disabled} style={[styles.button, secondary && styles.buttonSecondary, disabled && { opacity: 0.6 }]}>
      <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{label}</Text>
    </Press>
  );
}

export function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.choice, selected && styles.choiceSelected]}>
      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function Empty({ text, title, icon = "water-outline", action }: { text: string; title?: string; icon?: React.ComponentProps<typeof Ionicons>["name"]; action?: ReactNode }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}><Ionicons name={icon} size={34} color={colors.primary} /></View>
      {!!title && <Text style={[styles.cardTitle, { fontSize: 18, textAlign: "center" }]}>{title}</Text>}
      <Text style={[styles.bodyText, { textAlign: "center" }]}>{text}</Text>
      {action}
    </View>
  );
}

/** Status shown as text plus colour, never colour alone. */
export function StatusBadge({ status }: { status: string }) {
  const styles = useStyles();
  const s = status.toLowerCase();
  const [box, txt] = /deliver|complet|done|resolv|closed|paid/.test(s) ? [styles.sSuccess, styles.sSuccessText]
    : /cancel|reject|declin|fail/.test(s) ? [styles.sError, styles.sErrorText]
    : /pending|new|await/.test(s) ? [styles.sWarn, styles.sWarnText] : [styles.badge, styles.badgeText];
  return <View style={[styles.badge, box]} accessibilityLabel={`Status: ${status}`}><Text style={[styles.badgeText, txt]}>● {status}</Text></View>;
}

export function StockTag({ stock, showCount }: { stock: number; showCount?: boolean }) {
  const styles = useStyles();
  const [label, tone] = stock <= 0 ? ["Out of stock", styles.stockOut] : stock <= 5 ? [`Only ${stock} left`, styles.stockLow] : [showCount ? `${stock} in stock` : "In stock", styles.stockOk];
  return <Text style={[styles.stockTag, tone]}>● {label}</Text>;
}

export function Stepper({ value, onChange, min = 1, max = 99, step = 1, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; label: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.stepper}>
      <Pressable style={styles.stepBtn} disabled={value <= min} onPress={() => onChange(Math.max(min, value - step))} accessibilityRole="button" accessibilityLabel={`Decrease ${label}`}>
        <Ionicons name="remove" size={22} color={value <= min ? colors.hint : colors.primary} />
      </Pressable>
      <Text style={styles.stepValue} accessibilityLabel={`Quantity ${value}`}>{value}</Text>
      <Pressable style={styles.stepBtn} disabled={value >= max} onPress={() => onChange(Math.min(max, value + step))} accessibilityRole="button" accessibilityLabel={`Increase ${label}`}>
        <Ionicons name="add" size={22} color={value >= max ? colors.hint : colors.primary} />
      </Pressable>
    </View>
  );
}

export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  const v = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: native }), Animated.timing(v, { toValue: 0.5, duration: 700, useNativeDriver: native })]));
    loop.start(); return () => loop.stop();
  }, [v]);
  return <Animated.View style={[styles.skeleton, style, { opacity: v }]} accessibilityLabel="Loading" />;
}

export const money = (value: number) => `₹${value.toLocaleString("en-IN")}`;
