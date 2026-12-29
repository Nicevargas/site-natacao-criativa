// Alunos Criativos: biblioteca colaborativa de atividades (jogos, brincadeiras, dinâmicas, planos e aulas temáticas).
// Tudo que a comunidade envia entra como PENDENTE e só aparece no site depois que a equipe aprova.
// Os dados ficam em db.activities (arquivo do painel). Só este arquivo conhece o formato: se um dia for
// para uma tabela própria no Supabase, as páginas e o painel não mudam.
import crypto from 'node:crypto';
import { contaDaRequisicao } from './contas.js';

export const TIPOS = ['Exercício', 'Jogo', 'Brincadeira', 'Dinâmica', 'Plano de aula', 'Aula temática'];
export const FAIXAS = ['Bebês', '3 a 6 anos', '6 a 9 anos', '9 a 12 anos', 'Adolescentes', 'Adultos', 'Idosos', 'Inclusão'];
export const OBJETIVOS = ['Adaptação', 'Segurança', 'Flutuação', 'Respiração', 'Propulsão', 'Coordenação', 'Autonomia', 'Socialização', 'Inclusão'];
export const MOMENTOS = ['Aquecimento', 'Parte principal', 'Finalização'];
export const LOCAIS = ['Piscina rasa', 'Piscina funda', 'Espaço externo', 'Sala de aula', 'Águas abertas'];
export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
export const STATUS = {
  pendente: 'Pendente',
  em_analise: 'Em análise',
  ajustes: 'Ajustes solicitados',
  publicado: 'Publicado',
  reprovado: 'Reprovado',
  arquivado: 'Arquivado',
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ID = () => crypto.randomUUID().slice(0, 8);
const txt = (v, max = 300) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ').trim().slice(0, max);
const urlExterna = (v) => { const u = txt(v, 500); return /^https:\/\//i.test(u) ? u : ''; };
const daLista = (v, opcoes) => (Array.isArray(v) ? v : [v]).map((x) => txt(x, 60)).filter((x) => opcoes.includes(x));
const um = (v, opcoes) => (opcoes.includes(txt(v, 60)) ? txt(v, 60) : '');
const tirarAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const fazerSlug = (s) => tirarAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'atividade';

// Campos de conteúdo (iguais para o envio da comunidade e para o cadastro da equipe)
function conteudo(b = {}) {
  return {
    titulo: txt(b.titulo, 120),
    tipo: um(b.tipo, TIPOS),
    descricao: txt(b.descricao, 1500),
    objetivoPedagogico: txt(b.objetivoPedagogico, 800),
    passoAPasso: txt(b.passoAPasso, 3000),
    adaptacao: txt(b.adaptacao, 1200),
    resultado: txt(b.resultado, 800),
    faixas: daLista(b.faixas, FAIXAS),
    objetivos: daLista(b.objetivos, OBJETIVOS),
    momento: um(b.momento, MOMENTOS),
    local: um(b.local, LOCAIS),
    materiais: txt(b.materiais, 600),
    quantidadeAlunos: txt(b.quantidadeAlunos, 60),
    duracao: txt(b.duracao, 60),
    seguranca: txt(b.seguranca, 1200),
    tema: txt(b.tema, 80),
    mesRecomendado: txt(b.mesRecomendado, 40),
    linkApoio: urlExterna(b.linkApoio),
    autorNome: txt(b.autorNome, 80),
    autorCidade: txt(b.autorCidade, 80),
    autorUF: um(String(b.autorUF || '').toUpperCase(), UFS),
    autorVinculo: txt(b.autorVinculo, 80),
  };
}

function faltando(c) {
  const f = [];
  if (!c.titulo) f.push('o nome da atividade');
  if (!c.tipo) f.push('o tipo');
  if (!c.descricao) f.push('a descrição');
  if (!c.passoAPasso) f.push('o passo a passo');
  if (!c.faixas.length) f.push('a faixa etária');
  if (!c.momento) f.push('o momento da aula');
  if (!c.seguranca) f.push('os cuidados de segurança');
  if (!c.autorNome) f.push('o seu nome');
  if (!c.autorCidade || !c.autorUF) f.push('a cidade e o estado');
  return f;
}

function slugUnico(db, titulo, idAtual = '') {
  const base = fazerSlug(titulo);
  const usados = new Set((db.activities || []).filter((a) => a.id !== idAtual).map((a) => a.slug));
  let s = base, n = 2;
  while (usados.has(s)) s = `${base}-${n++}`;
  return s;
}

// Versão pública: nunca devolve e-mail nem dados internos
export function publica(a) {
  const { autorEmail, consentimento, historico, motivo, ip, ...resto } = a;
  return { ...resto, assinatura: `${a.autorNome} - ${a.autorCidade}/${a.autorUF}` };
}
// O que o autor logado vê dos próprios envios (nunca dados internos da equipe)
const propria = (a) => ({
  id: a.id, slug: a.slug, status: a.status, statusNome: STATUS[a.status] || a.status, motivo: a.motivo || '', criadoEm: a.criadoEm, atualizadoEm: a.atualizadoEm,
  editavel: ['pendente', 'ajustes'].includes(a.status), historico: (a.historico || []).map((h) => ({ em: h.em, para: STATUS[h.para] || h.para, motivo: h.motivo || '' })),
  ...Object.fromEntries(CAMPOS.map((k) => [k, a[k]])),
});
const CAMPOS = ['titulo', 'tipo', 'descricao', 'objetivoPedagogico', 'passoAPasso', 'adaptacao', 'resultado', 'faixas', 'objetivos', 'momento', 'local', 'materiais', 'quantidadeAlunos', 'duracao', 'seguranca', 'linkApoio', 'autorNome', 'autorVinculo', 'autorCidade', 'autorUF'];

// Quando a conta é excluída: tira do site o que a pessoa enviou e apaga o vínculo e o e-mail
export function desvincularAtividades(db, contaId) {
  const agora = new Date().toISOString();
  for (const a of db.activities || []) {
    if (a.contaId !== contaId) continue;
    if (a.status !== 'arquivado') { a.historico = [...(a.historico || []), { em: agora, de: a.status, para: 'arquivado', por: 'sistema', motivo: 'Conta do autor excluída' }]; a.status = 'arquivado'; }
    a.contaId = ''; a.autorEmail = '';
  }
}

export const publicadas = (db) =>
  (db.activities || []).filter((a) => a.status === 'publicado').sort((x, y) => (y.destaque ? 1 : 0) - (x.destaque ? 1 : 0) || String(y.publicadoEm || '').localeCompare(String(x.publicadoEm || ''))).map(publica);

export function registrarAtividades(app, { requireAdmin, readDb, writeDb, appendAuditLog }) {
  // Limite simples de envios por visitante (por instância do servidor)
  const recentes = new Map();
  const limitar = (chave) => {
    const agora = Date.now();
    const lista = (recentes.get(chave) || []).filter((t) => agora - t < 3600e3);
    if (lista.length >= 5) return false;
    lista.push(agora); recentes.set(chave, lista);
    return true;
  };

  app.get('/api/public/atividades', (req, res) => {
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ atividades: publicadas(readDb()) });
  });

  app.post('/api/public/atividades/enviar', (req, res) => {
    const b = req.body || {};
    if (b.website) return res.status(201).json({ ok: true }); // campo-isca contra robôs
    const ip = String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim();
    if (!limitar(ip || 'sem-ip')) return res.status(429).json({ error: 'Você já enviou várias ideias agora. Tente de novo mais tarde.' });
    const c = conteudo(b);
    const db = readDb();
    const conta = contaDaRequisicao(req, db); // quem está logado acompanha o envio em Minha área
    const email = conta ? conta.email : txt(b.autorEmail, 200).toLowerCase();
    const f = faltando(c);
    if (f.length) return res.status(400).json({ error: `Falta preencher: ${f.join(', ')}.` });
    if (!EMAIL.test(email)) return res.status(400).json({ error: 'Informe um e-mail válido. Ele não aparece no site.' });
    if (b.consentimento !== true) return res.status(400).json({ error: 'É preciso confirmar a autorização de uso e a Política de Privacidade.' });
    db.activities = db.activities || [];
    const agora = new Date().toISOString();
    const item = {
      id: `ati-${ID()}`, slug: slugUnico(db, c.titulo), ...c, autorEmail: email, contaId: conta ? conta.id : '', origem: 'comunidade', status: 'pendente', motivo: '', destaque: false,
      consentimento: { aceitoEm: agora, texto: 'Autorizo o uso do conteúdo enviado, com meu nome, cidade e estado, e confirmo que tenho autorização para o material que anexei por link. Li a Política de Privacidade.' },
      criadoEm: agora, atualizadoEm: agora, publicadoEm: '', historico: [{ em: agora, de: '', para: 'pendente', por: 'autor', motivo: 'Enviado pelo site' }],
    };
    db.activities.unshift(item);
    writeDb(db);
    res.status(201).json({ ok: true });
  });

  // ---------- autor logado (Minha área) ----------
  const doAutor = (req, res) => {
    res.set('Cache-Control', 'no-store');
    const db = readDb();
    const conta = contaDaRequisicao(req, db);
    if (!conta) { res.status(401).json({ error: 'Você não está logado.' }); return {}; }
    return { db, conta };
  };

  app.get('/api/conta/atividades', (req, res) => {
    const { db, conta } = doAutor(req, res); if (!conta) return;
    res.json({ items: (db.activities || []).filter((a) => a.contaId === conta.id).map(propria), listas: { TIPOS, FAIXAS, OBJETIVOS, MOMENTOS, LOCAIS, UFS } });
  });

  // O autor ajusta o que ainda não foi publicado e reenvia para análise. Publicado só a equipe muda (senão pularia a aprovação).
  app.put('/api/conta/atividades/:id', (req, res) => {
    const { db, conta } = doAutor(req, res); if (!conta) return;
    const a = (db.activities || []).find((x) => x.id === req.params.id && x.contaId === conta.id);
    if (!a) return res.status(404).json({ error: 'Atividade não encontrada.' });
    if (!['pendente', 'ajustes'].includes(a.status)) return res.status(400).json({ error: 'Esta atividade já está em análise ou publicada. Para mudar algo, fale com a equipe.' });
    const c = conteudo({ ...a, ...req.body });
    const f = faltando(c);
    if (f.length) return res.status(400).json({ error: `Falta preencher: ${f.join(', ')}.` });
    const agora = new Date().toISOString();
    Object.assign(a, c);
    a.historico = [...(a.historico || []), { em: agora, de: a.status, para: 'pendente', por: 'autor', motivo: a.status === 'ajustes' ? 'Autor ajustou e reenviou' : 'Autor editou' }];
    a.status = 'pendente'; a.motivo = ''; a.atualizadoEm = agora;
    writeDb(db);
    res.json(propria(a));
  });

  // O autor pode tirar a própria atividade do site quando quiser (fica arquivada, não é apagada)
  app.post('/api/conta/atividades/:id/retirar', (req, res) => {
    const { db, conta } = doAutor(req, res); if (!conta) return;
    const a = (db.activities || []).find((x) => x.id === req.params.id && x.contaId === conta.id);
    if (!a) return res.status(404).json({ error: 'Atividade não encontrada.' });
    if (a.status !== 'arquivado') {
      const agora = new Date().toISOString();
      a.historico = [...(a.historico || []), { em: agora, de: a.status, para: 'arquivado', por: 'autor', motivo: 'Retirado pelo autor' }];
      a.status = 'arquivado'; a.atualizadoEm = agora;
      writeDb(db);
    }
    res.json(propria(a));
  });

  // ---------- painel ----------
  app.get('/api/admin/atividades', requireAdmin, (req, res) => {
    res.json({ items: readDb().activities || [], status: STATUS, listas: { TIPOS, FAIXAS, OBJETIVOS, MOMENTOS, LOCAIS, UFS } });
  });

  // Cadastro oficial feito pela equipe
  app.post('/api/admin/atividades', requireAdmin, (req, res) => {
    const c = conteudo(req.body);
    const f = faltando(c);
    if (f.length) return res.status(400).json({ error: `Falta preencher: ${f.join(', ')}.` });
    const db = readDb();
    db.activities = db.activities || [];
    const agora = new Date().toISOString();
    const publicar = req.body?.status === 'publicado';
    const item = {
      id: `ati-${ID()}`, slug: slugUnico(db, c.titulo), ...c, autorEmail: '', origem: 'oficial', status: publicar ? 'publicado' : 'pendente', motivo: '', destaque: false,
      criadoEm: agora, atualizadoEm: agora, publicadoEm: publicar ? agora : '', historico: [{ em: agora, de: '', para: publicar ? 'publicado' : 'pendente', por: req.adminUser?.email || 'equipe', motivo: 'Cadastro oficial' }],
    };
    db.activities.unshift(item);
    appendAuditLog(db, req.adminUser, 'created', 'atividades', `Atividade "${item.titulo}" cadastrada (${item.status}).`);
    writeDb(db);
    res.status(201).json(item);
  });

  // Editar e decidir: aprovar, pedir ajustes, reprovar, arquivar. Nunca apaga; guarda o histórico.
  app.put('/api/admin/atividades/:id', requireAdmin, (req, res) => {
    const db = readDb();
    const a = (db.activities || []).find((x) => x.id === req.params.id);
    if (!a) return res.status(404).json({ error: 'Atividade não encontrada.' });
    const b = req.body || {};
    const agora = new Date().toISOString();
    if (b.titulo !== undefined) {
      const c = conteudo({ ...a, ...b });
      const f = faltando(c);
      if (f.length) return res.status(400).json({ error: `Falta preencher: ${f.join(', ')}.` });
      Object.assign(a, c);
    }
    if (b.destaque !== undefined) a.destaque = Boolean(b.destaque);
    if (b.status !== undefined && b.status !== a.status) {
      if (!STATUS[b.status]) return res.status(400).json({ error: 'Situação inválida.' });
      const motivo = txt(b.motivo, 500);
      if (['ajustes', 'reprovado'].includes(b.status) && !motivo) return res.status(400).json({ error: 'Escreva o motivo para o autor.' });
      a.historico = [...(a.historico || []), { em: agora, de: a.status, para: b.status, por: req.adminUser?.email || 'equipe', motivo }];
      a.status = b.status;
      a.motivo = motivo;
      if (b.status === 'publicado' && !a.publicadoEm) a.publicadoEm = agora;
    }
    a.atualizadoEm = agora;
    appendAuditLog(db, req.adminUser, 'updated', 'atividades', `Atividade "${a.titulo}": ${STATUS[a.status]}.`);
    writeDb(db);
    res.json(a);
  });
}
