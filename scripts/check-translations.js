/* Checks that ar and es have every key en has (plural forms compared by base key). */
const path = require('path');
const ts = require('typescript');
const fs = require('fs');

function load(lang) {
  const file = path.join(__dirname, '..', 'src', 'i18n', 'locales', `${lang}.ts`);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const m = { exports: {} };
  new Function('module', 'exports', js)(m, m.exports);
  return m.exports.default;
}

function keys(obj, prefix = '') {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k.replace(/_(zero|one|two|few|many|other)$/, '')}`],
  );
}

const PLURALS = { en: ['one', 'other'], es: ['one', 'other'], ar: ['zero', 'one', 'two', 'few', 'many', 'other'] };
const en = load('en');
const base = new Set(keys(en));
let failed = false;
for (const lang of ['ar', 'es']) {
  const obj = load(lang);
  const have = new Set(keys(obj));
  for (const k of base) if (!have.has(k)) { console.error(`${lang}: missing ${k}`); failed = true; }
  for (const k of have) if (!base.has(k)) { console.error(`${lang}: extra ${k}`); failed = true; }
  // every plural key must have all forms for that language
  const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => typeof v === 'object' ? flat(v, `${p}${k}.`) : [`${p}${k}`]);
  const all = new Set(flat(obj));
  const pluralBases = new Set(flat(en).filter(k => /_(one|other)$/.test(k)).map(k => k.replace(/_(one|other)$/, '')));
  for (const b of pluralBases) for (const f of PLURALS[lang]) if (!all.has(`${b}_${f}`)) { console.error(`${lang}: missing plural ${b}_${f}`); failed = true; }
  // placeholders must match
  const get = (o, k) => k.split('.').reduce((a, p) => a?.[p], o);
  for (const k of flat(obj)) {
    const enKey = all.has(k) && get(en, k) !== undefined ? k : k.replace(/_(zero|two|few|many)$/, '_other');
    const want = (get(en, enKey) ?? '').match(/{{\w+}}/g) ?? [];
    const got = get(obj, k).match(/{{\w+}}/g) ?? [];
    for (const ph of want) if (!got.includes(ph) && ph !== '{{count}}') { console.error(`${lang}: ${k} lacks ${ph}`); failed = true; }
  }
}
console.log(failed ? 'Translation check FAILED' : `Translations OK (${base.size} keys)`);
process.exit(failed ? 1 : 0);
