// constant
export interface IProductInfo { composition: string; origin: string; usage: string; caution?: string }

export const PRODUCT_INFO: Record<string, IProductInfo> = {
  "p-oil-almond": {
    "composition": "100% cold-pressed sweet almond oil.",
    "origin": "Imported from the EU, supplied by “Forest Pharmacy”",
    "usage": "Warm 1–2 pumps between your palms and spread over the skin in light strokes.",
    "caution": "For external use only. Patch-test on a small area first and avoid eyes and mucous membranes."
  },
  "p-oil-lavender": {
    "composition": "Almond oil with lavender essential oil (1.5%).",
    "origin": "Ukraine, made by our partner “Forest Pharmacy”",
    "usage": "Good for an evening massage of shoulders, neck and feet. A few drops can go into a warm bath.",
    "caution": "For external use only. Patch-test on a small area first and avoid eyes and mucous membranes."
  },
  "p-oil-arnica": {
    "composition": "Sunflower and olive oils, arnica extract, rosemary oil.",
    "origin": "Ukraine, made by our partner “Forest Pharmacy”",
    "usage": "Rub into tense muscles before or after exercise for 2–3 min.",
    "caution": "Do not apply to scratches or irritated skin. Avoid if allergic to the daisy family."
  },
  "p-oil-coconut": {
    "composition": "100% fractionated coconut oil.",
    "origin": "Handmade, imported from Asia, supplied by “Forest Pharmacy”",
    "usage": "Suits body and foot massage; blot any excess with a towel afterwards.",
    "caution": "For external use only. Patch-test on a small area first and avoid eyes and mucous membranes."
  },
  "p-oil-eucalyptus": {
    "composition": "Grapeseed oil with eucalyptus essential oil (1%).",
    "origin": "Imported from the EU, supplied by “Forest Pharmacy”",
    "usage": "Use for an invigorating neck, shoulder and back massage in the morning or before an active day.",
    "caution": "Do not apply to the faces of children under 6. If you have asthma, consult a doctor first."
  },
  "p-oil-orange": {
    "composition": "Grapeseed oil with sweet orange and bergamot essential oils.",
    "origin": "Imported from the EU, supplied by “Forest Pharmacy”",
    "usage": "For aromatherapy massage and evening relaxation.",
    "caution": "Bergamot can make skin sun-sensitive: avoid direct sun for 12 hours after use."
  },
  "p-oil-jojoba": {
    "composition": "100% cold-pressed jojoba oil (a liquid wax).",
    "origin": "Imported from the EU, supplied by “Forest Pharmacy”",
    "usage": "2–3 drops for the face or scalp; ideal under a gua sha or roller.",
    "caution": "For external use only. Patch-test on a small area first and avoid eyes and mucous membranes."
  },
  "p-candle-soy": {
    "composition": "Soy wax, cotton wick, cedar and vanilla fragrance blend.",
    "origin": "Ukraine, made by our partner “Forest Pharmacy”",
    "usage": "Burn for 2–3 hours the first time so the wax melts evenly. Trim the wick to 5 mm.",
    "caution": "Never leave a burning candle unattended; keep it away from children, pets and flammable items."
  },
  "p-candle-massage": {
    "composition": "Soy wax, shea butter, cocoa butter, essential oils.",
    "origin": "Imported from the EU, supplied by “Forest Pharmacy”",
    "usage": "Burn for 15 min, extinguish and pour the warm wax onto the skin, then massage it in. About 40 °C.",
    "caution": "Check the wax temperature on your wrist first. Do not use on the face."
  },
  "p-candle-lavender": {
    "composition": "Soy wax, cotton wick, lavender essential oil.",
    "origin": "Ukraine, made by our partner “Forest Pharmacy”",
    "usage": "Light it 30 minutes before bed while you read or do a self-massage.",
    "caution": "Never leave a burning candle unattended; keep it away from children, pets and flammable items."
  },
  "p-candle-pillar": {
    "composition": "Soy and palm wax, cotton wick, vanilla and sandalwood fragrance.",
    "origin": "Imported from the EU, supplied by “Forest Pharmacy”",
    "usage": "Place on a flat, heat-resistant surface; burns for up to 60 hours.",
    "caution": "Never leave a burning candle unattended; keep it away from children, pets and flammable items."
  },
  "p-candle-tea": {
    "composition": "Paraffin wax, aluminium cup, cotton wick.",
    "origin": "Imported from the EU, supplied by “Forest Pharmacy”",
    "usage": "Use in a holder or on a dish; 12 candles per set.",
    "caution": "Never leave a burning candle unattended; keep it away from children, pets and flammable items."
  },
  "p-candle-gift": {
    "composition": "Two soy candles, handmade soap (plant oils), shea hand cream and a woven basket.",
    "origin": "Handmade, imported from Asia, supplied by “Forest Pharmacy”",
    "usage": "A ready-made gift: ask for a card when you pick it up at the centre.",
    "caution": "Never leave a burning candle unattended; keep it away from children, pets and flammable items."
  },
  "p-diffuser": {
    "composition": "Plant-based fragrance base, essential oils, rattan reeds.",
    "origin": "Imported from the EU, supplied by “Forest Pharmacy”",
    "usage": "Place the reeds in the bottle and flip them daily to boost the scent.",
    "caution": "Keep away from open flames. Not for ingestion."
  },
  "p-roller": {
    "composition": "Medium-density EVA foam, 33 cm long.",
    "origin": "Imported from the EU, supplied by “Forest Pharmacy”",
    "usage": "Roll the back, thighs and calves for 1–2 min per area, never to sharp pain.",
    "caution": "Do not roll over joints or the lower back. See a doctor first if injured."
  },
  "p-ball": {
    "composition": "Natural rubber with a textured surface, 7 cm diameter.",
    "origin": "Imported from the EU, supplied by “Forest Pharmacy”",
    "usage": "Press the ball against a wall or floor and gently roll your neck, shoulder blades or feet over it."
  },
  "p-gua-sha": {
    "composition": "Natural jade, hand-polished.",
    "origin": "Handmade, imported from Asia, supplied by “Forest Pharmacy”",
    "usage": "Use with oil: stroke from the centre of the face towards the temples at about 15°.",
    "caution": "Do not massage inflamed pimples or scratches. Wipe after each use."
  },
  "p-jade-roller": {
    "composition": "Natural jade, metal frame, wooden handle.",
    "origin": "Handmade, imported from Asia, supplied by “Forest Pharmacy”",
    "usage": "Chill in the fridge and roll from the centre of the face towards the temples for 2–3 min each morning."
  },
  "p-wood-roller": {
    "composition": "Untreated linden wood, ridged surface, 30 cm long.",
    "origin": "Ukraine, made by our partner “Forest Pharmacy”",
    "usage": "Roll over thighs, calves and sides with oil, moving towards the heart.",
    "caution": "Do not use over varicose veins or bruises."
  },
  "p-robe": {
    "composition": "100% cotton terry, 380 gsm.",
    "origin": "Imported from the EU, supplied by “Forest Pharmacy”",
    "usage": "Machine wash at 40 °C. Sizes S–XL: check your size before ordering."
  },
  "p-socks": {
    "composition": "65% wool, 30% cotton, 5% elastane.",
    "origin": "Ukraine, made by our partner “Forest Pharmacy”",
    "usage": "Put them on right after your massage to keep your feet warm. Wash at 30 °C."
  },
  "p-towels": {
    "composition": "100% cotton terry, 500 gsm.",
    "origin": "Imported from the EU, supplied by “Forest Pharmacy”",
    "usage": "A set of three: hand, face and bath towels. Wash at 60 °C."
  },
  "p-balm": {
    "composition": "Water, menthol, clover extract, arnica, aloe gel.",
    "origin": "Ukraine, made by our partner “Forest Pharmacy”",
    "usage": "Apply a thin layer to tired muscles and joints and rub in for 1–2 min; up to twice a day.",
    "caution": "Keep away from mucous membranes, wounds and the face. Wash hands afterwards."
  }
};
