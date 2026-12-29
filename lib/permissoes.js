// Regras de permissão do painel, por papel.
//   admin       → tudo
//   coordinator → opera o site e vê dados de pessoas, mas não mexe em usuários,
//                 integrações, pagamentos, privacidade nem configurações gerais
//   editor      → só cria e edita conteúdo; não exclui, não vê dados pessoais
// A checagem roda dentro do requireAdmin, então vale para TODAS as rotas /api/admin.

export const PAPEIS = ['admin', 'coordinator', 'editor'];

export const NOME_DO_PAPEL = {
  admin: 'Administrador',
  coordinator: 'Coordenador',
  editor: 'Editor',
};

// Áreas que só o administrador acessa (leitura e escrita)
const SO_ADMIN = [
  /^users(\/|$)/,
  /^settings(\/|$)/,
  /^privacy(\/|$)/,
  /^integracoes(\/|$)/,
  /^site-links(\/|$)/,
  /^certificate-model(\/|$)/,
  /^loja\/config(\/|$)/,
  /^clube\/config(\/|$)/,
  /^site\/publish(\/|$)/,
];

// Áreas com dados de pessoas (nome, e-mail, telefone): editor não vê nem altera
const DADOS_PESSOAIS = [
  /^leads(\/|$)/,
  /^inquiries(\/|$)/,
  /^cardume(\/|$)/,
  /^certificates(\/|$)/,
  /^conteudo-leads(\/|$)/,
  /^atividade(\/|$)/,
  /^atividades(\/|$)/,
  /^vagas(\/|$)/,
  /^contas/,
  /^curriculos(\/|$)/,
  /^clube\/membros(\/|$)/,
  /^loja\/pedidos/,
  /^export(\/|$)/,
  /^audit-logs(\/|$)/,
];

// Caminhos que todo usuário logado pode abrir
const LIVRES = [/^overview$/];

export function caminhoDoPainel(url) {
  const limpo = String(url || '').split('?')[0].split('#')[0];
  return limpo.replace(/^\/api\/admin\/?/, '').replace(/\/+$/, '');
}

/**
 * @returns {{ok: true} | {ok: false, motivo: string}}
 */
export function checarPermissao(papel, metodo, url) {
  const role = PAPEIS.includes(papel) ? papel : 'editor';
  if (role === 'admin') return { ok: true };

  const m = String(metodo || 'GET').toUpperCase();
  const caminho = caminhoDoPainel(url);

  if (LIVRES.some((r) => r.test(caminho))) return { ok: true };

  if (SO_ADMIN.some((r) => r.test(caminho))) {
    return { ok: false, motivo: 'Esta área é só do administrador.' };
  }

  if (role === 'coordinator') return { ok: true };

  // --- editor ---
  if (DADOS_PESSOAIS.some((r) => r.test(caminho))) {
    return { ok: false, motivo: 'O editor não acessa dados de pessoas (cadastros, pedidos, certificados).' };
  }
  if (m === 'DELETE') {
    return { ok: false, motivo: 'O editor não pode excluir. Peça a um coordenador ou ao administrador.' };
  }
  if (/\/importar$/.test(caminho)) {
    return { ok: false, motivo: 'Importações em lote são do coordenador ou do administrador.' };
  }
  return { ok: true };
}

// O que cada papel enxerga no resumo do painel (/api/admin/overview)
export function filtrarResumo(papel, resumo) {
  if (papel === 'admin') return resumo;
  const copia = { ...resumo };
  if (papel === 'coordinator') {
    copia.settings = resumo.settings;
    copia.privacyPolicy = resumo.privacyPolicy;
    return copia;
  }
  copia.leads = [];
  copia.inquiries = [];
  copia.cardumeSubscribers = [];
  copia.certificates = [];
  copia.users = [];
  copia.auditLogs = [];
  copia.settings = resumo.settings;
  return copia;
}
