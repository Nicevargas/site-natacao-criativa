// Painel: Vídeos dos educativos. Liga cada educativo citado nos treinos a um vídeo da lista de /educativos.
// O treino só mostra o botão "Ver vídeo" onde a ligação foi feita aqui. Dá para trocar ou tirar a qualquer momento.
(function () {
  var P = window.ncPainel;
  if (!P || window.__ncPainelEducativos) return;
  window.__ncPainelEducativos = true;
  var dados = { itens: [], videos: [] }, busca = '', soSem = false, limite = 30, opcoes = '';
  var CARTAO = 'bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-4';

  P.criarSecao('educativos-videos', 'Vídeos dos educativos', 'smart_display', P.cab('Vídeos dos educativos', 'Escolha o vídeo de cada educativo que aparece nos treinos. Onde houver vídeo, o treino mostra o botão "Ver vídeo". Confira o "Como fazer" antes de escolher.', '<a href="/educativos" target="_blank" rel="noopener" class="' + P.BTN_SEC + '">' + P.ic('open_in_new') + 'Ver vídeos no site</a>') +
    '<div class="flex flex-wrap items-center gap-3"><input id="ncEduMapBusca" type="search" placeholder="Buscar educativo" class="h-9 px-3 rounded-lg bg-surface-container-low text-sm flex-1 min-w-[200px]"/><label class="inline-flex items-center gap-2 text-sm"><input type="checkbox" id="ncEduMapSem"/> Mostrar só os sem vídeo</label><span id="ncEduMapConta" class="text-xs text-outline"></span></div>' +
    '<div id="ncEduMapLista" class="space-y-3 mt-3"></div><div class="text-center"><button type="button" id="ncEduMapMais" class="' + P.BTN_SEC + '">Mostrar mais</button></div>', 'clube');
  document.querySelector('.nav-btn[data-section="educativos-videos"]').addEventListener('click', carregar);

  async function carregar() {
    document.getElementById('ncEduMapLista').innerHTML = '<p class="text-sm text-outline">Carregando...</p>';
    try {
      dados = await api('/api/admin/educativos-mapa');
      var grupos = {};
      dados.videos.forEach(function (v) { (grupos[v.nado] = grupos[v.nado] || []).push(v); });
      opcoes = '<option value="">Sem vídeo</option>' + Object.keys(grupos).map(function (n) {
        return '<optgroup label="' + esc(n) + '">' + grupos[n].map(function (v) { return '<option value="' + esc(v.id) + '">' + esc(v.titulo) + '</option>'; }).join('') + '</optgroup>';
      }).join('');
      desenhar();
    } catch (e) { document.getElementById('ncEduMapLista').innerHTML = '<p class="text-sm text-error">' + esc(e.message) + '</p>'; }
  }
  function filtrados() {
    var b = busca.toLowerCase();
    return dados.itens.filter(function (i) { return (!soSem || !i.videoId) && (!b || i.nome.toLowerCase().indexOf(b) >= 0); });
  }
  function desenhar() {
    var l = filtrados(), com = dados.itens.filter(function (i) { return i.videoId; }).length;
    document.getElementById('ncEduMapConta').textContent = com + ' de ' + dados.itens.length + ' educativos com vídeo';
    document.getElementById('ncEduMapLista').innerHTML = l.slice(0, limite).map(function (i) {
      var sel = '<select data-nome="' + esc(i.nome) + '" class="' + P.CAMPO + ' max-w-md">' + opcoes.replace('value="' + esc(i.videoId) + '"', 'value="' + esc(i.videoId) + '" selected') + '</select>';
      return '<div class="' + CARTAO + ' space-y-2"><div class="flex flex-wrap items-start justify-between gap-3"><div class="min-w-0"><div class="font-display font-bold text-sm">' + esc(i.nome) + '</div><div class="text-xs text-outline">Usado em ' + i.usos + ' treinos' + (i.origem === 'app' ? ' · corretivo dos treinos do planejador' : '') + '</div></div>' + sel + '</div>' +
        (i.sugestoes && i.sugestoes.length ? '<div class="text-xs text-outline">Parecidos: ' + i.sugestoes.map(function (g) { return esc(g.titulo) + ' (' + esc(g.nado) + ')'; }).join('; ') + '</div>' : '') +
        (i.comoFazer ? '<div class="text-xs text-on-surface-variant"><span class="font-bold">Como fazer:</span> ' + esc(i.comoFazer) + '</div>' : '') + '</div>';
    }).join('') || '<p class="text-sm text-outline">Nada nesta lista.</p>';
    document.getElementById('ncEduMapMais').style.display = l.length > limite ? '' : 'none';
  }
  document.getElementById('ncEduMapBusca').addEventListener('input', function (e) { busca = e.target.value; limite = 30; desenhar(); });
  document.getElementById('ncEduMapSem').addEventListener('change', function (e) { soSem = e.target.checked; limite = 30; desenhar(); });
  document.getElementById('ncEduMapMais').addEventListener('click', function () { limite += 30; desenhar(); });
  document.getElementById('ncEduMapLista').addEventListener('change', async function (e) {
    var s = e.target.closest('select[data-nome]');
    if (!s) return;
    var nome = s.dataset.nome;
    try {
      await api('/api/admin/educativos-mapa', { method: 'PUT', body: JSON.stringify({ nome: nome, videoId: s.value }) });
      dados.itens.forEach(function (i) { if (i.nome === nome) i.videoId = s.value; });
      showToast(s.value ? 'Vídeo ligado ao educativo.' : 'Vídeo removido do educativo.');
      document.getElementById('ncEduMapConta').textContent = dados.itens.filter(function (i) { return i.videoId; }).length + ' de ' + dados.itens.length + ' educativos com vídeo';
    } catch (err) { showToast(err.message, 'error'); }
  });
})();
