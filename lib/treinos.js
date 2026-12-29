// Biblioteca de treinos do site (ciclo "Cada Dia 1 Treino": 28 dias x 3 níveis = 84 treinos).
// Fonte: dados-antigos/treinos-ciclo.json (a mesma lista publicada no carrossel do Instagram).
// Somente leitura: não mexe no banco do app. Metragem sempre calculada da soma das séries.
import fs from 'node:fs';
import path from 'node:path';

const FASES = [['aquecimento', 'Aquecimento'], ['principal', 'Parte principal'], ['final', 'Volta à calma']];
const NIVEIS = ['verde', 'amarelo', 'vermelho'];
const NIVEL_TXT = { verde: 'Iniciante', amarelo: 'Intermediário', vermelho: 'Avançado' };

function metros(serie) {
  const s = String(serie || '');
  let m = s.match(/^(\d+)\s*x\s*(\d+)\s*m/i);
  if (m) return Number(m[1]) * Number(m[2]);
  m = s.match(/^(\d+)\s*m/i);
  return m ? Number(m[1]) : 0;
}

let cache = null;
// arquivos: { ciclo, nivel1, zonas }. A fonte pode ser trocada por uma tabela no banco sem mexer nas páginas:
// as páginas só usam o que esta função devolve.
export function carregarTreinos(arquivos) {
  if (cache) return cache;
  const ler = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
  const j = ler(arquivos.ciclo);
  const treinos = [];
  for (const d of j.treinos || []) {
    for (const n of NIVEIS) {
      const nivel = d.niveis && d.niveis[n];
      if (!nivel) continue;
      const fases = FASES.map(([chave, nome]) => ({ nome, series: (nivel[chave] || []).map((s) => ({ serie: s.serie, detalhes: s.detalhes || [], intervalo: s.intervalo || '' })) })).filter((f) => f.series.length);
      const total = fases.reduce((a, f) => a + f.series.reduce((b, s) => b + metros(s.serie), 0), 0);
      treinos.push({
        programa: 'ciclo', id: `dia-${String(d.dia).padStart(2, '0')}-${n}`, dia: d.dia, semana: d.semana, bloco: d.bloco, foco: d.foco,
        nivel: n, nivelNome: NIVEL_TXT[n], rotulo: (j.rotulos && j.rotulos[n] && j.rotulos[n].nome) || '',
        cor: (j.rotulos && j.rotulos[n] && j.rotulos[n].cor) || '#0B5ED7', metros: total, fases,
      });
    }
  }
  const CORES = { 1: '#0B5ED7', 2: '#00A3C4', 3: '#7B3FE4', 4: '#E01B62', 5: '#1B2B6B' };
  const NOMES_NC = { 1: 'Aprendizado', 2: 'Pré-condicionamento', 3: 'Condicionamento', 4: 'Aperfeiçoamento', 5: 'Treinamento' };
  for (const [nv, arq] of Object.entries(arquivos.niveis)) {
    const lv = Number(nv);
    for (const x of ler(arq).treinos) {
      treinos.push({
        programa: 'nc', id: `n${lv}-${String(x.n).padStart(3, '0')}`, n: x.n, nc: lv, semana: x.semana, sessao: x.sessao, bloco: x.fase, micro: x.micro,
        foco: x.foco, funcao: x.funcao, ambiente: x.ambiente, zona: x.zona, nivel: `nc${lv}`, nivelNome: `Nível ${lv} · ${NOMES_NC[lv]}`, cor: CORES[lv], metros: x.total,
        detalhe: x,
      });
    }
  }
  // Programa do app (84 treinos: 28 dias x 3 níveis, com objetivo, zona, ajuste e corretivos). Usado pelo planejador.
  let appAncora = j.ancora, appDias = 28;
  if (arquivos.app && fs.existsSync(arquivos.app)) {
    const a = ler(arquivos.app);
    const NV = { verde: 'Iniciante', amarelo: 'Intermediário', vermelho: 'Avançado' };
    appAncora = a.ancora || appAncora; appDias = a.dias || appDias;
    for (const x of a.treinos || []) {
      const nivel = x.nivel_carrossel;
      if (!NV[nivel]) continue;
      const fases = (x.phases || []).map((p) => ({ nome: p.title, series: (p.sets || []).map((s) => ({ serie: s.serie, detalhes: s.details || [], intervalo: s.interval ? String(s.interval).replace(/^#/, '') : '', zona: s.intensity || '', material: s.equipment || '', corretivo: s.corretivo || null })) })).filter((f) => f.series.length);
      treinos.push({
        programa: 'app', id: `app-d${String(x.ciclo_dia).padStart(2, '0')}-${nivel}`, dia: x.ciclo_dia, semana: x.semana, bloco: x.bloco, foco: x.foco,
        nivel, nivelNome: NV[nivel], rotulo: '', cor: '#0B5ED7', metros: x.total_distance_meters, zona: x.zona, fases,
        extra: { objetivo: x.objetivo || '', ajuste: x.ajuste || '', dica: x.motivational_tip || '', minutos: x.estimated_minutes || 0 },
      });
    }
  }
  cache = { appAncora, appDias, treinos, ancora: j.ancora, dias: (j.treinos || []).length, glossario: j.glossario || [], zonas: ler(arquivos.zonas) };
  return cache;
}

// Dia do ciclo de hoje (fuso de São Paulo), como no carrossel: (data - âncora) mod 28
export function diaDeHoje(ancora, dias, agora = new Date()) {
  const sp = new Date(agora.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const a = new Date(`${ancora}T00:00:00`);
  const hoje = new Date(sp.getFullYear(), sp.getMonth(), sp.getDate());
  const diff = Math.round((hoje - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
  return (((diff % dias) + dias) % dias) + 1;
}

export function resumo(t) {
  return { id: t.id, nc: t.nc, programa: t.programa, dia: t.dia, n: t.n, semana: t.semana, bloco: t.bloco, foco: t.foco, nivel: t.nivel, nivelNome: t.nivelNome, rotulo: t.rotulo, cor: t.cor, metros: t.metros, zona: t.zona,
    funcao: t.funcao || '', sessao: t.sessao || 0, aa: /^águas abertas/i.test(t.ambiente || ''), edu: (t.detalhe && t.detalhe.educativo) || '' };
}

// Script da biblioteca (busca + filtros no navegador). Texto sempre inserido com textContent.
export const SCRIPT_BIBLIOTECA = `(function(){
var raiz=document.getElementById('ncBib');if(!raiz)return;
var lista=document.getElementById('ncBibLista'),cont=document.getElementById('ncBibConta'),hoje=document.getElementById('ncBibHoje'),mais=document.getElementById('ncBibMais');
var q=document.getElementById('ncBibQ'),fp=document.getElementById('ncBibProg'),fn=document.getElementById('ncBibNivel'),ff=document.getElementById('ncBibFoco'),fd=document.getElementById('ncBibDist'),fb=document.getElementById('ncBibBloco');
var todos=[],resultado=[],limite=60;
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function nm(n){return String(n).replace(/\\B(?=(\\d{3})+(?!\\d))/g,'.');}
function card(t,destaque){var a=el('a','bg-surface-container-lowest rounded-xl p-5 shadow-[0_2px_10px_rgba(11,50,88,0.05)] flex flex-col gap-2 hover:shadow-md transition-all'+(destaque?' ring-2 ring-primary':''));a.href='/treinos/'+t.id;a.setAttribute('data-treino',t.id);
var top=el('div','flex items-center justify-between gap-2');var tag=el('span','inline-flex items-center gap-1.5 text-label-caps font-label-caps uppercase');var bola=el('span','inline-block w-3 h-3 rounded-full');bola.style.background=t.cor;tag.appendChild(bola);tag.appendChild(document.createTextNode(t.nivelNome));top.appendChild(tag);
top.appendChild(el('span','text-on-surface-variant font-body-sm text-body-sm',t.programa==='nc'?('Treino '+t.n+' · Semana '+t.semana):('Dia '+t.dia+' · Semana '+t.semana)));a.appendChild(top);
a.appendChild(el('h3','text-on-secondary-fixed font-headline-sm text-headline-sm',t.foco));
a.appendChild(el('p','text-on-surface-variant font-body-sm text-body-sm',(t.programa==='nc'?t.bloco:'Bloco '+t.bloco)+' · '+nm(t.metros)+' m'+(t.zona?' · '+t.zona:'')));
a.appendChild(el('span','text-primary font-label-lg text-label-lg mt-1','Ver treino →'));return a;}
function faixa(m,v){if(!v)return true;if(v==='ate1500')return m<=1500;if(v==='1500a2500')return m>1500&&m<=2500;if(v==='2500a3500')return m>2500&&m<=3500;return m>3500;}
function ativo(){return !!(q.value.trim()||fp.value||fn.value||ff.value||fb.value||fd.value);}
function desenhar(){lista.textContent='';if(!ativo()){cont.textContent='';mais.style.display='none';lista.appendChild(el('p','text-on-surface-variant font-body-md text-body-md md:col-span-2 lg:col-span-3','Escolha o programa, o nível, o foco ou a distância, ou busque pelo nome do treino. Os treinos aparecem aqui.'));return;}if(!resultado.length){var v=el('div','md:col-span-2 lg:col-span-3 space-y-3');v.appendChild(el('p','text-on-surface-variant font-body-md text-body-md','Nenhum treino com esses filtros.'));var lb=el('button','inline-flex items-center px-4 py-2 rounded-xl border-2 border-primary text-primary font-bold','Limpar filtros');lb.type='button';lb.addEventListener('click',function(){q.value='';[fp,fn,ff,fd,fb].forEach(function(c){c.value='';});acertar('prog');filtrar();});v.appendChild(lb);lista.appendChild(v);return;}if(!resultado.length){lista.appendChild(el('p','text-on-surface-variant font-body-md text-body-md','Nenhum treino com esses filtros. Tente limpar a busca.'));}
resultado.slice(0,limite).forEach(function(t){lista.appendChild(card(t));});cont.textContent='Mostrando '+Math.min(limite,resultado.length)+' de '+resultado.length+' treinos';mais.style.display=resultado.length>limite?'':'none';}
function filtrar(){limite=60;var s=q.value.trim().toLowerCase();resultado=todos.filter(function(t){
if(fp.value&&t.programa!==fp.value)return false;if(fn.value&&t.nivel!==fn.value)return false;if(ff.value&&t.foco!==ff.value)return false;if(fb.value&&t.bloco!==fb.value)return false;if(!faixa(t.metros,fd.value))return false;
if(s&&(t.foco+' '+t.bloco+' '+t.nivelNome+' '+(t.n?'treino '+t.n:'dia '+t.dia)).toLowerCase().indexOf(s)<0)return false;return true;});desenhar();}
function opcoes(sel,vals){vals.forEach(function(v){var o=el('option',null,v);o.value=v;sel.appendChild(o);});}
fetch('/api/public/treinos').then(function(r){return r.json();}).then(function(d){todos=(d.treinos||[]).filter(function(t){return t.programa!=='app';});
var focos=[],blocos=[];todos.forEach(function(t){if(focos.indexOf(t.foco)<0)focos.push(t.foco);if(blocos.indexOf(t.bloco)<0)blocos.push(t.bloco);});focos.sort();opcoes(ff,focos);opcoes(fb,blocos);
filtrar();}).catch(function(){cont.textContent='Não foi possível carregar os treinos agora.';});
var modal=null;
function fechar(){if(modal){modal.remove();modal=null;document.body.style.overflow='';}}
function abrir(id,href){fechar();modal=el('div','fixed inset-0 z-50 bg-black/55 flex items-start justify-center p-3 md:p-8 overflow-y-auto');modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Treino');
var caixa=el('div','relative bg-surface w-full max-w-4xl rounded-2xl p-5 md:p-8 shadow-xl');var x=el('button','absolute top-3 right-3 w-10 h-10 rounded-full bg-surface-container-low text-on-surface text-xl','×');x.type='button';x.setAttribute('aria-label','Fechar');x.addEventListener('click',fechar);
var corpo=el('div',null,null);corpo.appendChild(el('p','text-on-surface-variant font-body-md text-body-md','Carregando o treino...'));caixa.appendChild(x);caixa.appendChild(corpo);modal.appendChild(caixa);modal.addEventListener('click',function(e){if(e.target===modal)fechar();});document.body.appendChild(modal);document.body.style.overflow='hidden';x.focus();
fetch('/treinos/'+id+'?modal=1').then(function(r){if(!r.ok)throw new Error();return r.text();}).then(function(h){corpo.innerHTML=h;}).catch(function(){corpo.textContent='Não foi possível abrir o treino. ';var a=el('a','text-primary underline','Abrir a página do treino');a.href=href;corpo.appendChild(a);});}
document.addEventListener('keydown',function(e){if(e.key==='Escape')fechar();});
lista.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-treino]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();abrir(a.getAttribute('data-treino'),a.href);});
mais.addEventListener('click',function(){limite+=60;desenhar();});
function progDoNivel(v){return /^nc[1-5]$/.test(v)?'nc':'ciclo';}
function acertar(origem){
if(origem==='prog'){[].forEach.call(fn.options,function(o){var ok=!fp.value||!o.value||progDoNivel(o.value)===fp.value;o.disabled=!ok;o.hidden=!ok;});if(fn.value&&fp.value&&progDoNivel(fn.value)!==fp.value)fn.value='';}
if(origem==='nivel'&&fn.value){fp.value=progDoNivel(fn.value);[].forEach.call(fn.options,function(o){o.disabled=false;o.hidden=false;});}
}
fp.addEventListener('change',function(){acertar('prog');});fn.addEventListener('change',function(){acertar('nivel');});
[q,fp,fn,ff,fd,fb].forEach(function(c){c.addEventListener('input',filtrar);});
})();`;
