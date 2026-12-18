import "dotenv/config";
import { readFile } from "node:fs/promises";
import { products } from "../constants/products";

// Uploads assets/products/<id>.png to Cloudinary (unsigned preset) as aquapure/products/<id>.
const cloud = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
const preset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
if (!cloud || !preset) throw new Error("Set EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME and EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET in .env.");

async function run() {
  for (const product of products) {
    const form = new FormData();
    form.append("file", new Blob([await readFile(`assets/products/${product.id}.png`)]), `${product.id}.png`);
    form.append("upload_preset", preset!);
    form.append("folder", "aquapure/products");
    form.append("public_id", product.id);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: form });
    console.log(res.ok ? "uploaded" : `FAILED ${res.status}`, product.id);
  }
}
run().catch((e) => { console.error(e); process.exitCode = 1; });
