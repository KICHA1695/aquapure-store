import { useMemo, useState } from "react";
import { Button, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { env } from "../constants/env";

type Props = { onSelect: (address: string) => void };

export function MapAddressPicker({ onSelect }: Props) {
  const [pickedAddress, setPickedAddress] = useState("");
  const html = useMemo(() => {
    const key = env.geoapifyKey;
    // OpenStreetMap supplies the map tiles (no key, no card). Geoapify (free tier) is optional reverse geocoding; Nominatim is the keyless fallback.
    // Map starts on Chennai (Saidapet) because that is where deliveries are expected; tap anywhere to drop a pin.
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
    <style>html,body,#map{height:100%;margin:0} .tip{position:absolute;z-index:999;top:8px;left:8px;background:white;padding:8px;border-radius:8px;font:14px sans-serif} .osm-credit{position:absolute;z-index:999;bottom:8px;left:8px;background:white;padding:4px;border-radius:4px;font:12px sans-serif}</style>
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script></head><body><div class="tip">Tap the map to choose your delivery address</div><div id="map"></div>
    <div class="osm-credit">© OpenStreetMap contributors</div>
    <script>
      const map=L.map('map').setView([13.0827,80.2707],12); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);
      let marker; map.on('click',async e=>{if(marker)map.removeLayer(marker);marker=L.marker(e.latlng).addTo(map);
        let address=e.latlng.lat.toFixed(5)+', '+e.latlng.lng.toFixed(5);
        ${key ? `try{const r=await fetch('https://api.geoapify.com/v1/geocode/reverse?lat='+e.latlng.lat+'&lon='+e.latlng.lng+'&format=json&apiKey=${key}');const d=await r.json();address=d.results?.[0]?.formatted||address}catch(e){}` : ""}
        ${key ? "" : `try{const r=await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat='+e.latlng.lat+'&lon='+e.latlng.lng);if(!r.ok)throw new Error('Reverse geocoding failed');const d=await r.json();address=d.display_name||address}catch(e){}`}
        window.ReactNativeWebView.postMessage(address);
      });
    </script></body></html>`;
  }, []);

  return (
    <View style={styles.wrapper}>
      <View style={styles.map}><WebView nestedScrollEnabled originWhitelist={["*"]} source={{ html, baseUrl: env.firebase.authDomain ? `https://${env.firebase.authDomain}/` : "https://localhost/" }} onMessage={(event) => setPickedAddress(event.nativeEvent.data)} /></View>
      <Text style={styles.address}>{pickedAddress || "No address selected yet"}</Text>
      <Button title="Use this address" disabled={!pickedAddress} onPress={() => onSelect(pickedAddress)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 10 },
  map: { height: 340, overflow: "hidden", borderRadius: 12 },
  address: { color: "#475569", minHeight: 20 }
});
