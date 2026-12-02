// Painel: Clube de Vantagens. Cada benefício e cada cupom é Grátis, Pago ou Desligado.
(function () {
  var P = window.ncPainel;
  if (!P || window.__ncPainelClube) return;
  window.__ncPainelClube = true;
  var dados = null, membros = [], busca = '';
  var NIVEL = { gratis: 'Grátis', pago: 'Pago', off: 'Desligado' };
  var COR = { gratis: 'bg-emerald-100 text-emerald-800', pago: 'bg-[#FAC61C]/40 text-on-secondary-fixed', off: 'bg-surface-container text-on-surface-variant' };
  var selo = function (n, t) { return '<span class="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ' + (COR[n] || COR.off) + '">' + esc(t || NIVEL[n] || n) + '</span>'; };
  var data = function (d) { return d ? new Date(d).toLocaleDateString('pt-BR') : ''; };
  var reais = function (c) { return c ? (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : ''; };
  var CARTAO = 'bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-5 space-y-4';

  P.criarSecao('clube', 'Clube de Vantagens', 'loyalty', P.cab('Clube de Vantagens', 'Espaço grátis e pago com cupons. Escolha o que é Grátis e o que é Pago.', '<a href="/clube" target="_blank" rel="noopener" class="' + P.BTN_SEC + '">' + P.ic('open_in_new') + 'Ver página</a>') +
    '<div id="ncClubePronto"></div>' +
    '<div class="flex flex-wrap gap-1.5" id="ncClubeAbas"><button type="button" data-aba="regras" class="' + P.BTN_SEC + '">Grátis e Pago</button><button type="button" data-aba="cupons" class="' + P.BTN_SEC + '">Cupons</button><button type="button" data-aba="membros" class="' + P.BTN_SEC + '">Membros</button></div>' +
    '<div data-painel="regras" id="ncClubeRegras"></div><div data-painel="cupons" class="hidden" id="ncClubeCupons"></div><div data-painel="membros" class="hidden space-y-3" id="ncClubeMembros"></div>', 'pedidos');
  var botaoMenu = document.querySelector('.nav-btn[data-section="clube"]');
  botaoMenu.addEventListener('click', carregar);

  function aba(n) {
    document.querySelectorAll('#sec-clube [data-painel]').forEach(function (d) { d.classList.toggle('hidden', d.dataset.painel !== n); });
    document.querySelectorAll('#ncClubeAbas [data-aba]').forEach(function (b) { b.classList.toggle('ring-2', b.dataset.aba === n); b.classList.toggle('ring-primary', b.dataset.aba === n); });
    if (n === 'membros') carregarMembros();
  }
  document.getElementById('ncClubeAbas').addEventListener('click', function (e) { var b = e.target.closest('[data-aba]'); if (b) aba(b.dataset.aba); });
  aba('regras');

  function telaPronto() {
    var p = dados.pronto, itens = [
      [p.banco, 'Tabela do Clube no banco', 'Falta rodar a migração do Clube no Supabase.'],
      [p.email, 'E-mail de acesso', 'Configure o e-mail em Integrações: o membro entra por um link enviado por e-mail.'],
      [p.clubeCerto, 'Clube Certo conectado' + (p.ambienteClubeCerto ? ' (' + (p.ambienteClubeCerto === 'producao' ? 'real' : 'teste') + ')' : ''), 'Cole o CNPJ e a senha em Integrações > Clube Certo. Sem isso, só os cupons cadastrados aqui funcionam.'],
      [p.asaas, 'Assinatura pelo Asaas', 'Conecte o Asaas em Integrações para cobrar o plano pago.'],
    ];
    document.getElementById('ncClubePronto').innerHTML = '<div class="grid grid-cols-1 md:grid-cols-2 gap-2">' + itens.map(function (i) {
      return '<div class="p-3 rounded-xl text-sm flex gap-2 ' + (i[0] ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900') + '">' + P.ic(i[0] ? 'check_circle' : 'error', 'text-[18px]') + '<div><div class="font-bold">' + esc(i[1]) + '</div>' + (i[0] ? '' : '<div class="text-xs">' + esc(i[2]) + '</div>') + '</div></div>';
    }).join('') + '</div>';
  }

  function seletor(nome, valor, rotulo) {
    return '<select name="' + nome + '" aria-label="' + esc(rotulo) + '" class="h-9 px-2 rounded-lg bg-surface-container-low text-sm font-semibold">' + ['off', 'gratis', 'pago'].map(function (n) { return '<option value="' + n + '"' + (valor === n ? ' selected' : '') + '>' + NIVEL[n] + '</option>'; }).join('') + '</select>';
  }
  function telaRegras() {
    var c = dados.config;
    document.getElementById('ncClubeRegras').innerHTML = '<form class="space-y-5">' +
      '<div class="' + CARTAO + '"><div class="flex flex-wrap items-center justify-between gap-2"><h2 class="font-display font-bold">Página do Clube</h2><label class="inline-flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="ativo"' + (c.ativo ? ' checked' : '') + ' class="w-5 h-5"/>Clube aberto para cadastro</label></div>' +
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-4"><div><label class="' + P.ROTULO + '">Nome do Clube</label><input name="titulo" maxlength="120" value="' + esc(c.titulo) + '" class="' + P.CAMPO + '"/></div><div class="md:row-span-2"><label class="' + P.ROTULO + '">Chamada da página</label><textarea name="chamada" rows="4" maxlength="600" placeholder="Ex.: Descontos em lojas, farmácias e serviços para quem vive a natação." class="w-full p-3 rounded-lg bg-surface-container-low text-sm outline-none focus:ring-2 focus:ring-primary">' + esc(c.chamada) + '</textarea></div></div></div>' +
      '<div class="' + CARTAO + '"><div><h2 class="font-display font-bold">Plano pago</h2><p class="text-xs text-on-surface-variant">Assinatura recorrente no Asaas (Pix, boleto ou cartão). Deixe vazio o plano que não quiser oferecer.</p></div><div class="grid grid-cols-1 md:grid-cols-2 gap-4"><div><label class="' + P.ROTULO + '">Mensal (R$)</label><input name="precoMensal" inputmode="decimal" placeholder="Ex.: 19,90" value="' + reais(c.precoMensal) + '" class="' + P.CAMPO + '"/></div><div><label class="' + P.ROTULO + '">Anual (R$)</label><input name="precoAnual" inputmode="decimal" placeholder="Ex.: 199,00" value="' + reais(c.precoAnual) + '" class="' + P.CAMPO + '"/></div></div></div>' +
      '<div class="' + CARTAO + '"><div><h2 class="font-display font-bold">Benefícios do Clube Certo</h2><p class="text-xs text-on-surface-variant">Grátis: todo membro cadastrado recebe. Pago: só quem assina. Liberar só o que o contrato com o Clube Certo inclui. Ao mudar, os membros são atualizados no Clube Certo aos poucos.</p></div><div class="divide-y divide-surface-container">' +
      dados.produtos.map(function (p) {
        return '<div class="py-2.5 flex flex-wrap items-center justify-between gap-2"><span class="text-sm font-semibold">' + esc(p.nome) + '</span><div class="flex items-center gap-2">' + (p.chave === 'telemedicine' ? '<select name="planoTelemedicina" aria-label="Plano de telemedicina" class="h-9 px-2 rounded-lg bg-surface-container-low text-sm">' + ['plus', 'pro', 'premium'].map(function (x) { return '<option value="' + x + '"' + (c.planoTelemedicina === x ? ' selected' : '') + '>Plano ' + x + '</option>'; }).join('') + '</select>' : '') + seletor('b_' + p.chave, c.beneficios[p.chave], p.nome) + '</div></div>';
      }).join('') + '</div></div>' +
      '<div class="flex justify-end"><button class="' + P.BTN_PRIM + '">' + P.ic('save') + 'Salvar regras</button></div></form>';
    document.querySelector('#ncClubeRegras form').onsubmit = async function (e) {
      e.preventDefault();
      var f = e.target, b = f.querySelector('button.bg-primary'), corpo = { ativo: f.ativo.checked, titulo: f.titulo.value, chamada: f.chamada.value, precoMensal: f.precoMensal.value, precoAnual: f.precoAnual.value, planoTelemedicina: f.planoTelemedicina ? f.planoTelemedicina.value : undefined, beneficios: {} };
      dados.produtos.forEach(function (p) { corpo.beneficios[p.chave] = f['b_' + p.chave].value; });
      b.disabled = true;
      try { var r = await api('/api/admin/clube/config', { method: 'PUT', body: JSON.stringify(corpo) }); dados.config = r.config; telaRegras(); showToast('Regras do Clube salvas.'); }
      catch (err) { showToast(err.message, 'error'); b.disabled = false; }
    };
  }

  function telaCupons() {
    var lista = dados.config.cupons || [];
    document.getElementById('ncClubeCupons').innerHTML = '<div class="flex flex-wrap items-center justify-between gap-2 mb-3"><p class="text-sm text-on-surface-variant">Cupons de parceiros seus. Quem não tem acesso vê o cupom com cadeado, sem o código.</p><button type="button" data-novo class="' + P.BTN_PRIM + '">' + P.ic('add') + 'Novo cupom</button></div>' +
      '<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">' + (lista.map(function (c) {
        var vencido = c.validade && c.validade < new Date().toISOString().slice(0, 10);
        return '<div class="bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-4 flex flex-col gap-2' + (c.ativo && !vencido ? '' : ' opacity-60') + '"><div class="flex items-start gap-3">' + (c.imagem ? '<img alt="" src="' + esc(c.imagem) + '" class="w-14 h-14 rounded-lg object-contain bg-surface-container-low flex-shrink-0"/>' : '') + '<div class="min-w-0"><div class="text-xs font-bold text-outline">' + esc(c.parceiro) + '</div><div class="font-display font-bold">' + esc(c.titulo) + '</div>' + (c.desconto ? '<div class="text-sm font-extrabold text-primary">' + esc(c.desconto) + '</div>' : '') + '</div></div><div class="flex flex-wrap gap-1.5">' + selo(c.nivel) + (c.ativo ? '' : selo('off', 'Pausado')) + (vencido ? selo('off', 'Vencido') : c.validade ? selo('off', 'Até ' + c.validade.split('-').reverse().join('/')) : '') + '</div>' + (c.codigo ? '<div class="text-xs">Código: <b>' + esc(c.codigo) + '</b></div>' : '') + '<div class="flex justify-end gap-1 mt-auto"><button type="button" data-editar="' + esc(c.id) + '" class="px-2.5 py-1 rounded bg-surface-container-low text-xs font-bold text-primary">Editar</button><button type="button" data-excluir="' + esc(c.id) + '" class="px-2.5 py-1 text-xs font-bold text-error">Excluir</button></div></div>';
      }).join('') || '<p class="text-sm text-outline">Nenhum cupom cadastrado ainda.</p>') + '</div>';
  }
  document.getElementById('ncClubeCupons').addEventListener('click', async function (e) {
    var t = e.target.closest('button');
    if (!t) return;
    if (t.hasAttribute('data-novo')) return janelaCupom(null);
    if (t.dataset.editar) return janelaCupom(t.dataset.editar);
    if (t.dataset.excluir) {
      if (t.dataset.confirmando !== '1') { t.dataset.confirmando = '1'; t.textContent = 'Clique de novo para excluir'; return; }
      try { var r = await api('/api/admin/clube/cupons/' + encodeURIComponent(t.dataset.excluir), { method: 'DELETE' }); dados.config.cupons = r.cupons; telaCupons(); showToast('Cupom excluído.'); }
      catch (err) { showToast(err.message, 'error'); }
    }
  });
  function janelaCupom(id) {
    var c = (dados.config.cupons || []).find(function (x) { return x.id === id; }) || { nivel: 'pago', ativo: true };
    var campo = function (n, r, v, extra) { return '<div><label class="' + P.ROTULO + '">' + esc(r) + '</label><input name="' + n + '" value="' + esc(v || '') + '" class="' + P.CAMPO + '" ' + (extra || '') + '/></div>'; };
    var o = P.abrirJanela(id ? 'Editar cupom' : 'Novo cupom', '<form class="space-y-4"><div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
      campo('parceiro', 'Parceiro (loja ou marca)', c.parceiro, 'required maxlength="120"') + campo('titulo', 'Título do cupom', c.titulo, 'required maxlength="160" placeholder="Ex.: 15% em óculos de natação"') +
      campo('desconto', 'Destaque do desconto', c.desconto, 'maxlength="40" placeholder="Ex.: 15% OFF"') + campo('codigo', 'Código do cupom', c.codigo, 'maxlength="80" placeholder="Ex.: NATACAO15"') +
      campo('link', 'Link do desconto (opcional)', c.link, 'type="url" placeholder="https://"') + campo('categoria', 'Categoria (opcional)', c.categoria, 'maxlength="60" placeholder="Ex.: Equipamentos"') +
      campo('validade', 'Válido até (opcional)', c.validade, 'type="date"') +
      '<div><label class="' + P.ROTULO + '">Quem pode usar</label><select name="nivel" class="' + P.CAMPO + '"><option value="gratis"' + (c.nivel === 'gratis' ? ' selected' : '') + '>Grátis (todo membro)</option><option value="pago"' + (c.nivel === 'pago' ? ' selected' : '') + '>Pago (só assinantes)</option></select></div></div>' +
      '<div><label class="' + P.ROTULO + '">Como usar / regras</label><textarea name="descricao" rows="3" maxlength="800" class="w-full p-3 rounded-lg bg-surface-container-low text-sm outline-none focus:ring-2 focus:ring-primary">' + esc(c.descricao || '') + '</textarea></div>' +
      P.campoFoto('imagem', 'Logo ou imagem do parceiro', c.imagem, 'clube') +
      '<label class="inline-flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="ativo"' + (c.ativo !== false ? ' checked' : '') + ' class="w-5 h-5"/>Mostrar no site</label>' +
      '<div class="flex justify-end"><button class="' + P.BTN_PRIM + '">Salvar cupom</button></div></form>');
    o.querySelector('form').onsubmit = async function (e) {
      e.preventDefault();
      var f = e.target, corpo = {};
      ['parceiro', 'titulo', 'desconto', 'codigo', 'link', 'categoria', 'validade', 'nivel', 'descricao', 'imagem'].forEach(function (k) { corpo[k] = f[k].value; });
      corpo.ativo = f.ativo.checked;
      try {
        var r = await api('/api/admin/clube/cupons' + (id ? '/' + encodeURIComponent(id) : ''), { method: id ? 'PUT' : 'POST', body: JSON.stringify(corpo) });
        dados.config.cupons = r.cupons; ncFecharJanela(); telaCupons(); showToast('Cupom salvo.');
      } catch (err) { showToast(err.message, 'error'); }
    };
  }

  function telaMembros() {
    var q = busca.toLowerCase();
    var v = membros.filter(function (m) { return !q || (m.nome + ' ' + m.email).toLowerCase().indexOf(q) > -1; });
    var pagos = membros.filter(function (m) { return m.nivel === 'pago'; }).length;
    document.getElementById('ncClubeMembros').innerHTML = '<div class="grid grid-cols-3 gap-3">' + [['Membros', membros.length], ['No plano pago', pagos], ['No grátis', membros.length - pagos]].map(function (c) { return '<div class="bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-4"><div class="text-[11px] font-bold uppercase text-outline">' + c[0] + '</div><div class="font-display font-extrabold text-xl text-on-secondary-fixed mt-1">' + c[1] + '</div></div>'; }).join('') + '</div>' +
      '<div class="flex gap-2"><input id="ncClubeBusca" value="' + esc(busca) + '" aria-label="Buscar membro" placeholder="Buscar por nome ou e-mail" class="flex-1 h-10 px-3 rounded-lg bg-surface-container-low text-sm outline-none"/><button type="button" id="ncClubeAtualizar" class="' + P.BTN_SEC + '">' + P.ic('refresh') + 'Atualizar</button></div>' +
      '<div class="' + P.caixa + '"><table class="w-full text-left text-sm"><thead><tr class="bg-surface-container-low text-[11px] font-display font-extrabold uppercase text-on-surface-variant"><th class="py-3 px-4">Membro</th><th class="py-3 px-4">Plano</th><th class="py-3 px-4">Clube Certo</th><th class="py-3 px-4"></th></tr></thead><tbody>' +
      (v.map(function (m) {
        return '<tr class="border-t border-surface-container"><td class="py-3 px-4"><div class="font-semibold">' + esc(m.nome) + '</div><div class="text-xs text-outline">' + esc(m.email) + ' · ' + esc(m.cpf) + '</div></td><td class="py-3 px-4">' + (m.status !== 'ativo' ? selo('off', m.status === 'pendente' ? 'Não confirmou o e-mail' : 'Bloqueado') : selo(m.nivel)) + (m.nivel === 'pago' ? '<div class="text-[11px] text-outline mt-1">' + (m.cortesia ? 'Cortesia' : esc(m.ciclo + ' ' + m.valor)) + ' até ' + esc(data(m.pagoAte)) + '</div>' : '') + '</td><td class="py-3 px-4 text-xs">' + (m.erro ? '<span class="text-error font-semibold">' + esc(m.erro) + '</span>' : m.clubeCerto ? '<span class="text-emerald-700 font-semibold">Ativo</span>' : '<span class="text-outline">Sem benefícios</span>') + '</td><td class="py-3 px-4 text-right"><button type="button" data-membro="' + esc(m.id) + '" class="px-2.5 py-1 rounded bg-surface-container-low text-xs font-bold text-primary">Abrir</button></td></tr>';
      }).join('') || '<tr><td colspan="4" class="py-6 px-4 text-sm text-outline">Nenhum membro ainda.</td></tr>') + '</tbody></table></div>';
    var i = document.getElementById('ncClubeBusca');
    i.oninput = function () { busca = i.value; telaMembros(); var n = document.getElementById('ncClubeBusca'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
    document.getElementById('ncClubeAtualizar').onclick = carregarMembros;
  }
  document.getElementById('ncClubeMembros').addEventListener('click', function (e) { var b = e.target.closest('[data-membro]'); if (b) janelaMembro(b.dataset.membro); });
  function janelaMembro(id) {
    var m = membros.find(function (x) { return x.id === id; });
    if (!m) return;
    var o = P.abrirJanela(m.nome, '<div class="text-sm space-y-1"><div>' + esc(m.email) + (m.telefone ? ' · ' + esc(m.telefone) : '') + '</div><div>CPF ' + esc(m.cpf) + ' · desde ' + esc(data(m.criadoEm)) + '</div><div>' + selo(m.nivel) + ' ' + (m.assinatura ? '<span class="text-xs text-outline">Assinatura ' + esc(m.ciclo) + ' ' + esc(m.valor) + ' (' + esc(m.assinatura === 'ACTIVE' ? 'ativa' : 'cancelada') + ')</span>' : '') + '</div>' + (m.produtos.length ? '<div class="text-xs text-outline">No Clube Certo: ' + esc(m.produtos.join(', ')) + '</div>' : '') + '</div>' +
      '<form class="space-y-3 border-t border-surface-container pt-3"><div><label class="' + P.ROTULO + '">Dar plano pago de cortesia até</label><input type="date" name="cortesiaAte" value="' + (m.cortesia && m.pagoAte ? new Date(m.pagoAte).toISOString().slice(0, 10) : '') + '" class="' + P.CAMPO + '"/><p class="text-[11px] text-outline mt-1">Ex.: para quem comprou uma formação. Vazio e salvar encerra a cortesia. Não mexe na assinatura do Asaas.</p></div><div class="flex justify-end"><button class="' + P.BTN_PRIM + '">Salvar cortesia</button></div></form>' +
      '<div class="flex flex-wrap gap-2 border-t border-surface-container pt-3"><button type="button" data-acao="sincronizar" class="' + P.BTN_SEC + '">' + P.ic('sync') + 'Atualizar no Clube Certo</button>' + (m.status === 'bloqueado' ? '<button type="button" data-acao="ativo" class="' + P.BTN_SEC + '">Reativar membro</button>' : '<button type="button" data-acao="bloqueado" class="' + P.BTN_SEC + ' text-error">Bloquear membro</button>') + '</div>' +
      '<details class="text-xs text-on-surface-variant"><summary class="cursor-pointer font-bold">Histórico</summary><div class="mt-2 space-y-1">' + (m.historico || []).slice().reverse().map(function (h) { return '<div>' + esc(new Date(h.em).toLocaleString('pt-BR')) + ' · ' + esc(h.quem) + ': ' + esc(h.texto) + '</div>'; }).join('') + '</div></details>');
    var trocar = function (novo) { membros = membros.map(function (x) { return x.id === novo.id ? novo : x; }); telaMembros(); janelaMembro(novo.id); };
    o.querySelector('form').onsubmit = async function (e) {
      e.preventDefault();
      try { var r = await api('/api/admin/clube/membros/' + id, { method: 'PATCH', body: JSON.stringify({ cortesiaAte: e.target.cortesiaAte.value || null }) }); trocar(r.membro); showToast('Cortesia salva.'); }
      catch (err) { showToast(err.message, 'error'); }
    };
    o.addEventListener('click', async function (e) {
      var t = e.target.closest('[data-acao]');
      if (!t) return;
      if (t.dataset.acao === 'bloqueado' && t.dataset.confirmando !== '1') { t.dataset.confirmando = '1'; t.textContent = 'Clique de novo para bloquear'; return; }
      t.disabled = true;
      try {
        var r = t.dataset.acao === 'sincronizar'
          ? await api('/api/admin/clube/membros/' + id + '/sincronizar', { method: 'POST' })
          : await api('/api/admin/clube/membros/' + id, { method: 'PATCH', body: JSON.stringify({ status: t.dataset.acao }) });
        trocar(r.membro); showToast(r.membro.erro ? r.membro.erro : 'Atualizado.', r.membro.erro ? 'error' : undefined);
      } catch (err) { t.disabled = false; showToast(err.message, 'error'); }
    });
  }
  async function carregarMembros() {
    var alvo = document.getElementById('ncClubeMembros');
    if (!membros.length) alvo.innerHTML = '<p class="text-sm text-outline">Carregando...</p>';
    try { membros = (await api('/api/admin/clube/membros')).membros; telaMembros(); }
    catch (e) { alvo.innerHTML = '<p class="text-sm font-semibold text-error">' + esc(e.message) + '</p>'; }
  }
  async function carregar() {
    try { dados = await api('/api/admin/clube'); telaPronto(); telaRegras(); telaCupons(); }
    catch (e) { document.getElementById('ncClubeRegras').innerHTML = '<p class="text-sm font-semibold text-error">' + esc(e.message) + '</p>'; }
  }
})();
