// Painel: Alunos Criativos. Fila de aprovação das atividades enviadas pela comunidade + cadastro oficial.
// Nada é apagado: a equipe aprova, pede ajustes, reprova ou arquiva, e fica o histórico.
(function () {
  var P = window.ncPainel;
  if (!P || window.__ncPainelAtividades) return;
  window.__ncPainelAtividades = true;
  var dados = { items: [], status: {}, listas: {} }, filtro = 'pendente', busca = '';
  var COR = { pendente: 'bg-amber-100 text-amber-900', em_analise: 'bg-sky-100 text-sky-900', ajustes: 'bg-orange-100 text-orange-900', publicado: 'bg-emerald-100 text-emerald-800', reprovado: 'bg-red-100 text-red-800', arquivado: 'bg-surface-container text-on-surface-variant' };
  var data = function (d) { return d ? new Date(d).toLocaleDateString('pt-BR') : ''; };
  var selo = function (s) { return '<span class="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ' + (COR[s] || COR.arquivado) + '">' + esc(dados.status[s] || s) + '</span>'; };
  var CARTAO = 'bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-4';

  P.criarSecao('atividades-criativas', 'Alunos Criativos', 'emoji_events', P.cab('Alunos Criativos', 'Atividades enviadas pela comunidade. Nada aparece no site antes de você aprovar.', '<a href="/alunos-criativos" target="_blank" rel="noopener" class="' + P.BTN_SEC + '">' + P.ic('open_in_new') + 'Ver página</a><button type="button" id="ncAtiNova" class="' + P.BTN_PRIM + '">' + P.ic('add') + 'Nova atividade</button>') +
    '<div class="flex flex-wrap items-center gap-2"><div class="flex flex-wrap gap-1.5" id="ncAtiAbas"></div><input id="ncAtiBusca" type="search" placeholder="Buscar por título, autor ou cidade" class="h-9 px-3 rounded-lg bg-surface-container-low text-sm flex-1 min-w-[200px]"/></div>' +
    '<div id="ncAtiLista" class="space-y-3 mt-3"></div>', 'clube');
  document.querySelector('.nav-btn[data-section="atividades-criativas"]').addEventListener('click', carregar);

  async function carregar() {
    document.getElementById('ncAtiLista').innerHTML = '<p class="text-sm text-outline">Carregando...</p>';
    try { dados = await api('/api/admin/atividades'); desenhar(); }
    catch (e) { document.getElementById('ncAtiLista').innerHTML = '<p class="text-sm text-error">' + esc(e.message) + '</p>'; }
  }
  function contar(s) { return dados.items.filter(function (a) { return s === 'todas' || a.status === s; }).length; }
  function desenhar() {
    var abas = [['pendente', 'Pendentes'], ['em_analise', 'Em análise'], ['ajustes', 'Ajustes'], ['publicado', 'Publicadas'], ['reprovado', 'Reprovadas'], ['arquivado', 'Arquivadas'], ['todas', 'Todas']];
    document.getElementById('ncAtiAbas').innerHTML = abas.map(function (a) {
      return '<button type="button" data-aba="' + a[0] + '" class="' + P.BTN_SEC + (filtro === a[0] ? ' ring-2 ring-primary' : '') + '">' + a[1] + ' (' + contar(a[0]) + ')</button>';
    }).join('');
    var b = busca.toLowerCase();
    var lista = dados.items.filter(function (a) {
      return (filtro === 'todas' || a.status === filtro) && (!b || (a.titulo + ' ' + a.autorNome + ' ' + a.autorCidade + ' ' + a.autorUF).toLowerCase().indexOf(b) >= 0);
    });
    document.getElementById('ncAtiLista').innerHTML = lista.map(function (a) {
      return '<div class="' + CARTAO + ' flex flex-wrap items-center justify-between gap-3"><div class="min-w-0"><div class="flex flex-wrap items-center gap-2"><span class="font-display font-bold text-sm">' + esc(a.titulo) + '</span>' + selo(a.status) + (a.origem === 'oficial' ? '<span class="text-[11px] text-outline">Equipe</span>' : '') + (a.destaque ? '<span class="text-[11px] font-bold text-primary">Destaque</span>' : '') + '</div>' +
        '<div class="text-xs text-on-surface-variant mt-0.5">' + esc(a.tipo) + ' · ' + esc((a.faixas || []).join(', ')) + ' · ' + esc(a.autorNome) + ' - ' + esc(a.autorCidade) + '/' + esc(a.autorUF) + ' · enviada em ' + data(a.criadoEm) + '</div></div>' +
        '<button type="button" data-rev="' + esc(a.id) + '" class="' + P.BTN_SEC + '">' + P.ic('rate_review') + 'Revisar</button></div>';
    }).join('') || '<p class="text-sm text-outline">Nenhuma atividade nesta lista.</p>';
  }
  document.getElementById('ncAtiAbas').addEventListener('click', function (e) { var b = e.target.closest('[data-aba]'); if (b) { filtro = b.dataset.aba; desenhar(); } });
  document.getElementById('ncAtiBusca').addEventListener('input', function (e) { busca = e.target.value; desenhar(); });
  document.getElementById('ncAtiLista').addEventListener('click', function (e) { var b = e.target.closest('[data-rev]'); if (b) revisar(b.dataset.rev); });
  document.getElementById('ncAtiNova').addEventListener('click', function () { formulario(null); });

  function linha(r, v) { return v ? '<div><div class="text-[11px] font-bold uppercase text-outline">' + esc(r) + '</div><div class="text-sm whitespace-pre-line">' + esc(v) + '</div></div>' : ''; }
  function revisar(id) {
    var a = dados.items.filter(function (x) { return x.id === id; })[0];
    if (!a) return;
    var hist = (a.historico || []).slice().reverse().map(function (h) { return '<li>' + data(h.em) + ' · ' + esc(dados.status[h.para] || h.para) + ' · ' + esc(h.por) + (h.motivo ? ' · ' + esc(h.motivo) : '') + '</li>'; }).join('');
    var o = P.abrirJanela(a.titulo,
      '<div class="space-y-3">' + '<div class="flex flex-wrap items-center gap-2">' + selo(a.status) + '<span class="text-xs text-on-surface-variant">' + esc(a.tipo) + '</span></div>' +
      linha('Autor', a.autorNome + ' - ' + a.autorCidade + '/' + a.autorUF + (a.autorVinculo ? ' (' + a.autorVinculo + ')' : '')) + (a.autorEmail ? linha('E-mail (não aparece no site)', a.autorEmail) : '') +
      linha('Descrição', a.descricao) + linha('Objetivo pedagógico', a.objetivoPedagogico) + linha('Passo a passo', a.passoAPasso) + linha('Adaptações', a.adaptacao) + linha('Resultado esperado', a.resultado) +
      linha('Faixa etária', (a.faixas || []).join(', ')) + linha('Objetivos', (a.objetivos || []).join(', ')) + linha('Momento', a.momento) + linha('Local', a.local) + linha('Materiais', a.materiais) + linha('Alunos / duração', [a.quantidadeAlunos, a.duracao].filter(Boolean).join(' · ')) + linha('Segurança', a.seguranca) +
      (a.linkApoio ? '<div><div class="text-[11px] font-bold uppercase text-outline">Link de apoio (confira antes de aprovar)</div><a class="text-primary underline text-sm break-all" href="' + esc(a.linkApoio) + '" target="_blank" rel="noopener noreferrer">' + esc(a.linkApoio) + '</a></div>' : '') +
      (a.consentimento ? '<p class="text-xs text-outline">Autorização de uso aceita em ' + data(a.consentimento.aceitoEm) + '.</p>' : '') +
      '<div class="pt-2 border-t border-surface-container space-y-2"><label class="' + P.ROTULO + '">Mensagem para o autor (obrigatória ao pedir ajustes ou reprovar)</label><textarea id="ncAtiMotivo" rows="2" maxlength="500" class="' + P.CAMPO + ' h-auto py-2">' + esc(a.motivo || '') + '</textarea>' +
      '<label class="inline-flex items-center gap-2 text-sm"><input type="checkbox" id="ncAtiDest"' + (a.destaque ? ' checked' : '') + '/> Destacar na biblioteca</label>' +
      '<div class="flex flex-wrap gap-2">' +
      [['publicado', 'Aprovar e publicar', 'bg-primary text-white'], ['em_analise', 'Marcar em análise', ''], ['ajustes', 'Pedir ajustes', ''], ['reprovado', 'Reprovar', 'text-error'], ['arquivado', 'Arquivar', '']].filter(function (s) { return s[0] !== a.status; }).map(function (s) {
        return '<button type="button" data-dec="' + s[0] + '" class="' + (s[2].indexOf('bg-primary') >= 0 ? P.BTN_PRIM : P.BTN_SEC + ' ' + s[2]) + '">' + s[1] + '</button>';
      }).join('') + '<button type="button" id="ncAtiEditar" class="' + P.BTN_SEC + '">' + P.ic('edit') + 'Editar texto</button><button type="button" id="ncAtiSalvarDest" class="' + P.BTN_SEC + '">Salvar destaque</button></div></div>' +
      (hist ? '<details class="text-xs text-on-surface-variant"><summary class="cursor-pointer font-bold">Histórico</summary><ul class="mt-1 space-y-0.5">' + hist + '</ul></details>' : '') + '</div>');
    async function enviar(corpo, msg) {
      try { await api('/api/admin/atividades/' + id, { method: 'PUT', body: JSON.stringify(corpo) }); window.ncFecharJanela(); showToast(msg); carregar(); }
      catch (err) { showToast(err.message, 'error'); }
    }
    o.addEventListener('click', function (e) {
      var d = e.target.closest('[data-dec]');
      if (d) return enviar({ status: d.dataset.dec, motivo: document.getElementById('ncAtiMotivo').value, destaque: document.getElementById('ncAtiDest').checked }, 'Situação atualizada.');
      if (e.target.closest('#ncAtiSalvarDest')) return enviar({ destaque: document.getElementById('ncAtiDest').checked }, 'Destaque salvo.');
      if (e.target.closest('#ncAtiEditar')) { window.ncFecharJanela(); formulario(a); }
    });
  }

  function formulario(a) {
    var L = dados.listas, x = a || {};
    var campo = function (n, r, extra) { return '<div><label class="' + P.ROTULO + '">' + r + '</label><input name="' + n + '" value="' + esc(x[n] || '') + '" class="' + P.CAMPO + '" ' + (extra || '') + '/></div>'; };
    var area = function (n, r, extra) { return '<div class="md:col-span-2"><label class="' + P.ROTULO + '">' + r + '</label><textarea name="' + n + '" rows="3" class="' + P.CAMPO + ' h-auto py-2" ' + (extra || '') + '>' + esc(x[n] || '') + '</textarea></div>'; };
    var sel = function (n, r, lista, extra) { return '<div><label class="' + P.ROTULO + '">' + r + '</label><select name="' + n + '" class="' + P.CAMPO + '" ' + (extra || '') + '><option value="">Escolha</option>' + lista.map(function (v) { return '<option' + (x[n] === v ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') + '</select></div>'; };
    var marcas = function (n, r, lista) { return '<div class="md:col-span-2"><label class="' + P.ROTULO + '">' + r + '</label><div class="flex flex-wrap gap-3">' + lista.map(function (v) { return '<label class="inline-flex items-center gap-1.5 text-sm"><input type="checkbox" name="' + n + '" value="' + esc(v) + '"' + ((x[n] || []).indexOf(v) >= 0 ? ' checked' : '') + '/>' + esc(v) + '</label>'; }).join('') + '</div></div>'; };
    var o = P.abrirJanela(a ? 'Editar atividade' : 'Nova atividade (cadastro oficial)', '<form class="space-y-4"><div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
      campo('titulo', 'Nome da atividade *', 'required maxlength="120"') + sel('tipo', 'Tipo *', L.TIPOS, 'required') + area('descricao', 'Descrição *', 'required') + area('objetivoPedagogico', 'Objetivo pedagógico') + area('passoAPasso', 'Passo a passo *', 'required') + area('adaptacao', 'Adaptações') + area('resultado', 'Resultado esperado') +
      marcas('faixas', 'Faixa etária *', L.FAIXAS) + marcas('objetivos', 'Objetivos', L.OBJETIVOS) + sel('momento', 'Momento da aula *', L.MOMENTOS, 'required') + sel('local', 'Local', L.LOCAIS) + campo('materiais', 'Materiais') + campo('quantidadeAlunos', 'Quantidade de alunos') + campo('duracao', 'Duração') + area('seguranca', 'Segurança *', 'required') + campo('tema', 'Tema / coleção (ex.: Festa Junina)') + campo('linkApoio', 'Link de foto ou vídeo (https)') +
      campo('autorNome', 'Nome do autor *', 'required') + campo('autorVinculo', 'Profissão ou vínculo') + campo('autorCidade', 'Cidade *', 'required') + sel('autorUF', 'Estado *', L.UFS, 'required') +
      '</div>' + (a ? '' : '<label class="inline-flex items-center gap-2 text-sm"><input type="checkbox" name="publicar"/> Publicar já (cadastro oficial da equipe)</label>') + '<div class="flex justify-end"><button class="' + P.BTN_PRIM + '">Salvar</button></div></form>');
    o.querySelector('form').onsubmit = async function (e) {
      e.preventDefault();
      var f = e.target, v = function (n) { return f.elements[n] ? f.elements[n].value : ''; }, c = function (n) { return [].slice.call(f.querySelectorAll('input[name=' + n + ']:checked')).map(function (i) { return i.value; }); };
      var corpo = { titulo: v('titulo'), tipo: v('tipo'), descricao: v('descricao'), objetivoPedagogico: v('objetivoPedagogico'), passoAPasso: v('passoAPasso'), adaptacao: v('adaptacao'), resultado: v('resultado'), faixas: c('faixas'), objetivos: c('objetivos'), momento: v('momento'), local: v('local'), materiais: v('materiais'), quantidadeAlunos: v('quantidadeAlunos'), duracao: v('duracao'), seguranca: v('seguranca'), tema: v('tema'), linkApoio: v('linkApoio'), autorNome: v('autorNome'), autorVinculo: v('autorVinculo'), autorCidade: v('autorCidade'), autorUF: v('autorUF') };
      if (!a && f.elements.publicar && f.elements.publicar.checked) corpo.status = 'publicado';
      try { await api('/api/admin/atividades' + (a ? '/' + a.id : ''), { method: a ? 'PUT' : 'POST', body: JSON.stringify(corpo) }); window.ncFecharJanela(); showToast('Atividade salva.'); carregar(); }
      catch (err) { showToast(err.message, 'error'); }
    };
  }
})();
