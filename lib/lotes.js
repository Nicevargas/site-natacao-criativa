// Lotes de cursos: a virada de um lote para o próximo é calculada na hora de mostrar o site.
// Nada é gravado no banco por aqui: o painel continua sendo a fonte da verdade.

const ORDEM_STATUS = ['vigente', 'programado', 'esgotado', 'encerrado'];

export function hojeIso(agora = new Date()) {
  // data de Brasília (UTC-3), para o lote virar à meia-noite daqui e não do servidor
  const d = new Date(agora.getTime() - 3 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

function numeroDe(l, i) {
  const n = Number(l.number);
  return Number.isFinite(n) && n > 0 ? n : i + 1;
}

/**
 * Calcula a situação real de cada lote hoje.
 * - lote vigente que lotou (ocupadas >= vagas) ou passou da data final → esgotado/encerrado
 * - o próximo lote programado (pela ordem) que já pode começar vira vigente
 * - lote programado com data de início chegando só vira vigente na data
 */
export function resolverLotes(curso, hoje = hojeIso()) {
  const brutos = Array.isArray(curso?.lots) ? curso.lots : [];
  if (!brutos.length) return { lots: [], atual: null, proximo: null, vagasRestantes: null };

  const lots = brutos
    .map((l, i) => ({ ...l, number: numeroDe(l, i) }))
    .sort((a, b) => a.number - b.number)
    .map((l) => {
      const max = Number(l.max) || 0;
      const sold = Number(l.sold) || 0;
      let status = l.status || 'programado';
      if (status === 'vigente' || status === 'programado') {
        if (max > 0 && sold >= max) status = 'esgotado';
        else if (l.endsAt && l.endsAt < hoje) status = 'encerrado';
      }
      return { ...l, status, restantes: max > 0 ? Math.max(0, max - sold) : null };
    });

  // se nenhum está vigente, promove o primeiro programado que já pode abrir
  if (!lots.some((l) => l.status === 'vigente')) {
    const proximoDaFila = lots.find((l) => l.status === 'programado' && (!l.startsAt || l.startsAt <= hoje));
    if (proximoDaFila) proximoDaFila.status = 'vigente';
  }

  const atual = lots.find((l) => l.status === 'vigente') || null;
  const proximo = lots.find((l) => l.status === 'programado' && l !== atual) || null;
  return { lots, atual, proximo, vagasRestantes: atual ? atual.restantes : null };
}

// Campos extras que entram no que o site mostra
export function lotesParaSite(curso, hoje) {
  const r = resolverLotes(curso, hoje);
  if (!r.lots.length) return {};
  const extra = {
    lots: r.lots,
    lotAtual: r.atual ? r.atual.name : '',
    proximoLote: r.proximo ? { name: r.proximo.name, price: r.proximo.price || '', startsAt: r.proximo.startsAt || '' } : null,
    vagasRestantes: r.vagasRestantes,
    listaDeEspera: !r.atual && !r.proximo,
  };
  if (r.atual) {
    extra.lotSummary = r.atual.name + (r.atual.restantes != null && r.atual.restantes <= 10 ? ` (últimas ${r.atual.restantes})` : '');
    if (r.atual.price) extra.priceFormatted = r.atual.price;
  } else if (r.proximo) {
    extra.lotSummary = `${r.proximo.name} em breve`;
  } else {
    extra.lotSummary = 'Lotes encerrados';
  }
  return extra;
}

export { ORDEM_STATUS };
