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
  { id: "p-oil-coconut", name: "Кокосова олія для масажу, 200 мл", category: "oil", description: "Фракціонована, не залишає липкої плівки й легко змивається.", price: 340, stock: 30, usedInSessions: true, usedFor: "Масаж стоп і догляд за шкірою", giftable: true },
  { id: "p-oil-eucalyptus", name: "Олія з евкаліптом, 100 мл", category: "oil", description: "Легка олія зі свіжим ароматом евкаліпта для бадьорого масажу.", price: 380, stock: 24, usedInSessions: true, usedFor: "Масаж шийно-комірцевої зони й спини", giftable: false },
  { id: "p-oil-orange", name: "Олія з апельсином і бергамотом, 100 мл", category: "oil", description: "Теплий цитрусовий аромат, який піднімає настрій і додає енергії.", price: 370, stock: 26, usedInSessions: true, usedFor: "Релакс з ароматерапією", giftable: true },
  { id: "p-oil-jojoba", name: "Олія жожоба, 100 мл", category: "oil", description: "Швидко вбирається, підходить для обличчя, шкіри голови й чутливої шкіри.", price: 450, stock: 20, usedInSessions: true, usedFor: "Масаж обличчя й масаж голови", giftable: false },
  { id: "p-candle-lavender", name: "Свічка з лавандою в склі, 200 г", category: "candle", description: "Соєвий віск і ефірна олія лаванди: заспокійливий вечірній аромат.", price: 410, stock: 28, usedInSessions: true, usedFor: "Релакс з ароматерапією", giftable: true },
  { id: "p-candle-pillar", name: "Свічка-стовп «Пісок», 300 г", category: "candle", description: "Рівне горіння до 60 годин, ніжний аромат ванілі й сандалу.", price: 450, stock: 18, usedInSessions: true, usedFor: "Атмосфера в залі очікування", giftable: false },
  { id: "p-candle-tea", name: "Чайні свічки, набір 12 шт.", category: "candle", description: "М’яке світло для вечора вдома чи ванни. Горять до 4 годин кожна.", price: 180, stock: 60, usedInSessions: true, usedFor: "Масаж гарячим камінням: м’яке світло в кабінеті", giftable: true },
  { id: "p-candle-gift", name: "Подарунковий набір: свічки й мило", category: "candle", description: "Кошик із двома свічками, милом ручної роботи та кремом для рук.", price: 780, stock: 12, usedInSessions: false, usedFor: "", giftable: true },
  { id: "p-diffuser", name: "Аромадифузор із тростинками, 100 мл", category: "care", description: "Тримає аромат до 8 тижнів. Нотки трав і сухоцвітів.", price: 520, stock: 16, usedInSessions: true, usedFor: "Аромат у кабінетах і залі очікування", giftable: false },
  { id: "p-jade-roller", name: "Нефритовий ролик для обличчя", category: "self_massage", description: "Охолоджує шкіру й допомагає зняти ранкову набряклість. Тримайте у холодильнику.", price: 380, stock: 22, usedInSessions: true, usedFor: "Масаж обличчя", giftable: true },
  { id: "p-wood-roller", name: "Дерев’яний ролик для масажу тіла", category: "self_massage", description: "Липа без лаку, рифлена поверхня. Для стегон, ікр і спини.", price: 480, stock: 15, usedInSessions: true, usedFor: "Антицелюлітний масаж", giftable: false },
  { id: "p-towels", name: "Набір махрових рушників, 3 шт.", category: "clothing", description: "Бавовна 500 г/м²: м’які й швидко вбирають вологу.", price: 650, stock: 25, usedInSessions: false, usedFor: "", giftable: true },
];
