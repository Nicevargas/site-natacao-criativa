// Conteúdos com cadastro: o link só sai depois que a pessoa deixa nome, e-mail, telefone e Instagram.
// O site público nunca recebe o link dos conteúdos com cadastro; ele vem na resposta do cadastro.
import crypto from 'node:crypto';

export const VERSAO_TERMO = '2026-12';
const GENERICOS = ['/', '/conteudos', '/loja', '/atendimento'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const txt = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

// Só é link de verdade o que leva a um item específico (não a YouTube, Spotify, Instagram ou loja genéricos).
export function destinoReal(u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (u.startsWith('/')) return GENERICOS.includes(u.split('?')[0].replace(/\/+$/, '') || '/') ? '' : u;
  try {
    const x = new URL(u);
    if (x.protocol !== 'https:') return '';
    const partes = x.pathname.split('/').filter(Boolean);
    const host = x.hostname.replace(/^www\./, '');
    if (!partes.length) return '';
    if (host === 'instagram.com' && partes.length < 2) return '';
    return x.href;
  } catch { return ''; }
}
// Link do conteúdo; se o campo de link for genérico, aceita um link escrito no resumo
export function destinoDe(c) {
  let href = destinoReal(c.externalUrl);
  let resumo = String(c.summary || '');
  if (!href) {
    const m = resumo.match(/https:\/\/[^\s]+/);
    if (m) { href = destinoReal(m[0]); if (href) resumo = resumo.replace(m[0], '').trim(); }
  }
  return { href, resumo };
}
export const comCadastro = (c) => c.gated !== false;

// O que o público vê de cada conteúdo
export function conteudoPublico(c) {
  const { href, resumo } = destinoDe(c);
  const { externalUrl, ...resto } = c;
  const portao = comCadastro(c);
  return { ...resto, summary: resumo, gated: portao, hasLink: !!href, ...(portao ? {} : { externalUrl: href }) };
}

export function registrarConteudos(app, { readDb, writeDb, appendAuditLog }) {
  const tentativas = new Map();
  app.post('/api/public/conteudos/:id/acesso', (req, res) => {
    const b = req.body || {};
    if (b.website) return res.json({ ok: true, url: '' }); // campo-isca contra robôs
    const ip = String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim();
    const agora = Date.now();
    const feitas = (tentativas.get(ip) || []).filter((t) => agora - t < 600000);
    if (feitas.length >= 20) return res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos.' });
    tentativas.set(ip, [...feitas, agora]);

    const nome = txt(b.nome, 120);
    const email = txt(b.email, 200).toLowerCase();
    const telefone = txt(b.telefone, 30);
    const instagram = txt(b.instagram, 60).replace(/^@+/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/.*$/, '');
    if (!nome || !EMAIL.test(email) || telefone.replace(/\D/g, '').length < 10 || !/^[A-Za-z0-9._]{1,30}$/.test(instagram)) {
      return res.status(400).json({ error: 'Preencha nome, e-mail, telefone com DDD e o seu Instagram (sem espaços).' });
    }
    if (b.aceitoPrivacidade !== true) return res.status(400).json({ error: 'É preciso aceitar a Política de Privacidade.' });

    const db = readDb();
    const c = (db.contents || []).find((x) => x.id === req.params.id && x.published !== false);
    if (!c) return res.status(404).json({ error: 'Conteúdo não encontrado.' });
    const { href } = destinoDe(c);
    if (!href) return res.status(404).json({ error: 'Este conteúdo ainda não foi publicado.' });

    const agoraIso = new Date().toISOString();
    db.contentLeads = db.contentLeads || [];
    const reg = { nome, email, telefone, instagram: `@${instagram}`, contentId: c.id, contentTitle: c.title, channel: c.channel,
      consentComunicacao: b.consentComunicacao === true, termoVersao: VERSAO_TERMO, origem: txt(b.origem, 80) || '/conteudos', atualizadoEm: agoraIso };
    const i = db.contentLeads.findIndex((l) => l.email === email && l.contentId === c.id);
    if (i >= 0) db.contentLeads[i] = { ...db.contentLeads[i], ...reg };
    else db.contentLeads.unshift({ id: `cl-${crypto.randomUUID().slice(0, 8)}`, criadoEm: agoraIso, ...reg });
    db.contentLeads = db.contentLeads.slice(0, 5000);
    writeDb(db);
    res.json({ ok: true, url: href });
  });
}
