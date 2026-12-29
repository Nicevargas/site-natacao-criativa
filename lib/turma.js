// Turma do professor: convite por código, vínculo professor-aluno e envio de treinos.
// - Só professor com conta ativa e assinatura ativa convida e envia. O aluno entra na turma com o código (ato voluntário).
// - O professor vê só nome e e-mail de quem entrou na turma dele. O aluno vê só o que o professor mandou para ele.
// - Tudo fica no banco do site (db.vinculos, db.treinosEnviados). Não toca no banco do app de treinos.
// - Textos vindos de pessoas são guardados como texto simples e entram na página só com textContent.
import crypto from 'node:crypto';
import { contaDaRequisicao } from './contas.js';

const ID = () => crypto.randomUUID().slice(0, 10);
const txt = (v, max = 200) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ').trim().slice(0, max);
const txtLongo = (v, max) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ').trim().slice(0, max);
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem O, 0, I, 1, L
const novoCodigo = () => Array.from({ length: 8 }, () => ALFABETO[crypto.randomInt(ALFABETO.length)]).join('');
const MAX_ENVIOS_POR_PROFESSOR = 500;

export function rotuloDoTreino(t) {
  const parte = t.programa === 'nc' ? `Treino ${t.n}` : `Dia ${t.dia}`;
  return `${t.nivelNome} · ${parte} · ${t.foco} · ${Number(t.metros || 0)} m`;
}

export function registrarTurma(app, { readDb, writeDb, carregar }) {
  const tentativas = new Map();
  const limite = (chave, max, janelaMs) => {
    const agora = Date.now();
    const l = (tentativas.get(chave) || []).filter((t) => agora - t < janelaMs);
    tentativas.set(chave, l);
    if (l.length >= max) return false;
    l.push(agora);
    if (tentativas.size > 2000) tentativas.clear();
    return true;
  };

  const exigirLogin = (req, res, db) => {
    res.set('Cache-Control', 'no-store');
    const c = contaDaRequisicao(req, db);
    if (!c) { res.status(401).json({ error: 'Você não está logado.' }); return null; }
    return c;
  };
  const exigirProfessor = (req, res, db) => {
    const c = exigirLogin(req, res, db);
    if (!c) return null;
    if (c.papel !== 'professor') { res.status(403).json({ error: 'Esta área é só para professores.' }); return null; }
    return c;
  };
  const exigirAssinatura = (c, res) => {
    if (!c.assinaturaAtiva) { res.status(403).json({ error: 'A sua assinatura ainda não foi ativada pela equipe. Fale com a Natação Criativa.' }); return false; }
    return true;
  };
  const garantir = (db) => { db.vinculos = db.vinculos || []; db.treinosEnviados = db.treinosEnviados || []; };
  const alunosDo = (db, prof) => db.vinculos.filter((v) => v.professorId === prof.id)
    .map((v) => { const a = (db.contas || []).find((x) => x.id === v.alunoId); return a && a.ativa !== false ? { id: a.id, nome: a.nome, email: a.email, desde: v.criadoEm } : null; })
    .filter(Boolean);

  // ---------- professor ----------
  app.get('/api/conta/professor/resumo', (req, res) => {
    const db = readDb(); garantir(db);
    const p = exigirProfessor(req, res, db); if (!p) return;
    const alunos = alunosDo(db, p);
    const nomes = new Map(alunos.map((a) => [a.id, a.nome]));
    const envios = db.treinosEnviados.filter((e) => e.professorId === p.id).sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)))
      .map((e) => ({ id: e.id, titulo: e.titulo, tipo: e.tipo, treinoId: e.treinoId || '', mensagem: e.mensagem || '', criadoEm: e.criadoEm,
        alunos: e.alunoIds.filter((i) => nomes.has(i)).map((i) => ({ id: i, nome: nomes.get(i), feito: Boolean(e.feitos && e.feitos[i]) })) }));
    res.json({ assinaturaAtiva: Boolean(p.assinaturaAtiva), codigo: p.codigoConvite || '', alunos, envios });
  });

  app.post('/api/conta/professor/codigo', (req, res) => {
    const db = readDb(); garantir(db);
    const p = exigirProfessor(req, res, db); if (!p) return;
    if (!exigirAssinatura(p, res)) return;
    let cod;
    do { cod = novoCodigo(); } while ((db.contas || []).some((c) => c.codigoConvite === cod));
    p.codigoConvite = cod; // o código antigo deixa de valer; quem já entrou continua na turma
    writeDb(db);
    res.json({ codigo: cod });
  });

  app.delete('/api/conta/professor/alunos/:id', (req, res) => {
    const db = readDb(); garantir(db);
    const p = exigirProfessor(req, res, db); if (!p) return;
    const antes = db.vinculos.length;
    db.vinculos = db.vinculos.filter((v) => !(v.professorId === p.id && v.alunoId === req.params.id));
    if (db.vinculos.length === antes) return res.status(404).json({ error: 'Aluno não encontrado na sua turma.' });
    writeDb(db);
    res.json({ ok: true });
  });

  // Busca na biblioteca para escolher o treino a enviar
  app.get('/api/conta/professor/treinos', (req, res) => {
    const db = readDb();
    const p = exigirProfessor(req, res, db); if (!p) return;
    const { treinos } = carregar();
    const q = txt(req.query.q, 60).toLowerCase(), nivel = txt(req.query.nivel, 20), foco = txt(req.query.foco, 40);
    const itens = treinos.filter((t) => t.programa !== 'app')
      .filter((t) => (!nivel || t.nivel === nivel) && (!foco || t.foco === foco))
      .map((t) => ({ id: t.id, rotulo: rotuloDoTreino(t) }))
      .filter((t) => !q || t.rotulo.toLowerCase().includes(q))
      .slice(0, 40);
    const focos = [...new Set(treinos.filter((t) => t.programa !== 'app').map((t) => t.foco).filter(Boolean))].sort();
    res.json({ itens, focos });
  });

  app.post('/api/conta/professor/enviar', (req, res) => {
    const db = readDb(); garantir(db);
    const p = exigirProfessor(req, res, db); if (!p) return;
    if (!exigirAssinatura(p, res)) return;
    const b = req.body || {};
    const minhaTurma = new Set(alunosDo(db, p).map((a) => a.id));
    let alunoIds = Array.isArray(b.alunoIds) ? [...new Set(b.alunoIds.map(String))] : [];
    if (b.paraTodos === true) alunoIds = [...minhaTurma];
    if (!alunoIds.length) return res.status(400).json({ error: 'Escolha pelo menos um aluno da sua turma.' });
    if (alunoIds.length > 200 || alunoIds.some((i) => !minhaTurma.has(i))) return res.status(400).json({ error: 'Só dá para enviar para alunos que entraram na sua turma.' });
    if (db.treinosEnviados.filter((e) => e.professorId === p.id).length >= MAX_ENVIOS_POR_PROFESSOR) return res.status(400).json({ error: 'Você chegou ao limite de treinos enviados. Apague os antigos.' });
    const mensagem = txtLongo(b.mensagem, 500);
    const agora = new Date().toISOString();
    const e = { id: `env-${ID()}`, professorId: p.id, alunoIds, mensagem, criadoEm: agora, feitos: {} };
    if (b.tipo === 'proprio') {
      const titulo = txt(b.titulo, 100), texto = txtLongo(b.texto, 4000);
      if (!titulo) return res.status(400).json({ error: 'Dê um título ao treino.' });
      if (!texto) return res.status(400).json({ error: 'Escreva o treino (aquecimento, parte principal e volta à calma).' });
      Object.assign(e, { tipo: 'proprio', titulo, texto });
    } else {
      const { treinos } = carregar();
      const t = treinos.find((x) => x.id === String(b.treinoId || '') && x.programa !== 'app');
      if (!t) return res.status(400).json({ error: 'Escolha um treino da biblioteca.' });
      Object.assign(e, { tipo: 'biblioteca', treinoId: t.id, titulo: rotuloDoTreino(t) });
    }
    db.treinosEnviados.push(e);
    writeDb(db);
    res.status(201).json({ ok: true, id: e.id });
  });

  app.delete('/api/conta/professor/envios/:id', (req, res) => {
    const db = readDb(); garantir(db);
    const p = exigirProfessor(req, res, db); if (!p) return;
    const antes = db.treinosEnviados.length;
    db.treinosEnviados = db.treinosEnviados.filter((e) => !(e.id === req.params.id && e.professorId === p.id));
    if (db.treinosEnviados.length === antes) return res.status(404).json({ error: 'Envio não encontrado.' });
    writeDb(db);
    res.json({ ok: true });
  });

  // ---------- aluno ----------
  app.post('/api/conta/turma/entrar', (req, res) => {
    const db = readDb(); garantir(db);
    const a = exigirLogin(req, res, db); if (!a) return;
    if (!limite('t:' + a.id, 10, 15 * 60e3)) return res.status(429).json({ error: 'Muitas tentativas. Espere alguns minutos e tente de novo.' });
    const cod = txt(req.body?.codigo, 20).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const p = cod.length === 8 ? (db.contas || []).find((c) => c.codigoConvite === cod && c.papel === 'professor' && c.ativa !== false && c.assinaturaAtiva) : null;
    if (!p) return res.status(404).json({ error: 'Código não encontrado. Confira com o seu professor.' });
    if (p.id === a.id) return res.status(400).json({ error: 'Você não pode entrar na sua própria turma.' });
    if (!db.vinculos.some((v) => v.professorId === p.id && v.alunoId === a.id)) {
      db.vinculos.push({ id: `vin-${ID()}`, professorId: p.id, alunoId: a.id, criadoEm: new Date().toISOString() });
      writeDb(db);
    }
    res.json({ ok: true, professor: { id: p.id, nome: p.nome } });
  });

  app.get('/api/conta/turma', (req, res) => {
    const db = readDb(); garantir(db);
    const a = exigirLogin(req, res, db); if (!a) return;
    const profs = db.vinculos.filter((v) => v.alunoId === a.id)
      .map((v) => (db.contas || []).find((c) => c.id === v.professorId)).filter((c) => c && c.ativa !== false);
    const ids = new Set(profs.map((c) => c.id));
    const nomes = new Map(profs.map((c) => [c.id, c.nome]));
    const envios = db.treinosEnviados.filter((e) => ids.has(e.professorId) && e.alunoIds.includes(a.id))
      .sort((x, y) => String(y.criadoEm).localeCompare(String(x.criadoEm)))
      .map((e) => ({ id: e.id, professor: nomes.get(e.professorId), titulo: e.titulo, tipo: e.tipo, treinoId: e.treinoId || '', texto: e.texto || '', mensagem: e.mensagem || '', criadoEm: e.criadoEm, feito: Boolean(e.feitos && e.feitos[a.id]) }));
    res.json({ professores: profs.map((c) => ({ id: c.id, nome: c.nome })), envios });
  });

  app.post('/api/conta/turma/sair', (req, res) => {
    const db = readDb(); garantir(db);
    const a = exigirLogin(req, res, db); if (!a) return;
    const id = String(req.body?.professorId || '');
    db.vinculos = db.vinculos.filter((v) => !(v.alunoId === a.id && v.professorId === id));
    writeDb(db);
    res.json({ ok: true });
  });

  app.post('/api/conta/turma/feito', (req, res) => {
    const db = readDb(); garantir(db);
    const a = exigirLogin(req, res, db); if (!a) return;
    const e = db.treinosEnviados.find((x) => x.id === String(req.body?.envioId || '') && x.alunoIds.includes(a.id)
      && db.vinculos.some((v) => v.alunoId === a.id && v.professorId === x.professorId));
    if (!e) return res.status(404).json({ error: 'Treino não encontrado.' });
    e.feitos = e.feitos || {};
    if (req.body?.feito === false) delete e.feitos[a.id]; else e.feitos[a.id] = new Date().toISOString();
    writeDb(db);
    res.json({ ok: true, feito: Boolean(e.feitos[a.id]) });
  });
}

// Quando uma conta é excluída: some o vínculo, o código e os envios dela
export function limparTurmaDaConta(db, id) {
  db.vinculos = (db.vinculos || []).filter((v) => v.professorId !== id && v.alunoId !== id);
  db.treinosEnviados = (db.treinosEnviados || []).filter((e) => e.professorId !== id).map((e) => {
    if (e.alunoIds.includes(id)) { e.alunoIds = e.alunoIds.filter((i) => i !== id); if (e.feitos) delete e.feitos[id]; }
    return e;
  }).filter((e) => e.alunoIds.length);
}
