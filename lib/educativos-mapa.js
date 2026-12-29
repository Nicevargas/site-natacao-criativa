// Liga cada educativo citado nos treinos (ex.: "Palmateio do Peito") a um vídeo da lista de /educativos.
// O treino só mostra o botão "Ver vídeo" quando a equipe confirmou a ligação: nada é adivinhado.
// Fonte: um arquivo com as ligações já confirmadas + o que a equipe salvar no painel (db.educativosMapa), que vale mais.
import fs from 'node:fs';

const lerJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

export function mapaDeVideos(db, arquivos) {
  let base = {};
  try { base = lerJson(arquivos.mapa).mapa || {}; } catch { base = {}; }
  const painel = (db && db.educativosMapa) || {};
  const todos = { ...base, ...painel };
  for (const k of Object.keys(todos)) if (!todos[k]) delete todos[k]; // vazio no painel = sem vídeo
  return todos;
}

// Educativos que aparecem nos treinos do Método NC e os corretivos dos treinos do planejador (app), com quantos treinos usam cada um
export function listarEducativos(treinos) {
  const por = new Map();
  for (const t of treinos) {
    if (t.programa === 'app') {
      for (const f of t.fases || []) for (const se of f.series || []) {
        const c = se.corretivo;
        if (!c || !c.nome) continue;
        const x = por.get(c.nome) || { nome: c.nome, usos: 0, comoFazer: '', exemploId: t.id, origem: 'app' };
        x.usos += 1;
        if (!x.comoFazer) x.comoFazer = [c.objetivo, c.dica].filter(Boolean).join(' · ');
        por.set(c.nome, x);
      }
      continue;
    }
    const nome = t.detalhe && t.detalhe.educativo;
    if (!nome) continue;
    const x = por.get(nome) || { nome, usos: 0, comoFazer: '', exemploId: t.id };
    x.usos += 1;
    if (!x.comoFazer && t.detalhe.comoFazer) x.comoFazer = t.detalhe.comoFazer;
    por.set(nome, x);
  }
  // os do planejador primeiro: são poucos e aparecem em todo treino do app
  return [...por.values()].sort((a, b) => (a.origem === 'app' ? 0 : 1) - (b.origem === 'app' ? 0 : 1) || b.usos - a.usos || a.nome.localeCompare(b.nome, 'pt-BR'));
}

// Sugestão só para ajudar a equipe: vídeos com palavras parecidas no título. Nada é ligado sozinho.
const semAcento = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const palavras = (v) => semAcento(v).split(/[^a-z0-9]+/).filter((p) => p.length >= 4 && !['para', 'com', 'sem', 'uma', 'pelo', 'pela'].includes(p));
export function sugerirVideos(nome, videos) {
  const alvo = palavras(nome);
  if (!alvo.length) return [];
  const minimo = Math.min(2, alvo.length);
  return videos.map((v) => { const t = new Set(palavras(v.titulo)); return { v, n: alvo.filter((p) => t.has(p)).length }; })
    .filter((x) => x.n >= minimo).sort((a, b) => b.n - a.n).slice(0, 3)
    .map((x) => ({ id: x.v.id, titulo: x.v.titulo, nado: x.v.nado }));
}

export function registrarMapaEducativos(app, { requireAdmin, readDb, writeDb, appendAuditLog, arquivos, carregar }) {
  app.get('/api/admin/educativos-mapa', requireAdmin, (req, res) => {
    const { treinos } = carregar();
    const { videos } = lerJson(arquivos.videos);
    const mapa = mapaDeVideos(readDb(), arquivos);
    res.json({
      itens: listarEducativos(treinos).map((e) => ({ ...e, videoId: mapa[e.nome] || '', sugestoes: mapa[e.nome] ? [] : sugerirVideos(e.nome, videos) })),
      videos: videos.map((v) => ({ id: v.id, nado: v.nado, titulo: v.titulo, foco: v.foco || '' })),
    });
  });

  app.put('/api/admin/educativos-mapa', requireAdmin, (req, res) => {
    const nome = String(req.body?.nome || '').slice(0, 200);
    const videoId = String(req.body?.videoId || '');
    const { treinos } = carregar();
    if (!listarEducativos(treinos).some((e) => e.nome === nome)) return res.status(400).json({ error: 'Educativo não encontrado nos treinos.' });
    if (videoId) {
      const { videos } = lerJson(arquivos.videos);
      if (!videos.some((v) => v.id === videoId)) return res.status(400).json({ error: 'Vídeo não encontrado na lista de educativos.' });
    }
    const db = readDb();
    db.educativosMapa = { ...(db.educativosMapa || {}), [nome]: videoId }; // '' = tirar o vídeo
    appendAuditLog(db, req.adminUser, 'updated', 'educativos-mapa', `Educativo "${nome}": ${videoId ? 'vídeo ligado' : 'vídeo removido'}.`);
    writeDb(db);
    res.json({ ok: true });
  });
}
