// Clube Certo (clube de descontos): cadastra e inativa membros e abre o app de cupons.
// Acesso por CNPJ + senha da empresa, colados em Integrações (a senha fica criptografada).
import { valorIntegracao } from './integracoes.js';

const BASES = { producao: 'https://node.clubecerto.com.br/superapp', sandbox: 'https://node.sandbox.clubecerto.com.br/superapp' };
// Os links do app do membro (/webapp) ficam em outro domínio.
const BASES_WEBAPP = { producao: 'https://integrations.clubecerto.com.br', sandbox: 'https://integrations.sandbox.clubecerto.com.br' };
export const PRODUTOS_CC = [
  ['discount', 'Descontos em lojas e serviços'],
  ['cashback', 'Cashback em compras online'],
  ['health', 'Cartão saúde'],
  ['telemedicine', 'Telemedicina (consultas online)'],
  ['pratique', 'Pratique Fitness'],
  ['pet', 'Plano pet'],
  ['funeral', 'Assistência funeral'],
  ['points', 'Programa de pontos'],
  ['lottery', 'Sorteios'],
  ['lotteryFull', 'Sorteios completos'],
  ['gamification', 'Gamificação'],
];
export const CHAVES_CC = PRODUTOS_CC.map((p) => p[0]);
const digitos = (v) => String(v ?? '').replace(/\D/g, '');

export function clubeCertoConfig() {
  const cnpj = digitos(valorIntegracao('CLUBECERTO_CNPJ'));
  const senha = String(valorIntegracao('CLUBECERTO_SENHA') || '');
  if (cnpj.length !== 14 || !senha) return null;
  const ambiente = String(valorIntegracao('CLUBECERTO_AMBIENTE') || 'sandbox').toLowerCase() === 'producao' ? 'producao' : 'sandbox';
  return { cnpj, senha, ambiente, base: BASES[ambiente], empresa: digitos(valorIntegracao('CLUBECERTO_EMPRESA_ID')) };
}

// O token da empresa não expira; guarda por servidor e renova se o Clube Certo recusar.
let sessao = null;
function idDaEmpresa(token) {
  try {
    const p = JSON.parse(Buffer.from(String(token).split('.')[1], 'base64url').toString('utf8'));
    const v = p.companyId ?? p.company_id ?? p.idCompany ?? p.company?.id ?? p.empresaId ?? null;
    return v ? String(v) : '';
  } catch { return ''; }
}
async function entrar(cfg) {
  const r = await fetch(`${cfg.base}/companyAPI/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ cnpj: cfg.cnpj, password: cfg.senha }),
    signal: AbortSignal.timeout(12000),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.token) {
    // Mostra também o que o Clube Certo respondeu (ex.: empresa suspensa), sem a senha
    let motivo = String(j?.message || j?.errorMessage || (typeof j?.error === 'string' ? j.error : '') || '').slice(0, 200);
    if (motivo && cfg.senha) motivo = motivo.split(cfg.senha).join('***');
    const e = new Error(r.status === 401 || r.status === 400 ? `O Clube Certo recusou o acesso (${cfg.ambiente === 'producao' ? 'ambiente Real' : 'ambiente de Teste'}).${motivo ? ` Resposta deles: ${motivo}` : ' Confira o CNPJ e a senha.'}` : `Clube Certo respondeu ${r.status}`);
    e.status = r.status;
    throw e;
  }
  sessao = { chave: `${cfg.base}|${cfg.cnpj}|${cfg.senha}`, token: j.token, empresa: idDaEmpresa(j.token) };
  return sessao;
}
async function chamar(caminho, init = {}, tentativa = 0) {
  const cfg = clubeCertoConfig();
  if (!cfg) throw new Error('Clube Certo não configurado em Integrações.');
  const s = sessao?.chave === `${cfg.base}|${cfg.cnpj}|${cfg.senha}` ? sessao : await entrar(cfg);
  const base = caminho.startsWith('/webapp/') ? BASES_WEBAPP[cfg.ambiente] : cfg.base;
  const r = await fetch(base + caminho, {
    ...init,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${s.token}` },
    signal: AbortSignal.timeout(15000),
  });
  if (r.status === 401 && tentativa === 0) { sessao = null; return chamar(caminho, init, 1); }
  const t = await r.text();
  let j = null;
  try { j = t ? JSON.parse(t) : null; } catch { j = t; }
  if (!r.ok) {
    const e = new Error(String(j?.message || j?.error || `Clube Certo respondeu ${r.status}`).slice(0, 200));
    e.status = r.status;
    throw e;
  }
  return j;
}
export async function empresaClubeCerto() {
  const cfg = clubeCertoConfig();
  if (!cfg) return '';
  if (cfg.empresa) return cfg.empresa;
  const s = sessao?.chave === `${cfg.base}|${cfg.cnpj}|${cfg.senha}` ? sessao : await entrar(cfg);
  return s.empresa;
}
export const produtosClubeCerto = () => chamar('/companyAPI/products');

// Cadastra ou atualiza. Todos os produtos vão marcados (true/false), para que tirar um benefício funcione.
export async function registrarNoClubeCerto(m, produtos, planoTelemedicina) {
  const corpo = { name: m.name, cpf: digitos(m.cpf), email: m.email || null, phone: digitos(m.phone) || null, birthDate: m.birth_date || null };
  for (const k of CHAVES_CC) corpo[k] = produtos.includes(k);
  if (produtos.includes('telemedicine')) corpo.plan = planoTelemedicina || 'plus';
  return chamar('/companyAPI/associate', { method: 'POST', body: JSON.stringify(corpo) });
}
export async function inativarNoClubeCerto(cpf) {
  return chamar(`/companyAPI/associate/${digitos(cpf)}`, { method: 'DELETE' });
}
// Links do app do Clube Certo já com a sessão do membro (descontos, cashback, telemedicina...)
export async function linksDoMembro(m) {
  const empresa = await empresaClubeCerto();
  if (!empresa) throw new Error('Falta o ID da empresa no Clube Certo (Integrações).');
  const q = new URLSearchParams();
  if (m.email) q.set('email', m.email);
  return chamar(`/webapp/${digitos(m.cpf)}/${empresa}?${q}`);
}
export function esquecerSessaoClubeCerto() { sessao = null; }
