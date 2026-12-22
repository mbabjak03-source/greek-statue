import test from 'node:test';
import assert from 'node:assert/strict';
import { FOODS, parseMeal, combine, mealName } from '../foods.js';
import { ean } from '../barcode.js';
const one = (t, own) => { const [i] = parseMeal(t, own); return [i.n, i.g]; };

test('every food has complete numbers', () => { for (const f of FOODS) assert.ok([f.kcal, f.p, f.c, f.f, f.one].every(Number.isFinite), f.name); });
test('amounts and units', () => {
  assert.deepEqual(one('2 slices of rye bread'), ['Rye bread', 100]);
  assert.deepEqual(one('0,5 l beer'), ['Beer', 500]);
  assert.deepEqual(one('2x 150g skyr'), ['Skyr', 300]);
  assert.deepEqual(one('1/2 pizza'), ['Pizza', 175]);
  assert.deepEqual(one('half an avocado'), ['Avocado', 70]);
  assert.deepEqual(one('zwei Eier'), ['Egg', 110]);
  assert.deepEqual(one('3 potatoes'), ['Potato', 390]);
});
test('a meal splits into foods', () => assert.deepEqual(parseMeal('200g chicken with rice and 1 tbsp olive oil').map(i => i.n), ['Chicken breast', 'Cooked rice', 'Olive oil']));
test('unknown food is flagged, not guessed', () => { const [i] = parseMeal('dragonfruit'); assert.equal(i.unknown, true); assert.equal(i.kcal, 0); });
test('own entries win over the built-in list', () => assert.equal(parseMeal('banana', [{ n: 'Banana', g: 100, kcal: 200, p: 1, c: 1, f: 1 }])[0].kcal, 200));
test('barcode check digit', () => { assert.ok(ean('4006381333931')); assert.ok(!ean('4006381333932')); });

test('a typed meal becomes one entry, typos and filler included', () => {
  for (const t of ['Noodles with pesto avraage protion', 'Noodles with an average portion of pesto']) {
    const parts = parseMeal(t), all = combine(parts, mealName(t));
    assert.deepEqual(parts.map(i => i.n), ['Cooked pasta', 'Pesto']);
    assert.equal(all.length, 1);
    assert.equal(all[0].n, 'Noodles with pesto');
    assert.equal(all[0].kcal, parts[0].kcal + parts[1].kcal);
    assert.equal(all[0].g, 270);
  }
});
test('spelling is corrected only when close', () => { assert.deepEqual(one('chiken 200g'), ['Chicken breast', 200]); assert.equal(parseMeal('dragonfruit')[0].unknown, true); assert.equal(one('protein shake')[0], 'Protein powder'); });
test('sizes scale the portion', () => assert.equal(one('small banana')[1], 84));
test('a corrected meal is reused when typed again', () => assert.equal(parseMeal('noodles with pesto', [{ n: 'Noodles with pesto', g: 300, kcal: 700, p: 1, c: 1, f: 1 }])[0].kcal, 700));
