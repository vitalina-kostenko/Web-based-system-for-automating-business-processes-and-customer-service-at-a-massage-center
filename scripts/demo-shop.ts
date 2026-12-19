// Демо-партнер і товари. Вигадана компанія: реального бренду без угоди ми не показуємо як партнера.
export const demoPartner = {
  id: "partner-demo-herbal",
  name: "Лісова аптека (демо-партнер)",
  description: "Вигаданий постачальник для демонстрації: натуральні масла, свічки та приладдя. Замініть на реального партнера після підписання угоди.",
  website: "",
  isOfficial: true,
  demo: true,
};

type Cat = "oil" | "candle" | "clothing" | "self_massage" | "care";
export const demoProducts: {
  id: string; name: string; category: Cat; description: string; price: number; stock: number;
  usedInSessions: boolean; usedFor: string; giftable: boolean;
}[] = [
  { id: "p-oil-almond", name: "Мигдалева олія для масажу, 250 мл", category: "oil", description: "Холодний віджим, без ароматизаторів. Підходить для чутливої шкіри.", price: 420, stock: 40, usedInSessions: true, usedFor: "Класичний і лімфодренажний масаж", giftable: true },
  { id: "p-oil-lavender", name: "Олія з лавандою, 100 мл", category: "oil", description: "Базова олія з ефірною олією лаванди для розслаблення.", price: 360, stock: 30, usedInSessions: true, usedFor: "Антистрес-масаж", giftable: true },
  { id: "p-oil-arnica", name: "Розігріваюча олія з арнікою, 150 мл", category: "oil", description: "Для м’язів після навантажень. Не наносити на подряпини.", price: 480, stock: 25, usedInSessions: true, usedFor: "Спортивний і відновлювальний масаж", giftable: false },
  { id: "p-candle-soy", name: "Соєва свічка «Тиша», 180 г", category: "candle", description: "Соєвий віск, бавовняний гніт, аромат кедра й ванілі.", price: 390, stock: 35, usedInSessions: true, usedFor: "Атмосфера в кабінетах", giftable: true },
  { id: "p-candle-massage", name: "Масажна свічка з маслом ши", category: "candle", description: "Тане при низькій температурі, перетворюючись на теплу олію для тіла.", price: 520, stock: 20, usedInSessions: false, usedFor: "", giftable: false },
  { id: "p-roller", name: "Масажний ролик для спини", category: "self_massage", description: "Щільність середня, довжина 33 см. Для щоденної розминки.", price: 650, stock: 18, usedInSessions: false, usedFor: "", giftable: true },
  { id: "p-ball", name: "М’ячик для самомасажу стоп і шиї", category: "self_massage", description: "Гума з рельєфом. Допоможе між сеансами.", price: 190, stock: 60, usedInSessions: false, usedFor: "", giftable: true },
  { id: "p-gua-sha", name: "Скребок гуаша з нефриту", category: "self_massage", description: "Для обличчя й шиї. Використовуйте з олією.", price: 340, stock: 22, usedInSessions: true, usedFor: "Масаж обличчя й шиї", giftable: false },
  { id: "p-robe", name: "Бавовняний халат «Спа»", category: "clothing", description: "100% бавовна, розміри S–XL, зручний після процедур.", price: 1450, stock: 12, usedInSessions: false, usedFor: "", giftable: false },
  { id: "p-socks", name: "Теплі шкарпетки після масажу", category: "clothing", description: "Вовна з бавовною: тримають тепло після сеансу.", price: 220, stock: 50, usedInSessions: false, usedFor: "", giftable: true },
  { id: "p-balm", name: "Бальзам для м’язів і суглобів, 75 мл", category: "care", description: "Охолоджуючий гель з ментолом. Для місцевого застосування.", price: 310, stock: 28, usedInSessions: true, usedFor: "Завершення спортивного масажу", giftable: false },
];
