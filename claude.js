// Optional: Claude reads meals and photos, using the person's own API key kept in this browser.
const KEY = 'fwl:claude-key', MODEL = 'fwl:claude-model', DEFAULT = 'claude-opus-5-6';
const get = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
export const getKey = () => get(KEY);
export const getModel = () => get(MODEL) || DEFAULT;
export function setKey(key, model) { try { key ? localStorage.setItem(KEY, key) : localStorage.removeItem(KEY); localStorage.setItem(MODEL, model || DEFAULT); } catch { /* storage blocked */ } }

const RULES = `You fill in a food log for one person. Work out calories and macros for exactly what was eaten.
- One item per separate food. Figures are for the amount eaten, not per 100 g. Include cooking oil, sauces and milk where likely.
- grams is the weight eaten, or millilitres for drinks. Name foods in the language the person used.
- For one packaged product also fill product, with values per 100 g or ml. Its item covers one typical serving unless told otherwise. Otherwise product is null.
- source is "label" if you read the numbers off a nutrition label in the photo, else "estimate".
- note: one short plain sentence with your main assumption about portions, or what you need. No advice, no judgement.
- If you can't tell what the food is, return no items and say in note what photo or detail would help.`;
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const N = { type: 'number' }, T = { type: 'string' };
const SCHEMA = obj({
  items: { type: 'array', items: obj({ name: T, amount: T, grams: N, kcal: N, protein: N, carbs: N, fat: N }) },
  product: { anyOf: [obj({ name: T, kcal100: N, protein100: N, carbs100: N, fat100: N, serving_g: N }), { type: 'null' }] },
  source: { type: 'string', enum: ['label', 'estimate'] },
  note: T,
});

async function jpeg(file) { // shrink so a phone photo costs little to send
  const b = await createImageBitmap(file), k = Math.min(1, 1400 / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}

export async function estimate({ text, image, before, signal }) {
  const { default: Anthropic } = await import('./vendor/anthropic.js');
  const client = new Anthropic({ apiKey: getKey(), dangerouslyAllowBrowser: true, maxRetries: 1 });
  const content = [];
  if (image) {
    let data; try { data = await jpeg(image); } catch { throw Error("That photo couldn't be read. Try a new one."); }
    content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } });
  }
  let q = image ? 'The photo shows a meal, a packaged product or a nutrition label.' : '';
  if (text) q += '\nWhat was eaten: ' + JSON.stringify(text.slice(0, 1500));
  if (before) q += '\nYour earlier answer was ' + JSON.stringify(before) + '. Correct it using what was eaten above.';
  content.push({ type: 'text', text: q.trim() });
  let r;
  try {
    r = await client.messages.create({ model: getModel(), max_tokens: 8000, system: RULES, messages: [{ role: 'user', content }], output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } } }, { signal });
  } catch (e) {
    if (e instanceof Anthropic.APIUserAbortError) throw new DOMException('stopped', 'AbortError');
    if (e instanceof Anthropic.AuthenticationError) throw Error('Claude did not accept the API key. Check it under Settings.');
    if (e instanceof Anthropic.RateLimitError) throw Error('Claude is at its limit for now. Try again in a minute.');
    if (e instanceof Anthropic.APIConnectionError) throw Error('Claude could not be reached. Check your connection.');
    if (e instanceof Anthropic.APIError) throw Error('Claude returned an error: ' + String(e.error?.error?.message || e.status).slice(0, 160));
    throw e;
  }
  if (r.stop_reason === 'refusal') throw Error("Claude couldn't answer that one. Try other words.");
  if (r.stop_reason !== 'end_turn') throw Error('The answer was cut off. Try again.');
  try { return JSON.parse(r.content.filter(b => b.type === 'text').map(b => b.text).join('')); } catch { throw Error('The answer came back garbled. Try again.'); }
}
