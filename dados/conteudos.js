// Conteúdos: mostra só o que tem link de verdade (o servidor já avisa com hasLink).
// Se o conteúdo pede cadastro, o botão abre o formulário e o link só chega depois do envio.
(function () {
  var TIPOS = {
    podcast: { rotulo: 'Podcast', icone: 'podcasts', cor: 'from-[#7B2CBF] to-[#001c38]', acao: 'Ouvir' },
    video: { rotulo: 'Vídeo', icone: 'smart_display', cor: 'from-[#D41076] to-[#7B2CBF]', acao: 'Assistir' },
    artigo: { rotulo: 'Artigo', icone: 'article', cor: 'from-[#047AE4] to-[#001c38]', acao: 'Ler' },
    ebook: { rotulo: 'E-book', icone: 'menu_book', cor: 'from-[#0B3258] to-[#047AE4]', acao: 'Baixar' },
    planilha: { rotulo: 'Planilha', icone: 'table_chart', cor: 'from-[#1B8A5A] to-[#0B3258]', acao: 'Baixar' },
  };
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  function cartao(c, t) {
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
    if (c.summary) txt.appendChild(el('p', 'text-on-surface-variant font-body-sm text-body-sm', c.summary));
    if (c.badgeMeta) txt.appendChild(el('p', 'text-on-surface-variant font-body-sm text-body-sm', c.badgeMeta));
    corpo.appendChild(txt);
    var rod = el('div', 'mt-6 bg-surface-container-low -mx-space-lg -mb-space-lg p-space-lg flex items-center justify-between gap-3');
    rod.appendChild(el('span', 'text-label-caps font-label-caps text-on-surface-variant uppercase', t.rotulo));
    var rot = c.ctaLabel && c.ctaLabel !== 'Acessar' ? c.ctaLabel : t.acao;
    var cls = 'px-5 py-2.5 bg-primary hover:bg-primary-container text-on-primary rounded-lg font-label-lg text-label-lg transition-all inline-flex items-center gap-1.5';
    var b;
    if (c.gated) {
      b = el('button', cls, rot); b.type = 'button';
      b.addEventListener('click', function () { abrirCadastro(c, rot); });
    } else {
      b = el('a', cls, rot); b.href = c.externalUrl;
      if (/^https?:/.test(c.externalUrl)) { b.target = '_blank'; b.rel = 'noopener noreferrer'; }
    }
    rod.appendChild(b); corpo.appendChild(rod); a.appendChild(corpo);
    return a;
  }


  function abrirCadastro(c, rotulo) {
    if (document.getElementById('ncGate')) return;
    var fundo = el('div', 'fixed inset-0 z-[9995] bg-[#0B3258]/60 backdrop-blur-sm flex items-center justify-center p-3');
    fundo.id = 'ncGate';
    var caixa = el('div', 'bg-surface-container-lowest rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-5 md:p-7 relative');
    caixa.setAttribute('role', 'dialog'); caixa.setAttribute('aria-modal', 'true'); caixa.setAttribute('aria-label', 'Cadastro para liberar o conteúdo');
    var tecla = function (e) { if (e.key === 'Escape') fechar(); };
    function fechar() { fundo.remove(); document.removeEventListener('keydown', tecla); }
    document.addEventListener('keydown', tecla);
    fundo.addEventListener('click', function (e) { if (e.target === fundo) fechar(); });
    var x = el('button', 'absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center');
    x.type = 'button'; x.setAttribute('aria-label', 'Fechar'); x.appendChild(el('span', 'material-symbols-outlined', 'close')); x.onclick = fechar;
    caixa.appendChild(x);
    caixa.appendChild(el('h2', 'text-on-secondary-fixed font-headline-md text-headline-md pr-10', c.title));
    caixa.appendChild(el('p', 'text-on-surface-variant font-body-sm text-body-sm mt-1 mb-4', 'Deixe seus dados para liberar o conteúdo.'));
    var f = el('form', 'grid grid-cols-1 gap-3'); f.noValidate = true;
    function campo(nome, rot, tipo, auto, dica) {
      var l = el('label', 'block'); l.appendChild(el('span', 'text-label-md font-label-md uppercase text-on-surface-variant block mb-1', rot));
      var i = el('input', 'w-full px-4 py-3 bg-surface-container-low rounded-lg text-on-surface outline-none focus:ring-2 focus:ring-primary-container');
      i.name = nome; i.type = tipo; i.required = true; if (auto) i.autocomplete = auto; if (dica) i.placeholder = dica;
      l.appendChild(i); f.appendChild(l);
    }
    campo('nome', 'Seu nome', 'text', 'name');
    campo('email', 'E-mail', 'email', 'email');
    campo('telefone', 'Telefone com DDD', 'tel', 'tel');
    campo('instagram', 'Seu Instagram', 'text', 'off', '@seuperfil');
    var isca = el('input'); isca.name = 'website'; isca.tabIndex = -1; isca.autocomplete = 'off'; isca.setAttribute('aria-hidden', 'true'); isca.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0'; f.appendChild(isca);
    function marca(nome, obrigatorio, conteudo) {
      var l = el('label', 'flex items-start gap-2 text-body-sm text-on-surface-variant');
      var cb = el('input', 'mt-1'); cb.type = 'checkbox'; cb.name = nome; cb.required = obrigatorio; l.appendChild(cb);
      var sp = el('span'); conteudo(sp); l.appendChild(sp); f.appendChild(l);
    }
    marca('privacidade', true, function (sp) {
      sp.appendChild(document.createTextNode('Li e aceito a '));
      var a = el('a', 'underline text-primary', 'Política de Privacidade'); a.href = '/privacidade'; a.target = '_blank'; a.rel = 'noopener'; sp.appendChild(a);
      sp.appendChild(document.createTextNode('.'));
    });
    marca('novidades', false, function (sp) { sp.textContent = 'Quero receber novidades da Natação Criativa por e-mail e WhatsApp (opcional).'; });
    var msg = el('p', 'text-body-sm text-error'); msg.setAttribute('role', 'alert'); f.appendChild(msg);
    var env = el('button', 'px-5 py-3 bg-primary hover:bg-primary-container text-on-primary rounded-lg font-label-lg text-label-lg', 'Liberar: ' + rotulo); env.type = 'submit'; f.appendChild(env);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); msg.textContent = '';
      var el_ = f.elements;
      if (!el_.privacidade.checked) { msg.textContent = 'É preciso aceitar a Política de Privacidade.'; return; }
      env.disabled = true;
      // abre a aba já no clique, para o navegador não bloquear; depois leva ao link
      var aba = window.open('', '_blank');
      fetch('/api/public/conteudos/' + encodeURIComponent(c.id) + '/acesso', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: el_.nome.value, email: el_.email.value, telefone: el_.telefone.value, instagram: el_.instagram.value, aceitoPrivacidade: true, consentComunicacao: el_.novidades.checked, website: isca.value, origem: location.pathname }),
      }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error); return j; }); })
        .then(function (j) {
          if (window.ncLembrarEmail) window.ncLembrarEmail(el_.email.value);
          f.textContent = '';
          f.appendChild(el('p', 'font-semibold text-on-secondary-fixed', 'Pronto! Conteúdo liberado.'));
          if (j.url) {
            if (aba) { aba.opener = null; aba.location.href = j.url; }
            var a = el('a', 'px-5 py-3 bg-primary hover:bg-primary-container text-on-primary rounded-lg font-label-lg text-label-lg inline-flex justify-center', 'Abrir ' + rotulo.toLowerCase());
            a.href = j.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; f.appendChild(a);
          }
        })
        .catch(function (err) { if (aba) aba.close(); msg.textContent = err.message || 'Não foi possível enviar. Tente de novo.'; env.disabled = false; });
    });
    caixa.appendChild(f); fundo.appendChild(caixa); document.body.appendChild(fundo);
    var primeiro = f.querySelector('input'); if (primeiro) primeiro.focus();
  }

  var grade = document.querySelector('section.mt-2.mb-12 > div.grid');
  if (!grade) return;
  fetch('/api/public/site').then(function (r) { return r.json(); }).then(function (site) {
    var itens = (site.contents || []).filter(function (c) { return c.published !== false && TIPOS[c.channel]; });
    var cartoes = [];
    itens.forEach(function (c) { if (c.hasLink) cartoes.push(cartao(c, TIPOS[c.channel])); });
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
