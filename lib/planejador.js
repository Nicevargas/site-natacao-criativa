// Planejador de treinos do site (igual à ideia do app): a pessoa diz o nível, a semana do plano, quantas vezes
// por semana quer nadar, quantos metros por treino e o objetivo, e sai o plano da semana com treinos de verdade
// do Método NC. Para um dia só, mostra o treino do dia (ciclo "Cada Dia 1 Treino").
// Nada é inventado: os treinos vêm da biblioteca; o objetivo só muda a ORDEM DE PRIORIDADE entre os 7 treinos de cada semana.
// Cada educativo do treino tem o botão "Ver vídeo" quando a equipe ligou o vídeo (ver educativos-mapa.js).

export const SCRIPT_PLANEJADOR = `(function(){
var raiz=document.getElementById('ncPlan');if(!raiz)return;
var out=document.getElementById('ncPlanOut'),dica=document.getElementById('ncPlanDica'),f=document.getElementById('ncPlanForm');
var todos=[],hoje=1,pronto=false;
var PRIO={
equilibrado:['Economia técnica','Base aeróbia','Forte controlado','Velocidade','Componentes e nados variados','Águas abertas específica','Recuperação técnica'],
tecnica:['Economia técnica','Recuperação técnica','Componentes e nados variados','Base aeróbia','Forte controlado','Velocidade','Águas abertas específica'],
resistencia:['Base aeróbia','Forte controlado','Economia técnica','Águas abertas específica','Componentes e nados variados','Velocidade','Recuperação técnica'],
velocidade:['Velocidade','Forte controlado','Economia técnica','Base aeróbia','Componentes e nados variados','Recuperação técnica','Águas abertas específica'],
aguas:['Águas abertas específica','Base aeróbia','Forte controlado','Economia técnica','Velocidade','Componentes e nados variados','Recuperação técnica'],
estilos:['Componentes e nados variados','Economia técnica','Base aeróbia','Forte controlado','Velocidade','Recuperação técnica','Águas abertas específica']};
var DIAS={1:['Seg'],2:['Ter','Sex'],3:['Seg','Qua','Sex'],4:['Seg','Ter','Qui','Sex'],5:['Seg','Ter','Qua','Qui','Sex'],6:['Seg','Ter','Qua','Qui','Sex','Sáb'],7:['Seg','Ter','Qua','Qui','Sex','Sáb','Dom']};
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function nm(n){return String(n).replace(/\\B(?=(\\d{3})+(?!\\d))/g,'.');}
var CARD='bg-surface-container-lowest rounded-xl p-5 shadow-[0_2px_10px_rgba(11,50,88,0.05)] flex flex-col gap-2';
var BTN2='inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-surface-container-low hover:bg-secondary-fixed text-primary rounded-lg font-label-lg text-label-lg border border-outline-variant/40';
var modal=null;
function fechar(){if(modal){modal.remove();modal=null;document.body.style.overflow='';}}
function abrir(id,href){fechar();modal=el('div','fixed inset-0 z-50 bg-black/55 flex items-start justify-center p-3 md:p-8 overflow-y-auto');modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Treino');
var caixa=el('div','relative bg-surface w-full max-w-4xl rounded-2xl p-5 md:p-8 shadow-xl');var x=el('button','absolute top-3 right-3 w-10 h-10 rounded-full bg-surface-container-low text-on-surface text-xl','×');x.type='button';x.setAttribute('aria-label','Fechar');x.addEventListener('click',fechar);
var corpo=el('div',null,null);corpo.appendChild(el('p','text-on-surface-variant font-body-md text-body-md','Carregando o treino...'));caixa.appendChild(x);caixa.appendChild(corpo);modal.appendChild(caixa);modal.addEventListener('click',function(e){if(e.target===modal)fechar();});document.body.appendChild(modal);document.body.style.overflow='hidden';x.focus();
fetch('/treinos/'+id+'?modal=1').then(function(r){if(!r.ok)throw new Error();return r.text();}).then(function(h){corpo.innerHTML=h;}).catch(function(){corpo.textContent='Não foi possível abrir o treino. ';var a=el('a','text-primary underline','Abrir a página do treino');a.href=href;corpo.appendChild(a);});}
document.addEventListener('keydown',function(e){if(e.key==='Escape')fechar();});
out.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-treino]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();abrir(a.getAttribute('data-treino'),a.href);});
function cartao(t,dia){var c=el('div',CARD);var topo=el('div','flex items-center justify-between gap-2');
var tag=el('span','inline-flex items-center gap-1.5 text-label-caps font-label-caps uppercase');var bola=el('span','inline-block w-3 h-3 rounded-full');bola.style.background=t.cor;tag.appendChild(bola);tag.appendChild(document.createTextNode(dia?dia:t.nivelNome));topo.appendChild(tag);
topo.appendChild(el('span','text-on-surface-variant font-body-sm text-body-sm',t.programa==='nc'?('Treino '+t.n):('Dia '+t.dia)));c.appendChild(topo);
c.appendChild(el('h3','text-on-secondary-fixed font-headline-sm text-headline-sm',t.programa==='nc'?t.funcao:t.foco));
c.appendChild(el('p','text-on-surface-variant font-body-sm text-body-sm',(t.programa==='nc'?t.foco+' · ':t.nivelNome+' · ')+nm(t.metros)+' m'+(t.zona?' · '+t.zona:'')+(t.aa?' · águas abertas':'')));
if(t.edu){var e=el('p','text-on-surface-variant font-body-sm text-body-sm','Educativo do dia: '+t.edu);c.appendChild(e);
if(t.video){var b=el('button',BTN2,'▶ Ver vídeo do educativo');b.type='button';b.setAttribute('data-video',t.video);b.setAttribute('data-titulo',t.edu);c.appendChild(b);}}
var a=el('a','text-primary font-label-lg text-label-lg mt-1','Ver o treino completo →');a.href='/treinos/'+t.id;a.setAttribute('data-treino',t.id);c.appendChild(a);return c;}
function limpar(){out.textContent='';}
function aviso(txt){out.appendChild(el('div','rounded-xl border border-dashed border-outline-variant p-5 text-on-surface-variant font-body-md text-body-md',txt));}
function montar(){
limpar();var nv=f.nivel.value,sem=Number(f.semana.value),n=Number(f.vezes.value),de=Number(f.de.value)||0,ate=Number(f.ate.value)||0,obj=f.objetivo.value,so=f.piscina.checked;
var semana=todos.filter(function(t){return t.programa==='nc'&&t.nivel===nv&&t.semana===sem;});
if(!semana.length){aviso('Não encontramos treinos para essa semana.');return;}
var cand=semana.filter(function(t){return(!de||t.metros>=de)&&(!ate||t.metros<=ate)&&(!so||!t.aa);});
var ordem=PRIO[obj]||PRIO.equilibrado;
cand.sort(function(a,b){var ia=ordem.indexOf(a.funcao),ib=ordem.indexOf(b.funcao);return(ia<0?50:ia)-(ib<0?50:ib)||a.sessao-b.sessao;});
var escolhidos=cand.slice(0,n).sort(function(a,b){return a.sessao-b.sessao;});
var tit=el('h3','text-on-secondary-fixed font-headline-md text-headline-md','Seu plano: semana '+sem+' · '+(semana[0]?semana[0].nivelNome:''));out.appendChild(tit);
if(!escolhidos.length){var min=Math.min.apply(null,semana.map(function(t){return t.metros;})),max=Math.max.apply(null,semana.map(function(t){return t.metros;}));aviso('Nenhum treino dessa semana cabe nesses filtros. Neste nível e semana, os treinos têm de '+nm(min)+' a '+nm(max)+' m. Tente outra faixa de metros.');return;}
if(escolhidos.length<n)out.appendChild(el('p','text-on-surface-variant font-body-md text-body-md','Você pediu '+n+' treinos, mas só '+escolhidos.length+(escolhidos.length===1?' treino dessa semana cabe':' treinos dessa semana cabem')+' nos filtros. Tente ampliar a faixa de metros.'));
else out.appendChild(el('p','text-on-surface-variant font-body-md text-body-md',escolhidos.length+(escolhidos.length===1?' treino':' treinos')+' nesta semana, na ordem do plano. Os dias são uma sugestão: ajuste à sua rotina.'));
var g=el('div','grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4');var dias=DIAS[escolhidos.length]||[];escolhidos.forEach(function(t,i){g.appendChild(cartao(t,dias[i]));});out.appendChild(g);
var tot=escolhidos.reduce(function(s,t){return s+t.metros;},0);out.appendChild(el('p','text-on-secondary-fixed font-body-md text-body-md font-semibold','Total da semana: '+nm(tot)+' m'));
var nx=el('div','flex flex-wrap gap-3');var prox=el('button',BTN2,'Próxima semana →');prox.type='button';prox.disabled=sem>=52;prox.addEventListener('click',function(){f.semana.value=String(sem+1);montar();out.scrollIntoView({behavior:'smooth',block:'start'});});nx.appendChild(prox);
if(sem>1){var ant=el('button',BTN2,'← Semana anterior');ant.type='button';ant.addEventListener('click',function(){f.semana.value=String(sem-1);montar();out.scrollIntoView({behavior:'smooth',block:'start'});});nx.appendChild(ant);}out.appendChild(nx);
out.appendChild(el('p','text-on-surface-variant font-body-sm text-body-sm','Orientação geral: adapte ao seu momento e nade com supervisão sempre que possível. Em caso de dor ou mal-estar, pare.'));}
function treinoDoDia(){limpar();var d=todos.filter(function(t){return t.programa==='ciclo'&&t.dia===hoje;});
out.appendChild(el('h3','text-on-secondary-fixed font-headline-md text-headline-md','Treino do dia · Cada Dia 1 Treino · dia '+hoje+' do ciclo'));
if(!d.length){aviso('Não foi possível carregar o treino do dia agora.');return;}
out.appendChild(el('p','text-on-surface-variant font-body-md text-body-md','Hoje tem três versões do mesmo tema. Escolha a que cabe no seu tempo e no seu nível.'));
var g=el('div','grid grid-cols-1 md:grid-cols-3 gap-4');d.forEach(function(t){g.appendChild(cartao(t,null));});out.appendChild(g);}
function dicaNivel(){var nv=f.nivel.value,l=todos.filter(function(t){return t.programa==='nc'&&t.nivel===nv;});if(!l.length){dica.textContent='';return;}
var ms=l.map(function(t){return t.metros;});dica.textContent='Neste nível, os treinos têm de '+nm(Math.min.apply(null,ms))+' a '+nm(Math.max.apply(null,ms))+' m.';}
f.addEventListener('submit',function(e){e.preventDefault();if(pronto)montar();});
document.getElementById('ncPlanDia').addEventListener('click',function(){if(pronto)treinoDoDia();});
f.nivel.addEventListener('change',dicaNivel);
fetch('/api/public/treinos').then(function(r){return r.json();}).then(function(d){todos=d.treinos||[];hoje=d.hoje||1;pronto=true;dicaNivel();}).catch(function(){out.textContent='Não foi possível carregar os treinos agora.';});
})();`;

// Vídeo do educativo em janela, em qualquer página (botões com data-video). Esc fecha só o vídeo.
export const JS_VIDEO = `<script id="ncVideoJs">(function(){var ov=null,volta=null;
function fechar(){if(ov){ov.remove();ov=null;if(volta&&volta.focus)volta.focus();}}
function abrir(b){fechar();var id=b.getAttribute('data-video')||'';if(!/^[A-Za-z0-9_-]{6,20}$/.test(id))return;volta=b;var tit=b.getAttribute('data-titulo')||'Vídeo do educativo';
ov=document.createElement('div');ov.className='fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-3';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label',tit);
var cx=document.createElement('div');cx.className='relative w-full max-w-3xl bg-black rounded-xl overflow-hidden';
var bar=document.createElement('div');bar.className='flex items-center justify-between gap-3 px-4 py-2 bg-on-secondary-fixed text-on-primary';var h=document.createElement('p');h.className='font-label-lg text-label-lg truncate';h.textContent=tit;
var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','Fechar vídeo');x.className='w-9 h-9 rounded-full bg-white/15 text-xl';x.textContent='×';x.addEventListener('click',fechar);bar.appendChild(h);bar.appendChild(x);
var w=document.createElement('div');w.className='aspect-video w-full';var fr=document.createElement('iframe');fr.className='w-full h-full';fr.setAttribute('allow','autoplay; encrypted-media; picture-in-picture');fr.setAttribute('allowfullscreen','');fr.setAttribute('title',tit);fr.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0';
w.appendChild(fr);cx.appendChild(bar);cx.appendChild(w);ov.appendChild(cx);ov.addEventListener('click',function(e){if(e.target===ov)fechar();});document.body.appendChild(ov);x.focus();}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-video]');if(!b)return;e.preventDefault();abrir(b);});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&ov){e.stopPropagation();fechar();}},true);})();</script>`;

const NIVEIS = [[1, 'Nível 1 · Aprendizado'], [2, 'Nível 2 · Pré-condicionamento'], [3, 'Nível 3 · Condicionamento'], [4, 'Nível 4 · Aperfeiçoamento'], [5, 'Nível 5 · Treinamento']];
const OBJETIVOS = [['equilibrado', 'Equilibrado (um pouco de tudo)'], ['tecnica', 'Melhorar a técnica'], ['resistencia', 'Resistência e base aeróbia'], ['velocidade', 'Velocidade'], ['estilos', 'Variar os nados'], ['aguas', 'Preparar para águas abertas']];

export function planejadorHtml({ esc, secao, INPUT, BTN, BTN2 }) {
  const campo = (rotulo, corpo) => `<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm">${rotulo}${corpo}</label>`;
  const selNivel = `<select name="nivel" class="${INPUT}">${NIVEIS.map(([n, t]) => `<option value="nc${n}"${n === 3 ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const selSemana = `<select name="semana" class="${INPUT}">${Array.from({ length: 52 }, (_, i) => `<option value="${i + 1}">Semana ${i + 1}</option>`).join('')}</select>`;
  const selVezes = `<select name="vezes" class="${INPUT}">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<option value="${n}"${n === 3 ? ' selected' : ''}>${n} ${n === 1 ? 'vez' : 'vezes'} por semana</option>`).join('')}</select>`;
  const selObj = `<select name="objetivo" class="${INPUT}">${OBJETIVOS.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select>`;
  const form = `<form id="ncPlanForm" class="bg-surface-container-lowest rounded-xl p-5 shadow-[0_2px_10px_rgba(11,50,88,0.05)] space-y-4" novalidate>
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
${campo('Seu nível', selNivel)}${campo('Semana do plano', selSemana)}${campo('Quantas vezes por semana', selVezes)}${campo('Seu objetivo', selObj)}
${campo('Metros por treino: de', `<input name="de" type="number" min="0" step="100" inputmode="numeric" placeholder="Ex.: 1500" class="${INPUT}"/>`)}${campo('Metros por treino: até', `<input name="ate" type="number" min="0" step="100" inputmode="numeric" placeholder="Ex.: 2500" class="${INPUT}"/>`)}
<label class="inline-flex items-center gap-2 font-body-sm text-body-sm text-on-surface-variant lg:col-span-2 self-end pb-2"><input type="checkbox" name="piscina"/>Só treinos de piscina (sem águas abertas)</label>
</div>
<p id="ncPlanDica" class="text-on-surface-variant font-body-sm text-body-sm" aria-live="polite"></p>
<div class="flex flex-wrap gap-3"><button type="submit" class="${BTN}">Montar meu plano</button><button type="button" id="ncPlanDia" class="${BTN2}">Quero só um dia: ver o treino do dia</button></div>
</form>
<div id="ncPlanOut" class="space-y-4" aria-live="polite"></div>`;
  return `<div id="ncPlan">${secao('Monte o seu plano de treino', form, 'Escolha o nível, a semana, quantas vezes quer nadar, os metros por treino e o objetivo. O plano sai com os treinos da semana e, em cada treino, o vídeo do educativo que você vai nadar.')}</div><script>${SCRIPT_PLANEJADOR}</script>`;
}
