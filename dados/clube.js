// Página do Clube de Vantagens: cadastro grátis, plano pago (Asaas) e cupons.
(function () {
  var alvo = document.getElementById('clubeApp');
  if (!alvo) return;
  var est = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ic = function (n, c) { return '<span class="material-symbols-outlined ' + (c || 'text-[20px]') + '">' + n + '</span>'; };
  var reais = function (c) { return (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
  var data = function (d) { return d ? new Date(d).toLocaleDateString('pt-BR') : ''; };
  var BTN = 'inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-label-lg text-label-lg transition-colors disabled:opacity-60';
  var PRIM = BTN + ' bg-primary hover:bg-primary-container text-on-primary';
  var SEC = BTN + ' bg-surface-container-high hover:bg-surface-container-highest text-on-secondary-fixed';
  var AMARELO = BTN + ' bg-[#FAC61C] hover:brightness-95 text-on-secondary-fixed';
  var CAMPO = 'w-full h-11 px-3 rounded-lg bg-surface-container-low text-sm outline-none focus:ring-2 focus:ring-primary';
  var CARTAO = 'bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-6';

  async function chamar(url, corpo) {
    var r = await fetch(url, corpo === undefined ? { credentials: 'same-origin' } : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(j.error || 'Não foi possível concluir agora.');
    return j;
  }
  function aviso(sel, ok, msg) {
    var p = alvo.querySelector(sel);
    if (p) { p.textContent = msg; p.className = 'text-sm font-semibold ' + (ok ? 'text-emerald-700' : 'text-error'); }
  }

  function planos() {
    var b = est.beneficios, c = est.cupons;
    var lista = function (nivel) {
      var itens = b.filter(function (x) { return nivel === 'pago' || x.nivel === 'gratis'; }).map(function (x) { return x.nome; });
      var n = c.filter(function (x) { return nivel === 'pago' || x.nivel === 'gratis'; }).length;
      if (n) itens.unshift(n + (n === 1 ? ' cupom de parceiro' : ' cupons de parceiros'));
      return itens.length ? '<ul class="space-y-2 text-sm">' + itens.map(function (t) { return '<li class="flex gap-2">' + ic('check_circle', 'text-[18px] text-primary') + '<span>' + esc(t) + '</span></li>'; }).join('') + '</ul>' : '<p class="text-sm text-on-surface-variant">Novidades em breve.</p>';
    };
    var preco = est.precos.mensal ? reais(est.precos.mensal) + '<span class="text-sm font-semibold">/mês</span>' : est.precos.anual ? reais(est.precos.anual) + '<span class="text-sm font-semibold">/ano</span>' : '';
    return '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
      '<div class="' + CARTAO + ' space-y-4"><div><div class="text-label-caps font-label-caps uppercase text-primary">Plano Grátis</div><div class="font-headline-lg text-headline-lg text-on-secondary-fixed">R$ 0</div></div>' + lista('gratis') + '</div>' +
      '<div class="' + CARTAO + ' space-y-4 border-2 !border-[#FAC61C] relative"><span class="absolute -top-3 right-5 px-3 py-1 rounded-full bg-[#FAC61C] text-on-secondary-fixed text-[11px] font-extrabold uppercase">Mais vantagens</span><div><div class="text-label-caps font-label-caps uppercase text-primary">Plano Pago</div><div class="font-headline-lg text-headline-lg text-on-secondary-fixed">' + (preco || 'Em breve') + '</div>' + (est.precos.mensal && est.precos.anual ? '<div class="text-xs text-on-surface-variant">ou ' + reais(est.precos.anual) + ' por ano</div>' : '') + '</div>' + lista('pago') + '</div></div>';
  }

  function cupons() {
    if (!est.cupons.length) return '';
    return '<section class="space-y-4"><h2 class="font-headline-md text-headline-md text-on-secondary-fixed">Cupons dos parceiros</h2><div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">' + est.cupons.map(function (c) {
      var corpo;
      if (c.liberado) {
        corpo = (c.codigo ? '<div class="flex items-center gap-2"><code class="flex-1 px-3 py-2 rounded-lg bg-surface-container-low font-bold tracking-wider text-on-secondary-fixed truncate">' + esc(c.codigo) + '</code><button type="button" data-copiar="' + esc(c.codigo) + '" class="px-3 py-2 rounded-lg bg-primary text-on-primary text-sm font-bold">Copiar</button></div>' : '') +
          (c.link ? '<a href="' + esc(c.link) + '" target="_blank" rel="noopener" class="' + SEC + ' w-full !py-2">' + ic('open_in_new', 'text-[18px]') + 'Usar desconto</a>' : '');
      } else {
        corpo = '<div class="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-container-low text-sm font-semibold text-on-surface-variant">' + ic('lock', 'text-[18px]') + (c.nivel === 'pago' ? 'Exclusivo do plano pago' : 'Cadastre-se grátis para ver o código') + '</div>';
      }
      return '<article class="' + CARTAO + ' !p-5 flex flex-col gap-3"><div class="flex items-start gap-3">' + (c.imagem ? '<img alt="" src="' + esc(c.imagem) + '" class="w-14 h-14 rounded-xl object-contain bg-surface-container-low flex-shrink-0" loading="lazy"/>' : '<div class="w-14 h-14 rounded-xl bg-secondary-fixed flex items-center justify-center flex-shrink-0">' + ic('sell', 'text-[26px] text-on-secondary-fixed') + '</div>') + '<div class="min-w-0"><div class="text-xs font-bold text-outline">' + esc(c.parceiro) + (c.categoria ? ' · ' + esc(c.categoria) : '') + '</div><h3 class="font-headline-sm text-headline-sm text-on-secondary-fixed">' + esc(c.titulo) + '</h3>' + (c.desconto ? '<div class="font-extrabold text-primary">' + esc(c.desconto) + '</div>' : '') + '</div></div>' +
        (c.descricao ? '<p class="text-sm text-on-surface-variant">' + esc(c.descricao) + '</p>' : '') + '<div class="mt-auto space-y-2">' + corpo + (c.validade ? '<div class="text-[11px] text-outline">Válido até ' + esc(c.validade.split('-').reverse().join('/')) + '</div>' : '') + '</div>' +
        '<span class="self-start px-2 py-0.5 rounded-full text-[11px] font-bold ' + (c.nivel === 'pago' ? 'bg-[#FAC61C]/40 text-on-secondary-fixed' : 'bg-emerald-100 text-emerald-800') + '">' + (c.nivel === 'pago' ? 'Plano pago' : 'Plano grátis') + '</span></article>';
    }).join('') + '</div></section>';
  }

  function visitante() {
    return '<div class="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start"><div class="lg:col-span-3 space-y-6">' + planos() + '</div>' +
      '<div class="lg:col-span-2 space-y-4"><form id="clubeCadastro" class="' + CARTAO + ' space-y-3"><h2 class="font-headline-sm text-headline-sm text-on-secondary-fixed">Entrar grátis no Clube</h2>' +
      '<div><label class="block text-xs font-bold mb-1" for="cl-nome">Nome completo</label><input id="cl-nome" name="nome" required autocomplete="name" class="' + CAMPO + '"/></div>' +
      '<div><label class="block text-xs font-bold mb-1" for="cl-email">E-mail</label><input id="cl-email" name="email" type="email" required autocomplete="email" class="' + CAMPO + '"/></div>' +
      '<div class="grid grid-cols-2 gap-3"><div><label class="block text-xs font-bold mb-1" for="cl-cpf">CPF</label><input id="cl-cpf" name="cpf" required inputmode="numeric" maxlength="14" class="' + CAMPO + '"/></div><div><label class="block text-xs font-bold mb-1" for="cl-tel">WhatsApp</label><input id="cl-tel" name="telefone" type="tel" autocomplete="tel" class="' + CAMPO + '"/></div></div>' +
      '<div><label class="block text-xs font-bold mb-1" for="cl-nasc">Data de nascimento (opcional)</label><input id="cl-nasc" name="nascimento" type="date" class="' + CAMPO + '"/></div>' +
      '<label class="flex gap-2 text-xs text-on-surface-variant"><input type="checkbox" name="aceite" required class="mt-0.5"/><span>Autorizo o uso dos meus dados para o Clube, inclusive o cadastro no parceiro Clube Certo, que fornece os descontos. <a href="/privacidade" class="underline">Privacidade</a></span></label>' +
      '<button class="' + PRIM + ' w-full">' + ic('loyalty') + 'Quero entrar</button><p data-res="cadastro" role="status"></p></form>' +
      '<form id="clubeEntrar" class="' + CARTAO + ' space-y-3"><h2 class="font-headline-sm text-headline-sm text-on-secondary-fixed">Já tenho cadastro</h2><div><label class="block text-xs font-bold mb-1" for="cl-email2">E-mail</label><input id="cl-email2" name="email" type="email" required autocomplete="email" class="' + CAMPO + '"/></div><button class="' + SEC + ' w-full">' + ic('mail') + 'Receber link de acesso</button><p data-res="entrar" role="status"></p></form></div></div>' + cupons();
  }

  function membro() {
    var m = est.membro, pago = m.nivel === 'pago', a = m.assinatura;
    var acoes = '';
    if (!pago && a && a.pagarUrl) acoes += '<a href="' + esc(a.pagarUrl) + '" target="_blank" rel="noopener" class="' + AMARELO + '">' + ic('payments') + 'Concluir pagamento (' + esc(a.valor) + ')</a>';
    if (!pago && (est.precos.mensal || est.precos.anual)) {
      if (est.precos.mensal) acoes += '<button type="button" data-assinar="MONTHLY" class="' + (acoes ? SEC : AMARELO) + '">' + ic('workspace_premium') + 'Assinar por ' + reais(est.precos.mensal) + '/mês</button>';
      if (est.precos.anual) acoes += '<button type="button" data-assinar="YEARLY" class="' + SEC + '">' + ic('workspace_premium') + 'Assinar por ' + reais(est.precos.anual) + '/ano</button>';
    }
    if (m.app) acoes += '<button type="button" data-app class="' + PRIM + '">' + ic('smartphone') + 'Abrir app de descontos</button>';
    var situacao = pago ? (m.cortesia ? 'Plano pago (cortesia) até ' + data(m.pagoAte) : 'Plano pago' + (a && a.situacao === 'ACTIVE' ? ', renova automaticamente' : ' até ' + data(m.pagoAte))) : 'Plano grátis';
    return '<div class="' + CARTAO + ' flex flex-col md:flex-row md:items-center justify-between gap-4"><div><div class="text-sm text-on-surface-variant">Olá, ' + esc(m.nome.split(' ')[0]) + '!</div><div class="font-headline-md text-headline-md text-on-secondary-fixed flex items-center gap-2">' + ic(pago ? 'workspace_premium' : 'loyalty', 'text-[26px] ' + (pago ? 'text-[#c99a00]' : 'text-primary')) + esc(situacao) + '</div><div class="text-xs text-outline">' + esc(m.email) + ' · <button type="button" data-sair class="underline">Sair</button>' + (pago && a && a.situacao === 'ACTIVE' && !m.cortesia ? ' · <button type="button" data-cancelar class="underline">Cancelar assinatura</button>' : '') + '</div></div><div class="flex flex-wrap gap-2">' + acoes + '</div></div><p data-res="membro" role="status"></p><div id="clubeLinks"></div>' +
      (pago ? '' : planos()) + cupons();
  }

  function desenhar() {
    document.getElementById('clubeTitulo').textContent = est.titulo;
    if (est.chamada) document.getElementById('clubeChamada').textContent = est.chamada;
    if (!est.ativo && !est.membro) {
      alvo.innerHTML = '<div class="' + CARTAO + ' text-center space-y-2"><div>' + ic('hourglass_top', 'text-[40px] text-primary') + '</div><h2 class="font-headline-md text-headline-md text-on-secondary-fixed">O Clube abre em breve</h2><p class="text-on-surface-variant">Enquanto isso, conheça a <a href="/loja" class="underline font-semibold">loja</a> e as <a href="/formacoes" class="underline font-semibold">formações</a>.</p></div>';
      return;
    }
    alvo.innerHTML = est.membro ? membro() : visitante();
  }

  alvo.addEventListener('submit', async function (e) {
    e.preventDefault();
    var f = e.target, b = f.querySelector('button'), corpo = {};
    new FormData(f).forEach(function (v, k) { corpo[k] = v; });
    if (f.id === 'clubeCadastro') corpo.aceite = f.aceite.checked;
    var g = f.id === 'clubeCadastro' ? 'cadastro' : 'entrar';
    b.disabled = true;
    try {
      var r = await chamar('/api/public/clube/' + g, corpo);
      aviso('[data-res="' + g + '"]', true, r.mensagem);
    } catch (err) { aviso('[data-res="' + g + '"]', false, err.message); }
    b.disabled = false;
  });
  alvo.addEventListener('click', async function (e) {
    var t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.copiar) {
      try { await navigator.clipboard.writeText(t.dataset.copiar); t.textContent = 'Copiado!'; } catch (err) { t.textContent = 'Copie acima'; }
      setTimeout(function () { t.textContent = 'Copiar'; }, 2500);
      return;
    }
    if (t.hasAttribute('data-sair')) { await chamar('/api/public/clube/sair', {}).catch(function () {}); return carregar(); }
    if (t.dataset.assinar) {
      t.disabled = true; aviso('[data-res="membro"]', true, 'Gerando a cobrança...');
      try {
        var r = await chamar('/api/public/clube/assinar', { ciclo: t.dataset.assinar });
        if (r.pagarUrl) { window.location.href = r.pagarUrl; return; }
        aviso('[data-res="membro"]', true, 'Assinatura criada. A cobrança chega no seu e-mail em instantes.');
        await carregar();
      } catch (err) { t.disabled = false; aviso('[data-res="membro"]', false, err.message); }
      return;
    }
    if (t.hasAttribute('data-cancelar')) {
      if (t.dataset.confirmando !== '1') { t.dataset.confirmando = '1'; t.textContent = 'Clique de novo para cancelar'; return; }
      try { est = await chamar('/api/public/clube/cancelar', {}); desenhar(); aviso('[data-res="membro"]', true, 'Assinatura cancelada. Seu plano pago vale até o fim do período já pago.'); }
      catch (err) { aviso('[data-res="membro"]', false, err.message); }
      return;
    }
    if (t.hasAttribute('data-app')) {
      t.disabled = true;
      try {
        var l = (await chamar('/api/public/clube/app', {})).links || {};
        var NOMES = { desconto: 'Descontos', cashback: 'Cashback', telemedicina: 'Telemedicina', pet: 'Pet', cinema: 'Cinema', cinemaNetworks: 'Redes de cinema', funeral: 'Assistência funeral' };
        var chaves = Object.keys(l);
        if (chaves.length === 1) { window.open(l[chaves[0]], '_blank', 'noopener'); }
        document.getElementById('clubeLinks').innerHTML = chaves.length ? '<div class="flex flex-wrap gap-2">' + chaves.map(function (k) { return '<a href="' + esc(l[k]) + '" target="_blank" rel="noopener" class="' + SEC + '">' + ic('open_in_new', 'text-[18px]') + esc(NOMES[k] || k) + '</a>'; }).join('') + '</div>' : '<p class="text-sm text-on-surface-variant">Nenhum benefício do app liberado ainda.</p>';
      } catch (err) { aviso('[data-res="membro"]', false, err.message); }
      t.disabled = false;
    }
  });

  async function carregar() {
    try { est = await chamar('/api/public/clube/estado'); desenhar(); }
    catch (e) { alvo.innerHTML = '<p class="text-error font-semibold">' + esc(e.message) + '</p>'; }
  }
  (async function iniciar() {
    var q = new URLSearchParams(location.search), token = q.get('entrar');
    if (token) {
      history.replaceState(null, '', '/clube');
      try { est = await chamar('/api/public/clube/confirmar', { token: token }); desenhar(); return; }
      catch (e) { await carregar(); alvo.insertAdjacentHTML('afterbegin', '<p class="p-3 rounded-xl bg-amber-100 text-amber-900 text-sm font-semibold">' + esc(e.message) + '</p>'); return; }
    }
    carregar();
  })();
})();
