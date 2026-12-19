import { catalog, type CatalogProduct, type Category } from "./catalog.generated";
import { env } from "./env";

export type { Category };
export type Product = CatalogProduct & { imageUrl: string };

// Catalogue data: constants/catalog.generated.ts (copy in ../admin/catalog.json, seeded into Firestore from the admin panel).
// Cloudinary URLs are optional: an empty imageUrl means "use the bundled image from assets/products (constants/productImages.ts)".
export const products: Product[] = catalog.map((p) => ({
  ...p,
  imageUrl: env.cloudinaryCloudName
    ? `https://res.cloudinary.com/${env.cloudinaryCloudName}/image/upload/f_auto,q_auto/aquapure/products/${p.id}.jpg`
    : ""
}));
