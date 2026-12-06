import Product from './models/Product.js';

const SEED = [
  { name: 'Obsidian 240 GSM Oversized Tee', fit: 'Oversized', gsm: 240, fabric: '100% Combed French Terry Cotton', price: 999, mrp: 1499, rating: 4.9, stock: 48, badge: 'Bestseller', img: '/images/tee-black.png' },
  { name: 'Olive Sage Supima Crew Tee', fit: 'Regular', gsm: 190, fabric: '100% Supima Cotton', price: 1199, mrp: 1699, rating: 4.8, stock: 32, badge: 'Supima', img: '/images/tee-olive.png' },
  { name: 'Ecru Bone Boxy Streetwear Tee', fit: 'Boxy', gsm: 220, fabric: '100% Organic Ring-Spun Cotton', price: 899, mrp: 1299, rating: 4.7, stock: 25, badge: 'New Drop', img: '/images/tee-ecru.png' },
  { name: 'Terracotta Waffle-Knit Crew Tee', fit: 'Waffle', gsm: 260, fabric: '100% Combed Waffle Knit', price: 1299, mrp: 1899, rating: 4.9, stock: 14, badge: 'Limited', img: '/images/tee-rust.png' },
  { name: 'Charcoal Acid-Wash Drop Tee', fit: 'Oversized', gsm: 240, fabric: '100% Enzyme-Washed Cotton', price: 1099, mrp: 1599, rating: 4.8, stock: 19, badge: 'Trending', img: '/images/tee-black.png' },
  { name: 'Sandstone Everyday Essential Tee', fit: 'Regular', gsm: 180, fabric: '100% Combed Indian Cotton', price: 799, mrp: 1099, rating: 4.6, stock: 60, badge: 'Value', img: '/images/tee-ecru.png' },
];

export async function seedIfEmpty() {
  if ((await Product.countDocuments()) === 0) {
    await Product.insertMany(SEED);
    console.log(`Seeded ${SEED.length} products`);
  }
}
