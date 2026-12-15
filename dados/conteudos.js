// Conteúdos: mostra só o que tem link de verdade. Itens sem link específico (YouTube, Spotify
// ou Instagram genéricos, /loja, /atendimento) não aparecem como botão: ficam fora até serem publicados.
(function () {
  var TIPOS = {
    podcast: { rotulo: 'Podcast', icone: 'podcasts', cor: 'from-[#7B2CBF] to-[#001c38]', acao: 'Ouvir' },
    video: { rotulo: 'Vídeo', icone: 'smart_display', cor: 'from-[#D41076] to-[#7B2CBF]', acao: 'Assistir' },
    artigo: { rotulo: 'Artigo', icone: 'article', cor: 'from-[#047AE4] to-[#001c38]', acao: 'Ler' },
    ebook: { rotulo: 'E-book', icone: 'menu_book', cor: 'from-[#0B3258] to-[#047AE4]', acao: 'Baixar' },
    planilha: { rotulo: 'Planilha', icone: 'table_chart', cor: 'from-[#1B8A5A] to-[#0B3258]', acao: 'Baixar' },
  };
  var GENERICOS = ['/', '/conteudos', '/loja', '/atendimento'];
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  function destinoReal(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (u.charAt(0) === '/') return GENERICOS.indexOf(u.split('?')[0].replace(/\/+$/, '') || '/') === -1 ? u : '';
    try {
      var x = new URL(u);
      if (x.protocol !== 'https:') return '';
      var partes = x.pathname.split('/').filter(Boolean);
      var h = x.hostname.replace(/^www\./, '');
      if (!partes.length) return '';
      if (h === 'instagram.com' && partes.length < 2) return '';
      return x.href;
    } catch (e) { return ''; }
  }
  function destinoDe(c) {
    var d = destinoReal(c.externalUrl);
    var resumo = String(c.summary || '');
    if (!d) {
      var m = resumo.match(/https:\/\/[^\s]+/);
      if (m) { d = destinoReal(m[0]); if (d) resumo = resumo.replace(m[0], '').trim(); }
    }
    return { href: d, resumo: resumo };
  }

  function cartao(c, t, d) {
    var a = el('article', 'flex flex-col bg-surface-container-lowest rounded-xl overflow-hidden shadow-[0_2px_10px_rgba(11,50,88,0.05)] hover:shadow-[0_12px_28px_-6px_rgba(11,50,88,0.12)] transition-all duration-300 group');
    a.setAttribute('data-cat', c.channel);
    var topo = el('div', 'relative h-36 w-full overflow-hidden bg-gradient-to-br ' + t.cor);
    topo.appendChild(el('span', 'material-symbols-outlined absolute right-5 top-1/2 -translate-y-1/2 text-on-primary/25 text-[72px]', t.icone));
    var etq = el('div', 'absolute top-3 left-3 right-3 flex items-center justify-between gap-2');
    etq.appendChild(el('span', 'px-2.5 py-1 rounded-full text-label-caps font-label-caps uppercase tracking-wider shadow-sm text-on-primary bg-primary-container', t.rotulo));
    topo.appendChild(etq); a.appendChild(topo);
    var corpo = el('div', 'p-space-lg flex-1 flex flex-col justify-between');
    var txt = el('div', 'space-y-3');
    txt.appendChild(el('h2', 'text-on-secondary-fixed font-headline-md text-headline-md', c.title));
    if (d.resumo) txt.appendChild(el('p', 'text-on-surface-variant font-body-sm text-body-sm', d.resumo));
    if (c.badgeMeta) txt.appendChild(el('p', 'text-on-surface-variant font-body-sm text-body-sm', c.badgeMeta));
    corpo.appendChild(txt);
    var rod = el('div', 'mt-6 bg-surface-container-low -mx-space-lg -mb-space-lg p-space-lg flex items-center justify-between gap-3');
    rod.appendChild(el('span', 'text-label-caps font-label-caps text-on-surface-variant uppercase', t.rotulo));
    var b = el('a', 'px-5 py-2.5 bg-primary hover:bg-primary-container text-on-primary rounded-lg font-label-lg text-label-lg transition-all inline-flex items-center gap-1.5', c.ctaLabel && c.ctaLabel !== 'Acessar' ? c.ctaLabel : t.acao);
    b.href = d.href;
    if (/^https?:/.test(d.href)) { b.target = '_blank'; b.rel = 'noopener noreferrer'; }
    rod.appendChild(b); corpo.appendChild(rod); a.appendChild(corpo);
    return a;
  }

  var grade = document.querySelector('section.mt-2.mb-12 > div.grid');
  if (!grade) return;
  fetch('/api/public/site').then(function (r) { return r.json(); }).then(function (site) {
    var itens = (site.contents || []).filter(function (c) { return c.published !== false && TIPOS[c.channel]; });
    var cartoes = [];
    itens.forEach(function (c) { var d = destinoDe(c); if (d.href) cartoes.push(cartao(c, TIPOS[c.channel], d)); });
    grade.textContent = '';
    cartoes.forEach(function (x) { grade.appendChild(x); });
    var vz = document.getElementById('vazio');
    if (vz && !cartoes.length) {
      var h = vz.querySelector('h3'); if (h) h.textContent = 'Nenhum conteúdo publicado ainda';
      var p = vz.querySelector('p'); if (p) p.textContent = 'Os próximos episódios, vídeos, artigos e materiais aparecem aqui assim que forem publicados.';
    }
    if (window.ncFiltrarConteudos) window.ncFiltrarConteudos();
  }).catch(function () {});
})();
