import { env } from "./env";

export type Category = "Purifiers" | "Dispensers" | "Pumps" | "Filters" | "Spares";

export type Product = {
  id: string;
  name: string;
  category: Category;
  retailPrice: number;
  wholesalePrice: number;
  description: string;
  stock: number;
  imageUrl: string;
};

const cloudName = env.cloudinaryCloudName;

// These five groups generate the 60 editable starter catalogue records.
const productGroups: Array<{
  category: Category;
  names: string[];
  price: number;
  description: string;
}> = [
  {
    category: "Purifiers",
    names: ["AquaPure Prime RO", "AquaPure Nova RO+UV", "AquaPure Crystal 7L", "AquaPure Smart RO", "AquaPure Pearl UV", "AquaPure Max Alkaline", "AquaPure Compact RO", "AquaPure Elite 10L", "AquaPure Copper RO", "AquaPure Edge UV+UF", "AquaPure Urban RO", "AquaPure Classic 8L"],
    price: 8490,
    description: "Multi-stage water purification with a compact, easy-to-maintain design."
  },
  {
    category: "Dispensers",
    names: ["AquaPure Hot & Cold", "AquaPure Tabletop 20L", "AquaPure Bottom Load", "AquaPure Office Tower", "AquaPure Stainless Steel", "AquaPure Countertop", "AquaPure Floor Stand", "AquaPure Child Safe", "AquaPure Mini Dispenser", "AquaPure Touchless", "AquaPure Family 15L", "AquaPure Chill Pro"],
    price: 4290,
    description: "Reliable, hygienic water dispensing for home, office, and retail use."
  },
  {
    category: "Pumps",
    names: ["AquaPure Booster 100 GPD", "AquaPure Booster 150 GPD", "AquaPure Booster 200 GPD", "AquaPure Silent Pump", "AquaPure High Pressure", "AquaPure Auto Flush Pump", "AquaPure Compact Pump", "AquaPure RO Motor 24V", "AquaPure RO Motor 36V", "AquaPure Pressure Pump", "AquaPure Commercial Pump", "AquaPure Smart Booster"],
    price: 1490,
    description: "Efficient, dependable pump engineered for domestic and commercial RO systems."
  },
  {
    category: "Filters",
    names: ["AquaPure Sediment Filter 10in", "AquaPure Carbon Block 10in", "AquaPure CTO Filter", "AquaPure GAC Filter", "AquaPure 100 GPD Membrane", "AquaPure 75 GPD Membrane", "AquaPure UF Membrane", "AquaPure Alkaline Cartridge", "AquaPure Mineral Cartridge", "AquaPure Post Carbon Filter", "AquaPure Spun Filter 5 Micron", "AquaPure Iron Removal Filter"],
    price: 390,
    description: "Replacement filtration cartridge designed for consistent clean-water performance."
  },
  {
    category: "Spares",
    names: ["AquaPure Filter Housing Set", "AquaPure RO Faucet Chrome", "AquaPure 4L Storage Tank", "AquaPure 8L Storage Tank", "AquaPure Auto Shut Off Valve", "AquaPure Solenoid Valve", "AquaPure Flow Restrictor", "AquaPure Pressure Switch", "AquaPure Tubing Kit", "AquaPure Leak Stop Kit", "AquaPure TDS Meter", "AquaPure Installation Kit"],
    price: 240,
    description: "Quality replacement part made for straightforward purifier servicing and installation."
  }
];

const slug = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const products: Product[] = productGroups.flatMap((group, groupIndex) =>
  group.names.map((name, index) => {
    const retailPrice = group.price + index * 170 + groupIndex * 130;
    const id = slug(name);
    return {
      id,
      name,
      category: group.category,
      retailPrice,
      wholesalePrice: Math.round(retailPrice * 0.78),
      description: group.description,
      stock: 8 + ((index * 7 + groupIndex * 3) % 46),
      imageUrl: cloudName
        ? `https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_auto/aquapure/products/${id}.jpg`
        : "" // empty = use the bundled image in constants/productImages.ts
    };
  })
);
