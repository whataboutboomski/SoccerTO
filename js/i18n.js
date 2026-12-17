/* LANGUAGES. English is the source text and the default.
   DP.T('English text', { n: 3 }) looks the text up in js/lang/<id>.js and fills {n}. */
(function (root) {
  const DP = root.DP = root.DP || {}, KEY = 'soccerto-lang';
  DP.LANG = {};
  DP.LANGS = [['en', 'English'], ['it', 'Italiano'], ['es', 'Español'], ['tr', 'Türkçe'], ['pt', 'Português'], ['de', 'Deutsch'], ['fr', 'Français']];
  DP.lang = 'en';
  const ok = id => DP.LANGS.some(l => l[0] === id);
  try { const s = root.localStorage && root.localStorage.getItem(KEY); if (ok(s)) DP.lang = s; } catch (e) { /* storage may be blocked */ }
  DP.setLang = id => { if (!ok(id)) return; DP.lang = id; try { root.localStorage.setItem(KEY, id); } catch (e) { /* storage may be blocked */ } };
  DP.T = (s, p) => {
    const d = DP.LANG[DP.lang]; let r = d && d[s] !== undefined ? d[s] : s.replace(/#$/, ''); // a trailing # marks a second meaning of the same word
    if (p) r = r.replace(/\{(\w)\}/g, (m, k) => p[k] === undefined ? m : p[k]);
    return r;
  };
  // One decimal, with the separator the language uses
  DP.n1 = v => { const s = v.toFixed(1); return DP.lang === 'en' ? s : s.replace('.', ','); };
})(typeof window !== 'undefined' ? window : globalThis);
