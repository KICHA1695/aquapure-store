import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Button, Choice, FadeIn, Input } from "../components/ui";
import { env } from "../constants/env";
import { useStyles } from "../hooks/useStyles";
import { firebaseReady, login, logout, register, type UserProfile } from "../services/firebase";

const cleanPhone = (v: string) => v.replace(/[\s()-]/g, "");
export const validPhone = (v: string) => /^\+?\d{10,15}$/.test(v);

export function AuthScreen({ onAuthed }: { onAuthed: (p: UserProfile) => void }) {
  const styles = useStyles();
  const [registerMode, setRegisterMode] = useState(false);
  const [roleChoice, setRoleChoice] = useState<"Customer" | "Dealer">("Customer");
  const [portal, setPortal] = useState<"Customer" | "Dealer">("Customer");
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [referral, setReferral] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const busyRef = useRef(false); // blocks double taps from creating duplicate accounts

  async function submit() {
    setError("");
    if (registerMode && (!name.trim() || !validPhone(cleanPhone(phone)))) return setError("Enter your name and a valid phone number with country code.");
    if (!email.trim() || !password) return setError("Enter your email and password.");
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true);
    try {
      const profile = registerMode
        ? await register(email.trim(), password, name.trim(), cleanPhone(phone), roleChoice, referral)
        : await login(email.trim(), password);
      if (profile.role === "Admin") {
        await logout();
        return setError(`Admin accounts use the web admin panel${env.adminUrl ? `: ${env.adminUrl}` : "."}`);
      }
      if (!registerMode && profile.role !== portal) {
        await logout();
        return setError(`This is a ${profile.role} account. Choose the ${profile.role} login above.`);
      }
      onAuthed(profile);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not sign in."); }
    finally { busyRef.current = false; setBusy(false); }
  }

  return (
    <View style={styles.page}>
      <FadeIn style={styles.authCard}>
        <Text style={styles.logo}>AquaPure</Text>
        <Text style={styles.subtitle}>Pure water. Simple living.</Text>
        <Text style={styles.heading}>{registerMode ? "Create your account" : "Welcome back"}</Text>
        {registerMode && <>
          <Input placeholder="Your name" value={name} onChangeText={setName} />
          <Input placeholder="Phone number (with country code)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <View style={styles.row}>
            <Choice label="Customer" selected={roleChoice === "Customer"} onPress={() => setRoleChoice("Customer")} />
            <Choice label="Dealer" selected={roleChoice === "Dealer"} onPress={() => setRoleChoice("Dealer")} />
          </View>
          {roleChoice === "Dealer" && <Text style={styles.hint}>Dealer accounts need admin approval before wholesale ordering unlocks.</Text>}
          <Input placeholder="Referral code (optional)" value={referral} onChangeText={(t) => setReferral(t.toUpperCase())} autoCapitalize="characters" />
        </>}
        {!registerMode && <View style={styles.row}>
          <Choice label="Customer" selected={portal === "Customer"} onPress={() => setPortal("Customer")} />
          <Choice label="Dealer" selected={portal === "Dealer"} onPress={() => setPortal("Dealer")} />
        </View>}
        <Input placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <Input placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
        {!firebaseReady && <Text style={styles.hint}>Demo mode: add Firebase values in .env to enable accounts and live data. Dealers are auto-approved in demo mode.</Text>}
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Button label={busy ? "Please wait…" : registerMode ? "Create account" : "Sign in"} onPress={submit} disabled={busy} />
        <Pressable onPress={() => { setError(""); setRegisterMode(!registerMode); }}>
          <Text style={styles.link}>{registerMode ? "Already registered? Sign in" : "New here? Create an account"}</Text>
        </Pressable>
      </FadeIn>
    </View>
  );
}
