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
export function carregarTreinos(rootDir) {
  if (cache) return cache;
  const j = JSON.parse(fs.readFileSync(path.join(rootDir, 'dados-antigos', 'treinos-ciclo.json'), 'utf8'));
  const treinos = [];
  for (const d of j.treinos || []) {
    for (const n of NIVEIS) {
      const nivel = d.niveis && d.niveis[n];
      if (!nivel) continue;
      const fases = FASES.map(([chave, nome]) => ({ nome, series: (nivel[chave] || []).map((s) => ({ serie: s.serie, detalhes: s.detalhes || [], intervalo: s.intervalo || '' })) })).filter((f) => f.series.length);
      const total = fases.reduce((a, f) => a + f.series.reduce((b, s) => b + metros(s.serie), 0), 0);
      treinos.push({
        id: `dia-${String(d.dia).padStart(2, '0')}-${n}`, dia: d.dia, semana: d.semana, bloco: d.bloco, foco: d.foco,
        nivel: n, nivelNome: NIVEL_TXT[n], rotulo: (j.rotulos && j.rotulos[n] && j.rotulos[n].nome) || '',
        cor: (j.rotulos && j.rotulos[n] && j.rotulos[n].cor) || '#0B5ED7', metros: total, fases,
      });
    }
  }
  cache = { treinos, ancora: j.ancora, dias: (j.treinos || []).length, glossario: j.glossario || [] };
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
  return { id: t.id, dia: t.dia, semana: t.semana, bloco: t.bloco, foco: t.foco, nivel: t.nivel, nivelNome: t.nivelNome, rotulo: t.rotulo, cor: t.cor, metros: t.metros };
}

// Script da biblioteca (busca + filtros no navegador). Texto sempre inserido com textContent.
export const SCRIPT_BIBLIOTECA = `(function(){
var raiz=document.getElementById('ncBib');if(!raiz)return;
var lista=document.getElementById('ncBibLista'),cont=document.getElementById('ncBibConta'),hoje=document.getElementById('ncBibHoje');
var q=document.getElementById('ncBibQ'),fn=document.getElementById('ncBibNivel'),ff=document.getElementById('ncBibFoco'),fd=document.getElementById('ncBibDist'),fb=document.getElementById('ncBibBloco');
var todos=[];
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function nm(n){return String(n).replace(/\\B(?=(\\d{3})+(?!\\d))/g,'.');}
function card(t,destaque){var a=el('a','bg-surface-container-lowest rounded-xl p-5 shadow-[0_2px_10px_rgba(11,50,88,0.05)] flex flex-col gap-2 hover:shadow-md transition-all'+(destaque?' ring-2 ring-primary':''));a.href='/treinos/'+t.id;
var top=el('div','flex items-center justify-between gap-2');var tag=el('span','inline-flex items-center gap-1.5 text-label-caps font-label-caps uppercase');var bola=el('span','inline-block w-3 h-3 rounded-full');bola.style.background=t.cor;tag.appendChild(bola);tag.appendChild(document.createTextNode(t.nivelNome));top.appendChild(tag);top.appendChild(el('span','text-on-surface-variant font-body-sm text-body-sm','Dia '+t.dia+' · Semana '+t.semana));a.appendChild(top);
a.appendChild(el('h3','text-on-secondary-fixed font-headline-sm text-headline-sm',t.foco));
a.appendChild(el('p','text-on-surface-variant font-body-sm text-body-sm','Bloco '+t.bloco+' · '+nm(t.metros)+' m'));
a.appendChild(el('span','text-primary font-label-lg text-label-lg mt-1','Ver treino →'));return a;}
function faixa(m,v){if(!v)return true;if(v==='ate1500')return m<=1500;if(v==='1500a2500')return m>1500&&m<=2500;if(v==='2500a3500')return m>2500&&m<=3500;return m>3500;}
function filtrar(){var s=q.value.trim().toLowerCase();var r=todos.filter(function(t){
if(fn.value&&t.nivel!==fn.value)return false;if(ff.value&&t.foco!==ff.value)return false;if(fb.value&&t.bloco!==fb.value)return false;if(!faixa(t.metros,fd.value))return false;
if(s&&(t.foco+' '+t.bloco+' '+t.nivelNome+' dia '+t.dia).toLowerCase().indexOf(s)<0)return false;return true;});
lista.textContent='';if(!r.length){lista.appendChild(el('p','text-on-surface-variant font-body-md text-body-md','Nenhum treino com esses filtros. Tente limpar a busca.'));}
r.forEach(function(t){lista.appendChild(card(t));});cont.textContent=r.length+' de '+todos.length+' treinos';}
function opcoes(sel,vals){vals.forEach(function(v){var o=el('option',null,v);o.value=v;sel.appendChild(o);});}
fetch('/api/public/treinos').then(function(r){return r.json();}).then(function(d){todos=d.treinos||[];
var focos=[],blocos=[];todos.forEach(function(t){if(focos.indexOf(t.foco)<0)focos.push(t.foco);if(blocos.indexOf(t.bloco)<0)blocos.push(t.bloco);});opcoes(ff,focos);opcoes(fb,blocos);
if(d.hoje){hoje.textContent='';hoje.appendChild(el('p','text-primary font-label-caps text-label-caps uppercase','Treino do dia · dia '+d.hoje+' do ciclo'));var g=el('div','grid grid-cols-1 md:grid-cols-3 gap-4');todos.filter(function(t){return t.dia===d.hoje;}).forEach(function(t){g.appendChild(card(t,true));});hoje.appendChild(g);}
filtrar();}).catch(function(){cont.textContent='Não foi possível carregar os treinos agora.';});
[q,fn,ff,fd,fb].forEach(function(c){c.addEventListener('input',filtrar);});
})();`;
