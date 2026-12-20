// constant
// Stock photo per product id (public/photos/products). Products without an entry fall back to the category icon tile.
export const productPhotos: Record<string, string> = {
  "p-oil-almond": "oil-almond",
  "p-oil-lavender": "oil-lavender",
  "p-oil-arnica": "oil-arnica",
  "p-oil-coconut": "oil-coconut",
  "p-oil-eucalyptus": "oil-eucalyptus",
  "p-oil-orange": "oil-orange",
  "p-oil-jojoba": "oil-jojoba",
  "p-candle-soy": "candle-soy",
  "p-candle-massage": "candle-massage",
  "p-candle-lavender": "candle-lavender",
  "p-candle-pillar": "candle-pillar",
  "p-candle-tea": "candle-tea",
  "p-candle-gift": "candle-gift",
  "p-diffuser": "diffuser",
  "p-roller": "roller",
  "p-ball": "ball",
  "p-gua-sha": "gua-sha",
  "p-jade-roller": "jade-roller",
  "p-wood-roller": "wood-roller",
  "p-robe": "robe",
  "p-socks": "socks",
  "p-towels": "towels",
  "p-balm": "balm",
};

export function productPhoto(productId: string) {
  const file = productPhotos[productId];
  return file ? `/photos/products/${file}.jpg` : null;
}
