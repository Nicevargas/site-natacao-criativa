// Páginas da conta do site: entrar, cadastrar, esqueci a senha e minha área. Falam com /api/conta/* (ver contas.js).
// Todo texto vindo do servidor entra na página com textContent (nunca como HTML).

function scriptConta({ BTN, BTN2, CARD, INPUT }) {
  return `(function(){
var B='${BTN}',B2='${BTN2}',CD='${CARD}',IN='${INPUT}';
function pedir(url,metodo,corpo){return fetch(url,{method:metodo,headers:{'Content-Type':'application/json'},body:corpo?JSON.stringify(corpo):undefined}).then(function(r){return r.json().catch(function(){return{};}).then(function(j){if(!r.ok)throw new Error(j.error||'Não foi possível concluir agora.');return j;});});}
function destino(){var v=new URLSearchParams(location.search).get('voltar')||'';return(v.charAt(0)==='/'&&v.charAt(1)!=='/'&&v.indexOf('\\\\')<0)?v:'/minha-area';}
function msg(id,t,ok){var e=document.getElementById(id);if(!e)return;e.className='font-body-sm text-body-sm '+(ok?'text-primary':'text-error');e.textContent=t;}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function ligar(idForm,idMsg,fn){var f=document.getElementById(idForm);if(!f)return;f.addEventListener('submit',function(e){e.preventDefault();msg(idMsg,'');var b=f.querySelector('button[type=submit]');b.disabled=true;Promise.resolve().then(function(){return fn(f);}).catch(function(x){msg(idMsg,x.message);}).then(function(){b.disabled=false;});});}
ligar('ncEntrar','ncEntrarMsg',function(f){return pedir('/api/conta/entrar','POST',{email:f.email.value,senha:f.senha.value}).then(function(){location.href=destino();});});
ligar('ncCadastrar','ncCadastrarMsg',function(f){if(f.senha.value!==f.senha2.value)throw new Error('As senhas não são iguais.');return pedir('/api/conta/cadastrar','POST',{nome:f.nome.value,email:f.email.value,senha:f.senha.value,aceito:f.aceito.checked,quero_ser_professor:f.professor.checked,website:f.website.value}).then(function(){location.href=destino();});});
ligar('ncEsqueci','ncEsqueciMsg',function(f){return pedir('/api/conta/esqueci','POST',{email:f.email.value}).then(function(j){msg('ncEsqueciMsg',j.mensagem,true);var r=document.getElementById('ncRedefinir');r.style.display='';r.email.value=f.email.value;});});
ligar('ncRedefinir','ncRedefinirMsg',function(f){if(f.senha.value!==f.senha2.value)throw new Error('As senhas não são iguais.');return pedir('/api/conta/redefinir','POST',{email:f.email.value,codigo:f.codigo.value,senha:f.senha.value}).then(function(){location.href='/minha-area';});});
var area=document.getElementById('ncMinhaArea');
function campo(r,n,t){var l=el('label','flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm',r);var i=el('input',IN);i.name=n;i.type=t||'text';l.appendChild(i);return l;}
function titulo(t){return el('h3','text-on-secondary-fixed font-headline-sm text-headline-sm',t);}
function texto(t){return el('p','text-on-surface-variant font-body-md text-body-md',t);}
function botao(t,c,tipo){var b=el('button',c,t);b.type=tipo||'button';return b;}
function aviso(id){var p=el('p','font-body-sm text-body-sm');p.id=id;p.setAttribute('aria-live','polite');return p;}
function dt(x){try{return new Date(x).toLocaleDateString('pt-BR');}catch(e){return '';}}
function sub(t){return el('h4','text-on-secondary-fixed font-label-lg text-label-lg',t);}
function selecao(nome,ops){var s=el('select',IN);s.name=nome;ops.forEach(function(o){var op=el('option',null,o[1]);op.value=o[0];s.appendChild(op);});return s;}
function rot(t,filho){var l=el('label','flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm',t);l.appendChild(filho);return l;}
function turmaProf(c){var box=el('div',CD);box.appendChild(titulo('Área do professor'));
if(!c.assinaturaAtiva){box.appendChild(texto('Sua assinatura ainda não foi ativada pela equipe. Fale com a Natação Criativa para ativar.'));return box;}
var corpo=el('div','space-y-6');box.appendChild(corpo);var aviso1='';
function rec(){pedir('/api/conta/professor/resumo','GET').then(function(r){desenhaProf(corpo,r,rec);}).catch(function(x){corpo.textContent=x.message;});}
function desenhaProf(corpo,r,rec){corpo.textContent='';
var cod=el('div','space-y-2');cod.appendChild(sub('Convite para os alunos'));
if(r.codigo){cod.appendChild(texto('Passe este código ao aluno. Ele cria a conta, abre Minha área e digita o código. Ou mande o link:'));cod.appendChild(el('p','text-on-secondary-fixed font-headline-sm text-headline-sm tracking-widest',r.codigo));cod.appendChild(texto(location.origin+'/minha-area?convite='+r.codigo));}
else cod.appendChild(texto('Você ainda não tem um código. Gere um para convidar os seus alunos.'));
var bg=botao(r.codigo?'Gerar um código novo':'Gerar código',B2);bg.addEventListener('click',function(){pedir('/api/conta/professor/codigo','POST').then(rec).catch(function(x){msg('ncProfMsg',x.message);});});cod.appendChild(bg);
if(r.codigo)cod.appendChild(el('p','text-on-surface-variant font-body-sm text-body-sm','O código antigo deixa de valer. Quem já entrou na turma continua nela.'));corpo.appendChild(cod);
var al=el('div','space-y-2');al.appendChild(sub('Meus alunos ('+r.alunos.length+')'));
if(!r.alunos.length)al.appendChild(texto('Ninguém entrou na turma ainda.'));
r.alunos.forEach(function(a){var li=el('div','flex flex-wrap items-center justify-between gap-2');li.appendChild(el('span','text-on-surface font-body-md text-body-md',a.nome+' · '+a.email));var rm=botao('Remover da turma',B2);rm.addEventListener('click',function(){pedir('/api/conta/professor/alunos/'+encodeURIComponent(a.id),'DELETE').then(rec).catch(function(x){msg('ncProfMsg',x.message);});});li.appendChild(rm);al.appendChild(li);});corpo.appendChild(al);
if(r.alunos.length){var f=el('form','space-y-3');f.appendChild(sub('Enviar um treino'));
var tp=selecao('tipo',[['biblioteca','Um treino da biblioteca'],['proprio','Um treino que eu escrevo']]);f.appendChild(rot('Que treino?',tp));
var bib=el('div','space-y-2');var bq=el('input',IN);bq.placeholder='Buscar (ex.: Dia 5, Velocidade)';bq.setAttribute('aria-label','Buscar treino');var bn=selecao('nivel',[['','Todos os níveis'],['verde','Iniciante'],['amarelo','Intermediário'],['vermelho','Avançado'],['nc1','Método NC 1'],['nc2','Método NC 2'],['nc3','Método NC 3'],['nc4','Método NC 4'],['nc5','Método NC 5']]);bn.setAttribute('aria-label','Nível');var bf=selecao('foco',[['','Todos os focos']]);bf.setAttribute('aria-label','Foco');var bs=el('select',IN);bs.name='treinoId';bs.size=6;bs.setAttribute('aria-label','Treinos encontrados');
var fl=el('div','flex flex-wrap gap-2');fl.appendChild(bq);fl.appendChild(bn);fl.appendChild(bf);bib.appendChild(fl);bib.appendChild(bs);f.appendChild(bib);
function buscar(){pedir('/api/conta/professor/treinos?q='+encodeURIComponent(bq.value)+'&nivel='+encodeURIComponent(bn.value)+'&foco='+encodeURIComponent(bf.value),'GET').then(function(j){if(bf.options.length<2)j.focos.forEach(function(x){var o=el('option',null,x);o.value=x;bf.appendChild(o);});bs.textContent='';j.itens.forEach(function(t){var o=el('option',null,t.rotulo);o.value=t.id;bs.appendChild(o);});if(!j.itens.length){var o=el('option',null,'Nenhum treino com esses filtros');o.value='';bs.appendChild(o);}}).catch(function(x){msg('ncEnviarMsg',x.message);});}
var tm=null;bq.addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(buscar,300);});bn.addEventListener('change',buscar);bf.addEventListener('change',buscar);buscar();
var pr=el('div','space-y-2');pr.style.display='none';var ti=el('input',IN);ti.name='titulo';ti.maxLength=100;pr.appendChild(rot('Título do treino',ti));var tx=el('textarea',IN);tx.name='texto';tx.rows=8;tx.maxLength=4000;pr.appendChild(rot('O treino (aquecimento, parte principal e volta à calma)',tx));f.appendChild(pr);
tp.addEventListener('change',function(){var p=tp.value==='proprio';pr.style.display=p?'':'none';bib.style.display=p?'none':'';});
var ms=el('textarea',IN);ms.name='mensagem';ms.rows=2;ms.maxLength=500;f.appendChild(rot('Recado para o aluno (opcional)',ms));
var qs=el('fieldset','space-y-1');qs.appendChild(el('legend','text-on-surface-variant font-body-sm text-body-sm','Para quem?'));var todos=el('input');todos.type='checkbox';var lt=el('label','inline-flex items-center gap-2 font-body-sm text-body-sm text-on-surface-variant');lt.appendChild(todos);lt.appendChild(el('span',null,'Toda a turma'));qs.appendChild(lt);var caixas=[];
r.alunos.forEach(function(a){var l=el('label','flex items-center gap-2 font-body-sm text-body-sm text-on-surface-variant');var i=el('input');i.type='checkbox';i.value=a.id;caixas.push(i);l.appendChild(i);l.appendChild(el('span',null,a.nome));qs.appendChild(l);});f.appendChild(qs);
f.appendChild(botao('Enviar treino',B,'submit'));f.appendChild(aviso('ncEnviarMsg'));
f.addEventListener('submit',function(e){e.preventDefault();var ids=caixas.filter(function(i){return i.checked;}).map(function(i){return i.value;});var p=tp.value==='proprio';
pedir('/api/conta/professor/enviar','POST',{tipo:tp.value,treinoId:p?'':bs.value,titulo:p?ti.value:'',texto:p?tx.value:'',mensagem:ms.value,alunoIds:ids,paraTodos:todos.checked}).then(function(){aviso1='Treino enviado.';rec();}).catch(function(x){msg('ncEnviarMsg',x.message);});});
corpo.appendChild(f);}
var ev=el('div','space-y-2');ev.appendChild(sub('Treinos que enviei'));if(aviso1){ev.appendChild(el('p','font-body-sm text-body-sm text-primary',aviso1));aviso1='';}
if(!r.envios.length)ev.appendChild(texto('Você ainda não enviou nenhum treino.'));
r.envios.forEach(function(e){var li=el('div','border border-outline-variant rounded-xl p-3 space-y-1');li.appendChild(el('p','text-on-surface font-label-lg text-label-lg',e.titulo));li.appendChild(el('p','text-on-surface-variant font-body-sm text-body-sm',dt(e.criadoEm)+' · '+(e.alunos.length?e.alunos.map(function(a){return a.nome+(a.feito?' (feito)':'');}).join(', '):'sem alunos na turma')));if(e.mensagem)li.appendChild(el('p','text-on-surface-variant font-body-sm text-body-sm','Recado: '+e.mensagem));var ap=botao('Apagar este envio',B2);ap.addEventListener('click',function(){pedir('/api/conta/professor/envios/'+encodeURIComponent(e.id),'DELETE').then(rec).catch(function(x){msg('ncProfMsg',x.message);});});li.appendChild(ap);ev.appendChild(li);});
ev.appendChild(aviso('ncProfMsg'));corpo.appendChild(ev);}
rec();return box;}
function turmaAluno(c){var box=el('div',CD);box.appendChild(titulo('Minha turma'));var corpo=el('div','space-y-4');box.appendChild(corpo);var aviso2='';
function rec(){pedir('/api/conta/turma','GET').then(function(r){desenha(r);}).catch(function(x){corpo.textContent=x.message;});}
function desenha(r){corpo.textContent='';
var f=el('form','flex flex-wrap items-end gap-2');var ci=el('input',IN);ci.name='codigo';ci.maxLength=20;ci.autocomplete='off';ci.value=(new URLSearchParams(location.search).get('convite')||'').toUpperCase();f.appendChild(rot('Código do seu professor',ci));f.appendChild(botao('Entrar na turma',B,'submit'));corpo.appendChild(f);
corpo.appendChild(el('p','text-on-surface-variant font-body-sm text-body-sm','Ao entrar na turma, o seu professor passa a ver o seu nome e o seu e-mail e pode enviar treinos para você. Você pode sair quando quiser.'));
var am=aviso('ncTurmaMsg');if(aviso2){am.className='font-body-sm text-body-sm text-primary';am.textContent=aviso2;aviso2='';}corpo.appendChild(am);
f.addEventListener('submit',function(e){e.preventDefault();pedir('/api/conta/turma/entrar','POST',{codigo:ci.value}).then(function(j){aviso2='Você entrou na turma de '+j.professor.nome+'.';history.replaceState(null,'','/minha-area');rec();}).catch(function(x){msg('ncTurmaMsg',x.message);});});
r.professores.forEach(function(p){var li=el('div','flex flex-wrap items-center justify-between gap-2');li.appendChild(el('span','text-on-surface font-body-md text-body-md','Professor(a): '+p.nome));var sa=botao('Sair desta turma',B2);sa.addEventListener('click',function(){pedir('/api/conta/turma/sair','POST',{professorId:p.id}).then(rec).catch(function(x){msg('ncTurmaMsg',x.message);});});li.appendChild(sa);corpo.appendChild(li);});
if(r.professores.length){corpo.appendChild(sub('Treinos que o professor enviou'));if(!r.envios.length)corpo.appendChild(texto('Ainda não chegou nenhum treino.'));}
r.envios.forEach(function(e){var li=el('div','border border-outline-variant rounded-xl p-3 space-y-2');li.appendChild(el('p','text-on-surface font-label-lg text-label-lg',e.titulo));li.appendChild(el('p','text-on-surface-variant font-body-sm text-body-sm',dt(e.criadoEm)+' · de '+e.professor));if(e.mensagem)li.appendChild(el('p','text-on-surface font-body-sm text-body-sm','Recado: '+e.mensagem));
if(e.texto){var pre=el('p','text-on-surface font-body-md text-body-md',e.texto);pre.style.whiteSpace='pre-wrap';li.appendChild(pre);}
if(e.treinoId){var ab=el('a',B2,'Abrir o treino');ab.href='/treinos/'+encodeURIComponent(e.treinoId);li.appendChild(ab);}
var fb=botao(e.feito?'Feito (desmarcar)':'Marcar como feito',e.feito?B2:B);fb.setAttribute('aria-pressed',e.feito?'true':'false');fb.addEventListener('click',function(){pedir('/api/conta/turma/feito','POST',{envioId:e.id,feito:!e.feito}).then(rec).catch(function(x){msg('ncTurmaMsg',x.message);});});li.appendChild(fb);corpo.appendChild(li);});}
rec();return box;}
function atividadesAutor(){var box=el('div',CD);box.appendChild(titulo('Minhas atividades (Alunos Criativos)'));var corpo=el('div','space-y-4');box.appendChild(corpo);var aviso3='';var L={};
function rec(){pedir('/api/conta/atividades','GET').then(function(r){L=r.listas;desenha(r.items);}).catch(function(x){corpo.textContent=x.message;});}
function cor(s){return s==='publicado'?'text-primary':(s==='ajustes'||s==='reprovado'?'text-error':'text-on-surface-variant');}
function desenha(items){corpo.textContent='';
var top=el('div','flex flex-wrap items-center gap-3');var nv=el('a',B,'Enviar uma atividade nova');nv.href='/alunos-criativos#enviar';top.appendChild(nv);corpo.appendChild(top);
var am=aviso('ncAtiMsgAutor');if(aviso3){am.className='font-body-sm text-body-sm text-primary';am.textContent=aviso3;aviso3='';}corpo.appendChild(am);
if(!items.length)corpo.appendChild(texto('Você ainda não enviou nenhuma atividade logada na sua conta. As que você enviar com a conta aparecem aqui, com a situação de cada uma.'));
items.forEach(function(a){var li=el('div','border border-outline-variant rounded-xl p-3 space-y-2');li.appendChild(el('p','text-on-surface font-label-lg text-label-lg',a.titulo));li.appendChild(el('p','font-body-sm text-body-sm '+cor(a.status),'Situação: '+a.statusNome+' · enviada em '+dt(a.criadoEm)));
if(a.motivo)li.appendChild(el('p','text-on-surface font-body-sm text-body-sm','Recado da equipe: '+a.motivo));
var bt=el('div','flex flex-wrap gap-2');
if(a.status==='publicado'){var vs=el('a',B2,'Ver no site');vs.href='/alunos-criativos/'+encodeURIComponent(a.slug);bt.appendChild(vs);}
if(a.editavel){var ed=botao(a.status==='ajustes'?'Ajustar e reenviar':'Editar',B);ed.addEventListener('click',function(){formulario(li,a);});bt.appendChild(ed);}
if(a.status!=='arquivado'){var rt=botao('Retirar do site',B2);rt.addEventListener('click',function(){pedir('/api/conta/atividades/'+encodeURIComponent(a.id)+'/retirar','POST').then(function(){aviso3='Atividade retirada. Ela não aparece mais no site.';rec();}).catch(function(x){msg('ncAtiMsgAutor',x.message);});});bt.appendChild(rt);}
li.appendChild(bt);corpo.appendChild(li);});}
function formulario(li,a){var f=el('form','space-y-3 mt-2');
function tx(k,r,g,max){var i=el(g?'textarea':'input',IN);i.name=k;if(g)i.rows=4;i.maxLength=max;i.value=a[k]||'';f.appendChild(rot(r,i));}
function sl(k,r,lista){var s=selecao(k,[['','Escolha']].concat(lista.map(function(x){return[x,x];})));s.value=a[k]||'';f.appendChild(rot(r,s));}
function mc(k,r,lista){var fs=el('fieldset','space-y-1');fs.appendChild(el('legend','text-on-surface-variant font-body-sm text-body-sm',r));lista.forEach(function(x){var l=el('label','inline-flex items-center gap-1 mr-3 font-body-sm text-body-sm');var i=el('input');i.type='checkbox';i.name=k;i.value=x;i.checked=(a[k]||[]).indexOf(x)>=0;l.appendChild(i);l.appendChild(el('span',null,x));fs.appendChild(l);});f.appendChild(fs);}
tx('titulo','Nome da atividade *',0,120);sl('tipo','Tipo *',L.TIPOS);tx('descricao','Descrição *',1,1500);tx('objetivoPedagogico','Objetivo pedagógico',1,800);tx('passoAPasso','Passo a passo *',1,3000);tx('adaptacao','Adaptações',1,1200);tx('resultado','Resultado esperado',1,800);
mc('faixas','Faixa etária *',L.FAIXAS);mc('objetivos','Objetivos',L.OBJETIVOS);sl('momento','Momento da aula *',L.MOMENTOS);sl('local','Local',L.LOCAIS);tx('materiais','Materiais',0,600);tx('quantidadeAlunos','Quantidade de alunos',0,60);tx('duracao','Duração estimada',0,60);tx('seguranca','Cuidados de segurança *',1,1200);tx('linkApoio','Link de foto ou vídeo (https)',0,500);
tx('autorNome','Seu nome público *',0,80);tx('autorVinculo','Profissão ou vínculo',0,80);tx('autorCidade','Cidade *',0,80);sl('autorUF','Estado *',L.UFS);
var bs=el('div','flex flex-wrap gap-2');bs.appendChild(botao('Salvar e enviar para análise',B,'submit'));var cn=botao('Cancelar',B2);cn.addEventListener('click',function(){rec();});bs.appendChild(cn);f.appendChild(bs);f.appendChild(aviso('ncAtiEditMsg'));
f.addEventListener('submit',function(e){e.preventDefault();var o={};['titulo','tipo','descricao','objetivoPedagogico','passoAPasso','adaptacao','resultado','momento','local','materiais','quantidadeAlunos','duracao','seguranca','linkApoio','autorNome','autorVinculo','autorCidade','autorUF'].forEach(function(k){o[k]=f.elements[k].value;});o.faixas=[].filter.call(f.querySelectorAll('input[name=faixas]'),function(i){return i.checked;}).map(function(i){return i.value;});o.objetivos=[].filter.call(f.querySelectorAll('input[name=objetivos]'),function(i){return i.checked;}).map(function(i){return i.value;});
pedir('/api/conta/atividades/'+encodeURIComponent(a.id),'PUT',o).then(function(){aviso3='Atividade enviada para análise da equipe.';rec();}).catch(function(x){msg('ncAtiEditMsg',x.message);});});
li.appendChild(f);}
rec();return box;}
function desenhar(c){area.textContent='';
var topo=el('div',CD);topo.appendChild(el('h2','text-on-secondary-fixed font-headline-md text-headline-md','Olá, '+c.nome));topo.appendChild(texto('Acesso: '+(c.papel==='professor'?'Professor':'Aluno')+' · '+c.email));
if(c.papel==='aluno'&&c.pedidoProfessor)topo.appendChild(texto('Seu pedido para usar a plataforma como professor está em análise pela equipe.'));area.appendChild(topo);
var tr=el('div',CD);tr.appendChild(titulo('Meus treinos'));tr.appendChild(texto('Monte o seu plano da semana e veja os vídeos dos educativos.'));var ld=el('div','flex flex-wrap gap-3 mt-2');var l1=el('a',B,'Ir para os treinos');l1.href='/treinos';var l2=el('a',B2,'Vídeos de educativos');l2.href='/educativos';ld.appendChild(l1);ld.appendChild(l2);tr.appendChild(ld);area.appendChild(tr);
if(c.papel==='professor')area.appendChild(turmaProf(c));
area.appendChild(turmaAluno(c));
area.appendChild(atividadesAutor());
var dados=el('form',CD+' gap-3');dados.appendChild(titulo('Meus dados'));var cn=campo('Nome','nome');cn.querySelector('input').value=c.nome;dados.appendChild(cn);dados.appendChild(botao('Salvar nome',B,'submit'));dados.appendChild(aviso('ncDadosMsg'));
dados.addEventListener('submit',function(e){e.preventDefault();pedir('/api/conta/eu','PUT',{nome:dados.nome.value}).then(function(){msg('ncDadosMsg','Nome salvo.',true);}).catch(function(x){msg('ncDadosMsg',x.message);});});area.appendChild(dados);
if(c.papel==='aluno'&&!c.pedidoProfessor){var pp=el('div',CD);pp.appendChild(titulo('Sou professor'));pp.appendChild(texto('Quer usar a plataforma com os seus alunos e a sua marca? Peça à equipe para liberar.'));var bp=botao('Quero ser professor',B2);bp.addEventListener('click',function(){pedir('/api/conta/eu','PUT',{quero_ser_professor:true}).then(function(){location.reload();});});pp.appendChild(bp);area.appendChild(pp);}
var sn=el('form',CD+' gap-3');sn.appendChild(titulo('Trocar a senha'));sn.appendChild(campo('Senha atual','atual','password'));sn.appendChild(campo('Senha nova (8 ou mais caracteres)','nova','password'));sn.appendChild(botao('Trocar senha',B,'submit'));sn.appendChild(aviso('ncSenhaMsg'));
sn.addEventListener('submit',function(e){e.preventDefault();pedir('/api/conta/senha','POST',{atual:sn.atual.value,nova:sn.nova.value}).then(function(){msg('ncSenhaMsg','Senha trocada.',true);sn.reset();}).catch(function(x){msg('ncSenhaMsg',x.message);});});area.appendChild(sn);
var fim=el('div','flex flex-wrap gap-3');var so=botao('Sair',B2);so.addEventListener('click',function(){pedir('/api/conta/sair','POST').then(function(){location.href='/';});});fim.appendChild(so);area.appendChild(fim);
var ex=el('details',CD);ex.appendChild(el('summary','cursor-pointer font-label-lg text-label-lg','Excluir minha conta'));ex.appendChild(el('p','text-on-surface-variant font-body-sm text-body-sm mt-2','Isso apaga a sua conta e os seus dados. Não tem como desfazer. Digite a sua senha para confirmar.'));var fe=el('form','flex flex-col gap-2 mt-2');fe.appendChild(campo('Senha','senha','password'));fe.appendChild(botao('Excluir de vez',B2,'submit'));fe.appendChild(aviso('ncExcluirMsg'));
fe.addEventListener('submit',function(e){e.preventDefault();pedir('/api/conta/excluir','POST',{senha:fe.senha.value}).then(function(){location.href='/';}).catch(function(x){msg('ncExcluirMsg',x.message);});});ex.appendChild(fe);area.appendChild(ex);}
if(area){pedir('/api/conta/eu','GET').then(function(j){desenhar(j.conta);}).catch(function(){area.textContent='';area.appendChild(texto('Você ainda não entrou na sua conta.'));var d=el('div','flex flex-wrap gap-3 mt-3');var a=el('a',B,'Entrar');var vt=encodeURIComponent('/minha-area'+location.search);a.href='/entrar?voltar='+vt;var c=el('a',B2,'Criar conta');c.href='/cadastrar?voltar='+vt;d.appendChild(a);d.appendChild(c);area.appendChild(d);});}
})();`;
}

export function contaHtml(slug, { INPUT, CARD, BTN, BTN2 }) {
  const campo = (rotulo, nome, tipo = 'text', extra = '') => `<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm">${rotulo}<input name="${nome}" type="${tipo}" class="${INPUT}" ${extra}/></label>`;
  const msg = (id) => `<p id="${id}" class="font-body-sm text-body-sm" aria-live="polite"></p>`;
  const isca = '<input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;height:0;width:0;opacity:0"/>';
  let corpo = '';
  if (slug === 'entrar') corpo = `<form id="ncEntrar" class="${CARD} gap-4 max-w-md" novalidate>${campo('E-mail', 'email', 'email', 'required autocomplete="email"')}${campo('Senha', 'senha', 'password', 'required autocomplete="current-password"')}${msg('ncEntrarMsg')}<div><button type="submit" class="${BTN}">Entrar</button></div><p class="text-on-surface-variant font-body-sm text-body-sm"><a class="text-primary underline" href="/esqueci-senha">Esqueci a senha</a> · <a class="text-primary underline" href="/cadastrar">Criar conta</a></p></form>`;
  if (slug === 'cadastrar') corpo = `<form id="ncCadastrar" class="${CARD} gap-4 max-w-md" novalidate>${campo('Seu nome', 'nome', 'text', 'required maxlength="100" autocomplete="name"')}${campo('E-mail', 'email', 'email', 'required autocomplete="email"')}${campo('Senha (8 ou mais caracteres)', 'senha', 'password', 'required minlength="8" autocomplete="new-password"')}${campo('Repita a senha', 'senha2', 'password', 'required autocomplete="new-password"')}${isca}<label class="inline-flex items-start gap-2 font-body-sm text-body-sm text-on-surface-variant"><input type="checkbox" name="professor" class="mt-1"/><span>Sou professor e quero usar a plataforma com os meus alunos (a equipe avalia o pedido).</span></label><label class="inline-flex items-start gap-2 font-body-sm text-body-sm text-on-surface-variant"><input type="checkbox" name="aceito" class="mt-1"/><span>Tenho 18 anos ou mais (ou sou o responsável) e li a <a class="text-primary underline" href="/privacidade">Política de Privacidade</a>. *</span></label>${msg('ncCadastrarMsg')}<div><button type="submit" class="${BTN}">Criar conta</button></div><p class="text-on-surface-variant font-body-sm text-body-sm">Já tem conta? <a class="text-primary underline" href="/entrar">Entrar</a></p></form>`;
  if (slug === 'esqueci-senha') corpo = `<form id="ncEsqueci" class="${CARD} gap-4 max-w-md" novalidate>${campo('E-mail da conta', 'email', 'email', 'required autocomplete="email"')}${msg('ncEsqueciMsg')}<div><button type="submit" class="${BTN}">Enviar código</button></div></form><form id="ncRedefinir" class="${CARD} gap-4 max-w-md" style="display:none" novalidate><input type="hidden" name="email"/>${campo('Código de 6 números', 'codigo', 'text', 'required inputmode="numeric" maxlength="6" autocomplete="one-time-code"')}${campo('Senha nova (8 ou mais caracteres)', 'senha', 'password', 'required minlength="8" autocomplete="new-password"')}${campo('Repita a senha', 'senha2', 'password', 'required autocomplete="new-password"')}${msg('ncRedefinirMsg')}<div><button type="submit" class="${BTN}">Criar senha nova</button></div></form>`;
  if (slug === 'minha-area') corpo = '<div id="ncMinhaArea" class="space-y-4"><p class="text-on-surface-variant font-body-md text-body-md">Carregando...</p></div>';
  return `${corpo}<script>${scriptConta({ BTN, BTN2, CARD, INPUT })}</script>`;
}

export function avisoLogin(rota, { CARD, BTN, BTN2, esc }) {
  const a = (href, texto, classe) => `<a class="${classe}" href="${esc(href)}">${texto}</a>`;
  return `<div class="${CARD} items-start gap-3"><h2 class="text-on-secondary-fixed font-headline-md text-headline-md">Entre para ver os treinos</h2><p class="text-on-surface-variant font-body-md text-body-md max-w-2xl">Os treinos, o planejador e os vídeos dos treinos são para quem tem conta. Entre ou crie a sua conta, é rápido.</p><div class="flex flex-wrap gap-3">${a('/entrar?voltar=' + encodeURIComponent(rota), 'Entrar', BTN)}${a('/cadastrar?voltar=' + encodeURIComponent(rota), 'Criar conta', BTN2)}</div></div>`;
}
