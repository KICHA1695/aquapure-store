import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { Switch, Text, View } from "react-native";
import { Button, Choice, Input } from "../components/ui";
import { useTheme, type ThemeMode } from "../constants/theme";
import { useStyles } from "../hooks/useStyles";
import type { UserProfile } from "../services/firebase";

type Props = { user: UserProfile; name: string; setName: (v: string) => void; phone: string; setPhone: (v: string) => void;
  onSave: () => void; onSignOut: () => void; onToast: (t: string, m: string) => void; onMarketingChange: (value: boolean) => Promise<void> };

export function ProfileScreen({ user, name, setName, phone, setPhone, onSave, onSignOut, onToast, onMarketingChange }: Props) {
  const styles = useStyles();
  const { colors, mode, setMode, isDark, toggle } = useTheme();
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [offersStatus, setOffersStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const offersOn = user.marketingOptIn === true; // off unless the person turned it on

  async function changeOffers(value: boolean) {
    if (saving) return;
    setSaving(true); setOffersStatus(null);
    try {
      await onMarketingChange(value);
      setOffersStatus({ ok: true, text: value ? "Saved. You will hear about new arrivals and offers." : "Saved. You will not get offers or new-arrival messages." });
    } catch {
      setOffersStatus({ ok: false, text: "Could not save this change. Please check your connection and try again." });
    } finally { setSaving(false); }
  }

  async function copyCode() {
    if (!user.referralCode) return;
    await Clipboard.setStringAsync(user.referralCode);
    setCopied(true); setTimeout(() => setCopied(false), 1800);
    onToast("Referral code copied", `Share ${user.referralCode} - friends enter it when they create an account.`);
  }

  return (
    <>
      <Text style={styles.heading} accessibilityRole="header">Your profile</Text>
      <View style={[styles.card, { flexDirection: "row", alignItems: "center", gap: 14 }]}>
        <View style={[styles.avatar, { width: 56, height: 56, borderRadius: 28 }]}><Text style={styles.avatarText}>{(user.name || "?").trim().charAt(0).toUpperCase()}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle} numberOfLines={1}>{user.name}</Text>
          <Text style={styles.hint} numberOfLines={1}>{user.email}</Text>
          <View style={[styles.pill, { backgroundColor: styles.badge.backgroundColor }]}><Text style={styles.pillText}>{user.role === "Dealer" ? "Dealer · Approved" : "Customer account"}</Text></View>
        </View>
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Contact details</Text>
        <Input placeholder="Your name" value={name} onChangeText={setName} />
        <Input placeholder="Phone number (with country code)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Button label="Save profile" onPress={onSave} />
      </View>

      {!!user.referralCode && <View style={styles.card}>
        <Text style={styles.sectionTitle}>Refer a friend</Text>
        <Text style={styles.bodyText}>Your code</Text>
        <Text style={[styles.heading, { fontSize: 28, letterSpacing: 3 }]} selectable>{user.referralCode}</Text>
        <Button label={copied ? "Copied ✓" : "Copy code"} secondary onPress={copyCode} />
        {!!user.referredBy && <Text style={styles.hint}>You joined with a friend's referral code.</Text>}
      </View>}

      <View style={styles.card}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 }}>
          <Text style={[styles.sectionTitle, { flex: 1, marginTop: 0 }]} accessibilityRole="header">Offers and new arrivals</Text>
          <Switch value={offersOn} onValueChange={changeOffers} disabled={saving} accessibilityLabel="Offers and new arrivals"
            trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.card} />
        </View>
        <Text style={styles.bodyText}>Allow AquaPure to tell you when new products arrive and when there are offers.</Text>
        {!!offersStatus && <Text style={[styles.hint, { color: offersStatus.ok ? colors.success : colors.error }]} accessibilityLiveRegion="polite">{offersStatus.text}</Text>}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Appearance</Text>
        <View style={styles.row}>{(["system", "light", "dark"] as ThemeMode[]).map((m) => <Choice key={m} label={m[0].toUpperCase() + m.slice(1)} selected={mode === m} onPress={() => setMode(m)} />)}</View>
        <Button label={isDark ? "Switch to light mode" : "Switch to dark mode"} secondary onPress={toggle} />
      </View>
      <Button label="Sign out" secondary onPress={onSignOut} />
    </>
  );
}
