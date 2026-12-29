// Painel: Banco de Vagas. Fila de aprovação das vagas + banco de currículos (só a equipe vê).
// Nada é apagado: a equipe aprova, pede ajustes, reprova ou arquiva, e fica o histórico.
(function () {
  var P = window.ncPainel;
  if (!P || window.__ncPainelVagas) return;
  window.__ncPainelVagas = true;
  var dv = { items: [], status: {}, listas: {}, diasDeValidade: 60 }, dc = { items: [], status: {}, listas: {} };
  var aba = 'vagas', filtro = 'pendente', busca = '';
  var COR = { pendente: 'bg-amber-100 text-amber-900', em_analise: 'bg-sky-100 text-sky-900', ajustes: 'bg-orange-100 text-orange-900', publicado: 'bg-emerald-100 text-emerald-800', aprovado: 'bg-emerald-100 text-emerald-800', reprovado: 'bg-red-100 text-red-800', arquivado: 'bg-surface-container text-on-surface-variant' };
  var data = function (d) { return d ? new Date(d).toLocaleDateString('pt-BR') : ''; };
  var selo = function (s, mapa) { return '<span class="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ' + (COR[s] || COR.arquivado) + '">' + esc(mapa[s] || s) + '</span>'; };
  var CARTAO = 'bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-4';

  P.criarSecao('banco-de-vagas', 'Banco de Vagas', 'work', P.cab('Banco de Vagas', 'Vagas enviadas por empresas e profissionais, e currículos de candidatos. Nada de vaga aparece no site antes de você aprovar. Currículos nunca aparecem no site.', '<a href="/oportunidades" target="_blank" rel="noopener" class="' + P.BTN_SEC + '">' + P.ic('open_in_new') + 'Ver página</a><button type="button" id="ncVagNova" class="' + P.BTN_PRIM + '">' + P.ic('add') + 'Nova vaga</button>') +
    '<div class="flex flex-wrap gap-2 mb-2"><button type="button" data-tab="vagas" class="' + P.BTN_SEC + '">Vagas</button><button type="button" data-tab="curriculos" class="' + P.BTN_SEC + '">Currículos</button></div>' +
    '<div class="flex flex-wrap items-center gap-2"><div class="flex flex-wrap gap-1.5" id="ncVagAbas"></div><input id="ncVagBusca" type="search" placeholder="Buscar por nome, cidade ou função" class="h-9 px-3 rounded-lg bg-surface-container-low text-sm flex-1 min-w-[200px]"/></div>' +
    '<div id="ncVagLista" class="space-y-3 mt-3"></div>', 'clube');
  document.querySelector('.nav-btn[data-section="banco-de-vagas"]').addEventListener('click', carregar);

  async function carregar() {
    document.getElementById('ncVagLista').innerHTML = '<p class="text-sm text-outline">Carregando...</p>';
    try {
      dv = await api('/api/admin/vagas');
      try { dc = await api('/api/admin/curriculos'); } catch (e) { dc = { items: [], status: {}, listas: {} }; }
      desenhar();
    } catch (e) { document.getElementById('ncVagLista').innerHTML = '<p class="text-sm text-error">' + esc(e.message) + '</p>'; }
  }
  function lista() { return aba === 'vagas' ? dv.items : dc.items; }
  function contar(s) { return lista().filter(function (a) { return s === 'todas' || a.status === s; }).length; }
  function desenhar() {
    var abas = aba === 'vagas'
      ? [['pendente', 'Pendentes'], ['em_analise', 'Em análise'], ['ajustes', 'Ajustes'], ['publicado', 'Publicadas'], ['reprovado', 'Reprovadas'], ['arquivado', 'Arquivadas'], ['todas', 'Todas']]
      : [['pendente', 'Novos'], ['em_analise', 'Em análise'], ['aprovado', 'Aprovados'], ['arquivado', 'Arquivados'], ['todas', 'Todos']];
    document.getElementById('ncVagNova').style.display = aba === 'vagas' ? '' : 'none';
    document.querySelectorAll('[data-tab]').forEach(function (b) { b.className = P.BTN_SEC + (b.dataset.tab === aba ? ' ring-2 ring-primary' : ''); });
    document.getElementById('ncVagAbas').innerHTML = abas.map(function (a) {
      return '<button type="button" data-aba="' + a[0] + '" class="' + P.BTN_SEC + (filtro === a[0] ? ' ring-2 ring-primary' : '') + '">' + a[1] + ' (' + contar(a[0]) + ')</button>';
    }).join('');
    var b = busca.toLowerCase();
    var itens = lista().filter(function (a) {
      var texto = aba === 'vagas' ? (a.titulo + ' ' + a.empresa + ' ' + a.cidade + ' ' + a.uf + ' ' + a.funcao) : (a.nome + ' ' + a.cidade + ' ' + a.uf + ' ' + (a.funcoes || []).join(' '));
      return (filtro === 'todas' || a.status === filtro) && (!b || texto.toLowerCase().indexOf(b) >= 0);
    });
    document.getElementById('ncVagLista').innerHTML = itens.map(function (a) {
      if (aba === 'vagas') {
        return '<div class="' + CARTAO + ' flex flex-wrap items-center justify-between gap-3"><div class="min-w-0"><div class="flex flex-wrap items-center gap-2"><span class="font-display font-bold text-sm">' + esc(a.titulo) + '</span>' + selo(a.status, dv.status) + (a.origem === 'oficial' ? '<span class="text-[11px] text-outline">Equipe</span>' : '') + '</div>' +
          '<div class="text-xs text-on-surface-variant mt-0.5">' + esc(a.empresa) + ' · ' + esc(a.cidade) + '/' + esc(a.uf) + ' · ' + esc(a.funcao) + ' · enviada em ' + data(a.criadoEm) + (a.validadeAte ? ' · vale até ' + data(a.validadeAte + 'T12:00:00') : '') + '</div></div>' +
          '<button type="button" data-rev="' + esc(a.id) + '" class="' + P.BTN_SEC + '">' + P.ic('rate_review') + 'Revisar</button></div>';
      }
      return '<div class="' + CARTAO + ' flex flex-wrap items-center justify-between gap-3"><div class="min-w-0"><div class="flex flex-wrap items-center gap-2"><span class="font-display font-bold text-sm">' + esc(a.nome) + '</span>' + selo(a.status, dc.status) + (a.verificadoNC ? '<span class="text-[11px] font-bold text-primary">Formado(a) Natação Criativa</span>' : '') + '</div>' +
        '<div class="text-xs text-on-surface-variant mt-0.5">' + esc((a.funcoes || []).join(', ')) + ' · ' + esc(a.cidade) + '/' + esc(a.uf) + ' · recebido em ' + data(a.criadoEm) + '</div></div>' +
        '<button type="button" data-cur="' + esc(a.id) + '" class="' + P.BTN_SEC + '">' + P.ic('rate_review') + 'Abrir</button></div>';
    }).join('') || '<p class="text-sm text-outline">Nada nesta lista.</p>';
  }
  document.getElementById('ncVagAbas').addEventListener('click', function (e) { var b = e.target.closest('[data-aba]'); if (b) { filtro = b.dataset.aba; desenhar(); } });
  document.getElementById('ncVagBusca').addEventListener('input', function (e) { busca = e.target.value; desenhar(); });
  document.getElementById('ncVagNova').addEventListener('click', function () { formulario(null); });
  document.getElementById('sec-banco-de-vagas').addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]');
    if (t) { aba = t.dataset.tab; filtro = 'pendente'; desenhar(); return; }
    var r = e.target.closest('[data-rev]'); if (r) return revisar(r.dataset.rev);
    var c = e.target.closest('[data-cur]'); if (c) return curriculo(c.dataset.cur);
  });

  function linha(r, v) { return v ? '<div><div class="text-[11px] font-bold uppercase text-outline">' + esc(r) + '</div><div class="text-sm whitespace-pre-line break-words">' + esc(v) + '</div></div>' : ''; }
  function historico(a, mapa) {
    var h = (a.historico || []).slice().reverse().map(function (x) { return '<li>' + data(x.em) + ' · ' + esc(mapa[x.para] || x.para) + ' · ' + esc(x.por) + (x.motivo ? ' · ' + esc(x.motivo) : '') + '</li>'; }).join('');
    return h ? '<details class="text-xs text-on-surface-variant"><summary class="cursor-pointer font-bold">Histórico</summary><ul class="mt-1 space-y-0.5">' + h + '</ul></details>' : '';
  }

  function revisar(id) {
    var a = dv.items.filter(function (x) { return x.id === id; })[0];
    if (!a) return;
    var o = P.abrirJanela(a.titulo,
      '<div class="space-y-3"><div class="flex flex-wrap items-center gap-2">' + selo(a.status, dv.status) + '<span class="text-xs text-on-surface-variant">' + esc(a.funcao) + ' · ' + esc(a.contrato) + '</span></div>' +
      linha('Quem anuncia', a.empresa + ' - ' + a.cidade + '/' + a.uf) + linha('Responsável', a.contatoNome) + (a.contatoEmail ? linha('E-mail do responsável (não aparece no site)', a.contatoEmail) : '') +
      linha('Descrição', a.descricao) + linha('Requisitos', a.requisitos) + linha('Jornada', a.jornada) + linha('Remuneração informada', a.remuneracao) + linha('Benefícios', a.beneficios) + linha('Como se candidatar (aparece no site)', a.comoCandidatar) +
      (a.priorizaNC ? linha('Prioridade', 'O anunciante pediu prioridade para formados da Natação Criativa.') : '') + linha('Válida até', a.validadeAte ? data(a.validadeAte + 'T12:00:00') : 'Será definida na aprovação (' + dv.diasDeValidade + ' dias)') +
      '<div class="text-xs text-outline">Confira se a vaga é real e se o contato é do anunciante antes de aprovar.</div>' +
      '<div class="pt-2 border-t border-surface-container space-y-2"><label class="' + P.ROTULO + '">Mensagem para quem anunciou (obrigatória ao pedir ajustes ou reprovar)</label><textarea id="ncVagMotivo" rows="2" maxlength="500" class="' + P.CAMPO + ' h-auto py-2">' + esc(a.motivo || '') + '</textarea>' +
      '<div class="flex flex-wrap gap-2">' +
      [['publicado', 'Aprovar e publicar', 'bg-primary text-white'], ['em_analise', 'Marcar em análise', ''], ['ajustes', 'Pedir ajustes', ''], ['reprovado', 'Reprovar', 'text-error'], ['arquivado', 'Arquivar', '']].filter(function (s) { return s[0] !== a.status; }).map(function (s) {
        return '<button type="button" data-dec="' + s[0] + '" class="' + (s[2].indexOf('bg-primary') >= 0 ? P.BTN_PRIM : P.BTN_SEC + ' ' + s[2]) + '">' + s[1] + '</button>';
      }).join('') + '<button type="button" id="ncVagEditar" class="' + P.BTN_SEC + '">' + P.ic('edit') + 'Editar texto</button></div></div>' + historico(a, dv.status) + '</div>');
    o.addEventListener('click', async function (e) {
      var d = e.target.closest('[data-dec]');
      if (d) {
        try { await api('/api/admin/vagas/' + id, { method: 'PUT', body: JSON.stringify({ status: d.dataset.dec, motivo: document.getElementById('ncVagMotivo').value }) }); window.ncFecharJanela(); showToast('Situação atualizada.'); carregar(); }
        catch (err) { showToast(err.message, 'error'); }
        return;
      }
      if (e.target.closest('#ncVagEditar')) { window.ncFecharJanela(); formulario(a); }
    });
  }

  function curriculo(id) {
    var a = dc.items.filter(function (x) { return x.id === id; })[0];
    if (!a) return;
    var o = P.abrirJanela(a.nome,
      '<div class="space-y-3"><div class="flex flex-wrap items-center gap-2">' + selo(a.status, dc.status) + (a.verificadoNC ? '<span class="text-xs font-bold text-primary">Formado(a) Natação Criativa (conferido)</span>' : '') + '</div>' +
      '<div class="text-xs text-outline">Dados pessoais: use só para o banco de oportunidades. Estas informações nunca aparecem no site.</div>' +
      linha('Contato', [a.email, a.telefone].filter(Boolean).join(' · ')) + linha('Cidade', a.cidade + '/' + a.uf) + linha('Função que procura', (a.funcoes || []).join(', ')) +
      linha('Apresentação', a.apresentacao) + linha('Formação', a.formacao) + linha('Cursos da Natação Criativa (informado pela pessoa, confira antes de marcar)', a.formacoesNC) + linha('Experiência', a.experiencia) + linha('Disponibilidade', a.disponibilidade) +
      (a.linkPerfil ? '<div><div class="text-[11px] font-bold uppercase text-outline">Perfil ou portfólio (abra com cuidado)</div><a class="text-primary underline text-sm break-all" href="' + esc(a.linkPerfil) + '" target="_blank" rel="noopener noreferrer">' + esc(a.linkPerfil) + '</a></div>' : '') +
      '<p class="text-xs ' + (a.compartilhar ? 'text-emerald-800' : 'text-error') + '">' + (a.compartilhar ? 'A pessoa AUTORIZOU compartilhar o currículo com anunciantes de vagas compatíveis.' : 'A pessoa NÃO autorizou compartilhar com anunciantes. Só fale com ela mesma.') + '</p>' +
      '<p class="text-xs text-outline">Autorização de uso dos dados aceita em ' + data(a.consentimento && a.consentimento.aceitoEm) + '.</p>' +
      '<div class="pt-2 border-t border-surface-container space-y-2"><label class="' + P.ROTULO + '">Anotação interna (só a equipe vê)</label><textarea id="ncCurObs" rows="2" maxlength="800" class="' + P.CAMPO + ' h-auto py-2">' + esc(a.observacao || '') + '</textarea>' +
      '<label class="inline-flex items-center gap-2 text-sm"><input type="checkbox" id="ncCurNC"' + (a.verificadoNC ? ' checked' : '') + '/> Conferi: é formado(a) pela Natação Criativa (tem prioridade)</label>' +
      '<div class="flex flex-wrap gap-2">' +
      [['aprovado', 'Aprovar no banco', 'bg-primary text-white'], ['em_analise', 'Marcar em análise', ''], ['arquivado', 'Arquivar', '']].filter(function (s) { return s[0] !== a.status; }).map(function (s) {
        return '<button type="button" data-dec="' + s[0] + '" class="' + (s[2].indexOf('bg-primary') >= 0 ? P.BTN_PRIM : P.BTN_SEC) + '">' + s[1] + '</button>';
      }).join('') + '<button type="button" id="ncCurSalvar" class="' + P.BTN_SEC + '">Salvar anotação e selo</button></div></div>' + historico(a, dc.status) +
      '<div class="pt-3 border-t border-surface-container space-y-2"><button type="button" id="ncCurExcluir" class="' + P.BTN_SEC + ' text-error">' + P.ic('delete_forever') + 'Excluir definitivamente</button>' +
      '<div id="ncCurExcluirBox" class="hidden space-y-2 rounded-lg border border-error/40 p-3"><p class="text-sm text-error font-bold">Isso apaga o currículo de ' + esc(a.nome) + ' para sempre. Não tem como desfazer. Use quando a pessoa pedir a exclusão dos dados.</p>' +
      '<label class="' + P.ROTULO + '">Para confirmar, digite EXCLUIR</label><input id="ncCurExcluirTxt" autocomplete="off" class="' + P.CAMPO + '"/>' +
      '<button type="button" id="ncCurExcluirOk" class="' + P.BTN_SEC + ' text-error">Excluir de vez</button></div></div></div>');
    async function enviar(corpo, msg) {
      try { await api('/api/admin/curriculos/' + id, { method: 'PUT', body: JSON.stringify(corpo) }); window.ncFecharJanela(); showToast(msg); carregar(); }
      catch (err) { showToast(err.message, 'error'); }
    }
    o.addEventListener('click', function (e) {
      if (e.target.closest('#ncCurExcluir')) { document.getElementById('ncCurExcluirBox').classList.remove('hidden'); document.getElementById('ncCurExcluirTxt').focus(); return; }
      if (e.target.closest('#ncCurExcluirOk')) {
        var txt = document.getElementById('ncCurExcluirTxt').value.trim();
        if (txt !== 'EXCLUIR') { showToast('Digite EXCLUIR para confirmar.', 'error'); return; }
        api('/api/admin/curriculos/' + id, { method: 'DELETE', body: JSON.stringify({ confirmar: 'EXCLUIR' }) })
          .then(function () { window.ncFecharJanela(); showToast('Currículo excluído de vez.'); carregar(); })
          .catch(function (err) { showToast(err.message, 'error'); });
        return;
      }
      var base = { observacao: document.getElementById('ncCurObs').value, verificadoNC: document.getElementById('ncCurNC').checked };
      var d = e.target.closest('[data-dec]');
      if (d) { base.status = d.dataset.dec; return enviar(base, 'Situação atualizada.'); }
      if (e.target.closest('#ncCurSalvar')) return enviar(base, 'Salvo.');
    });
  }

  function formulario(a) {
    var L = dv.listas, x = a || {};
    var campo = function (n, r, extra) { return '<div><label class="' + P.ROTULO + '">' + r + '</label><input name="' + n + '" value="' + esc(x[n] || '') + '" class="' + P.CAMPO + '" ' + (extra || '') + '/></div>'; };
    var area = function (n, r, extra) { return '<div class="md:col-span-2"><label class="' + P.ROTULO + '">' + r + '</label><textarea name="' + n + '" rows="3" class="' + P.CAMPO + ' h-auto py-2" ' + (extra || '') + '>' + esc(x[n] || '') + '</textarea></div>'; };
    var sel = function (n, r, lista, extra) { return '<div><label class="' + P.ROTULO + '">' + r + '</label><select name="' + n + '" class="' + P.CAMPO + '" ' + (extra || '') + '><option value="">Escolha</option>' + lista.map(function (v) { return '<option' + (x[n] === v ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') + '</select></div>'; };
    var o = P.abrirJanela(a ? 'Editar vaga' : 'Nova vaga (cadastro pela equipe)', '<form class="space-y-4"><div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
      campo('titulo', 'Título da vaga *', 'required maxlength="120"') + sel('funcao', 'Função *', L.FUNCOES, 'required') + sel('contrato', 'Contrato *', L.CONTRATOS, 'required') + campo('empresa', 'Empresa ou quem anuncia *', 'required maxlength="120"') + campo('cidade', 'Cidade *', 'required') + sel('uf', 'Estado *', L.UFS, 'required') +
      area('descricao', 'Descrição *', 'required') + area('requisitos', 'Requisitos') + campo('jornada', 'Jornada / horários') + campo('remuneracao', 'Remuneração (só se o anunciante informou)') + campo('beneficios', 'Benefícios') + campo('validadeAte', 'Vale até (AAAA-MM-DD, opcional)', 'placeholder="deixe vazio para ' + dv.diasDeValidade + ' dias"') +
      area('comoCandidatar', 'Como se candidatar (aparece no site) *', 'required maxlength="400"') + campo('contatoNome', 'Nome do responsável') + campo('contatoEmail', 'E-mail do responsável (não aparece no site)', 'type="email"') +
      '</div><label class="inline-flex items-center gap-2 text-sm"><input type="checkbox" name="priorizaNC"' + (x.priorizaNC ? ' checked' : '') + '/> Prioridade para formados da Natação Criativa</label>' +
      (a ? '' : '<label class="inline-flex items-center gap-2 text-sm"><input type="checkbox" name="publicar"/> Publicar já</label>') + '<div class="flex justify-end"><button class="' + P.BTN_PRIM + '">Salvar</button></div></form>');
    o.querySelector('form').onsubmit = async function (e) {
      e.preventDefault();
      var f = e.target, v = function (n) { return f.elements[n] ? f.elements[n].value : ''; };
      var corpo = { titulo: v('titulo'), funcao: v('funcao'), contrato: v('contrato'), empresa: v('empresa'), cidade: v('cidade'), uf: v('uf'), descricao: v('descricao'), requisitos: v('requisitos'), jornada: v('jornada'), remuneracao: v('remuneracao'), beneficios: v('beneficios'), validadeAte: v('validadeAte'), comoCandidatar: v('comoCandidatar'), contatoNome: v('contatoNome'), priorizaNC: f.elements.priorizaNC.checked };
      if (!a) corpo.contatoEmail = v('contatoEmail');
      if (!a && f.elements.publicar && f.elements.publicar.checked) corpo.status = 'publicado';
      try { await api('/api/admin/vagas' + (a ? '/' + a.id : ''), { method: a ? 'PUT' : 'POST', body: JSON.stringify(corpo) }); window.ncFecharJanela(); showToast('Vaga salva.'); carregar(); }
      catch (err) { showToast(err.message, 'error'); }
    };
  }
})();
