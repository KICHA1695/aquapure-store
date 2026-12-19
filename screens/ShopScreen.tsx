import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Button, Choice, Empty, FadeIn, Skeleton, StockTag, money } from "../components/ui";
import { FeaturedPost } from "../components/FeaturedPost";
import { ProductImage } from "../components/ProductImage";
import { DEALER_MIN_QTY } from "../constants/dealer";
import type { Category, Product } from "../constants/products";
import { useTheme } from "../constants/theme";
import { useStyles } from "../hooks/useStyles";
import type { SocialPost } from "../services/firebase";

const categories: Array<"All" | Category> = ["All", "Purifiers", "Dispensers", "Pumps", "Filters", "Spares"];

/** `featured`: undefined while loading, null when there is nothing to show. "View product" reuses onOpen. */
export function ShopScreen({ catalog, isDealer, loading, featured, onOpen }: { catalog: Product[]; isDealer: boolean; loading?: boolean; featured?: SocialPost | null; onOpen: (p: Product) => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [category, setCategory] = useState<"All" | Category>("All");
  const [search, setSearch] = useState("");
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((p) => (category === "All" || p.category === category) && (!q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)));
  }, [catalog, category, search]);

  return (
    <>
      <View style={styles.heroCard}>
        <View style={[styles.heroBubble, { width: 170, height: 170, right: -50, top: -60 }]} />
        <View style={[styles.heroBubble, { width: 90, height: 90, right: 40, bottom: -40, opacity: 0.18 }]} />
        <Text style={styles.hero} accessibilityRole="header">Clean water,{"\n"}delivered home.</Text>
        <Text style={styles.heroText}>{isDealer ? `Wholesale prices are unlocked. Orders need at least ${DEALER_MIN_QTY} units per product.` : "Purifiers, dispensers, pumps, filters and spares, ready to order."}</Text>
        {isDealer && <View style={styles.heroPill}><Text style={styles.heroPillText}>Dealer pricing active</Text></View>}
      </View>

      {!loading && <FeaturedPost post={featured} catalog={catalog} isDealer={isDealer} onOpen={onOpen} />}

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={20} color={colors.hint} />
        <TextInput style={styles.searchInput} placeholder="Search products" placeholderTextColor={colors.hint} value={search} onChangeText={setSearch} returnKeyType="search" accessibilityLabel="Search products" />
        {!!search && <Pressable onPress={() => setSearch("")} style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center" }} accessibilityRole="button" accessibilityLabel="Clear search"><Ionicons name="close-circle" size={20} color={colors.hint} /></Pressable>}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {categories.map((c) => <Choice key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />)}
      </ScrollView>

      {loading ? (
        <View style={{ flexDirection: "row", gap: 12 }}><Skeleton /><Skeleton /></View>
      ) : visible.length === 0 ? (
        <Empty icon="search-outline" title="No products found" text="Try a different word or choose another category."
          action={<Button label="Show all products" secondary onPress={() => { setSearch(""); setCategory("All"); }} />} />
      ) : <>
        <Text style={styles.hint} accessibilityLiveRegion="polite">{visible.length} {visible.length === 1 ? "product" : "products"}</Text>
        <FlatList
          data={visible} keyExtractor={(i) => i.id} numColumns={2} scrollEnabled={false}
          columnWrapperStyle={styles.productRow} contentContainerStyle={styles.productGrid}
          renderItem={({ item, index }) => (
            <FadeIn index={index} style={{ flex: 1, maxWidth: "49%", minWidth: 150 }}>
              <Pressable style={[styles.productCard, item.stock <= 0 && { opacity: 0.7 }]} onPress={() => onOpen(item)} accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${money(isDealer ? item.wholesalePrice : item.retailPrice)}${item.stock <= 0 ? ", out of stock" : ""}`}>
                <ProductImage product={item} style={styles.productImage} />
                <Text style={styles.categoryLabel}>{item.category}</Text>
                <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
                <Text style={styles.price}>{money(isDealer ? item.wholesalePrice : item.retailPrice)}</Text>
                {isDealer && <Text style={styles.strike}>Retail {money(item.retailPrice)}</Text>}
                <StockTag stock={item.stock} showCount={isDealer} />
              </Pressable>
            </FadeIn>
          )}
        />
      </>}
    </>
  );
}
