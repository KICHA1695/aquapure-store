// Catalogue source of truth for the app. If you edit it, mirror the change in ../admin/catalog.json and run `npm run images:gen`.
export type Category = "Purifiers" | "Dispensers" | "Pumps" | "Filters" | "Spares";

export type CatalogProduct = {
  id: string;
  name: string;
  category: Category;
  retailPrice: number;
  wholesalePrice: number;
  description: string;
  features: string;
  stock: number;
  image: string;
};

export const catalog: CatalogProduct[] = [
  {
    "id": "aquapure-prime-ro",
    "name": "AquaPure Prime RO",
    "category": "Purifiers",
    "retailPrice": 8490,
    "wholesalePrice": 6622,
    "description": "Multi-stage water purification with a compact, easy-to-maintain design.",
    "features": "RO purification; Compact and easy-to-maintain design",
    "stock": 8,
    "image": "aquapure-prime-ro.png"
  },
  {
    "id": "aquapure-nova-ro-uv",
    "name": "AquaPure Nova RO+UV",
    "category": "Purifiers",
    "retailPrice": 9490,
    "wholesalePrice": 7402,
    "description": "Multi-stage water purification with a compact, easy-to-maintain design.",
    "features": "RO + UV purification; Compact and easy-to-maintain design",
    "stock": 15,
    "image": "aquapure-nova-ro-uv.png"
  },
  {
    "id": "aquapure-crystal-7l",
    "name": "AquaPure Crystal 7L",
    "category": "Purifiers",
    "retailPrice": 7990,
    "wholesalePrice": 6232,
    "description": "Multi-stage water purification with a compact, easy-to-maintain design.",
    "features": "Multi-stage purification; 7L capacity; Compact and easy-to-maintain design",
    "stock": 22,
    "image": "aquapure-crystal-7l.png"
  },
  {
    "id": "aquapure-smart-ro",
    "name": "AquaPure Smart RO",
    "category": "Purifiers",
    "retailPrice": 10990,
    "wholesalePrice": 8572,
    "description": "Multi-stage water purification with a compact, easy-to-maintain design.",
    "features": "RO purification; Compact and easy-to-maintain design",
    "stock": 29,
    "image": "aquapure-smart-ro.png"
  },
  {
    "id": "aquapure-pearl-uv",
    "name": "AquaPure Pearl UV",
    "category": "Purifiers",
    "retailPrice": 6490,
    "wholesalePrice": 5062,
    "description": "Multi-stage water purification with a compact, easy-to-maintain design.",
    "features": "UV purification; Compact and easy-to-maintain design",
    "stock": 36,
    "image": "aquapure-pearl-uv.png"
  },
  {
    "id": "aquapure-max-alkaline",
    "name": "AquaPure Max Alkaline",
    "category": "Purifiers",
    "retailPrice": 11490,
    "wholesalePrice": 8962,
    "description": "Multi-stage water purification with a compact, easy-to-maintain design.",
    "features": "alkaline purification; Compact and easy-to-maintain design",
    "stock": 43,
    "image": "aquapure-max-alkaline.png"
  },
  {
    "id": "aquapure-compact-ro",
    "name": "AquaPure Compact RO",
    "category": "Purifiers",
    "retailPrice": 7490,
    "wholesalePrice": 5842,
    "description": "Multi-stage water purification with a compact, easy-to-maintain design.",
    "features": "RO purification; Compact and easy-to-maintain design",
    "stock": 50,
    "image": "aquapure-compact-ro.png"
  },
  {
    "id": "aquapure-elite-10l",
    "name": "AquaPure Elite 10L",
    "category": "Purifiers",
    "retailPrice": 12490,
    "wholesalePrice": 9742,
    "description": "Multi-stage water purification with a compact, easy-to-maintain design.",
    "features": "Multi-stage purification; 10L capacity; Compact and easy-to-maintain design",
    "stock": 11,
    "image": "aquapure-elite-10l.png"
  },
  {
    "id": "aquapure-copper-ro",
    "name": "AquaPure Copper RO",
    "category": "Purifiers",
    "retailPrice": 11990,
    "wholesalePrice": 9352,
    "description": "Multi-stage water purification with a compact, easy-to-maintain design.",
    "features": "RO + copper-infused purification; Compact and easy-to-maintain design",
    "stock": 18,
    "image": "aquapure-copper-ro.png"
  },
  {
    "id": "aquapure-edge-uv-uf",
    "name": "AquaPure Edge UV+UF",
    "category": "Purifiers",
    "retailPrice": 9990,
    "wholesalePrice": 7792,
    "description": "Multi-stage water purification with a compact, easy-to-maintain design.",
    "features": "UV + UF purification; Compact and easy-to-maintain design",
    "stock": 25,
    "image": "aquapure-edge-uv-uf.png"
  },
  {
    "id": "aquapure-urban-ro",
    "name": "AquaPure Urban RO",
    "category": "Purifiers",
    "retailPrice": 8990,
    "wholesalePrice": 7012,
    "description": "Multi-stage water purification with a compact, easy-to-maintain design.",
    "features": "RO purification; Compact and easy-to-maintain design",
    "stock": 32,
    "image": "aquapure-urban-ro.png"
  },
  {
    "id": "aquapure-classic-8l",
    "name": "AquaPure Classic 8L",
    "category": "Purifiers",
    "retailPrice": 7790,
    "wholesalePrice": 6076,
    "description": "Multi-stage water purification with a compact, easy-to-maintain design.",
    "features": "Multi-stage purification; 8L capacity; Compact and easy-to-maintain design",
    "stock": 39,
    "image": "aquapure-classic-8l.png"
  },
  {
    "id": "aquapure-hot-cold",
    "name": "AquaPure Hot & Cold",
    "category": "Dispensers",
    "retailPrice": 8990,
    "wholesalePrice": 7012,
    "description": "Reliable, hygienic water dispensing for home, office, and retail use.",
    "features": "Hygienic dispensing for home or office",
    "stock": 11,
    "image": "aquapure-hot-cold.png"
  },
  {
    "id": "aquapure-tabletop-20l",
    "name": "AquaPure Tabletop 20L",
    "category": "Dispensers",
    "retailPrice": 3990,
    "wholesalePrice": 3112,
    "description": "Reliable, hygienic water dispensing for home, office, and retail use.",
    "features": "20L capacity; Hygienic dispensing for home or office",
    "stock": 18,
    "image": "aquapure-tabletop-20l.png"
  },
  {
    "id": "aquapure-bottom-load",
    "name": "AquaPure Bottom Load",
    "category": "Dispensers",
    "retailPrice": 12490,
    "wholesalePrice": 9742,
    "description": "Reliable, hygienic water dispensing for home, office, and retail use.",
    "features": "Hygienic dispensing for home or office",
    "stock": 25,
    "image": "aquapure-bottom-load.png"
  },
  {
    "id": "aquapure-office-tower",
    "name": "AquaPure Office Tower",
    "category": "Dispensers",
    "retailPrice": 14990,
    "wholesalePrice": 11692,
    "description": "Reliable, hygienic water dispensing for home, office, and retail use.",
    "features": "Hygienic dispensing for home or office",
    "stock": 32,
    "image": "aquapure-office-tower.png"
  },
  {
    "id": "aquapure-stainless-steel",
    "name": "AquaPure Stainless Steel",
    "category": "Dispensers",
    "retailPrice": 6990,
    "wholesalePrice": 5452,
    "description": "Reliable, hygienic water dispensing for home, office, and retail use.",
    "features": "Hygienic dispensing for home or office",
    "stock": 39,
    "image": "aquapure-stainless-steel.png"
  },
  {
    "id": "aquapure-countertop",
    "name": "AquaPure Countertop",
    "category": "Dispensers",
    "retailPrice": 4490,
    "wholesalePrice": 3502,
    "description": "Reliable, hygienic water dispensing for home, office, and retail use.",
    "features": "Hygienic dispensing for home or office",
    "stock": 46,
    "image": "aquapure-countertop.png"
  },
  {
    "id": "aquapure-floor-stand",
    "name": "AquaPure Floor Stand",
    "category": "Dispensers",
    "retailPrice": 5990,
    "wholesalePrice": 4672,
    "description": "Reliable, hygienic water dispensing for home, office, and retail use.",
    "features": "Hygienic dispensing for home or office",
    "stock": 53,
    "image": "aquapure-floor-stand.png"
  },
  {
    "id": "aquapure-child-safe",
    "name": "AquaPure Child Safe",
    "category": "Dispensers",
    "retailPrice": 7490,
    "wholesalePrice": 5842,
    "description": "Reliable, hygienic water dispensing for home, office, and retail use.",
    "features": "Hygienic dispensing for home or office",
    "stock": 14,
    "image": "aquapure-child-safe.png"
  },
  {
    "id": "aquapure-mini-dispenser",
    "name": "AquaPure Mini Dispenser",
    "category": "Dispensers",
    "retailPrice": 2990,
    "wholesalePrice": 2332,
    "description": "Reliable, hygienic water dispensing for home, office, and retail use.",
    "features": "Hygienic dispensing for home or office",
    "stock": 21,
    "image": "aquapure-mini-dispenser.png"
  },
  {
    "id": "aquapure-touchless",
    "name": "AquaPure Touchless",
    "category": "Dispensers",
    "retailPrice": 9490,
    "wholesalePrice": 7402,
    "description": "Reliable, hygienic water dispensing for home, office, and retail use.",
    "features": "Hygienic dispensing for home or office",
    "stock": 28,
    "image": "aquapure-touchless.png"
  },
  {
    "id": "aquapure-family-15l",
    "name": "AquaPure Family 15L",
    "category": "Dispensers",
    "retailPrice": 5490,
    "wholesalePrice": 4282,
    "description": "Reliable, hygienic water dispensing for home, office, and retail use.",
    "features": "15L capacity; Hygienic dispensing for home or office",
    "stock": 35,
    "image": "aquapure-family-15l.png"
  },
  {
    "id": "aquapure-chill-pro",
    "name": "AquaPure Chill Pro",
    "category": "Dispensers",
    "retailPrice": 10990,
    "wholesalePrice": 8572,
    "description": "Reliable, hygienic water dispensing for home, office, and retail use.",
    "features": "Hygienic dispensing for home or office",
    "stock": 42,
    "image": "aquapure-chill-pro.png"
  },
  {
    "id": "aquapure-booster-100-gpd",
    "name": "AquaPure Booster 100 GPD",
    "category": "Pumps",
    "retailPrice": 1490,
    "wholesalePrice": 1162,
    "description": "Efficient, dependable pump engineered for domestic and commercial RO systems.",
    "features": "100 GPD rating; For domestic and commercial RO systems",
    "stock": 14,
    "image": "aquapure-booster-100-gpd.png"
  },
  {
    "id": "aquapure-booster-150-gpd",
    "name": "AquaPure Booster 150 GPD",
    "category": "Pumps",
    "retailPrice": 1790,
    "wholesalePrice": 1396,
    "description": "Efficient, dependable pump engineered for domestic and commercial RO systems.",
    "features": "150 GPD rating; For domestic and commercial RO systems",
    "stock": 21,
    "image": "aquapure-booster-150-gpd.png"
  },
  {
    "id": "aquapure-booster-200-gpd",
    "name": "AquaPure Booster 200 GPD",
    "category": "Pumps",
    "retailPrice": 2190,
    "wholesalePrice": 1708,
    "description": "Efficient, dependable pump engineered for domestic and commercial RO systems.",
    "features": "200 GPD rating; For domestic and commercial RO systems",
    "stock": 28,
    "image": "aquapure-booster-200-gpd.png"
  },
  {
    "id": "aquapure-silent-pump",
    "name": "AquaPure Silent Pump",
    "category": "Pumps",
    "retailPrice": 1990,
    "wholesalePrice": 1552,
    "description": "Efficient, dependable pump engineered for domestic and commercial RO systems.",
    "features": "For domestic and commercial RO systems",
    "stock": 35,
    "image": "aquapure-silent-pump.png"
  },
  {
    "id": "aquapure-high-pressure",
    "name": "AquaPure High Pressure",
    "category": "Pumps",
    "retailPrice": 2490,
    "wholesalePrice": 1942,
    "description": "Efficient, dependable pump engineered for domestic and commercial RO systems.",
    "features": "For domestic and commercial RO systems",
    "stock": 42,
    "image": "aquapure-high-pressure.png"
  },
  {
    "id": "aquapure-auto-flush-pump",
    "name": "AquaPure Auto Flush Pump",
    "category": "Pumps",
    "retailPrice": 2290,
    "wholesalePrice": 1786,
    "description": "Efficient, dependable pump engineered for domestic and commercial RO systems.",
    "features": "For domestic and commercial RO systems",
    "stock": 49,
    "image": "aquapure-auto-flush-pump.png"
  },
  {
    "id": "aquapure-compact-pump",
    "name": "AquaPure Compact Pump",
    "category": "Pumps",
    "retailPrice": 1390,
    "wholesalePrice": 1084,
    "description": "Efficient, dependable pump engineered for domestic and commercial RO systems.",
    "features": "For domestic and commercial RO systems",
    "stock": 10,
    "image": "aquapure-compact-pump.png"
  },
  {
    "id": "aquapure-ro-motor-24v",
    "name": "AquaPure RO Motor 24V",
    "category": "Pumps",
    "retailPrice": 1290,
    "wholesalePrice": 1006,
    "description": "Efficient, dependable pump engineered for domestic and commercial RO systems.",
    "features": "24V motor; For domestic and commercial RO systems",
    "stock": 17,
    "image": "aquapure-ro-motor-24v.png"
  },
  {
    "id": "aquapure-ro-motor-36v",
    "name": "AquaPure RO Motor 36V",
    "category": "Pumps",
    "retailPrice": 1490,
    "wholesalePrice": 1162,
    "description": "Efficient, dependable pump engineered for domestic and commercial RO systems.",
    "features": "36V motor; For domestic and commercial RO systems",
    "stock": 24,
    "image": "aquapure-ro-motor-36v.png"
  },
  {
    "id": "aquapure-pressure-pump",
    "name": "AquaPure Pressure Pump",
    "category": "Pumps",
    "retailPrice": 1890,
    "wholesalePrice": 1474,
    "description": "Efficient, dependable pump engineered for domestic and commercial RO systems.",
    "features": "For domestic and commercial RO systems",
    "stock": 31,
    "image": "aquapure-pressure-pump.png"
  },
  {
    "id": "aquapure-commercial-pump",
    "name": "AquaPure Commercial Pump",
    "category": "Pumps",
    "retailPrice": 4490,
    "wholesalePrice": 3502,
    "description": "Efficient, dependable pump engineered for domestic and commercial RO systems.",
    "features": "For domestic and commercial RO systems",
    "stock": 38,
    "image": "aquapure-commercial-pump.png"
  },
  {
    "id": "aquapure-smart-booster",
    "name": "AquaPure Smart Booster",
    "category": "Pumps",
    "retailPrice": 2990,
    "wholesalePrice": 2332,
    "description": "Efficient, dependable pump engineered for domestic and commercial RO systems.",
    "features": "For domestic and commercial RO systems",
    "stock": 45,
    "image": "aquapure-smart-booster.png"
  },
  {
    "id": "aquapure-sediment-filter-10in",
    "name": "AquaPure Sediment Filter 10in",
    "category": "Filters",
    "retailPrice": 199,
    "wholesalePrice": 155,
    "description": "Replacement filtration cartridge designed for consistent clean-water performance.",
    "features": "Replacement cartridge; Consistent clean-water performance",
    "stock": 17,
    "image": "aquapure-sediment-filter-10in.png"
  },
  {
    "id": "aquapure-carbon-block-10in",
    "name": "AquaPure Carbon Block 10in",
    "category": "Filters",
    "retailPrice": 349,
    "wholesalePrice": 272,
    "description": "Replacement filtration cartridge designed for consistent clean-water performance.",
    "features": "Replacement cartridge; Consistent clean-water performance",
    "stock": 24,
    "image": "aquapure-carbon-block-10in.png"
  },
  {
    "id": "aquapure-cto-filter",
    "name": "AquaPure CTO Filter",
    "category": "Filters",
    "retailPrice": 299,
    "wholesalePrice": 233,
    "description": "Replacement filtration cartridge designed for consistent clean-water performance.",
    "features": "Replacement cartridge; Consistent clean-water performance",
    "stock": 31,
    "image": "aquapure-cto-filter.png"
  },
  {
    "id": "aquapure-gac-filter",
    "name": "AquaPure GAC Filter",
    "category": "Filters",
    "retailPrice": 279,
    "wholesalePrice": 218,
    "description": "Replacement filtration cartridge designed for consistent clean-water performance.",
    "features": "Replacement cartridge; Consistent clean-water performance",
    "stock": 38,
    "image": "aquapure-gac-filter.png"
  },
  {
    "id": "aquapure-100-gpd-membrane",
    "name": "AquaPure 100 GPD Membrane",
    "category": "Filters",
    "retailPrice": 1290,
    "wholesalePrice": 1006,
    "description": "Replacement filtration cartridge designed for consistent clean-water performance.",
    "features": "Replacement cartridge; Consistent clean-water performance",
    "stock": 45,
    "image": "aquapure-100-gpd-membrane.png"
  },
  {
    "id": "aquapure-75-gpd-membrane",
    "name": "AquaPure 75 GPD Membrane",
    "category": "Filters",
    "retailPrice": 1090,
    "wholesalePrice": 850,
    "description": "Replacement filtration cartridge designed for consistent clean-water performance.",
    "features": "Replacement cartridge; Consistent clean-water performance",
    "stock": 52,
    "image": "aquapure-75-gpd-membrane.png"
  },
  {
    "id": "aquapure-uf-membrane",
    "name": "AquaPure UF Membrane",
    "category": "Filters",
    "retailPrice": 1490,
    "wholesalePrice": 1162,
    "description": "Replacement filtration cartridge designed for consistent clean-water performance.",
    "features": "Replacement cartridge; Consistent clean-water performance",
    "stock": 13,
    "image": "aquapure-uf-membrane.png"
  },
  {
    "id": "aquapure-alkaline-cartridge",
    "name": "AquaPure Alkaline Cartridge",
    "category": "Filters",
    "retailPrice": 590,
    "wholesalePrice": 460,
    "description": "Replacement filtration cartridge designed for consistent clean-water performance.",
    "features": "Replacement cartridge; Consistent clean-water performance",
    "stock": 20,
    "image": "aquapure-alkaline-cartridge.png"
  },
  {
    "id": "aquapure-mineral-cartridge",
    "name": "AquaPure Mineral Cartridge",
    "category": "Filters",
    "retailPrice": 449,
    "wholesalePrice": 350,
    "description": "Replacement filtration cartridge designed for consistent clean-water performance.",
    "features": "Replacement cartridge; Consistent clean-water performance",
    "stock": 27,
    "image": "aquapure-mineral-cartridge.png"
  },
  {
    "id": "aquapure-post-carbon-filter",
    "name": "AquaPure Post Carbon Filter",
    "category": "Filters",
    "retailPrice": 249,
    "wholesalePrice": 194,
    "description": "Replacement filtration cartridge designed for consistent clean-water performance.",
    "features": "Replacement cartridge; Consistent clean-water performance",
    "stock": 34,
    "image": "aquapure-post-carbon-filter.png"
  },
  {
    "id": "aquapure-spun-filter-5-micron",
    "name": "AquaPure Spun Filter 5 Micron",
    "category": "Filters",
    "retailPrice": 149,
    "wholesalePrice": 116,
    "description": "Replacement filtration cartridge designed for consistent clean-water performance.",
    "features": "Replacement cartridge; Consistent clean-water performance",
    "stock": 41,
    "image": "aquapure-spun-filter-5-micron.png"
  },
  {
    "id": "aquapure-iron-removal-filter",
    "name": "AquaPure Iron Removal Filter",
    "category": "Filters",
    "retailPrice": 799,
    "wholesalePrice": 623,
    "description": "Replacement filtration cartridge designed for consistent clean-water performance.",
    "features": "Replacement cartridge; Consistent clean-water performance",
    "stock": 48,
    "image": "aquapure-iron-removal-filter.png"
  },
  {
    "id": "aquapure-filter-housing-set",
    "name": "AquaPure Filter Housing Set",
    "category": "Spares",
    "retailPrice": 899,
    "wholesalePrice": 701,
    "description": "Quality replacement part made for straightforward purifier servicing and installation.",
    "features": "Replacement part for purifier servicing",
    "stock": 20,
    "image": "aquapure-filter-housing-set.png"
  },
  {
    "id": "aquapure-ro-faucet-chrome",
    "name": "AquaPure RO Faucet Chrome",
    "category": "Spares",
    "retailPrice": 249,
    "wholesalePrice": 194,
    "description": "Quality replacement part made for straightforward purifier servicing and installation.",
    "features": "Replacement part for purifier servicing",
    "stock": 27,
    "image": "aquapure-ro-faucet-chrome.png"
  },
  {
    "id": "aquapure-4l-storage-tank",
    "name": "AquaPure 4L Storage Tank",
    "category": "Spares",
    "retailPrice": 549,
    "wholesalePrice": 428,
    "description": "Quality replacement part made for straightforward purifier servicing and installation.",
    "features": "4L capacity; Replacement part for purifier servicing",
    "stock": 34,
    "image": "aquapure-4l-storage-tank.png"
  },
  {
    "id": "aquapure-8l-storage-tank",
    "name": "AquaPure 8L Storage Tank",
    "category": "Spares",
    "retailPrice": 899,
    "wholesalePrice": 701,
    "description": "Quality replacement part made for straightforward purifier servicing and installation.",
    "features": "8L capacity; Replacement part for purifier servicing",
    "stock": 41,
    "image": "aquapure-8l-storage-tank.png"
  },
  {
    "id": "aquapure-auto-shut-off-valve",
    "name": "AquaPure Auto Shut Off Valve",
    "category": "Spares",
    "retailPrice": 199,
    "wholesalePrice": 155,
    "description": "Quality replacement part made for straightforward purifier servicing and installation.",
    "features": "Replacement part for purifier servicing",
    "stock": 48,
    "image": "aquapure-auto-shut-off-valve.png"
  },
  {
    "id": "aquapure-solenoid-valve",
    "name": "AquaPure Solenoid Valve",
    "category": "Spares",
    "retailPrice": 449,
    "wholesalePrice": 350,
    "description": "Quality replacement part made for straightforward purifier servicing and installation.",
    "features": "Replacement part for purifier servicing",
    "stock": 9,
    "image": "aquapure-solenoid-valve.png"
  },
  {
    "id": "aquapure-flow-restrictor",
    "name": "AquaPure Flow Restrictor",
    "category": "Spares",
    "retailPrice": 129,
    "wholesalePrice": 101,
    "description": "Quality replacement part made for straightforward purifier servicing and installation.",
    "features": "Replacement part for purifier servicing",
    "stock": 16,
    "image": "aquapure-flow-restrictor.png"
  },
  {
    "id": "aquapure-pressure-switch",
    "name": "AquaPure Pressure Switch",
    "category": "Spares",
    "retailPrice": 349,
    "wholesalePrice": 272,
    "description": "Quality replacement part made for straightforward purifier servicing and installation.",
    "features": "Replacement part for purifier servicing",
    "stock": 23,
    "image": "aquapure-pressure-switch.png"
  },
  {
    "id": "aquapure-tubing-kit",
    "name": "AquaPure Tubing Kit",
    "category": "Spares",
    "retailPrice": 299,
    "wholesalePrice": 233,
    "description": "Quality replacement part made for straightforward purifier servicing and installation.",
    "features": "Replacement part for purifier servicing",
    "stock": 30,
    "image": "aquapure-tubing-kit.png"
  },
  {
    "id": "aquapure-leak-stop-kit",
    "name": "AquaPure Leak Stop Kit",
    "category": "Spares",
    "retailPrice": 179,
    "wholesalePrice": 140,
    "description": "Quality replacement part made for straightforward purifier servicing and installation.",
    "features": "Replacement part for purifier servicing",
    "stock": 37,
    "image": "aquapure-leak-stop-kit.png"
  },
  {
    "id": "aquapure-tds-meter",
    "name": "AquaPure TDS Meter",
    "category": "Spares",
    "retailPrice": 399,
    "wholesalePrice": 311,
    "description": "Quality replacement part made for straightforward purifier servicing and installation.",
    "features": "Replacement part for purifier servicing",
    "stock": 44,
    "image": "aquapure-tds-meter.png"
  },
  {
    "id": "aquapure-installation-kit",
    "name": "AquaPure Installation Kit",
    "category": "Spares",
    "retailPrice": 599,
    "wholesalePrice": 467,
    "description": "Quality replacement part made for straightforward purifier servicing and installation.",
    "features": "Replacement part for purifier servicing",
    "stock": 51,
    "image": "aquapure-installation-kit.png"
  }
];
