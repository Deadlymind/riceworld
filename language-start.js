// Small blocking script before the first stylesheet. Do not change the design cookie.
(() => {
  const page = document.documentElement;
  const known = new Set('en fr ar tr es de it pt nl pl ru uk hi bn id vi ja ko zh ur'.split(' '));
  const query = new URLSearchParams(location.search).get('lang');
  window.pageLanguage = page.lang;
  let saved;
  try { saved = localStorage.getItem('loadout.language'); } catch {}
  const preferred = (navigator.languages || [navigator.language]).map(tag => tag.toLowerCase().split('-')[0]);
  const lang = query === 'zz' ? 'en' : [query, saved, ...preferred, 'en'].find(code => known.has(code));
  const set = code => {
    page.lang = code;
    page.dir = code === 'ar' || code === 'ur' ? 'rtl' : 'ltr';
  };
  const show = () => { delete page.dataset.arriving; };
  if (page.lang !== lang) page.dataset.arriving = '';
  set(lang);
  if (lang === 'en') {
    show();
    return;
  }
  const controller = new AbortController();
  let pending = true, finish;
  const fallback = new Promise(resolve => { finish=resolve; });
  const timeout = setTimeout(() => {
    if (pending) {
      finish(null);
      controller.abort();
      set('en');
    }
    show();
  }, 800);
  const url = '/locales/' + lang + '.json';
  const request = fetch(url,{credentials:'omit',signal:controller.signal})
    .then(response => {
      if (!response.ok) throw Error('Language ' + response.status);
      return response.json();
    })
    .then(data => {
      if (!data.words || data.lang !== lang || controller.signal.aborted) throw Error('Language mismatch');
      pending = false;
      set(lang);
      return data;
    })
    .catch(() => { pending=false; clearTimeout(timeout); set('en'); show(); return null; });
  window.loadoutWords = Promise.race([request,fallback]);
  window.loadoutShow = () => {
    clearTimeout(timeout);
    show();
  };
})();
