import { useRef, useState } from "react";
import { Animated, Dimensions, Easing, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useStyles } from "../hooks/useStyles";
import type { Product } from "../constants/products";
import { ProductImage } from "./ProductImage";

const ZOOM = 2.4;
/**
 * Full-screen image viewer. Tap the image to zoom in/out (animated), drag to pan while zoomed.
 * Deliberately dependency-free (no gesture-handler/reanimated) so it behaves the same on Android, iOS and web.
 */
export function Lightbox({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const styles = useStyles();
  const [zoomed, setZoomed] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;
  const { width, height } = Dimensions.get("window");
  const base = Math.min(width, 900);

  function toggle() {
    const next = !zoomed;
    setZoomed(next);
    Animated.timing(scale, { toValue: next ? ZOOM : 1, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }
  function close() { setZoomed(false); scale.setValue(1); onClose(); }

  return (
    <Modal visible={!!product} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={styles.lightbox}>
        <Pressable style={styles.lightboxClose} onPress={close} accessibilityRole="button" accessibilityLabel="Close image"><Text style={styles.lightboxCloseText}>✕ Close</Text></Pressable>
        {product && (
          <ScrollView horizontal contentContainerStyle={{ alignItems: "center", justifyContent: "center", minWidth: width }} scrollEnabled={zoomed} showsHorizontalScrollIndicator={false}>
            <ScrollView contentContainerStyle={{ alignItems: "center", justifyContent: "center", minHeight: height }} scrollEnabled={zoomed} showsVerticalScrollIndicator={false}>
              <Pressable onPress={toggle} accessibilityLabel={zoomed ? "Zoom out" : "Zoom in"}>
                <Animated.View style={{ width: Animated.multiply(scale, base), height: Animated.multiply(scale, base * 0.75) }}>
                  <ProductImage product={product} resizeMode="contain" style={{ width: "100%", height: "100%" }} />
                </Animated.View>
              </Pressable>
            </ScrollView>
          </ScrollView>
        )}
        <Text style={styles.lightboxHint}>{zoomed ? "Drag to pan · tap to zoom out" : "Tap image to zoom in"}</Text>
      </View>
    </Modal>
  );
}
