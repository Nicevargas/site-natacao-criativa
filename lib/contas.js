// Contas do site: aluno (cadastro livre) e professor (liberado pela equipe). O administrador continua sendo
// quem tem acesso ao painel (db.users). Este login é SÓ do site: não usa nem toca o banco do app de treinos.
// - Senha guardada só como hash (scrypt). Sessão em cookie próprio (nc_conta), separado do cookie do painel.
// - Cadastro livre cria sempre "aluno". Para virar professor, a pessoa pede e a equipe libera no painel.
// - A equipe nunca apaga contas pelo painel (desativa). A própria pessoa pode excluir a conta (LGPD).
import crypto from 'node:crypto';
import { criarTokenDeEscopo, hashPassword, lerTokenDeEscopo, parseCookies, verifyPassword } from './auth.js';
import { enviarSmtp, layout } from './loja.js';
import { limparTurmaDaConta } from './turma.js';
import { desvincularAtividades } from './atividades.js';

export const COOKIE_CONTA = 'nc_conta';
export const PAPEIS_CONTA = { aluno: 'Aluno', professor: 'Professor' };
const SESSAO_MS = 1000 * 60 * 60 * 24 * 14; // 14 dias
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ID = () => crypto.randomUUID().slice(0, 10);
const txt = (v, max = 200) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ').trim().slice(0, max);
const DUMMY = hashPassword('senha-ficticia-para-igualar-o-tempo');

// Conta da pessoa logada (sempre relida do banco: se foi desativada ou mudou de papel, vale o estado de agora)
export function contaDaRequisicao(req, db) {
  const cookies = parseCookies(req.headers && req.headers.cookie);
  const p = lerTokenDeEscopo('conta', cookies[COOKIE_CONTA]);
  if (!p || !p.sub) return null;
  const c = ((db && db.contas) || []).find((x) => x.id === p.sub);
  return c && c.ativa !== false ? c : null;
}
export const treinosExigemLogin = (db) => Boolean(db && db.contasConfig && db.contasConfig.treinosExigemLogin);

export function publica(c) {
  return {
    id: c.id, nome: c.nome, email: c.email, papel: c.papel, pedidoProfessor: Boolean(c.pedidoProfessor),
    ativa: c.ativa !== false, assinaturaAtiva: Boolean(c.assinaturaAtiva), criadoEm: c.criadoEm, ultimoLoginEm: c.ultimoLoginEm || '',
  };
}

export function registrarContas(app, { requireAdmin, readDb, writeDb, appendAuditLog, enviarEmail = enviarSmtp }) {
  const falhas = new Map(); // tentativas de entrar erradas
  const envios = new Map(); // cadastros e pedidos de código por IP
  const ipDe = (req) => String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim() || 'sem-ip';
  const limite = (mapa, chave, max, janelaMs) => {
    const agora = Date.now();
    const l = (mapa.get(chave) || []).filter((t) => agora - t < janelaMs);
    mapa.set(chave, l);
    return l.length < max;
  };
  const marcar = (mapa, chave) => { const l = mapa.get(chave) || []; l.push(Date.now()); mapa.set(chave, l); if (mapa.size > 2000) mapa.clear(); };

  const iniciarSessao = (req, res, c) => {
    const token = criarTokenDeEscopo('conta', { sub: c.id }, SESSAO_MS);
    const https = req.secure || String(req.headers['x-forwarded-proto'] || '').includes('https');
    res.cookie(COOKIE_CONTA, token, { httpOnly: true, sameSite: 'lax', secure: https, path: '/', maxAge: SESSAO_MS });
  };
  const senhaValida = (s) => typeof s === 'string' && s.length >= 8 && s.length <= 128;

  app.post('/api/conta/cadastrar', (req, res) => {
    const b = req.body || {};
    if (b.website) return res.status(201).json({ ok: true });
    const ip = ipDe(req);
    if (!limite(envios, 'c:' + ip, 5, 3600e3)) return res.status(429).json({ error: 'Muitos cadastros por aqui. Tente de novo mais tarde.' });
    const nome = txt(b.nome, 100), email = txt(b.email, 200).toLowerCase();
    if (!nome) return res.status(400).json({ error: 'Informe o seu nome.' });
    if (!EMAIL.test(email)) return res.status(400).json({ error: 'Informe um e-mail válido.' });
    if (!senhaValida(b.senha)) return res.status(400).json({ error: 'A senha precisa ter de 8 a 128 caracteres.' });
    if (b.aceito !== true) return res.status(400).json({ error: 'É preciso confirmar que tem 18 anos ou mais e aceitar a Política de Privacidade.' });
    const db = readDb();
    db.contas = db.contas || [];
    if (db.contas.some((c) => c.email === email)) return res.status(409).json({ error: 'Já existe uma conta com este e-mail. Entre, ou use "Esqueci a senha".' });
    marcar(envios, 'c:' + ip);
    const agora = new Date().toISOString();
    const c = {
      id: `con-${ID()}`, nome, email, senhaHash: hashPassword(b.senha), papel: 'aluno', ativa: true, pedidoProfessor: b.quero_ser_professor === true,
      assinaturaAtiva: false, criadoEm: agora, ultimoLoginEm: agora,
      termos: { aceitoEm: agora, texto: 'Confirmo que tenho 18 anos ou mais (ou sou o responsável) e li a Política de Privacidade.' },
    };
    db.contas.push(c);
    writeDb(db);
    iniciarSessao(req, res, c);
    res.status(201).json({ conta: publica(c) });
  });

  app.post('/api/conta/entrar', (req, res) => {
    const email = txt(req.body?.email, 200).toLowerCase(), senha = String(req.body?.senha || '');
    const chave = ipDe(req) + '|' + email;
    if (!limite(falhas, chave, 6, 15 * 60e3)) return res.status(429).json({ error: 'Muitas tentativas. Espere alguns minutos e tente de novo.' });
    const db = readDb();
    const c = (db.contas || []).find((x) => x.email === email);
    const ok = verifyPassword(senha, c ? c.senhaHash : DUMMY) && c;
    if (!ok) { marcar(falhas, chave); return res.status(401).json({ error: 'E-mail ou senha incorretos.' }); }
    if (c.ativa === false) return res.status(403).json({ error: 'Esta conta está desativada. Fale com a equipe.' });
    falhas.delete(chave);
    c.ultimoLoginEm = new Date().toISOString();
    writeDb(db);
    iniciarSessao(req, res, c);
    res.json({ conta: publica(c) });
  });

  app.post('/api/conta/sair', (req, res) => { res.clearCookie(COOKIE_CONTA, { path: '/' }); res.json({ ok: true }); });

  app.get('/api/conta/eu', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const c = contaDaRequisicao(req, readDb());
    if (!c) return res.status(401).json({ error: 'Você não está logado.' });
    res.json({ conta: publica(c) });
  });

  app.put('/api/conta/eu', (req, res) => {
    const db = readDb();
    const c = contaDaRequisicao(req, db);
    if (!c) return res.status(401).json({ error: 'Você não está logado.' });
    if (req.body?.nome !== undefined) { const n = txt(req.body.nome, 100); if (!n) return res.status(400).json({ error: 'Informe o seu nome.' }); c.nome = n; }
    if (req.body?.quero_ser_professor === true && c.papel === 'aluno') c.pedidoProfessor = true;
    writeDb(db);
    res.json({ conta: publica(c) });
  });

  app.post('/api/conta/senha', (req, res) => {
    const db = readDb();
    const c = contaDaRequisicao(req, db);
    if (!c) return res.status(401).json({ error: 'Você não está logado.' });
    if (!verifyPassword(String(req.body?.atual || ''), c.senhaHash)) return res.status(400).json({ error: 'A senha atual não confere.' });
    if (!senhaValida(req.body?.nova)) return res.status(400).json({ error: 'A senha nova precisa ter de 8 a 128 caracteres.' });
    c.senhaHash = hashPassword(req.body.nova);
    writeDb(db);
    res.json({ ok: true });
  });

  // LGPD: a própria pessoa exclui a conta e os dados dela (pede a senha)
  app.post('/api/conta/excluir', (req, res) => {
    const db = readDb();
    const c = contaDaRequisicao(req, db);
    if (!c) return res.status(401).json({ error: 'Você não está logado.' });
    if (!verifyPassword(String(req.body?.senha || ''), c.senhaHash)) return res.status(400).json({ error: 'A senha não confere.' });
    db.contas = db.contas.filter((x) => x.id !== c.id);
    limparTurmaDaConta(db, c.id);
    desvincularAtividades(db, c.id);
    appendAuditLog(db, { email: 'sistema', name: 'sistema', role: 'sistema' }, 'deleted', 'contas', `Conta ${c.id} excluída pela própria pessoa.`);
    writeDb(db);
    res.clearCookie(COOKIE_CONTA, { path: '/' });
    res.json({ ok: true });
  });

  // Esqueci a senha: código de 6 números por e-mail (vale 30 minutos, 5 tentativas)
  app.post('/api/conta/esqueci', async (req, res) => {
    const email = txt(req.body?.email, 200).toLowerCase();
    const ip = ipDe(req);
    if (!limite(envios, 'r:' + ip, 5, 3600e3)) return res.status(429).json({ error: 'Muitos pedidos. Tente de novo mais tarde.' });
    marcar(envios, 'r:' + ip);
    const resposta = { ok: true, mensagem: 'Se o e-mail estiver cadastrado, enviamos um código de 6 números. Ele vale por 30 minutos.' };
    if (!EMAIL.test(email)) return res.json(resposta);
    const db = readDb();
    const c = (db.contas || []).find((x) => x.email === email && x.ativa !== false);
    if (!c) return res.json(resposta);
    const codigo = String(crypto.randomInt(100000, 1000000));
    c.reset = { hash: crypto.createHash('sha256').update(codigo + c.id).digest('hex'), expira: Date.now() + 30 * 60e3, tentativas: 0 };
    writeDb(db);
    try {
      await enviarEmail({ para: c.email, assunto: 'Seu código para criar uma senha nova', html: layout('Código de segurança', `<p>Use este código para criar uma senha nova no site da Natação Criativa:</p><p style="font-size:28px;letter-spacing:6px;font-weight:bold">${codigo}</p><p>Ele vale por 30 minutos. Se não foi você, ignore este e-mail.</p>`) });
    } catch (e) {
      console.error('[contas] e-mail de código não enviado:', e?.message || e);
      return res.status(503).json({ error: 'Não conseguimos enviar o e-mail agora. Tente mais tarde ou fale com a equipe.' });
    }
    res.json(resposta);
  });

  app.post('/api/conta/redefinir', (req, res) => {
    const email = txt(req.body?.email, 200).toLowerCase(), codigo = txt(req.body?.codigo, 10);
    if (!senhaValida(req.body?.senha)) return res.status(400).json({ error: 'A senha nova precisa ter de 8 a 128 caracteres.' });
    const db = readDb();
    const c = (db.contas || []).find((x) => x.email === email);
    const erro = () => res.status(400).json({ error: 'Código inválido ou vencido. Peça um código novo.' });
    if (!c || !c.reset || Date.now() > c.reset.expira) return erro();
    if (c.reset.tentativas >= 5) { delete c.reset; writeDb(db); return erro(); }
    const bate = crypto.createHash('sha256').update(codigo + c.id).digest('hex') === c.reset.hash;
    if (!bate) { c.reset.tentativas += 1; writeDb(db); return erro(); }
    c.senhaHash = hashPassword(req.body.senha);
    delete c.reset;
    writeDb(db);
    iniciarSessao(req, res, c);
    res.json({ conta: publica(c) });
  });

  // ---------- painel ----------
  app.get('/api/admin/contas', requireAdmin, (req, res) => {
    const db = readDb();
    res.json({ items: (db.contas || []).map(publica).sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm))), config: { treinosExigemLogin: treinosExigemLogin(db) }, papeis: PAPEIS_CONTA });
  });

  app.put('/api/admin/contas-config', requireAdmin, (req, res) => {
    const db = readDb();
    db.contasConfig = { ...(db.contasConfig || {}), treinosExigemLogin: Boolean(req.body?.treinosExigemLogin) };
    appendAuditLog(db, req.adminUser, 'updated', 'contas', `Treinos ${db.contasConfig.treinosExigemLogin ? 'passam a exigir' : 'deixam de exigir'} login.`);
    writeDb(db);
    res.json({ config: db.contasConfig });
  });

  app.put('/api/admin/contas/:id', requireAdmin, (req, res) => {
    const db = readDb();
    const c = (db.contas || []).find((x) => x.id === req.params.id);
    if (!c) return res.status(404).json({ error: 'Conta não encontrada.' });
    const b = req.body || {};
    if (b.papel !== undefined) {
      if (!PAPEIS_CONTA[b.papel]) return res.status(400).json({ error: 'Papel inválido.' });
      c.papel = b.papel;
      if (b.papel === 'professor') c.pedidoProfessor = false;
    }
    if (b.ativa !== undefined) c.ativa = Boolean(b.ativa);
    if (b.assinaturaAtiva !== undefined) c.assinaturaAtiva = Boolean(b.assinaturaAtiva);
    appendAuditLog(db, req.adminUser, 'updated', 'contas', `Conta ${c.id}: papel ${PAPEIS_CONTA[c.papel]}, ${c.ativa === false ? 'desativada' : 'ativa'}, assinatura ${c.assinaturaAtiva ? 'ativa' : 'inativa'}.`);
    writeDb(db);
    res.json(publica(c));
  });
}
