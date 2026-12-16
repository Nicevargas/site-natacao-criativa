import { carregarIntegracoes } from './integracoes.js';
// Clube de Vantagens: espaço grátis e pago, com cupons cadastrados no painel e os
// benefícios do Clube Certo. No painel, cada benefício e cada cupom é Grátis, Pago ou Desligado.
// O plano pago é uma assinatura no Asaas; quem paga recebe os benefícios pagos no Clube Certo.
import crypto from 'node:crypto';
import { createSupabaseServiceClient } from './supabaseAuth.js';
import { cpfValido, limparCpf } from './extras.js';
import { avisoAsaasPronto, valorIntegracao } from './integracoes.js';
import { asaas, asaasConfig, botao, centavos, clienteAsaas, enviarSmtp, h, layout, reais, tipoDoPagamento, vencimento } from './loja.js';
import {
  CHAVES_CC, PRODUTOS_CC, clubeCertoConfig, empresaClubeCerto, esquecerSessaoClubeCerto, inativarNoClubeCerto,
  linksDoMembro, produtosClubeCerto, registrarNoClubeCerto,
} from './clubecerto.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const txt = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const COOKIE = 'nc_clube';
const SESSAO_MS = 30 * 86400000;
const LINK_MS = 30 * 60000;
const DIA = 86400000;
const NIVEIS = ['gratis', 'pago'];
const PLANOS_TELE = ['plus', 'pro', 'premium'];
const CICLOS = { MONTHLY: { nome: 'mensal', dias: 30 }, YEARLY: { nome: 'anual', dias: 365 } };

// ---------- configuração (fica no painel, em settings.clube) ----------
const precoOuNulo = (v) => (Number.isInteger(v) && v >= 100 && v <= 10000000 ? v : null);
export function configClube(db) {
  const c = db.settings?.clube || {};
  const beneficios = {};
  for (const k of CHAVES_CC) beneficios[k] = NIVEIS.includes(c.beneficios?.[k]) ? c.beneficios[k] : 'off';
  return {
    ativo: Boolean(c.ativo),
    titulo: txt(c.titulo, 120) || 'Clube de Vantagens Natação Criativa',
    chamada: txt(c.chamada, 600),
    precoMensal: precoOuNulo(c.precoMensal),
    precoAnual: precoOuNulo(c.precoAnual),
    planoTelemedicina: PLANOS_TELE.includes(c.planoTelemedicina) ? c.planoTelemedicina : 'plus',
    beneficios,
    cupons: Array.isArray(c.cupons) ? c.cupons : [],
  };
}
// Muda quando os benefícios mudam: membros com versão antiga são atualizados no Clube Certo
const versaoDe = (cfg) => crypto.createHash('sha1').update(JSON.stringify([cfg.ativo, cfg.beneficios, cfg.planoTelemedicina])).digest('hex').slice(0, 12);
const dataValida = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(Date.parse(v)) ? String(v) : '');
const linkValido = (v) => { const s = txt(v, 500); return /^https?:\/\/\S+$/i.test(s) ? s : ''; };
export function camposCupom(b = {}, prev = {}) {
  return {
    id: prev.id || `cup-${crypto.randomUUID().slice(0, 8)}`,
    parceiro: txt(b.parceiro, 120),
    titulo: txt(b.titulo, 160),
    descricao: txt(b.descricao, 800),
    desconto: txt(b.desconto, 40),
    codigo: txt(b.codigo, 80),
    link: linkValido(b.link),
    imagem: linkValido(b.imagem),
    categoria: txt(b.categoria, 60),
    validade: dataValida(b.validade),
    nivel: NIVEIS.includes(b.nivel) ? b.nivel : 'pago',
    ativo: b.ativo === undefined ? true : Boolean(b.ativo),
    criadoEm: prev.criadoEm || new Date().toISOString(),
    atualizadoEm: new Date().toISOString(),
  };
}
const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const cupomValendo = (c) => c.ativo && (!c.validade || c.validade >= hoje());

export const nivelDe = (m) => (m && m.status === 'ativo' && m.paid_until && Date.parse(m.paid_until) > Date.now() ? 'pago' : 'gratis');
const produtosDo = (cfg, nivel) => CHAVES_CC.filter((k) => cfg.beneficios[k] === 'gratis' || (nivel === 'pago' && cfg.beneficios[k] === 'pago'));

// ---------- banco ----------
export function repositorioClube(cliente) {
  const t = () => cliente.from('club_members');
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  return {
    porId: async (id) => ok(await t().select('*').eq('id', id).maybeSingle()),
    porEmail: async (e) => ok(await t().select('*').eq('email', e).maybeSingle()),
    porCpf: async (c) => ok(await t().select('*').eq('cpf', c).maybeSingle()),
    porLogin: async (hash) => ok(await t().select('*').eq('login_hash', hash).maybeSingle()),
    porAssinatura: async (id) => ok(await t().select('*').eq('asaas_subscription_id', id).maybeSingle()),
    criar: async (m) => ok(await t().insert(m).select().single()),
    atualizar: async (id, campos) => ok(await t().update({ ...campos, updated_at: new Date().toISOString() }).eq('id', id).select().single()),
    listar: async (limite = 500) => ok(await t().select('*').order('created_at', { ascending: false }).limit(limite)),
    paraSincronizar: async (versao, limite = 25) => ok(await t().select('*').eq('status', 'ativo')
      .or(`and(cc_level.eq.pago,paid_until.lt.${new Date().toISOString()}),cc_version.is.null,cc_version.neq.${versao}`).limit(limite)),
    bloqueadosAtivos: async () => ok(await t().select('*').neq('status', 'ativo').eq('cc_active', true).limit(25)),
    registrarEvento: async (ev) => {
      const { error } = await cliente.from('store_payment_events').insert(ev);
      if (!error) return true;
      if (error.code === '23505') return false;
      throw error;
    },
    apagarEvento: async (id) => ok(await cliente.from('store_payment_events').delete().eq('event_id', id)),
    testar: async () => !(await t().select('id').limit(1)).error,
  };
}

// ---------- sessão do membro (cookie assinado com a chave do servidor) ----------
const segredo = () => process.env.ADMIN_SESSION_SECRET || '';
const assinar = (v) => crypto.createHmac('sha256', segredo()).update(`clube|${v}`).digest('base64url');
function lerCookie(req) {
  const c = String(req.headers.cookie || '').split(';').map((x) => x.trim()).find((x) => x.startsWith(`${COOKIE}=`));
  if (!c || !segredo()) return null;
  const [id, exp, sig] = decodeURIComponent(c.slice(COOKIE.length + 1)).split('.');
  if (!id || !exp || !sig || Number(exp) < Date.now()) return null;
  const a = Buffer.from(assinar(`${id}.${exp}`)); const b = Buffer.from(sig);
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? id : null;
}
const seguro = (req) => req.secure || String(req.headers['x-forwarded-proto'] || '').startsWith('https');
function gravarCookie(req, res, id) {
  const exp = Date.now() + SESSAO_MS;
  res.cookie(COOKIE, `${id}.${exp}.${assinar(`${id}.${exp}`)}`, { httpOnly: true, sameSite: 'lax', secure: seguro(req), path: '/', maxAge: SESSAO_MS });
}
const hashLink = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const evento = (m, texto, quem = 'Sistema') => [...(m.history || []), { em: new Date().toISOString(), texto, quem }].slice(-80);
const mascararCpf = (c) => (c ? `***.***.${String(c).slice(6, 9)}-${String(c).slice(9)}` : '');

export function registrarClube(app, { requireAdmin, readDb, writeDb, appendAuditLog, repositorio, enviarEmail = enviarSmtp, urlDoSite }) {
  const repo = () => {
    if (repositorio) return repositorio;
    const c = createSupabaseServiceClient();
    return c ? repositorioClube(c) : null;
  };
  const site = (req) => urlDoSite || valorIntegracao('SITE_URL') || `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
  const emailPronto = () => Boolean(valorIntegracao('SMTP_USER') && valorIntegracao('SMTP_PASS'));
  const assinaturaPronta = () => Boolean(asaasConfig() && avisoAsaasPronto());

  // Coloca o membro no Clube Certo com os benefícios do nível dele (ou tira, se não houver nenhum)
  async function sincronizar(r, m, cfg = configClube(readDb())) {
    const nivel = nivelDe(m);
    const produtos = m.status === 'ativo' && cfg.ativo ? produtosDo(cfg, nivel) : [];
    const pronto = { cc_level: nivel, cc_version: versaoDe(cfg), cc_synced_at: new Date().toISOString(), cc_error: null };
    if (!produtos.length && !m.cc_active) return r.atualizar(m.id, { ...pronto, cc_products: [] });
    if (!clubeCertoConfig()) return r.atualizar(m.id, { cc_error: 'Clube Certo não configurado em Integrações.' });
    try {
      if (produtos.length) await registrarNoClubeCerto(m, produtos, cfg.planoTelemedicina);
      else await inativarNoClubeCerto(m.cpf);
      return r.atualizar(m.id, { ...pronto, cc_active: produtos.length > 0, cc_products: produtos });
    } catch (e) {
      console.error('[clube] clube certo', e?.message);
      return r.atualizar(m.id, { cc_error: txt(e?.message || 'Falha no Clube Certo', 200) });
    }
  }
  // Atualiza quem venceu, quem foi bloqueado e quem ficou com benefícios antigos
  let varridoEm = 0;
  async function varrer(r, forcar = false) {
    if (!forcar && Date.now() - varridoEm < 5 * 60000) return;
    varridoEm = Date.now();
    if (!clubeCertoConfig()) return;
    try {
      const cfg = configClube(readDb());
      const lista = [...(await r.paraSincronizar(versaoDe(cfg))), ...(await r.bloqueadosAtivos())];
      for (const m of lista) await sincronizar(r, m, cfg);
    } catch (e) { console.error('[clube] varrer', e?.message); }
  }

  // ---------- e-mails ----------
  async function enviarLink(req, r, m, novo) {
    const token = crypto.randomBytes(32).toString('base64url');
    await r.atualizar(m.id, { login_hash: hashLink(token), login_expires_at: new Date(Date.now() + LINK_MS).toISOString() });
    const cfg = configClube(readDb());
    await enviarEmail({
      para: m.email,
      assunto: novo ? `Confirme seu cadastro no ${cfg.titulo}` : `Seu link de acesso ao ${cfg.titulo}`,
      html: layout(novo ? 'Falta só confirmar' : 'Entrar no Clube', `<p>Olá, ${h(m.name)}! ${novo ? 'Clique no botão para confirmar seu e-mail e liberar seus cupons.' : 'Clique no botão para entrar no Clube de Vantagens.'}</p>${botao(`${site(req)}/clube?entrar=${token}`, novo ? 'Confirmar e entrar' : 'Entrar no Clube')}<p style="font-size:13px;color:#667">O link vale por 30 minutos. Se não foi você, ignore este e-mail.</p>`),
    });
  }

  // ---------- público ----------
  const tentativas = new Map();
  function limitar(req, res, max = 8) {
    const ip = String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim();
    const agora = Date.now();
    const t = tentativas.get(ip);
    const reg = t && agora - t.inicio < 10 * 60000 ? { ...t, n: t.n + 1 } : { inicio: agora, n: 1 };
    tentativas.set(ip, reg);
    if (tentativas.size > 5000) tentativas.clear();
    if (reg.n > max) { res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' }); return true; }
    return false;
  }
  async function membroLogado(req) {
    const id = lerCookie(req);
    const r = repo();
    if (!id || !r) return null;
    const m = await r.porId(id).catch(() => null);
    return m && m.status === 'ativo' ? m : null;
  }
  function estadoPublico(db, m) {
    const cfg = configClube(db);
    const nivel = m ? nivelDe(m) : null;
    const liberado = (n) => Boolean(m) && (n === 'gratis' || nivel === 'pago');
    const precos = assinaturaPronta() ? { mensal: cfg.precoMensal, anual: cfg.precoAnual } : { mensal: null, anual: null };
    return {
      ativo: cfg.ativo,
      titulo: cfg.titulo,
      chamada: cfg.chamada,
      precos,
      beneficios: PRODUTOS_CC.filter(([k]) => cfg.beneficios[k] !== 'off').map(([k, nome]) => ({ chave: k, nome, nivel: cfg.beneficios[k], liberado: liberado(cfg.beneficios[k]) })),
      cupons: cfg.cupons.filter(cupomValendo).map((c) => {
        const ok = liberado(c.nivel);
        return { id: c.id, parceiro: c.parceiro, titulo: c.titulo, descricao: c.descricao, desconto: c.desconto, imagem: c.imagem, categoria: c.categoria, validade: c.validade, nivel: c.nivel, liberado: ok, codigo: ok ? c.codigo : '', link: ok ? c.link : '' };
      }),
      membro: m ? {
        nome: m.name, email: m.email, nivel, pagoAte: m.paid_until, cortesia: m.courtesy,
        assinatura: m.asaas_subscription_id ? { situacao: m.subscription_status, ciclo: CICLOS[m.billing_cycle]?.nome || '', valor: m.price_cents ? reais(m.price_cents) : '', pagarUrl: nivel === 'pago' ? '' : m.invoice_url || '' } : null,
        app: Boolean(m.cc_active),
      } : null,
    };
  }

  app.get('/api/public/clube/estado', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const r = repo();
    let m = await membroLogado(req);
    const cfg = configClube(readDb());
    // Venceu ou os benefícios mudaram: acerta no Clube Certo agora
    if (m && r && (m.cc_version !== versaoDe(cfg) || m.cc_level !== nivelDe(m))) m = await sincronizar(r, m, cfg).catch(() => m);
    res.json(estadoPublico(readDb(), m));
  });

  app.post('/api/public/clube/cadastro', async (req, res) => {
    if (limitar(req, res)) return;
    const b = req.body || {};
    const cfg = configClube(readDb());
    if (!cfg.ativo) return res.status(403).json({ error: 'O Clube ainda não está aberto para cadastro.' });
    const r = repo();
    if (!r || !emailPronto()) return res.status(503).json({ error: 'Cadastro indisponível no momento. Tente mais tarde.' });
    const nome = txt(b.nome, 120); const email = txt(b.email, 200).toLowerCase(); const cpf = limparCpf(b.cpf);
    if (nome.length < 3 || !nome.includes(' ')) return res.status(400).json({ error: 'Informe o nome completo.' });
    if (!EMAIL.test(email)) return res.status(400).json({ error: 'Informe um e-mail válido.' });
    if (!cpfValido(cpf)) return res.status(400).json({ error: 'CPF inválido.' });
    if (!b.aceite) return res.status(400).json({ error: 'É preciso aceitar o uso dos dados para o Clube.' });
    const tel = String(b.telefone || '').replace(/\D/g, '').slice(0, 13);
    const nasc = dataValida(b.nascimento);
    try {
      let m = await r.porEmail(email);
      if (!m) {
        const outro = await r.porCpf(cpf);
        if (outro) return res.status(409).json({ error: 'Este CPF já tem cadastro com outro e-mail. Use "Já tenho cadastro" com o e-mail usado antes.' });
        m = await r.criar({ email, name: nome, cpf, phone: tel || null, birth_date: nasc || null, status: 'pendente', history: [{ em: new Date().toISOString(), texto: 'Cadastro feito no site.', quem: 'Membro' }] });
        await enviarLink(req, r, m, true);
      } else if (m.status !== 'bloqueado') {
        await enviarLink(req, r, m, m.status === 'pendente');
      }
      res.json({ ok: true, mensagem: 'Enviamos um link para o seu e-mail. Abra para entrar no Clube.' });
    } catch (e) {
      console.error('[clube] cadastro', e?.message);
      res.status(502).json({ error: 'Não foi possível concluir agora. Tente de novo.' });
    }
  });

  app.post('/api/public/clube/entrar', async (req, res) => {
    if (limitar(req, res)) return;
    const email = txt(req.body?.email, 200).toLowerCase();
    if (!EMAIL.test(email)) return res.status(400).json({ error: 'Informe um e-mail válido.' });
    const r = repo();
    if (!r || !emailPronto()) return res.status(503).json({ error: 'Acesso indisponível no momento. Tente mais tarde.' });
    try {
      const m = await r.porEmail(email);
      // Um link por minuto para o mesmo e-mail
      const recente = m?.login_expires_at && Date.parse(m.login_expires_at) - LINK_MS > Date.now() - 60000;
      if (m && m.status !== 'bloqueado' && !recente) await enviarLink(req, r, m, m.status === 'pendente');
      res.json({ ok: true, mensagem: 'Se este e-mail tiver cadastro, enviamos um link de acesso. Confira também o spam.' });
    } catch (e) {
      console.error('[clube] entrar', e?.message);
      res.status(502).json({ error: 'Não foi possível enviar agora. Tente de novo.' });
    }
  });

  app.post('/api/public/clube/confirmar', async (req, res) => {
    if (limitar(req, res, 15)) return;
    const token = txt(req.body?.token, 100);
    const r = repo();
    if (!token || !r || !segredo()) return res.status(400).json({ error: 'Link inválido.' });
    try {
      let m = await r.porLogin(hashLink(token));
      if (!m || !m.login_expires_at || Date.parse(m.login_expires_at) < Date.now() || m.status === 'bloqueado') {
        return res.status(400).json({ error: 'Este link venceu ou já foi usado. Peça outro.' });
      }
      const eraPendente = m.status === 'pendente';
      m = await r.atualizar(m.id, { login_hash: null, login_expires_at: null, status: 'ativo', ...(eraPendente ? { history: evento(m, 'E-mail confirmado.', 'Membro') } : {}) });
      m = await sincronizar(r, m).catch(() => m);
      gravarCookie(req, res, m.id);
      res.json(estadoPublico(readDb(), m));
    } catch (e) {
      console.error('[clube] confirmar', e?.message);
      res.status(502).json({ error: 'Não foi possível entrar agora. Tente de novo.' });
    }
  });

  app.post('/api/public/clube/sair', (req, res) => {
    res.clearCookie(COOKIE, { path: '/' });
    res.json({ ok: true });
  });

  app.post('/api/public/clube/assinar', async (req, res) => {
    const m = await membroLogado(req);
    if (!m) return res.status(401).json({ error: 'Entre no Clube para assinar.' });
    const cfg = configClube(readDb());
    const ciclo = req.body?.ciclo === 'YEARLY' ? 'YEARLY' : 'MONTHLY';
    const valor = ciclo === 'YEARLY' ? cfg.precoAnual : cfg.precoMensal;
    if (!cfg.ativo || !assinaturaPronta() || !valor) return res.status(503).json({ error: 'A assinatura ainda não está disponível.' });
    const r = repo();
    try {
      if (m.asaas_subscription_id && m.subscription_status === 'ACTIVE' && nivelDe(m) === 'pago') {
        return res.status(409).json({ error: 'Sua assinatura já está ativa.' });
      }
      // Já existe cobrança em aberto do mesmo plano: reaproveita
      if (m.asaas_subscription_id && m.subscription_status === 'ACTIVE' && m.billing_cycle === ciclo && m.price_cents === valor && m.invoice_url) {
        return res.json({ pagarUrl: m.invoice_url });
      }
      if (m.asaas_subscription_id && m.subscription_status === 'ACTIVE') {
        await asaas(`/subscriptions/${encodeURIComponent(m.asaas_subscription_id)}`, { method: 'DELETE' }).catch(() => {});
      }
      const cliente = m.asaas_customer_id || await clienteAsaas({ nome: m.name, documento: m.cpf, email: m.email, telefone: m.phone || undefined });
      const ass = await asaas('/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          customer: cliente, billingType: 'UNDEFINED', value: valor / 100, nextDueDate: vencimento(1), cycle: ciclo,
          description: `${cfg.titulo} (plano ${CICLOS[ciclo].nome})`, externalReference: `clube:${m.id}`,
        }),
      });
      let pagarUrl = '';
      try {
        const cobr = await asaas(`/subscriptions/${encodeURIComponent(ass.id)}/payments?limit=1`);
        pagarUrl = cobr?.data?.[0]?.invoiceUrl || '';
      } catch { /* a cobrança aparece em seguida no Asaas */ }
      await r.atualizar(m.id, {
        asaas_customer_id: cliente, asaas_subscription_id: ass.id, subscription_status: 'ACTIVE', billing_cycle: ciclo, price_cents: valor,
        invoice_url: pagarUrl || null, history: evento(m, `Assinatura ${CICLOS[ciclo].nome} criada (${reais(valor)}).`, 'Membro'),
      });
      res.json({ pagarUrl });
    } catch (e) {
      console.error('[clube] assinar', e?.message);
      res.status(502).json({ error: 'Não foi possível gerar a assinatura agora. Tente de novo.' });
    }
  });

  app.post('/api/public/clube/cancelar', async (req, res) => {
    const m = await membroLogado(req);
    if (!m) return res.status(401).json({ error: 'Entre no Clube.' });
    if (!m.asaas_subscription_id || m.subscription_status !== 'ACTIVE') return res.status(400).json({ error: 'Não há assinatura ativa.' });
    try {
      await asaas(`/subscriptions/${encodeURIComponent(m.asaas_subscription_id)}`, { method: 'DELETE' });
      const atual = await repo().atualizar(m.id, { subscription_status: 'CANCELADA', invoice_url: null, history: evento(m, 'Assinatura cancelada pelo membro. O acesso pago vale até o fim do período já pago.', 'Membro') });
      res.json(estadoPublico(readDb(), atual));
    } catch (e) {
      console.error('[clube] cancelar', e?.message);
      res.status(502).json({ error: 'Não foi possível cancelar agora. Tente de novo ou fale com o atendimento.' });
    }
  });

  // Links do app do Clube Certo, já com a sessão do membro
  app.post('/api/public/clube/app', async (req, res) => {
    const m = await membroLogado(req);
    if (!m) return res.status(401).json({ error: 'Entre no Clube.' });
    if (!m.cc_active) return res.status(400).json({ error: 'Seus benefícios do app ainda estão sendo liberados. Tente em alguns minutos.' });
    try {
      const j = await linksDoMembro(m);
      const links = {};
      for (const [k, v] of Object.entries(j || {})) if (k !== 'token' && /^https:\/\/\S+$/.test(String(v || ''))) links[k] = v;
      res.json({ links });
    } catch (e) {
      console.error('[clube] app', e?.message);
      res.status(502).json({ error: 'O app de descontos não respondeu agora. Tente de novo.' });
    }
  });

  // ---------- aviso do Asaas (repassado pela rota da loja) ----------
  async function avisoAsaas(req, res, { idEvento, tipo, payment }) {
    const r = repo();
    if (!r) return res.status(503).json({ error: 'Banco indisponível.' });
    const chaveEvento = `clube:${idEvento || `${tipo}:${payment.id}`}`;
    let registrado = false;
    try {
      const ref = String(payment.externalReference || '');
      let m = ref.startsWith('clube:') ? await r.porId(ref.slice(6)).catch(() => null) : null;
      if (!m && payment.subscription) m = await r.porAssinatura(payment.subscription);
      if (!m) return res.json({ ok: true, ignorado: true });
      registrado = await r.registrarEvento({ event_id: chaveEvento, event_type: String(tipo), payment_id: payment.id });
      if (!registrado) return res.json({ ok: true, repetido: true });
      let atual;
      try { atual = await asaas(`/payments/${encodeURIComponent(payment.id)}`); } catch (e) { if (e.status !== 404) throw e; atual = { ...payment, deleted: true }; }
      if (atual.subscription && m.asaas_subscription_id && atual.subscription !== m.asaas_subscription_id) return res.json({ ok: true, ignorado: true });
      const situacao = tipoDoPagamento(atual);
      if (situacao === 'PAYMENT_CONFIRMED' || situacao === 'PAYMENT_RECEIVED') {
        const ciclo = CICLOS[m.billing_cycle] || CICLOS.MONTHLY;
        const venc = Date.parse(`${atual.dueDate || hoje()}T12:00:00-03:00`);
        const ate = new Date(Math.max(Date.parse(m.paid_until || 0) || 0, venc + (ciclo.dias + 5) * DIA)).toISOString();
        const estendeu = Date.parse(ate) - (Date.parse(m.paid_until || 0) || 0) > DIA;
        m = await r.atualizar(m.id, {
          paid_until: ate, subscription_status: 'ACTIVE', invoice_url: null,
          history: estendeu ? evento(m, `Pagamento confirmado (${reais(Math.round(Number(atual.value) * 100))}, ${atual.billingType || 'Asaas'}). Acesso pago até ${new Date(ate).toLocaleDateString('pt-BR')}.`) : m.history,
        });
        await sincronizar(r, m);
        if (estendeu && emailPronto()) {
          const cfg = configClube(readDb());
          await enviarEmail({
            para: m.email, assunto: `Bem-vindo ao plano pago do ${cfg.titulo}`,
            html: layout('Pagamento confirmado!', `<p>Olá, ${h(m.name)}! Seu plano pago está liberado até ${new Date(ate).toLocaleDateString('pt-BR')}. Todos os cupons e benefícios já estão disponíveis.</p>${botao(`${site(req)}/clube`, 'Abrir o Clube')}`),
          }).catch((e) => console.error('[clube] e-mail', e?.message));
        }
      } else if (situacao === 'PAYMENT_REFUNDED' || situacao === 'PAYMENT_CHARGEBACK_REQUESTED') {
        m = await r.atualizar(m.id, { paid_until: new Date().toISOString(), history: evento(m, situacao === 'PAYMENT_REFUNDED' ? 'Pagamento reembolsado: acesso pago encerrado.' : 'Compra contestada no cartão: acesso pago suspenso. Conferir no Asaas.') });
        await sincronizar(r, m);
      } else if (situacao === 'PAYMENT_OVERDUE') {
        await r.atualizar(m.id, { history: evento(m, 'Mensalidade venceu sem pagamento. O acesso pago acaba no fim do período já pago.') });
      }
      res.json({ ok: true });
    } catch (e) {
      console.error('[clube] webhook', e?.message);
      if (registrado) await r.apagarEvento(chaveEvento).catch(() => {});
      res.status(500).json({ error: 'Falha ao processar.' });
    }
  }

  // ---------- painel ----------
  const somenteAdmin = (req, res, next) => {
    if (req.adminUser?.role !== 'admin') return res.status(403).json({ error: 'Só administradores.' });
    next();
  };
  app.get('/api/admin/clube', requireAdmin, async (req, res) => {
    const r = repo();
    const banco = r ? await r.testar().catch(() => false) : false;
    const cfg = configClube(readDb());
    res.set('Cache-Control', 'no-store');
    res.json({
      config: cfg,
      produtos: PRODUTOS_CC.map(([chave, nome]) => ({ chave, nome })),
      pronto: { banco, clubeCerto: Boolean(clubeCertoConfig()), ambienteClubeCerto: clubeCertoConfig()?.ambiente || '', asaas: assinaturaPronta(), email: emailPronto() },
    });
  });

  app.put('/api/admin/clube/config', requireAdmin, (req, res) => {
    const b = req.body || {};
    const db = readDb();
    const atual = db.settings?.clube || {};
    const preco = (v, padrao) => {
      if (v === undefined) return padrao;
      if (v === null || v === '') return null;
      const c = centavos(v);
      if (!c || c < 100) throw new Error('Preço inválido. Use, por exemplo, 19,90.');
      return c;
    };
    try {
      const beneficios = { ...(atual.beneficios || {}) };
      for (const k of CHAVES_CC) if (b.beneficios?.[k] !== undefined) beneficios[k] = NIVEIS.includes(b.beneficios[k]) ? b.beneficios[k] : 'off';
      const novo = {
        ...atual,
        ativo: b.ativo === undefined ? Boolean(atual.ativo) : Boolean(b.ativo),
        titulo: b.titulo === undefined ? atual.titulo : txt(b.titulo, 120),
        chamada: b.chamada === undefined ? atual.chamada : txt(b.chamada, 600),
        precoMensal: preco(b.precoMensal, atual.precoMensal ?? null),
        precoAnual: preco(b.precoAnual, atual.precoAnual ?? null),
        planoTelemedicina: PLANOS_TELE.includes(b.planoTelemedicina) ? b.planoTelemedicina : (atual.planoTelemedicina || 'plus'),
        beneficios,
      };
      db.settings = { ...db.settings, clube: novo };
      appendAuditLog(db, req.adminUser, 'updated', 'clube', `Clube de Vantagens atualizado (${novo.ativo ? 'aberto' : 'fechado'}).`);
      writeDb(db);
      varridoEm = 0;
      res.json({ config: configClube(db) });
    } catch (e) {
      res.status(400).json({ error: e.message });
    }
  });

  function salvarCupom(req, res, id) {
    const b = req.body || {};
    const db = readDb();
    const atual = db.settings?.clube || {};
    const cupons = Array.isArray(atual.cupons) ? [...atual.cupons] : [];
    const i = id ? cupons.findIndex((c) => c.id === id) : -1;
    if (id && i < 0) return res.status(404).json({ error: 'Cupom não encontrado.' });
    const c = camposCupom({ ...(i >= 0 ? cupons[i] : {}), ...b }, i >= 0 ? cupons[i] : {});
    if (!c.parceiro || !c.titulo) return res.status(400).json({ error: 'Informe o parceiro e o título do cupom.' });
    if (!c.codigo && !c.link) return res.status(400).json({ error: 'Informe o código do cupom ou o link do desconto.' });
    if (b.link && !c.link) return res.status(400).json({ error: 'O link precisa começar com https://' });
    if (i >= 0) cupons[i] = c; else cupons.unshift(c);
    if (cupons.length > 300) return res.status(400).json({ error: 'Limite de 300 cupons.' });
    db.settings = { ...db.settings, clube: { ...atual, cupons } };
    appendAuditLog(db, req.adminUser, i >= 0 ? 'updated' : 'created', 'clube', `Cupom ${i >= 0 ? 'alterado' : 'cadastrado'}: ${c.parceiro} - ${c.titulo}.`);
    writeDb(db);
    res.status(i >= 0 ? 200 : 201).json({ cupom: c, cupons });
  }
  app.post('/api/admin/clube/cupons', requireAdmin, (req, res) => salvarCupom(req, res, null));
  app.put('/api/admin/clube/cupons/:id', requireAdmin, (req, res) => salvarCupom(req, res, req.params.id));
  app.delete('/api/admin/clube/cupons/:id', requireAdmin, (req, res) => {
    const db = readDb();
    const atual = db.settings?.clube || {};
    const cupons = (atual.cupons || []);
    const c = cupons.find((x) => x.id === req.params.id);
    if (!c) return res.status(404).json({ error: 'Cupom não encontrado.' });
    db.settings = { ...db.settings, clube: { ...atual, cupons: cupons.filter((x) => x.id !== c.id) } };
    appendAuditLog(db, req.adminUser, 'deleted', 'clube', `Cupom excluído: ${c.parceiro} - ${c.titulo}.`);
    writeDb(db);
    res.json({ cupons: db.settings.clube.cupons });
  });

  const membroPainel = (m) => ({
    id: m.id, nome: m.name, email: m.email, cpf: mascararCpf(m.cpf), telefone: m.phone, status: m.status, nivel: nivelDe(m),
    pagoAte: m.paid_until, cortesia: m.courtesy, assinatura: m.subscription_status || '', ciclo: CICLOS[m.billing_cycle]?.nome || '',
    valor: m.price_cents ? reais(m.price_cents) : '', clubeCerto: m.cc_active, produtos: m.cc_products || [], erro: m.cc_error || '',
    criadoEm: m.created_at, historico: m.history || [],
  });
  app.get('/api/admin/clube/membros', requireAdmin, async (req, res) => {
    const r = repo();
    if (!r) return res.status(503).json({ error: 'Banco indisponível.' });
    try {
      await varrer(r);
      res.set('Cache-Control', 'no-store');
      res.json({ membros: (await r.listar()).map(membroPainel) });
    } catch (e) {
      console.error('[clube] membros', e?.message);
      res.status(502).json({ error: 'Não foi possível ler os membros. Confira se a tabela do Clube foi criada no banco.' });
    }
  });
  app.patch('/api/admin/clube/membros/:id', requireAdmin, async (req, res) => {
    const r = repo();
    if (!r) return res.status(503).json({ error: 'Banco indisponível.' });
    const b = req.body || {};
    try {
      let m = await r.porId(req.params.id);
      if (!m) return res.status(404).json({ error: 'Membro não encontrado.' });
      const campos = {}; const notas = [];
      if (b.cortesiaAte !== undefined) {
        if (b.cortesiaAte === null || b.cortesiaAte === '') {
          campos.courtesy = false;
          if (m.courtesy) { campos.paid_until = new Date().toISOString(); notas.push('Cortesia encerrada.'); }
        } else {
          const d = dataValida(b.cortesiaAte);
          if (!d || d < hoje()) return res.status(400).json({ error: 'Data da cortesia inválida.' });
          campos.paid_until = new Date(`${d}T23:59:59-03:00`).toISOString(); campos.courtesy = true;
          notas.push(`Plano pago liberado como cortesia até ${d.split('-').reverse().join('/')}.`);
        }
      }
      if (b.status !== undefined) {
        if (!['ativo', 'bloqueado'].includes(b.status)) return res.status(400).json({ error: 'Situação inválida.' });
        campos.status = b.status; notas.push(b.status === 'bloqueado' ? 'Membro bloqueado.' : 'Membro reativado.');
      }
      const quem = req.adminUser?.name || req.adminUser?.email || 'Admin';
      m = await r.atualizar(m.id, { ...campos, history: notas.reduce((hst, n) => [...hst, { em: new Date().toISOString(), texto: n, quem }], m.history || []).slice(-80) });
      m = await sincronizar(r, m);
      res.json({ membro: membroPainel(m) });
    } catch (e) {
      console.error('[clube] alterar membro', e?.message);
      res.status(502).json({ error: 'Não foi possível alterar agora.' });
    }
  });
  app.post('/api/admin/clube/membros/:id/sincronizar', requireAdmin, async (req, res) => {
    const r = repo();
    if (!r) return res.status(503).json({ error: 'Banco indisponível.' });
    try {
      const m = await r.porId(req.params.id);
      if (!m) return res.status(404).json({ error: 'Membro não encontrado.' });
      const atual = await sincronizar(r, m);
      res.json({ membro: membroPainel(atual) });
    } catch (e) {
      res.status(502).json({ error: 'Não foi possível sincronizar agora.' });
    }
  });

  app.post('/api/admin/integracoes/testar/clubecerto', requireAdmin, somenteAdmin, async (req, res) => {
    // Lê o que está salvo agora: o teste não pode usar a senha antiga guardada em memória
    await carregarIntegracoes({ forcar: true }).catch(() => {});
    if (!clubeCertoConfig()) return res.status(400).json({ error: 'Preencha o CNPJ e a senha do Clube Certo e salve antes de testar.' });
    try {
      esquecerSessaoClubeCerto();
      const lista = await produtosClubeCerto();
      const empresa = await empresaClubeCerto();
      res.json({ ok: true, ambiente: clubeCertoConfig().ambiente, empresa, produtos: (Array.isArray(lista) ? lista : []).map((p) => p.name || p.key).filter(Boolean) });
    } catch (e) {
      res.status(502).json({ error: e.message || 'O Clube Certo não respondeu.' });
    }
  });

  return { avisoAsaas };
}
