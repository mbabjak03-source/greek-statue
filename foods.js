// Built-in foods so typing "2 eggs, 200 g rice" works with no internet and no Claude.
// name | other words | kcal, protein, carbs, fat per 100 g or ml | grams for one, then grams for named units
// Values are rounded figures for typical versions. Correct an entry once and the app reuses your numbers.
export const FOODS = `
Egg|ei,eier,boiled egg,fried egg|143 12.6 0.7 9.5|55
Egg white|eiweiss|52 11 0.7 0.2|33
Rye bread|roggenbrot,vollkornbrot,bread,brot|225 7 43 1.7|50 slice=50
White bread|toast,toast bread,weissbrot|265 9 49 3.2|28 slice=28
Bread roll|roll,broetchen,brötchen,bun,semmel|275 9 54 2|60
Croissant||406 8 46 21|60
Bagel||265 10 52 1.6|100
Pretzel|brezel,breze|280 9 55 3|85
Tortilla wrap|wrap,tortilla|310 8 50 8|62
Oats|porridge oats,haferflocken,oatmeal,porridge|372 13.5 59 7|50 cup=90 tbsp=10
Muesli|müsli|365 10 60 8|60 cup=100
Granola||450 9 62 18|60 cup=110
Cornflakes|cereal|375 7.5 84 0.9|40 cup=30
Cooked rice|rice,reis|130 2.7 28 0.3|180 cup=160
Dry rice|raw rice,uncooked rice|355 7 78 0.8|75 cup=185
Cooked pasta|pasta,spaghetti,noodles,nudeln,penne|155 5.8 30 0.9|220 cup=140
Dry pasta|raw pasta,uncooked pasta|357 12.5 72 1.5|100
Gnocchi||160 4 34 0.5|200
Couscous||112 3.8 23 0.2|160 cup=157
Quinoa||120 4.4 21 1.9|160 cup=185
Potato|potatoes,kartoffel,kartoffeln|80 2 17 0.1|130
Sweet potato|süsskartoffel|88 1.6 20 0.1|150
Fries|french fries,chips,pommes|300 3.5 39 15|150
Chicken breast|chicken,hähnchen,hühnchen,hähnchenbrust|160 31 0 3.6|150
Chicken thigh|chicken leg|205 25 0 11|120
Turkey breast|turkey,pute|140 29 0 1.8|150
Beef mince|ground beef,minced beef,hackfleisch,mince|235 26 0 14|125
Steak|beef,rindfleisch|215 28 0 11|200
Pork|pork chop,schwein|230 27 0 13|150
Schnitzel||245 19 13 13|180
Sausage|bratwurst,wurst|295 13 2 26|110
Currywurst||240 10 9 18|220
Ham|schinken|110 19 1 3.5|15 slice=15
Salami||390 21 1.5 33|6 slice=6
Bacon||470 33 1.2 37|10 slice=10
Salmon|lachs|205 22 0 13|140
Tuna|thunfisch|116 26 0 0.8|120 can=120
Prawns|shrimp,garnelen|95 21 0.5 1|100
White fish|fish,cod,fisch|100 22 0 1|150
Tofu||130 14 2 8|100
Halloumi||320 22 2 25|80
Lentils|linsen|115 9 20 0.4|150 cup=198
Chickpeas|kichererbsen|145 7.5 20 2.6|130 cup=164
Beans|kidney beans,black beans,bohnen|115 7.5 18 0.5|130 cup=175
Hummus||260 7.5 13 19|40 tbsp=15
Falafel||310 12 30 16|20
Milk|milch|50 3.4 4.8 1.5|200 glass=200 cup=240
Whole milk|vollmilch|65 3.4 4.8 3.6|200 glass=200 cup=240
Oat milk|hafermilch,hafer milk|46 0.8 7 1.5|200 glass=200 cup=240
Yoghurt|yogurt,joghurt|62 3.6 4.7 3.3|150 cup=240 tbsp=20
Greek yoghurt|greek yogurt,griechischer joghurt|115 6 4 9|150 cup=240 tbsp=20
Skyr||63 11 4 0.2|200 cup=240 tbsp=20
Low-fat quark|quark,magerquark|67 12 4 0.2|250 tbsp=25
Cottage cheese|hüttenkäse|98 12 3 4.2|200
Cheese|gouda,käse,cheddar,emmental|365 25 0.5 29|25 slice=25
Mozzarella||255 18 1.5 19|125
Feta||265 15 1 22|50
Parmesan||400 36 0.5 28|10 tbsp=5
Cream cheese|frischkäse|240 6 4 22|20 tbsp=15
Butter||740 0.7 0.6 82|10 tbsp=14 tsp=5
Olive oil|oil,öl,olivenöl|885 0 0 100|10 tbsp=13 tsp=4.5
Mayonnaise|mayo|690 1 2.5 75|15 tbsp=14
Ketchup||105 1.2 24 0.1|15 tbsp=17
Peanut butter|erdnussbutter|600 25 16 49|20 tbsp=16 tsp=6
Jam|marmelade|250 0.4 60 0.1|20 tbsp=20 tsp=7
Honey|honig|315 0.3 80 0|15 tbsp=21 tsp=7
Nutella|chocolate spread|539 6.3 57.5 30.9|15 tbsp=19
Sugar|zucker|400 0 100 0|4 tbsp=12 tsp=4
Banana|banane|90 1.1 20 0.3|120
Apple|apfel,äpfel|53 0.3 12 0.2|170
Orange||47 0.9 9.5 0.1|150
Pear|birne|57 0.4 13 0.1|170
Grapes|trauben|69 0.7 17 0.2|120
Berries|blueberries,strawberries,raspberries,beeren,erdbeeren|45 0.8 9 0.4|120 cup=140
Mango||62 0.8 14 0.4|200
Avocado||160 2 2 15|140
Tomato|tomate,tomaten,tomatoes|18 0.9 2.7 0.2|100
Cucumber|gurke|13 0.7 1.9 0.1|150
Bell pepper|pepper,paprika|28 1 5 0.3|150
Carrot|karotte,karotten,möhre|36 0.8 7 0.2|70
Broccoli|brokkoli|34 3 3.5 0.5|150
Spinach|spinat|23 2.9 1.4 0.4|100
Mixed salad|salad,salat|20 1.3 2.5 0.3|100
Mixed vegetables|vegetables,veggies,gemüse|40 2 6 0.4|150
Mushrooms|champignons,pilze|25 3 1 0.4|100
Onion|zwiebel|37 1.2 7 0.1|80
Sweetcorn|corn,mais|90 3.2 16 1.3|100
Almonds|mandeln|600 21 6 52|25
Walnuts|walnüsse|685 15 7 65|25
Cashews||575 18 27 45|25
Peanuts|erdnüsse|595 26 12 49|25
Mixed nuts|nuts,nüsse|610 19 12 53|25
Dark chocolate||560 8 42 40|20 piece=10
Milk chocolate|chocolate,schokolade|540 7 57 31|20 bar=100 piece=5
Chocolate bar|snickers,mars,twix|485 7 60 23|50
Biscuit|cookie,cookies,biscuits,keks,kekse|480 6 65 21|12
Cake|kuchen|370 5 48 17|100 slice=100
Donut|doughnut,berliner,krapfen|400 6 48 20|65
Ice cream|eis|210 3.5 24 11|65 scoop=65
Crisps|potato chips|535 6 51 33|30 bag=150
Popcorn||450 9 58 18|40
Protein powder|whey,protein shake,shake|390 78 7 6|30 scoop=30
Protein bar|proteinriegel|360 33 32 11|55
Pizza|margherita|250 10.5 31 9|350 slice=100
Döner|doner,doner kebab,döner kebab,kebab|215 12 20 10|380
Dürüm|durum|220 12 20 11|400
Burger|hamburger,cheeseburger|255 13 24 12|220
Lasagne|lasagna|145 8 12 7|350
Bolognese|bolognese sauce|115 8 5 7|150
Sushi||145 5 27 2|30
Curry||130 9 7 7.5|350
Soup|suppe|50 2.5 6 1.8|350 bowl=350
Pancake|pancakes,pfannkuchen|225 6.5 28 9.5|60
Coffee|black coffee,kaffee,espresso,americano|2 0.1 0 0|200 cup=200
Flat white||48 2.6 3.9 2.5|180
Cappuccino||42 2.3 3.4 2.2|180
Latte|latte macchiato,milchkaffee|46 2.6 3.8 2.4|300
Tea|tee|1 0 0.2 0|250 cup=250
Cola|coke,fanta,sprite,soft drink|42 0 10.6 0|330 can=330 glass=250
Diet cola|coke zero,cola zero,diet coke|0.3 0 0 0|330 can=330 glass=250
Orange juice|juice,saft,orangensaft|44 0.7 9.5 0.2|250 glass=250
Apple spritzer|apfelschorle|26 0.1 6.3 0|330 glass=300
Beer|bier,pils|42 0.5 3.2 0|500 can=500 bottle=500 pint=568 glass=330
Alcohol-free beer|alkoholfreies bier|25 0.4 5.3 0|500 can=500 bottle=500
Wine|wein,red wine,white wine|80 0.1 2 0|150 glass=150 bottle=750
Spirits|vodka,whisky,whiskey,gin,rum|230 0 0 0|40 shot=40
Energy drink|red bull,monster|46 0 11 0|250 can=250
`.trim().split('\n').map(l => {
  const [name, alt, nums, unit] = l.split('|');
  const [kcal, p, c, f] = nums.split(' ').map(Number);
  const [one, ...u] = unit.split(' ');
  return { name, words: [name, ...alt.split(',').filter(Boolean)].map(norm), kcal, p, c, f, one: +one, units: Object.fromEntries(u.map(x => { const [k, v] = x.split('='); return [k, +v]; })) };
});

export function norm(s) {
  return String(s).toLowerCase().normalize('NFC').replace(/ß/g, 'ss').replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).filter(Boolean)
    .map(w => /(ss|us)$/.test(w) || w.length < 4 ? w : w.replace(/([^aeiou])ies$/, '$1y').replace(/(tomato|potato)es$/, '$1').replace(/s$/, '')).join(' ');
}

const COUNT = { a: 1, an: 1, one: 1, ein: 1, eine: 1, einen: 1, two: 2, zwei: 2, three: 3, drei: 3, four: 4, vier: 4, five: 5, half: .5, halbe: .5, halber: .5 };
const UNIT = { slice: 'slice', scheibe: 'slice', scheiben: 'slice', cup: 'cup', tasse: 'cup', glass: 'glass', glas: 'glass', tbsp: 'tbsp', tablespoon: 'tbsp', el: 'tbsp', tsp: 'tsp', teaspoon: 'tsp', tl: 'tsp', scoop: 'scoop', kugel: 'scoop', can: 'can', dose: 'can', bottle: 'bottle', flasche: 'bottle', bowl: 'bowl', pint: 'pint', shot: 'shot', bar: 'bar', piece: 'piece', stück: 'piece', bag: 'bag' };
const GENERIC = { cup: 240, glass: 250, tbsp: 15, tsp: 5, bowl: 350, scoop: 30 };
const r1 = n => Math.round(n * 10) / 10;

// own: the person's earlier entries ({n, g, kcal, p, c, f}), which win over the built-in table.
export function parseMeal(text, own = []) {
  const mine = own.filter(o => o.g > 0).map(o => ({ name: o.n, words: [norm(o.n)], kcal: o.kcal / o.g * 100, p: o.p / o.g * 100, c: o.c / o.g * 100, f: o.f / o.g * 100, one: o.g, units: {}, own: true }));
  const parts = text.replace(/½/g, ' 0.5 ').replace(/(\d),(\d)/g, '$1.$2').split(/[,;+\n&]|\s(?:and|with|und|mit|plus)\s/i).map(s => s.trim()).filter(Boolean);
  return parts.map(part => {
    let s = part.toLowerCase(), grams = null, count = null, unit = null;
    s = s.replace(/(\d+(?:\.\d+)?)\s*(kg|g|gr|gram|grams|gramm|ml|cl|l)\b/, (_, n, u) => { grams = n * ({ kg: 1000, l: 1000, cl: 10 }[u] || 1); return ' '; });
    s = s.replace(/(\d+)\s*\/\s*(\d+)/, (_, a, b) => { count = b > 0 ? a / b : 1; return ' '; });
    s = s.replace(/(\d+(?:\.\d+)?)\s*x?\b/, (_, n) => { if (count == null) { count = +n; return ' '; } return _; });
    let w = norm(s).split(' ').filter(x => x !== 'of' && x !== 'the' && x !== 'some');
    while (w.length && COUNT[w[0]] != null) count = (count ?? 1) * COUNT[w.shift()];
    const ui = w.findIndex(x => UNIT[x]);
    if (ui >= 0 && w.length > 1) { unit = UNIT[w[ui]]; w.splice(ui, 1); }
    const q = ' ' + w.join(' ') + ' ';
    let best = null, len = 0;
    for (const f of [...mine, ...FOODS]) for (const k of f.words) if (k && q.includes(' ' + k + ' ') && k.length > len) { best = f; len = k.length; }
    if (!best) return { n: part, q: '', g: grams || 0, kcal: 0, p: 0, c: 0, f: 0, src: 'manual', unknown: true };
    const per = unit ? best.units[unit] ?? GENERIC[unit] ?? best.one : best.one;
    const g = grams != null ? grams * (count ?? 1) : (count ?? 1) * per;
    return { n: best.name, q: grams == null ? part : '', g: r1(g), kcal: Math.round(best.kcal * g / 100), p: r1(best.p * g / 100), c: r1(best.c * g / 100), f: r1(best.f * g / 100), src: 'estimate' };
  });
}
