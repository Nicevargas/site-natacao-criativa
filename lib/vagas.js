// Banco de Vagas: vagas para profissionais da natação + banco de currículos.
// - Vagas enviadas por empresas/profissionais entram como PENDENTES e só aparecem no site depois da aprovação da equipe.
// - Currículos NUNCA aparecem no site. Ficam só no painel, para a equipe analisar e, com autorização da pessoa,
//   indicar para vagas. Formados da Natação Criativa só recebem o selo depois que a equipe confere.
// Os dados ficam em db.vagas e db.curriculos (arquivo do painel). Nada é apagado: a equipe arquiva.
import crypto from 'node:crypto';

export const FUNCOES = ['Professor(a) de natação', 'Instrutor(a) / auxiliar', 'Coordenador(a) de natação', 'Salva-vidas', 'Personal de natação', 'Professor(a) de hidroginástica', 'Professor(a) de natação para bebês', 'Natação adaptada / inclusão', 'Comercial / recepção', 'Outra função'];
export const CONTRATOS = ['CLT', 'PJ / autônomo', 'Estágio', 'Temporário', 'Voluntário', 'A combinar'];
export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
export const STATUS_VAGA = {
  pendente: 'Pendente',
  em_analise: 'Em análise',
  ajustes: 'Ajustes solicitados',
  publicado: 'Publicada',
  reprovado: 'Reprovada',
  arquivado: 'Arquivada',
};
export const STATUS_CURRICULO = {
  pendente: 'Novo',
  em_analise: 'Em análise',
  aprovado: 'Aprovado no banco',
  arquivado: 'Arquivado',
};
export const DIAS_DE_VALIDADE = 60;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ID = () => crypto.randomUUID().slice(0, 8);
const txt = (v, max = 300) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ').trim().slice(0, max);
const urlExterna = (v) => { const u = txt(v, 500); return /^https:\/\//i.test(u) ? u : ''; };
const daLista = (v, opcoes) => (Array.isArray(v) ? v : [v]).map((x) => txt(x, 80)).filter((x) => opcoes.includes(x));
const um = (v, opcoes) => (opcoes.includes(txt(v, 80)) ? txt(v, 80) : '');
const tirarAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const fazerSlug = (s) => tirarAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'vaga';
const dataIso = (v) => { const d = txt(v, 10); return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : ''; };
const hoje = () => new Date().toISOString().slice(0, 10);
const maisDias = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

function conteudoVaga(b = {}) {
  return {
    titulo: txt(b.titulo, 120),
    funcao: um(b.funcao, FUNCOES),
    contrato: um(b.contrato, CONTRATOS),
    empresa: txt(b.empresa, 120),
    cidade: txt(b.cidade, 80),
    uf: um(String(b.uf || '').toUpperCase(), UFS),
    descricao: txt(b.descricao, 2000),
    requisitos: txt(b.requisitos, 1200),
    jornada: txt(b.jornada, 200),
    remuneracao: txt(b.remuneracao, 200), // só o que o anunciante informou; pode ficar vazio
    beneficios: txt(b.beneficios, 400),
    comoCandidatar: txt(b.comoCandidatar, 400),
    priorizaNC: b.priorizaNC === true || b.priorizaNC === 'true',
    validadeAte: dataIso(b.validadeAte),
    contatoNome: txt(b.contatoNome, 80),
  };
}

function faltandoVaga(c) {
  const f = [];
  if (!c.titulo) f.push('o título da vaga');
  if (!c.funcao) f.push('a função');
  if (!c.contrato) f.push('o tipo de contrato');
  if (!c.empresa) f.push('o nome da empresa ou de quem anuncia');
  if (!c.cidade || !c.uf) f.push('a cidade e o estado');
  if (!c.descricao) f.push('a descrição');
  if (!c.comoCandidatar) f.push('como a pessoa deve se candidatar');
  return f;
}

function conteudoCurriculo(b = {}) {
  return {
    nome: txt(b.nome, 100),
    telefone: txt(b.telefone, 30),
    cidade: txt(b.cidade, 80),
    uf: um(String(b.uf || '').toUpperCase(), UFS),
    funcoes: daLista(b.funcoes, FUNCOES),
    formacao: txt(b.formacao, 1200),
    formacoesNC: txt(b.formacoesNC, 600),
    experiencia: txt(b.experiencia, 2000),
    disponibilidade: txt(b.disponibilidade, 300),
    linkPerfil: urlExterna(b.linkPerfil),
    apresentacao: txt(b.apresentacao, 800),
  };
}

function faltandoCurriculo(c) {
  const f = [];
  if (!c.nome) f.push('o seu nome');
  if (!c.cidade || !c.uf) f.push('a cidade e o estado');
  if (!c.funcoes.length) f.push('a função que procura');
  if (!c.formacao && !c.experiencia) f.push('a formação ou a experiência');
  return f;
}

function slugUnico(db, titulo, cidade, idAtual = '') {
  const base = fazerSlug(`${titulo} ${cidade}`);
  const usados = new Set((db.vagas || []).filter((a) => a.id !== idAtual).map((a) => a.slug));
  let s = base, n = 2;
  while (usados.has(s)) s = `${base}-${n++}`;
  return s;
}

// Versão pública da vaga: nunca devolve e-mail, histórico nem dados internos
export function publica(a) {
  const { contatoEmail, consentimento, historico, motivo, ip, ...resto } = a;
  return resto;
}
export const vigente = (a) => a.status === 'publicado' && (!a.validadeAte || a.validadeAte >= hoje());
export const publicadas = (db) =>
  (db.vagas || []).filter(vigente).sort((x, y) => String(y.publicadoEm || '').localeCompare(String(x.publicadoEm || ''))).map(publica);

export function registrarVagas(app, { requireAdmin, readDb, writeDb, appendAuditLog }) {
  // Limite simples de envios por visitante (por instância do servidor)
  const recentes = new Map();
  const limitar = (chave, max = 5) => {
    const agora = Date.now();
    const lista = (recentes.get(chave) || []).filter((t) => agora - t < 3600e3);
    if (lista.length >= max) return false;
    lista.push(agora); recentes.set(chave, lista);
    return true;
  };
  const ipDe = (req) => String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim() || 'sem-ip';

  app.get('/api/public/vagas', (req, res) => {
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ vagas: publicadas(readDb()) });
  });

  // Anunciar uma vaga (entra como pendente)
  app.post('/api/public/vagas/enviar', (req, res) => {
    const b = req.body || {};
    if (b.website) return res.status(201).json({ ok: true }); // campo-isca contra robôs
    if (!limitar('v:' + ipDe(req))) return res.status(429).json({ error: 'Você já enviou várias vagas agora. Tente de novo mais tarde.' });
    const c = conteudoVaga(b);
    const email = txt(b.contatoEmail, 200).toLowerCase();
    const f = faltandoVaga(c);
    if (!c.contatoNome) f.push('o nome de quem está anunciando');
    if (f.length) return res.status(400).json({ error: `Falta preencher: ${f.join(', ')}.` });
    if (!EMAIL.test(email)) return res.status(400).json({ error: 'Informe um e-mail válido. Ele não aparece no site, é só para a equipe falar com você.' });
    if (b.consentimento !== true) return res.status(400).json({ error: 'É preciso confirmar que as informações são verdadeiras e aceitar a Política de Privacidade.' });
    const db = readDb();
    db.vagas = db.vagas || [];
    const agora = new Date().toISOString();
    const item = {
      id: `vag-${ID()}`, slug: slugUnico(db, c.titulo, c.cidade), ...c, contatoEmail: email, origem: 'anunciante', status: 'pendente', motivo: '',
      consentimento: { aceitoEm: agora, texto: 'Confirmo que as informações da vaga são verdadeiras, que tenho autorização para anunciá-la e que ela pode ser publicada no site depois da aprovação da equipe. Li a Política de Privacidade.' },
      criadoEm: agora, atualizadoEm: agora, publicadoEm: '', historico: [{ em: agora, de: '', para: 'pendente', por: 'anunciante', motivo: 'Enviada pelo site' }],
    };
    db.vagas.unshift(item);
    writeDb(db);
    res.status(201).json({ ok: true });
  });

  // Enviar currículo (nunca fica público)
  app.post('/api/public/curriculos/enviar', (req, res) => {
    const b = req.body || {};
    if (b.website) return res.status(201).json({ ok: true });
    if (!limitar('c:' + ipDe(req), 3)) return res.status(429).json({ error: 'Você já enviou o currículo agora. Tente de novo mais tarde.' });
    const c = conteudoCurriculo(b);
    const email = txt(b.email, 200).toLowerCase();
    const f = faltandoCurriculo(c);
    if (f.length) return res.status(400).json({ error: `Falta preencher: ${f.join(', ')}.` });
    if (!EMAIL.test(email)) return res.status(400).json({ error: 'Informe um e-mail válido para a equipe falar com você.' });
    if (b.consentimento !== true) return res.status(400).json({ error: 'É preciso autorizar o uso dos seus dados para guardar o currículo.' });
    const db = readDb();
    db.curriculos = db.curriculos || [];
    const agora = new Date().toISOString();
    db.curriculos.unshift({
      id: `cur-${ID()}`, ...c, email, status: 'pendente', verificadoNC: false, observacao: '',
      compartilhar: b.compartilhar === true,
      consentimento: {
        aceitoEm: agora,
        texto: 'Autorizo a Natação Criativa a guardar e analisar os meus dados para me indicar a oportunidades. Li a Política de Privacidade.',
        compartilharComAnunciantes: b.compartilhar === true,
        textoCompartilhar: 'Autorizo que a equipe compartilhe meus dados de contato e meu currículo com quem anuncia vagas compatíveis, quando houver.',
      },
      criadoEm: agora, atualizadoEm: agora, historico: [{ em: agora, de: '', para: 'pendente', por: 'candidato', motivo: 'Enviado pelo site' }],
    });
    writeDb(db);
    res.status(201).json({ ok: true });
  });

  // ---------- painel: vagas ----------
  app.get('/api/admin/vagas', requireAdmin, (req, res) => {
    res.json({ items: readDb().vagas || [], status: STATUS_VAGA, listas: { FUNCOES, CONTRATOS, UFS }, diasDeValidade: DIAS_DE_VALIDADE });
  });

  app.post('/api/admin/vagas', requireAdmin, (req, res) => {
    const c = conteudoVaga(req.body);
    const f = faltandoVaga(c);
    if (f.length) return res.status(400).json({ error: `Falta preencher: ${f.join(', ')}.` });
    const db = readDb();
    db.vagas = db.vagas || [];
    const agora = new Date().toISOString();
    const publicar = req.body?.status === 'publicado';
    const item = {
      id: `vag-${ID()}`, slug: slugUnico(db, c.titulo, c.cidade), ...c, contatoEmail: txt(req.body?.contatoEmail, 200).toLowerCase(), origem: 'oficial',
      status: publicar ? 'publicado' : 'pendente', motivo: '', criadoEm: agora, atualizadoEm: agora, publicadoEm: publicar ? agora : '',
      historico: [{ em: agora, de: '', para: publicar ? 'publicado' : 'pendente', por: req.adminUser?.email || 'equipe', motivo: 'Cadastro pela equipe' }],
    };
    if (publicar && !item.validadeAte) item.validadeAte = maisDias(DIAS_DE_VALIDADE);
    db.vagas.unshift(item);
    appendAuditLog(db, req.adminUser, 'created', 'vagas', `Vaga "${item.titulo}" cadastrada (${STATUS_VAGA[item.status]}).`);
    writeDb(db);
    res.status(201).json(item);
  });

  app.put('/api/admin/vagas/:id', requireAdmin, (req, res) => {
    const db = readDb();
    const a = (db.vagas || []).find((x) => x.id === req.params.id);
    if (!a) return res.status(404).json({ error: 'Vaga não encontrada.' });
    const b = req.body || {};
    const agora = new Date().toISOString();
    if (b.titulo !== undefined) {
      const c = conteudoVaga({ ...a, ...b });
      const f = faltandoVaga(c);
      if (f.length) return res.status(400).json({ error: `Falta preencher: ${f.join(', ')}.` });
      Object.assign(a, c);
      if (a.status === 'publicado' && !a.validadeAte) a.validadeAte = maisDias(DIAS_DE_VALIDADE);
    }
    if (b.status !== undefined && b.status !== a.status) {
      if (!STATUS_VAGA[b.status]) return res.status(400).json({ error: 'Situação inválida.' });
      const motivo = txt(b.motivo, 500);
      if (['ajustes', 'reprovado'].includes(b.status) && !motivo) return res.status(400).json({ error: 'Escreva o motivo para quem anunciou.' });
      a.historico = [...(a.historico || []), { em: agora, de: a.status, para: b.status, por: req.adminUser?.email || 'equipe', motivo }];
      a.status = b.status;
      a.motivo = motivo;
      if (b.status === 'publicado') {
        if (!a.publicadoEm) a.publicadoEm = agora;
        if (!a.validadeAte || a.validadeAte < hoje()) a.validadeAte = maisDias(DIAS_DE_VALIDADE); // vaga aprovada vale por 60 dias, a menos que a equipe defina outra data
      }
    }
    a.atualizadoEm = agora;
    appendAuditLog(db, req.adminUser, 'updated', 'vagas', `Vaga "${a.titulo}": ${STATUS_VAGA[a.status]}.`);
    writeDb(db);
    res.json(a);
  });

  // ---------- painel: currículos (dados pessoais) ----------
  app.get('/api/admin/curriculos', requireAdmin, (req, res) => {
    const items = [...(readDb().curriculos || [])].sort((x, y) => (y.verificadoNC ? 1 : 0) - (x.verificadoNC ? 1 : 0) || String(y.criadoEm).localeCompare(String(x.criadoEm)));
    res.json({ items, status: STATUS_CURRICULO, listas: { FUNCOES } });
  });

  app.put('/api/admin/curriculos/:id', requireAdmin, (req, res) => {
    const db = readDb();
    const c = (db.curriculos || []).find((x) => x.id === req.params.id);
    if (!c) return res.status(404).json({ error: 'Currículo não encontrado.' });
    const b = req.body || {};
    const agora = new Date().toISOString();
    if (b.verificadoNC !== undefined) c.verificadoNC = Boolean(b.verificadoNC);
    if (b.observacao !== undefined) c.observacao = txt(b.observacao, 800);
    if (b.status !== undefined && b.status !== c.status) {
      if (!STATUS_CURRICULO[b.status]) return res.status(400).json({ error: 'Situação inválida.' });
      c.historico = [...(c.historico || []), { em: agora, de: c.status, para: b.status, por: req.adminUser?.email || 'equipe', motivo: txt(b.motivo, 300) }];
      c.status = b.status;
    }
    c.atualizadoEm = agora;
    appendAuditLog(db, req.adminUser, 'updated', 'curriculos', `Currículo de ${c.nome}: ${STATUS_CURRICULO[c.status]}${c.verificadoNC ? ' (formado NC conferido)' : ''}.`);
    writeDb(db);
    res.json(c);
  });

  // Exclusão definitiva (pedido da pessoa, LGPD). Não tem volta. O registro de auditoria guarda só o código e quem apagou, sem dados pessoais.
  app.delete('/api/admin/curriculos/:id', requireAdmin, (req, res) => {
    const db = readDb();
    const i = (db.curriculos || []).findIndex((x) => x.id === req.params.id);
    if (i < 0) return res.status(404).json({ error: 'Currículo não encontrado.' });
    if (req.body?.confirmar !== 'EXCLUIR') return res.status(400).json({ error: 'Para excluir de vez, confirme digitando EXCLUIR.' });
    const [apagado] = db.curriculos.splice(i, 1);
    appendAuditLog(db, req.adminUser, 'deleted', 'curriculos', `Currículo ${apagado.id} excluído em definitivo a pedido da pessoa (dados removidos).`);
    writeDb(db);
    res.json({ ok: true });
  });
}
