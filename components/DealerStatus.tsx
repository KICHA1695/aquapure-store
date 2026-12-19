import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { Button, FadeIn } from "./ui";
import { useTheme } from "../constants/theme";
import { DEALER_MIN_QTY } from "../constants/dealer";
import { useStyles } from "../hooks/useStyles";

const STEPS = ["Application sent", "Team review", "Wholesale unlocked"];

/** Full-screen state for dealers who are not approved yet. Pending updates by itself when an admin approves. */
export function DealerStatus({ rejected, name, onSignOut }: { rejected: boolean; name: string; onSignOut: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.page}>
      <View style={styles.topbar}>
        <View style={styles.brand}><View style={styles.brandMark}><Ionicons name="water" size={20} color={colors.onPrimary} /></View><View><Text style={styles.logo}>AquaPure</Text><Text style={styles.brandSub}>Dealer</Text></View></View>
      </View>
      <FadeIn style={[styles.authCard, { marginTop: 28, alignItems: "stretch" }]}>
        <View style={[styles.emptyIcon, { alignSelf: "center", backgroundColor: rejected ? colors.errorSoft : colors.warnSoft }]}>
          <Ionicons name={rejected ? "close-circle-outline" : "hourglass-outline"} size={38} color={rejected ? colors.error : colors.warn} />
        </View>
        <Text style={[styles.heading, { textAlign: "center" }]}>{rejected ? "Application declined" : "Application under review"}</Text>
        <Text style={[styles.bodyText, { textAlign: "center" }]}>
          {rejected
            ? `Thank you for applying, ${name}. We couldn’t approve this dealer account. Please contact the AquaPure team and we’ll explain the next steps.`
            : `Thanks, ${name}. Our team is reviewing your application. This page updates on its own as soon as you’re approved, so you can leave it open.`}
        </Text>
        {!rejected && <>
          <View style={{ gap: 10, marginVertical: 8 }}>
            {STEPS.map((s, i) => (
              <View key={s} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Ionicons name={i === 0 ? "checkmark-circle" : i === 1 ? "time" : "ellipse-outline"} size={24} color={i < 2 ? colors.primary : colors.hint} />
                <Text style={[styles.bodyText, i === 1 && { color: colors.textStrong, fontWeight: "800" }]}>{s}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.hint}>Once approved you’ll see wholesale prices, and orders need at least {DEALER_MIN_QTY} units per product.</Text>
        </>}
        <Button label="Sign out" secondary onPress={onSignOut} />
      </FadeIn>
    </View>
  );
}
