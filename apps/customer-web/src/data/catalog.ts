/**
 * Mock catalog — Phase 4 replaces this with product-service API calls.
 * Shape mirrors the future Product DTO so the swap is drop-in.
 */
export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  price: number; // INR paise-free display units
  compareAtPrice?: number;
  rating: number;
  reviewCount: number;
  image?: string; // gradient seed -> rendered as CSS gradient + emoji for now
  hue: number;
  badge?: "NEW" | "BESTSELLER" | "SALE";
  inStock: boolean;
  description: string;
  specs: { label: string; value: string }[];
}

export interface Category {
  name: string;
  slug: string;
  hue: number;
  emoji: string;
  count: number;
}

export const categories: Category[] = [
  { name: "Electronics", slug: "electronics", hue: 230, emoji: "💻", count: 1284 },
  { name: "Fashion", slug: "fashion", hue: 340, emoji: "👗", count: 3421 },
  { name: "Home & Living", slug: "home-living", hue: 160, emoji: "🏠", count: 986 },
  { name: "Beauty", slug: "beauty", hue: 280, emoji: "💄", count: 754 },
  { name: "Sports", slug: "sports", hue: 20, emoji: "🏀", count: 512 },
  { name: "Grocery", slug: "grocery", hue: 90, emoji: "🛒", count: 2103 },
];

export const products: Product[] = [
  {
    id: "p1", slug: "aurora-x1-wireless-headphones", name: "Aurora X1 Wireless Headphones", brand: "SoundCore",
    category: "Electronics", price: 12999, compareAtPrice: 18999, rating: 4.6, reviewCount: 2314,
    hue: 250, badge: "BESTSELLER", inStock: true,
    description: "Flagship ANC headphones with 60h battery, spatial audio and plush memory-foam cups.",
    specs: [{ label: "Battery", value: "60 hours" }, { label: "Driver", value: "40mm" }, { label: "Bluetooth", value: "5.3" }],
  },
  {
    id: "p2", slug: "nova-mech-keyboard-75", name: "Nova Mech Keyboard 75%", brand: "KeyForge",
    category: "Electronics", price: 8499, rating: 4.4, reviewCount: 876,
    hue: 200, badge: "NEW", inStock: true,
    description: "Hot-swappable mechanical keyboard, gasket mount, PBT keycaps, tri-mode connectivity.",
    specs: [{ label: "Switches", value: "Hot-swap" }, { label: "Battery", value: "4000mAh" }, { label: "Layout", value: "75%" }],
  },
  {
    id: "p3", slug: "lumen-smart-watch-s2", name: "Lumen Smart Watch S2", brand: "Lumen",
    category: "Electronics", price: 15999, compareAtPrice: 19999, rating: 4.3, reviewCount: 1543,
    hue: 180, badge: "SALE", inStock: true,
    description: "AMOLED display, dual-band GPS, SpO2 + ECG, 14-day battery, 5ATM water resistance.",
    specs: [{ label: "Display", value: "1.43\" AMOLED" }, { label: "Battery", value: "14 days" }, { label: "Water", value: "5ATM" }],
  },
  {
    id: "p4", slug: "echo-dot-mini-speaker", name: "Echo Dot Mini Speaker", brand: "Sonique",
    category: "Electronics", price: 4499, rating: 4.5, reviewCount: 5210,
    hue: 280, inStock: true,
    description: "Pocket-size smart speaker with voice assistant, 360° sound and multi-room pairing.",
    specs: [{ label: "Output", value: "10W" }, { label: "Connectivity", value: "Wi-Fi 6" }, { label: "Assistant", value: "Built-in" }],
  },
  {
    id: "p5", slug: "atlas-4k-action-cam", name: "Atlas 4K Action Cam", brand: "Atlas",
    category: "Electronics", price: 21999, compareAtPrice: 27999, rating: 4.7, reviewCount: 642,
    hue: 10, badge: "SALE", inStock: false,
    description: "Hypersmooth 4K60, 10m waterproof, horizon lock and dual touchscreens.",
    specs: [{ label: "Video", value: "4K60" }, { label: "Waterproof", value: "10m" }, { label: "Battery", value: "150 min" }],
  },
  {
    id: "p6", slug: "midnight-denim-jacket", name: "Midnight Denim Jacket", brand: "ThreadLine",
    category: "Fashion", price: 3499, compareAtPrice: 4999, rating: 4.2, reviewCount: 318,
    hue: 220, badge: "SALE", inStock: true,
    description: "Classic trucker fit in rigid Japanese denim with antique brass hardware.",
    specs: [{ label: "Material", value: "100% cotton" }, { label: "Fit", value: "Regular" }, { label: "Care", value: "Machine wash" }],
  },
  {
    id: "p7", slug: "cloud-knit-sneakers", name: "Cloud Knit Sneakers", brand: "Stride",
    category: "Fashion", price: 5999, rating: 4.8, reviewCount: 1904,
    hue: 300, badge: "BESTSELLER", inStock: true,
    description: "Featherlight knit runners with responsive foam — your everyday cloud.",
    specs: [{ label: "Upper", value: "Knit mesh" }, { label: "Sole", value: "EVA foam" }, { label: "Weight", value: "240g" }],
  },
  {
    id: "p8", slug: "ember-wool-coat", name: "Ember Wool Overcoat", brand: "ThreadLine",
    category: "Fashion", price: 8999, rating: 4.5, reviewCount: 167,
    hue: 15, badge: "NEW", inStock: true,
    description: "Double-faced Italian wool overcoat with notch lapels and horn buttons.",
    specs: [{ label: "Material", value: "80% wool" }, { label: "Lining", value: "Viscose" }, { label: "Length", value: "Mid-calf" }],
  },
  {
    id: "p9", slug: "drift-ergonomic-chair", name: "Drift Ergonomic Chair", brand: "ErgoLab",
    category: "Home & Living", price: 24999, compareAtPrice: 32999, rating: 4.6, reviewCount: 743,
    hue: 150, badge: "BESTSELLER", inStock: true,
    description: "Dynamic lumbar support, 4D armrests and breathable mesh — all-day comfort.",
    specs: [{ label: "Load", value: "150kg" }, { label: "Gas lift", value: "Class 4" }, { label: "Warranty", value: "5 years" }],
  },
  {
    id: "p10", slug: "halo-desk-lamp", name: "Halo Desk Lamp", brand: "Luma",
    category: "Home & Living", price: 3299, rating: 4.3, reviewCount: 928,
    hue: 45, inStock: true,
    description: "Flicker-free LED with auto-dimming, wireless charging base and app control.",
    specs: [{ label: "Brightness", value: "800 lm" }, { label: "CRI", value: "95+" }, { label: "Charging", value: "15W Qi" }],
  },
  {
    id: "p11", slug: "velvet-rose-perfume", name: "Velvet Rose Eau de Parfum", brand: "Maison",
    category: "Beauty", price: 5999, compareAtPrice: 7999, rating: 4.7, reviewCount: 2310,
    hue: 330, badge: "BESTSELLER", inStock: true,
    description: "Damask rose, peony and warm amber — an 8-hour signature scent.",
    specs: [{ label: "Size", value: "100ml" }, { label: "Longevity", value: "8h+" }, { label: "Notes", value: "Floral-amber" }],
  },
  {
    id: "p12", slug: "glow-vitamin-c-serum", name: "Glow Vitamin C Serum", brand: "DermaPure",
    category: "Beauty", price: 1499, rating: 4.4, reviewCount: 5432,
    hue: 120, badge: "NEW", inStock: true,
    description: "15% stabilized vitamin C with ferulic acid for bright, even-toned skin.",
    specs: [{ label: "Volume", value: "30ml" }, { label: "Strength", value: "15% VC" }, { label: "Skin type", value: "All" }],
  },
  {
    id: "p13", slug: "pro-stride-running-shoes", name: "Pro Stride Running Shoes", brand: "Velocity",
    category: "Sports", price: 7999, compareAtPrice: 9999, rating: 4.6, reviewCount: 1108,
    hue: 0, badge: "SALE", inStock: true,
    description: "Carbon-plated racing shoe with nitrogen-infused foam for PB chasers.",
    specs: [{ label: "Drop", value: "8mm" }, { label: "Weight", value: "210g" }, { label: "Plate", value: "Carbon" }],
  },
  {
    id: "p14", slug: "zen-yoga-mat-pro", name: "Zen Yoga Mat Pro", brand: "Zenith",
    category: "Sports", price: 2499, rating: 4.5, reviewCount: 876,
    hue: 260, inStock: true,
    description: "6mm non-slip natural rubber mat with alignment guides and carry strap.",
    specs: [{ label: "Thickness", value: "6mm" }, { label: "Material", value: "Natural rubber" }, { label: "Size", value: "183×61cm" }],
  },
  {
    id: "p15", slug: "cold-brew-coffee-beans-1kg", name: "Cold-Brew Coffee Beans 1kg", brand: "RoastLab",
    category: "Grocery", price: 899, rating: 4.8, reviewCount: 3210,
    hue: 35, badge: "BESTSELLER", inStock: true,
    description: "Single-origin medium-dark roast, coarse-ground for smooth cold brew concentrate.",
    specs: [{ label: "Weight", value: "1kg" }, { label: "Roast", value: "Medium-dark" }, { label: "Origin", value: "Chikmagalur" }],
  },
  {
    id: "p16", slug: "manuka-honey-500g", name: "Manuka Honey UMF15+ 500g", brand: "NZPure",
    category: "Grocery", price: 1899, rating: 4.9, reviewCount: 1543,
    hue: 50, inStock: true,
    description: "Certified UMF15+ monofloral manuka honey, raw and unpasteurized.",
    specs: [{ label: "UMF", value: "15+" }, { label: "Weight", value: "500g" }, { label: "Origin", value: "New Zealand" }],
  },
];

export const deals = products.filter((p) => p.compareAtPrice);
export const featured = products.filter((p) => p.badge === "BESTSELLER" || p.badge === "NEW").slice(0, 8);
export const flashDeals = deals.slice(0, 4);

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function getRelated(product: Product, n = 4): Product[] {
  return products.filter((p) => p.id !== product.id && p.category === product.category).slice(0, n);
}

export const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
