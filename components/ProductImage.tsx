import { useState } from "react";
import {
  Image,
  View,
  Text,
  type ImageStyle,
  type ViewStyle,
  type StyleProp,
} from "react-native";

import { localProductImages } from "../constants/productImages";
import type { Product } from "../constants/products";

export function ProductImage({
  product,
  style,
  resizeMode = "cover",
}: {
  product: Product;
  style: StyleProp<ImageStyle>;
  resizeMode?: "cover" | "contain";
}) {
  const [failed, setFailed] = useState(false);

  const localImage = localProductImages[product.id];

  const source =
    product.imageUrl && !failed
      ? { uri: product.imageUrl }
      : localImage;

  if (!source) {
    return (
      <View
        style={style as StyleProp<ViewStyle>}
        accessibilityLabel={product.name}
      >
        <Text style={{ textAlign: "center", color: "#888" }}>
          {product.name}
        </Text>
      </View>
    );
  }

  return (
    <Image
      source={source}
      style={style}
      resizeMode={resizeMode}
      onError={() => setFailed(true)}
      accessibilityLabel={product.name}
    />
  );
}