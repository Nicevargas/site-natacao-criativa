// Painel: Contas do site (alunos e professores). Aqui a equipe libera professores, ativa a assinatura,
// desativa contas e liga ou desliga a exigência de login para ver os treinos. Nada é apagado.
(function () {
  var P = window.ncPainel;
  if (!P || window.__ncPainelContas) return;
  window.__ncPainelContas = true;
  var dados = { items: [], config: {}, papeis: {} }, filtro = 'pedidos', busca = '';
  var CARTAO = 'bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-4';
  var data = function (d) { return d ? new Date(d).toLocaleDateString('pt-BR') : ''; };

  P.criarSecao('contas-site', 'Contas do site', 'manage_accounts', P.cab('Contas do site', 'Alunos e professores que criaram conta no site. Aqui você libera professores e ativa a assinatura. O acesso ao painel continua em Usuários.', '') +
    '<div class="' + CARTAO + ' flex flex-wrap items-center justify-between gap-3"><div><div class="font-display font-bold text-sm">Exigir login para ver os treinos</div><div class="text-xs text-on-surface-variant">Desligado: qualquer pessoa vê os treinos. Ligado: só quem criou conta e entrou. Teste uma conta antes de ligar.</div></div><label class="inline-flex items-center gap-2 text-sm"><input type="checkbox" id="ncContaExige"/> Exigir login</label></div>' +
    '<div class="flex flex-wrap items-center gap-2 mt-3"><div class="flex flex-wrap gap-1.5" id="ncContaAbas"></div><input id="ncContaBusca" type="search" placeholder="Buscar por nome ou e-mail" class="h-9 px-3 rounded-lg bg-surface-container-low text-sm flex-1 min-w-[200px]"/></div>' +
    '<div id="ncContaLista" class="space-y-3 mt-3"></div>', 'clube');
  document.querySelector('.nav-btn[data-section="contas-site"]').addEventListener('click', carregar);

  async function carregar() {
    document.getElementById('ncContaLista').innerHTML = '<p class="text-sm text-outline">Carregando...</p>';
    try { dados = await api('/api/admin/contas'); document.getElementById('ncContaExige').checked = !!dados.config.treinosExigemLogin; desenhar(); }
    catch (e) { document.getElementById('ncContaLista').innerHTML = '<p class="text-sm text-error">' + esc(e.message) + '</p>'; }
  }
  var filtros = { pedidos: function (c) { return c.pedidoProfessor && c.papel === 'aluno'; }, professores: function (c) { return c.papel === 'professor'; }, alunos: function (c) { return c.papel === 'aluno'; }, todas: function () { return true; } };
  function desenhar() {
    var abas = [['pedidos', 'Pedidos de professor'], ['professores', 'Professores'], ['alunos', 'Alunos'], ['todas', 'Todas']];
    document.getElementById('ncContaAbas').innerHTML = abas.map(function (a) {
      return '<button type="button" data-aba="' + a[0] + '" class="' + P.BTN_SEC + (filtro === a[0] ? ' ring-2 ring-primary' : '') + '">' + a[1] + ' (' + dados.items.filter(filtros[a[0]]).length + ')</button>';
    }).join('');
    var b = busca.toLowerCase();
    var lista = dados.items.filter(function (c) { return filtros[filtro](c) && (!b || (c.nome + ' ' + c.email).toLowerCase().indexOf(b) >= 0); });
    document.getElementById('ncContaLista').innerHTML = lista.map(function (c) {
      var inativa = c.ativa === false;
      return '<div class="' + CARTAO + ' space-y-2"><div class="flex flex-wrap items-center justify-between gap-3"><div class="min-w-0"><div class="font-display font-bold text-sm">' + esc(c.nome) + ' <span class="text-[11px] font-bold text-primary">' + esc(dados.papeis[c.papel] || c.papel) + '</span>' + (c.pedidoProfessor ? ' <span class="text-[11px] font-bold text-amber-700">Pediu para ser professor</span>' : '') + '</div>' +
        '<div class="text-xs text-on-surface-variant">' + esc(c.email) + ' · criada em ' + data(c.criadoEm) + (c.ultimoLoginEm ? ' · último acesso ' + data(c.ultimoLoginEm) : '') + '</div></div>' +
        '<div class="flex flex-wrap items-center gap-2" data-id="' + esc(c.id) + '">' +
        (c.papel === 'aluno' ? '<button type="button" data-acao="professor" class="' + P.BTN_PRIM + '">Liberar como professor</button>' : '<button type="button" data-acao="aluno" class="' + P.BTN_SEC + '">Voltar a aluno</button>') +
        (c.papel === 'professor' ? '<label class="inline-flex items-center gap-1.5 text-sm"><input type="checkbox" data-acao="assinatura"' + (c.assinaturaAtiva ? ' checked' : '') + '/> Assinatura ativa</label>' : '') +
        '<button type="button" data-acao="ativa" class="' + P.BTN_SEC + (inativa ? '' : ' text-error') + '">' + (inativa ? 'Reativar conta' : 'Desativar conta') + '</button></div></div></div>';
    }).join('') || '<p class="text-sm text-outline">Nenhuma conta nesta lista.</p>';
  }
  document.getElementById('ncContaAbas').addEventListener('click', function (e) { var b = e.target.closest('[data-aba]'); if (b) { filtro = b.dataset.aba; desenhar(); } });
  document.getElementById('ncContaBusca').addEventListener('input', function (e) { busca = e.target.value; desenhar(); });
  document.getElementById('ncContaExige').addEventListener('change', async function (e) {
    try { await api('/api/admin/contas-config', { method: 'PUT', body: JSON.stringify({ treinosExigemLogin: e.target.checked }) }); showToast(e.target.checked ? 'Os treinos agora exigem login.' : 'Os treinos voltaram a ser abertos.'); }
    catch (err) { e.target.checked = !e.target.checked; showToast(err.message, 'error'); }
  });
  document.getElementById('ncContaLista').addEventListener('click', async function (e) {
    var el = e.target.closest('[data-acao]');
    if (!el) return;
    var id = el.closest('[data-id]').dataset.id, acao = el.dataset.acao, c = dados.items.filter(function (x) { return x.id === id; })[0], corpo = {};
    if (acao === 'professor' || acao === 'aluno') corpo.papel = acao;
    else if (acao === 'assinatura') corpo.assinaturaAtiva = el.checked;
    else if (acao === 'ativa') corpo.ativa = c.ativa === false;
    try { await api('/api/admin/contas/' + id, { method: 'PUT', body: JSON.stringify(corpo) }); showToast('Conta atualizada.'); carregar(); }
    catch (err) { showToast(err.message, 'error'); carregar(); }
  });
})();
