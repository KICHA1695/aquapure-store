import { Ionicons } from "@expo/vector-icons";
import { Linking, Text, View } from "react-native";
import { Button, FadeIn, Skeleton, StockTag, money } from "./ui";
import { ProductImage } from "./ProductImage";
import type { Product } from "../constants/products";
import { useTheme } from "../constants/theme";
import { useStyles } from "../hooks/useStyles";
import type { SocialPost } from "../services/firebase";

// A caption must never carry a price into the app (prices change; the card shows the live one).
const MENTIONS_PRICE = /₹|\brs\.?\s*\d|\binr\b|\bprice|\bdiscount|\boffer\b|\d\s*%\s*off/i;

/** First sentence of the caption, without hashtags. Falls back to the product description if it mentions a price. */
export function firstSentence(caption: string, fallback: string): string {
  const line = caption.replace(/#\S+/g, "").split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  const sentence = line.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? line;
  if (!sentence || MENTIONS_PRICE.test(sentence)) return fallback.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? fallback;
  return sentence;
}

type Props = {
  /** undefined = still loading, null = nothing to show */
  post: SocialPost | null | undefined;
  catalog: Product[];
  isDealer: boolean;
  onOpen: (p: Product) => void;
};

export function FeaturedPost({ post, catalog, isDealer, onOpen }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();

  if (post === undefined) return <Skeleton style={{ flex: 0, height: 330, minWidth: 0, width: "100%" }} />;
  if (!post) return null;
  const product = catalog.find((p) => p.id === post.productId);
  if (!product) return null; // the product is gone from the catalogue, so there is nothing to open

  const price = isDealer ? product.wholesalePrice : product.retailPrice;
  const blurb = firstSentence(post.caption, product.description);
  const link = post.permalink.startsWith("https://") ? post.permalink : "";
  // The post image comes from Cloudinary; ProductImage falls back to the bundled product image if it cannot load.
  const withPostImage: Product = post.imageUrl.startsWith("https://") ? { ...product, imageUrl: post.imageUrl } : product;

  return (
    <FadeIn>
      <View style={styles.featuredCard} accessibilityLabel={`Fresh from Instagram: ${product.name}, ${money(price)}`}>
        <View style={styles.featuredLabelRow}>
          <Ionicons name="logo-instagram" size={16} color={colors.primary} />
          <Text style={styles.featuredLabel} accessibilityRole="header">Fresh from Instagram</Text>
        </View>
        <ProductImage product={withPostImage} style={styles.featuredImage} />
        <Text style={styles.cardTitle} numberOfLines={2}>{product.name}</Text>
        <Text style={styles.price}>{money(price)}</Text>
        <StockTag stock={product.stock} showCount={isDealer} />
        <Text style={styles.bodyText} numberOfLines={2}>{blurb}</Text>
        <Button label="View product" onPress={() => onOpen(product)} />
        {!!link && <Button label="Open on Instagram" secondary onPress={() => { Linking.openURL(link).catch((e: unknown) => console.warn("Could not open Instagram link", e)); }} />}
      </View>
    </FadeIn>
  );
}
