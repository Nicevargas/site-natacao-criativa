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

// Educativos que aparecem nos treinos do Método NC, com quantos treinos usam cada um
export function listarEducativos(treinos) {
  const por = new Map();
  for (const t of treinos) {
    const nome = t.detalhe && t.detalhe.educativo;
    if (!nome) continue;
    const x = por.get(nome) || { nome, usos: 0, comoFazer: '', exemploId: t.id };
    x.usos += 1;
    if (!x.comoFazer && t.detalhe.comoFazer) x.comoFazer = t.detalhe.comoFazer;
    por.set(nome, x);
  }
  return [...por.values()].sort((a, b) => b.usos - a.usos || a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function registrarMapaEducativos(app, { requireAdmin, readDb, writeDb, appendAuditLog, arquivos, carregar }) {
  app.get('/api/admin/educativos-mapa', requireAdmin, (req, res) => {
    const { treinos } = carregar();
    const { videos } = lerJson(arquivos.videos);
    const mapa = mapaDeVideos(readDb(), arquivos);
    res.json({
      itens: listarEducativos(treinos).map((e) => ({ ...e, videoId: mapa[e.nome] || '' })),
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
