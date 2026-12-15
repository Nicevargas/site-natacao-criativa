// Esconde no painel o que o papel da pessoa não pode usar (o servidor também bloqueia).
(function () {
  'use strict';
  var NOMES = { admin: 'Administrador', coordinator: 'Coordenador', editor: 'Editor' };
  var ESCONDER = {
    coordinator: ['usuarios', 'configuracoes', 'integracoes'],
    editor: ['usuarios', 'configuracoes', 'integracoes', 'comunidade', 'atividade', 'leads', 'cadastros-conteudo', 'pedidos', 'clube']
  };
  var papel = null;

  function aplicar() {
    if (!papel) return;
    var lista = ESCONDER[papel] || [];
    document.querySelectorAll('.nav-btn').forEach(function (b) {
      if (lista.indexOf(b.dataset.section) !== -1) b.style.display = 'none';
    });
    var rotulo = document.getElementById('adminUserRole');
    if (rotulo && NOMES[papel] && rotulo.textContent.indexOf(NOMES[papel]) === -1) {
      rotulo.textContent = NOMES[papel] + (rotulo.textContent.indexOf('Supabase') !== -1 ? ' · Supabase Auth' : '');
    }
    if (papel !== 'admin') {
      document.querySelectorAll('[onclick*="configuracoes"]').forEach(function (b) { b.style.display = 'none'; });
    }
  }

  fetch('/api/auth/me', { credentials: 'include' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || !d.user) return;
      papel = d.user.role;
      aplicar();
      var barra = document.getElementById('adminSidebar');
      if (barra) new MutationObserver(aplicar).observe(barra, { childList: true, subtree: true });
      setTimeout(aplicar, 1500);
    })
    .catch(function () {});
})();
