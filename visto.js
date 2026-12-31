// Cuenta las visitas de la web. No pone cookies, no guarda nada en tu aparato y no manda nada que diga quién eres: solo suma.
// El administrador tiene una marca en su aparato (la pone /admin/) para que sus propias visitas no cuenten.
{
  const q = new URLSearchParams(location.search), ag = navigator.userAgent, casa = location.host, html = document.documentElement;
  const pag = location.pathname.split('/')[1].replace(/^index\.html$/, '') || 'inicio';
  let ref = ''; try { ref = new URL(document.referrer).host; } catch (e) {}
  // de dónde viene: lo que diga el enlace, la web anterior o la aplicación que lo abre por dentro
  const de = /^(ig|yt|tt)$/.test(q.get('de')) ? q.get('de') : /instagram/i.test(ref) || /Instagram/.test(ag) ? 'ig' : /tiktok/i.test(ref) || /TikTok|musical_ly|Bytedance/i.test(ag) ? 'tt' : /youtu/i.test(ref) ? 'yt' : /(^|\.)(google|bing|duckduckgo|ecosia|yahoo|qwant)\./i.test(ref) ? 'bu' : ref && ref !== casa ? 'ot' : 'di';
  let yo = false; try { yo = !!localStorage.getItem('zona14-yo'); } catch (e) {}
  const manda = d => { if (!yo) try { navigator.sendBeacon('/api/visto', new URLSearchParams(d)); } catch (e) {} };
  if (yo) { if (window.ZONA14?.CFG?.cuenta) ZONA14.CFG.cuenta = ''; const b = document.getElementById('baja'); if (b) b.href += '&yo=1'; }

  manda({ p: pag, de, l: ref === casa ? 0 : 1 });
  // si llegaste desde una red y vas a la guía gratis, el enlace lo recuerda
  if (/^(ig|yt|tt)$/.test(de)) document.addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (a && a.host === casa && a.pathname.startsWith('/gratis') && !a.search) a.search = '?de=' + de; }, true);
  // en las guías: cuando se juega la gratis y cuando se toca una de las cerradas
  const una = {}, toca = (a, p = pag) => { if (!una[a + p]) { una[a + p] = 1; manda({ a, p }); } };
  if (window.ZONA14) new MutationObserver(() => { const p = html.dataset.p; if (p === 'decide') toca('juega'); else if (p === 'pronto' || p === 'clave') toca('pide'); }).observe(html, { attributes: true, attributeFilter: ['data-p'] });
  document.addEventListener('submit', e => { const g = e.target.elements?.g?.value; if (g && !e.target.elements.p) toca('compra', g); }, true);
  const cine = document.getElementById('cine'); if (cine) new MutationObserver(() => { if (cine.open) toca('video'); }).observe(cine, { attributes: true, attributeFilter: ['open'] });
}
