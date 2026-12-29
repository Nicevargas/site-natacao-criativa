// Planejador de treinos do site, igual ao do app: a pessoa escolhe nível, semanas, vezes por semana e o que quer melhorar,
// e sai um plano de várias semanas com treinos do Método NC (ciclo de 28 dias x 3 níveis). Periodização como no app:
// Base -> Construção -> Pico, com a 4ª semana de cada bloco de Regeneração ("semana leve"). Dá para trocar qualquer treino
// por outra capacidade. O que a pessoa marca como feito fica só neste aparelho (localStorage); nada vai para o servidor.
// Para um dia só, mostra o treino do dia (ciclo "Cada Dia 1 Treino").

export const SCRIPT_PLANEJADOR = `(function(){
var raiz=document.getElementById('ncPlan');if(!raiz)return;
var out=document.getElementById('ncPlanOut'),dica=document.getElementById('ncPlanDica'),f=document.getElementById('ncPlanForm');
var todos=[],hoje=1,pronto=false,CH='ncPlanoV2';
var FOCOS=['Técnica','Resistência','Velocidade','Estilos','Ritmo','Força específica'];
var NOME_APP={'Aeróbico':'Resistência','Volume':'Ritmo','Material':'Força específica','Regenerativo':'Recuperação'};
var COR_FOCO={'Técnica':['#E3F1FF','#0B5ED7'],'Resistência':['#E4F4E4','#2E7D32'],'Velocidade':['#FFE1EE','#C2185B'],'Estilos':['#EDE4FB','#6A3FC4'],'Ritmo':['#FFF1CC','#8A6100'],'Força específica':['#FFE5DA','#B23A0A'],'Recuperação':['#E6EEF3','#34505F']};
var COR_BLOCO={'Base':'#1976D2','Construção':'#1565C0','Pico':'#0D47A1','Regeneração':'#90CAF9'};
var NIVEIS={verde:'Iniciante',amarelo:'Intermediário',vermelho:'Avançado'};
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

function nomeFoco(t){return NOME_APP[t.foco]||t.foco;}
function chip(txt,par){var c=el('span','inline-block rounded-md px-2 py-0.5 font-label-lg text-label-lg',txt);if(par){c.style.background=par[0];c.style.color=par[1];}return c;}
function ciclo(){return todos.filter(function(t){return t.programa==='app';});}
function doMetodo(foco,bloco,nivel){var r=ciclo().filter(function(t){return nomeFoco(t)===foco&&t.bloco===bloco&&t.nivel===nivel;});return r[0]||null;}
function blocoDaSemana(s,c){if(c.encerramento&&c.semanas>1&&s===c.semanas)return'Regeneração';var b=c.relaxadas?['Base','Construção','Pico','Regeneração']:['Base','Construção','Pico'];return b[(s-1)%b.length];}
function focosDaSemana(s,n,focos){var esc=FOCOS.filter(function(x){return focos.indexOf(x)>=0;});if(!esc.length)esc=FOCOS.slice();var outros=FOCOS.filter(function(x){return esc.indexOf(x)<0;});var e=0,o=0,r=[];for(var i=0;i<n;i++){if(!outros.length||i%2===0){r.push(esc[(e++ +s-1)%esc.length]);}else{r.push(outros[(o++ +s-1)%outros.length]);}}return r;}
function montarPlano(c){var sem=[];for(var s=1;s<=c.semanas;s++){var bloco=blocoDaSemana(s,c),fs=focosDaSemana(s,c.vezes,c.focos),tr=[];fs.forEach(function(fo,i){var n=i+1,troca=c.trocas[s+'-'+n],foco=(troca&&FOCOS.indexOf(troca)>=0)?troca:fo,t=doMetodo(foco,bloco,c.nivel)||doMetodo(fo,bloco,c.nivel);if(t)tr.push({semana:s,numero:n,foco:foco,t:t,trocado:foco!==fo});});sem.push({numero:s,bloco:bloco,treinos:tr});}return sem;}
function ler(){try{var j=JSON.parse(localStorage.getItem(CH)||'null');return j&&j.cfg?j:null;}catch(e){return null;}}
function gravar(p){try{localStorage.setItem(CH,JSON.stringify(p));}catch(e){}}
function limpar(){out.textContent='';}
function aviso(txt){out.appendChild(el('div','rounded-xl border border-dashed border-outline-variant p-5 text-on-surface-variant font-body-md text-body-md',txt));}
function desenhar(p){limpar();var c=p.cfg,sem=montarPlano(c),todosT=[];sem.forEach(function(w){w.treinos.forEach(function(x){todosT.push(x);});});
if(!todosT.length){aviso('Não encontramos treinos para esse plano agora.');return;}
var feitos=p.feitos||{},feitosN=todosT.filter(function(x){return feitos[x.semana+'-'+x.numero];}).length;
var prox=todosT.filter(function(x){return !feitos[x.semana+'-'+x.numero];})[0];
var cab=el('div',CARD);cab.appendChild(el('p','text-on-surface-variant font-label-lg text-label-lg uppercase',c.semanas+(c.semanas===1?' semana':' semanas')+' · '+c.vezes+' treinos/semana · nível '+NIVEIS[c.nivel]));
cab.appendChild(el('h3','text-on-secondary-fixed font-headline-md text-headline-md','Seu plano de treino'));
cab.appendChild(el('p','text-on-surface-variant font-body-md text-body-md','Melhorar: '+(c.focos.length?FOCOS.filter(function(x){return c.focos.indexOf(x)>=0;}).join(', '):'todas as capacidades')));
var bar=el('div','flex items-end gap-1 h-24 mt-2');var maxM=Math.max.apply(null,sem.map(function(w){return w.treinos.reduce(function(a,x){return a+x.t.metros;},0);}))||1;
sem.forEach(function(w){var m=w.treinos.reduce(function(a,x){return a+x.t.metros;},0),b=el('div','flex-1 rounded-t-md');b.style.height=Math.max(8,Math.round(m/maxM*100))+'%';b.style.background=COR_BLOCO[w.bloco]||'#1976D2';b.title='Semana '+w.numero+' · '+nm(m)+' m';bar.appendChild(b);});cab.appendChild(bar);
var prog=el('div','w-full h-2 rounded-full bg-surface-container-low overflow-hidden');var pb=el('div','h-2 bg-primary');pb.style.width=Math.round(feitosN/todosT.length*100)+'%';prog.appendChild(pb);cab.appendChild(prog);
cab.appendChild(el('p','text-on-surface-variant font-body-md text-body-md',feitosN+' de '+todosT.length+' treinos feitos'));
var acoes=el('div','flex flex-wrap gap-3 mt-1');var apagar=el('button',BTN2,'Apagar este plano');apagar.type='button';apagar.addEventListener('click',function(){try{localStorage.removeItem(CH);}catch(e){}limpar();aviso('Plano apagado. Monte um novo quando quiser.');});acoes.appendChild(apagar);cab.appendChild(acoes);out.appendChild(cab);
out.appendChild(el('div','rounded-xl bg-secondary-fixed p-4 text-on-secondary-fixed font-body-md text-body-md','Quer outro treino em algum dia? Use o campo "Trocar" e escolha outra capacidade. Você não precisa nadar em dias fixos: o plano segue a ordem dos treinos.'));
sem.forEach(function(w){var card=el('section',CARD);card.setAttribute('aria-label','Semana '+w.numero);var top=el('div','flex flex-wrap items-center justify-between gap-2');var le=el('div','flex items-center gap-2');le.appendChild(el('h4','text-on-secondary-fixed font-headline-sm text-headline-sm','Semana '+w.numero));le.appendChild(chip(w.bloco==='Regeneração'?'Semana leve':w.bloco,['#E6EEF3','#34505F']));top.appendChild(le);top.appendChild(el('span','text-on-surface-variant font-body-md text-body-md',nm(w.treinos.reduce(function(a,x){return a+x.t.metros;},0))+' m'));card.appendChild(top);
w.treinos.forEach(function(x){var ch=x.semana+'-'+x.numero,feito=!!feitos[ch];var lin=el('div','flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/40 pt-3');
var esq=el('div','flex items-center gap-3 min-w-0');var ck=el('button','w-9 h-9 rounded-full border flex items-center justify-center flex-shrink-0 '+(feito?'bg-primary text-on-primary border-primary':'bg-surface-container-low text-on-surface-variant border-outline-variant'),feito?'✓':'○');ck.type='button';ck.setAttribute('aria-pressed',feito?'true':'false');ck.setAttribute('aria-label','Marcar o treino '+x.numero+' da semana '+x.semana+' como feito');
ck.addEventListener('click',function(){var pl=ler()||p;pl.feitos=pl.feitos||{};if(pl.feitos[ch])delete pl.feitos[ch];else pl.feitos[ch]=1;gravar(pl);desenhar(pl);});esq.appendChild(ck);
var tx=el('div','min-w-0');var a=el('a','text-on-secondary-fixed font-label-lg text-label-lg underline','Treino '+x.numero+' · '+nm(x.t.metros)+'m');a.href='/treinos/'+x.t.id;a.setAttribute('data-treino',x.t.id);tx.appendChild(a);
var cp=el('div','flex flex-wrap gap-1.5 mt-1');cp.appendChild(chip(x.foco,COR_FOCO[x.foco]));if(x.trocado)cp.appendChild(chip('Trocado',['#E6EEF3','#34505F']));if(prox&&prox.semana===x.semana&&prox.numero===x.numero)cp.appendChild(chip('Próximo',['#FFE1EE','#C2185B']));tx.appendChild(cp);esq.appendChild(tx);lin.appendChild(esq);
var sel=el('select','h-9 px-2 rounded-lg bg-surface-container-low text-primary font-label-lg text-label-lg border border-outline-variant/40');sel.setAttribute('aria-label','Trocar o treino '+x.numero+' da semana '+x.semana);var o0=el('option',null,'Trocar');o0.value='';sel.appendChild(o0);FOCOS.forEach(function(fo){var o=el('option',null,fo);o.value=fo;sel.appendChild(o);});var o1=el('option',null,'Voltar ao sugerido');o1.value='__';sel.appendChild(o1);
sel.addEventListener('change',function(){if(!sel.value)return;var pl=ler()||p;pl.cfg.trocas=pl.cfg.trocas||{};if(sel.value==='__')delete pl.cfg.trocas[ch];else pl.cfg.trocas[ch]=sel.value;gravar(pl);desenhar(pl);});lin.appendChild(sel);card.appendChild(lin);});
out.appendChild(card);});
out.appendChild(el('p','text-on-surface-variant font-body-sm text-body-sm','O que você marca como feito fica salvo só neste aparelho. Adapte ao seu momento e nade com supervisão sempre que possível. Em caso de dor ou mal-estar, pare.'));}
function lerForm(){var focos=[].slice.call(f.querySelectorAll('input[name=foco]:checked')).map(function(i){return i.value;});return{semanas:Number(f.semanas.value)||8,vezes:Number(f.vezes.value)||3,focos:focos,relaxadas:f.relaxadas.checked,encerramento:f.encerramento.checked,nivel:f.nivel.value,trocas:{}};}
function treinoDoDia(){limpar();var d=todos.filter(function(t){return t.programa==='app'&&t.dia===hoje;});
out.appendChild(el('h3','text-on-secondary-fixed font-headline-md text-headline-md','Treino do dia · Cada Dia 1 Treino · dia '+hoje+' do ciclo'));
if(!d.length){aviso('Não foi possível carregar o treino do dia agora.');return;}
out.appendChild(el('p','text-on-surface-variant font-body-md text-body-md','Hoje tem três versões do mesmo tema. Escolha a que cabe no seu tempo e no seu nível.'));
var g=el('div','grid grid-cols-1 md:grid-cols-3 gap-4');d.forEach(function(t){var c=el('div',CARD);c.appendChild(el('span','text-on-surface-variant font-label-lg text-label-lg uppercase',NIVEIS[t.nivel]||t.nivelNome));c.appendChild(el('h4','text-on-secondary-fixed font-headline-sm text-headline-sm',nomeFoco(t)));c.appendChild(el('p','text-on-surface-variant font-body-md text-body-md',t.bloco+' · '+nm(t.metros)+' m'));var a=el('a','text-primary font-label-lg text-label-lg mt-1','Ver o treino completo →');a.href='/treinos/'+t.id;a.setAttribute('data-treino',t.id);c.appendChild(a);g.appendChild(c);});out.appendChild(g);}
function dicaNivel(){var l=ciclo().filter(function(t){return t.nivel===f.nivel.value;});if(!l.length){dica.textContent='';return;}var ms=l.map(function(t){return t.metros;});dica.textContent='Neste nível, os treinos têm de '+nm(Math.min.apply(null,ms))+' a '+nm(Math.max.apply(null,ms))+' m.';}
f.addEventListener('submit',function(e){e.preventDefault();if(!pronto)return;var p={cfg:lerForm(),feitos:{}};gravar(p);desenhar(p);out.scrollIntoView({behavior:'smooth',block:'start'});});
document.getElementById('ncPlanDia').addEventListener('click',function(){if(pronto)treinoDoDia();});
f.nivel.addEventListener('change',dicaNivel);
fetch('/api/public/treinos').then(function(r){return r.json();}).then(function(d){todos=d.treinos||[];hoje=d.hojeApp||d.hoje||1;pronto=true;dicaNivel();var p=ler();if(p){var c=p.cfg;f.semanas.value=c.semanas;f.vezes.value=c.vezes;f.nivel.value=c.nivel;f.relaxadas.checked=!!c.relaxadas;f.encerramento.checked=!!c.encerramento;[].forEach.call(f.querySelectorAll('input[name=foco]'),function(i){i.checked=c.focos.indexOf(i.value)>=0;});dicaNivel();desenhar(p);}}).catch(function(){out.textContent='Não foi possível carregar os treinos agora.';});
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

const FOCOS = ['Técnica', 'Resistência', 'Velocidade', 'Estilos', 'Ritmo', 'Força específica'];

export function planejadorHtml({ esc, secao, INPUT, BTN, BTN2 }) {
  const campo = (rotulo, corpo) => `<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm">${rotulo}${corpo}</label>`;
  const selNivel = `<select name="nivel" class="${INPUT}"><option value="verde">Iniciante</option><option value="amarelo">Intermediário</option><option value="vermelho">Avançado</option></select>`;
  const selSemanas = `<select name="semanas" class="${INPUT}">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${i + 1 === 8 ? ' selected' : ''}>${i + 1} ${i ? 'semanas' : 'semana'}</option>`).join('')}</select>`;
  const selVezes = `<select name="vezes" class="${INPUT}">${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}"${n === 3 ? ' selected' : ''}>${n} ${n === 1 ? 'vez' : 'vezes'} por semana</option>`).join('')}</select>`;
  const focos = FOCOS.map((x) => `<label class="inline-flex items-center gap-2 font-body-sm text-body-sm text-on-surface-variant"><input type="checkbox" name="foco" value="${esc(x)}"/>${esc(x)}</label>`).join('');
  const form = `<form id="ncPlanForm" class="bg-surface-container-lowest rounded-xl p-5 shadow-[0_2px_10px_rgba(11,50,88,0.05)] space-y-4" novalidate>
<div class="grid grid-cols-1 md:grid-cols-3 gap-4">${campo('Seu nível', selNivel)}${campo('Quantas semanas', selSemanas)}${campo('Quantas vezes por semana você quer nadar', selVezes)}</div>
<fieldset class="space-y-2"><legend class="text-on-surface-variant font-body-sm text-body-sm">O que você quer melhorar? (sem marcar nada, o plano mistura todas as capacidades)</legend><div class="flex flex-wrap gap-x-5 gap-y-2">${focos}</div></fieldset>
<div class="flex flex-col gap-2"><label class="inline-flex items-center gap-2 font-body-sm text-body-sm text-on-surface-variant"><input type="checkbox" name="relaxadas" checked/>Semanas relaxadas: a 4ª semana de cada bloco é mais leve (regeneração)</label>
<label class="inline-flex items-center gap-2 font-body-sm text-body-sm text-on-surface-variant"><input type="checkbox" name="encerramento"/>Terminar com uma semana relaxada</label></div>
<p id="ncPlanDica" class="text-on-surface-variant font-body-sm text-body-sm" aria-live="polite"></p>
<div class="flex flex-wrap gap-3"><button type="submit" class="${BTN}">Montar meu plano</button><button type="button" id="ncPlanDia" class="${BTN2}">Quero só um dia: ver o treino do dia</button></div>
</form>
<div id="ncPlanOut" class="space-y-4" aria-live="polite"></div>`;
  return `<div id="ncPlan">${secao('Monte o seu plano de treino', form, 'Escolha o nível, as semanas, quantas vezes quer nadar e o que quer melhorar. O plano sai com os treinos do Método NC, semana a semana, e você pode trocar qualquer treino.')}</div><script>${SCRIPT_PLANEJADOR}</script>`;
}
