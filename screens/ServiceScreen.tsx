import { useState } from "react";
import { Platform, Text, View } from "react-native";
import { Button, Choice, Empty, FadeIn, Input, StatusBadge } from "../components/ui";
import { MapAddressPicker } from "../components/MapAddressPicker";
import { useStyles } from "../hooks/useStyles";
import type { ServiceRequest } from "../services/firebase";

const TYPES = ["Installation", "Repair", "Filter change", "AMC / annual service"];

function isFutureDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return date.getMonth() === m - 1 && date.getDate() === d && date >= today;
}

type Props = { requests: ServiceRequest[]; address: string; setAddress: (a: string) => void; busy: boolean;
  onSubmit: (type: string, date: string) => Promise<boolean>; onInvalid: (title: string, msg: string) => void };

export function ServiceScreen({ requests, address, setAddress, busy, onSubmit, onInvalid }: Props) {
  const styles = useStyles();
  const [type, setType] = useState(TYPES[0]);
  const [date, setDate] = useState("");
  const [showMap, setShowMap] = useState(false);
  const [err, setErr] = useState("");

  async function submit() {
    if (!address.trim()) return setErr("Please add the address where we should visit.");
    if (!isFutureDate(date.trim())) return setErr("Enter today or a later date, like 2026-12-28.");
    setErr("");
    if (await onSubmit(type, date.trim())) setDate("");
  }

  return (
    <>
      <Text style={styles.heading} accessibilityRole="header">Book a service</Text>
      <Text style={styles.bodyText}>Tell us what you need and when you’re free. Our team will confirm with you.</Text>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>What do you need?</Text>
        <View style={styles.row}>{TYPES.map((t) => <Choice key={t} label={t} selected={type === t} onPress={() => setType(t)} />)}</View>
        <Text style={styles.sectionTitle}>Preferred date</Text>
        <Input placeholder="YYYY-MM-DD" value={date} onChangeText={setDate} accessibilityLabel="Preferred date" keyboardType="numbers-and-punctuation" />
        <Text style={styles.sectionTitle}>Service address</Text>
        <Input placeholder="House no., street, area, city" value={address} onChangeText={setAddress} multiline accessibilityLabel="Service address" style={{ minHeight: 76, textAlignVertical: "top" }} />
        <Button label={showMap ? "Hide map" : "Pick address on map"} secondary onPress={() => setShowMap(!showMap)} />
        {showMap && Platform.OS !== "web" && <MapAddressPicker onSelect={(v) => { setAddress(v); setShowMap(false); }} />}
        {!!err && <Text style={styles.error} accessibilityLiveRegion="polite">{err}</Text>}
        <Button label={busy ? "Sending…" : "Request service"} onPress={submit} disabled={busy} />
      </View>
      <Text style={styles.sectionTitle}>Your requests</Text>
      {requests.length === 0 && <Empty icon="construct-outline" text="No service requests yet. Once you send one, you can follow its progress here." />}
      {requests.map((r, i) => (
        <FadeIn key={r.id} index={i} style={styles.card}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <Text style={[styles.cardTitle, { flex: 1 }]}>{r.type}</Text><StatusBadge status={r.status} />
          </View>
          <Text style={styles.bodyText}>Preferred date: {r.date}</Text>
          <Text style={styles.hint}>{r.address}</Text>
        </FadeIn>
      ))}
    </>
  );
}
