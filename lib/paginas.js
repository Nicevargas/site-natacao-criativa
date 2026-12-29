// Páginas próprias do site (Treinos, Sobre, Produtos, Cardume...), sitemap e robots.
// Usam o mesmo desenho das outras páginas (copiam o modelo do Clube) e nunca inventam dado:
// o que não tem fonte aparece como "em breve", e os números vêm das configurações do painel.
import fs from 'node:fs';
import path from 'node:path';
import { publicadas, publica, TIPOS, FAIXAS, OBJETIVOS, MOMENTOS, LOCAIS, UFS } from './atividades.js';
import { publicadas as vagasPublicadas, publica as vagaPublica, vigente as vagaVigente, FUNCOES, CONTRATOS } from './vagas.js';
import { planejadorHtml, JS_VIDEO } from './planejador.js';
import { contaDaRequisicao, treinosExigemLogin } from './contas.js';
import { contaHtml as contaHtmlBase, avisoLogin as avisoLoginBase } from './contas-paginas.js';
import { mapaDeVideos } from './educativos-mapa.js';
import { carregarTreinos, diaDeHoje, resumo, SCRIPT_BIBLIOTECA } from './treinos.js';

export const AQUAGENDA_PADRAO = 'https://aquagenda.plataformaeducar.net/p/renato-simon#/site';
export const PLAY_PADRAO = 'https://play.google.com/store/apps/details?id=com.natacaocriativa.treinos';
export const APPLE_PADRAO = 'https://apps.apple.com/br/app/nata%C3%A7%C3%A3o-criativa-treinos/id6820528444';

const tirarAcentoBusca = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const externo = (u) => /^https:\/\//i.test(String(u || ''));
const BTN = 'inline-flex items-center justify-center gap-1.5 px-5 py-3 bg-primary hover:bg-primary-container text-on-primary rounded-lg font-label-lg text-label-lg transition-all shadow-sm';
const BTN2 = 'inline-flex items-center justify-center gap-1.5 px-5 py-3 bg-surface-container-low hover:bg-secondary-fixed text-primary rounded-lg font-label-lg text-label-lg transition-all border border-outline-variant/40';
const CARD = 'bg-surface-container-lowest rounded-xl p-5 shadow-[0_2px_10px_rgba(11,50,88,0.05)] flex flex-col gap-2';

function link(href, texto, classe = BTN, icone = '') {
  const fora = /^https?:\/\//i.test(href);
  const extra = fora ? ' target="_blank" rel="noopener noreferrer"' : '';
  return `<a class="${classe}" href="${esc(href)}"${extra}>${icone ? `<span class="material-symbols-outlined text-[18px]">${icone}</span>` : ''}<span>${esc(texto)}</span></a>`;
}
function secao(titulo, corpo, sub = '') {
  return `<section class="space-y-4"><div><h2 class="text-on-secondary-fixed font-headline-md text-headline-md">${esc(titulo)}</h2>${sub ? `<p class="text-on-surface-variant font-body-md text-body-md mt-1 max-w-2xl">${esc(sub)}</p>` : ''}</div>${corpo}</section>`;
}
function cartao(icone, titulo, texto, rodape = '') {
  return `<article class="${CARD}"><div class="flex items-center gap-3"><div class="w-10 h-10 rounded-full bg-secondary-fixed text-primary flex items-center justify-center flex-shrink-0"><span class="material-symbols-outlined">${icone}</span></div><h3 class="text-on-secondary-fixed font-headline-sm text-headline-sm">${esc(titulo)}</h3></div><p class="text-on-surface-variant font-body-sm text-body-sm">${esc(texto)}</p>${rodape ? `<div class="mt-auto pt-2">${rodape}</div>` : ''}</article>`;
}
const grade = (itens, cols = 'md:grid-cols-2 lg:grid-cols-3') => `<div class="grid grid-cols-1 ${cols} gap-4">${itens.join('')}</div>`;
const vazio = (texto) => `<div class="rounded-xl border border-dashed border-outline-variant p-6 text-on-surface-variant font-body-md text-body-md">${esc(texto)}</div>`;

const MARCOS_SOBRE = [
  { ano: '2017', data: '7 de outubro', icone: 'flag', titulo: 'A ideia nasce na prática', texto: 'Renato Simon apresenta sua experiência em um curso na Bio Ritmo. A primeira turma reúne 63 profissionais.' },
  { ano: '2017', data: 'Dois dias depois', icone: 'groups', titulo: 'Nasce o grupo de apoio', texto: 'Surge o grupo Criatividade e Inovação na Natação.' },
  { ano: '2018', data: 'Em 2018', icone: 'lightbulb', titulo: 'A comunidade constrói junto', texto: 'Professores são convidados a compartilhar ideias e formam um acervo colaborativo de exercícios, dinâmicas, brincadeiras e jogos.' },
  { ano: '2018', data: 'Em julho', icone: 'school', titulo: 'A experiência chega à pós-graduação', texto: 'A proposta entra na formação de professores da pós-graduação da FEFISO, fortalecendo a ponte entre teoria e prática.' },
  { ano: '2019', data: 'Em 2019', icone: 'smartphone', titulo: 'Surge o aplicativo Swim Track', texto: 'Criado com Alberto Klar, Jair Garcia Junior e Alessandro Pierucci. Estácio e FMU abrem portas para a formação.' },
  { ano: '2019', data: '4 de setembro', icone: 'verified', titulo: 'O grupo vira uma marca', texto: 'O grupo passa a se chamar oficialmente Natação Criativa. Em novembro ganha seu logo e é convidado a apresentar seus resultados ao Facebook.' },
  { ano: '2020', data: '18 semanas', icone: 'public', titulo: 'A experiência atravessa a piscina', texto: 'Capacitações chegam a diferentes regiões por WhatsApp e Telegram. Uma ação com a Aklar Team alcança mais de 2.000 alunos de 21 estados brasileiros e 20 países.' },
  { ano: '2020', data: 'Março e maio de 2020', icone: 'podcasts', titulo: 'Podcast e nova identidade', texto: 'Em março nasce o podcast no Spotify. Em maio, a identidade visual recebe o splash e o quebra-cabeça.' },
];
function linhaDoTempo(marcos) {
  let anoAnterior = '';
  const itens = marcos.map((m, i) => {
    const novoAno = m.ano !== anoAnterior;
    anoAnterior = m.ano;
    const direita = i % 2 === 1;
    const cartaoM = `<div class="${CARD} items-start border-l-4 border-l-primary hover:-translate-y-0.5 hover:shadow-lg transition-all"><span class="text-primary font-label-caps text-label-caps uppercase">${esc(m.data)}</span><h3 class="text-on-secondary-fixed font-headline-sm text-headline-sm">${esc(m.titulo)}</h3><p class="text-on-surface-variant font-body-md text-body-md">${esc(m.texto)}</p></div>`;
    const ano = novoAno ? `<div class="relative flex md:justify-center pt-4 pb-2"><span class="ml-12 md:ml-0 inline-block px-6 py-1.5 rounded-full bg-on-secondary-fixed text-secondary-fixed font-headline-md text-headline-md shadow-lg ring-4 ring-surface">${esc(m.ano)}</span></div>` : '';
    return `${ano}<div class="relative md:grid md:grid-cols-2 md:gap-12 pl-12 md:pl-0 py-2"><span class="absolute left-0 md:left-1/2 md:-translate-x-1/2 top-6 z-10 w-10 h-10 rounded-full bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center shadow-md ring-4 ring-white"><span class="material-symbols-outlined text-[20px]" aria-hidden="true">${m.icone}</span></span><div class="${direita ? 'md:col-start-2' : 'md:col-start-1 md:text-left'}">${cartaoM}</div></div>`;
  }).join('');
  return `<div class="relative max-w-4xl mx-auto rounded-3xl bg-gradient-to-b from-surface-container-low to-surface p-4 md:p-8"><div class="absolute left-9 md:left-1/2 md:-translate-x-px top-8 bottom-8 w-1 rounded-full bg-gradient-to-b from-primary via-secondary-fixed to-primary" aria-hidden="true"></div><div class="relative">${itens}</div></div>`;
}


const CSS_ACESSO = `<style id="ncAcesso">
html{scroll-behavior:smooth}
[id]{scroll-margin-top:5rem}
a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible,[tabindex]:focus-visible{outline:3px solid #FAC61C;outline-offset:3px;box-shadow:0 0 0 6px #0B3258;border-radius:8px}
.nc-pular{position:fixed;left:12px;top:-80px;z-index:100;background:#FAC61C;color:#0B3258;font-weight:800;padding:12px 18px;border-radius:10px;text-decoration:none;transition:top .15s}
.nc-pular:focus{top:12px}
html.nc-links main a:not([class*="rounded"]),html.nc-links main p a{text-decoration:underline;text-underline-offset:3px}
html.nc-quieto *,html.nc-quieto *::before,html.nc-quieto *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
#ncAcessoBtn{position:fixed;right:14px;bottom:14px;z-index:60;width:48px;height:48px;border-radius:999px;background:#0B3258;color:#fff;border:2px solid #FAC61C;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer}
#ncAcessoPainel{position:fixed;right:14px;bottom:70px;z-index:60;background:#fff;color:#0B3258;border-radius:16px;padding:14px;width:min(290px,calc(100vw - 28px));box-shadow:0 10px 30px rgba(0,0,0,.3);display:none;font:600 14px/1.3 Inter,system-ui,sans-serif}
#ncAcessoPainel.aberto{display:block}
#ncAcessoPainel button{font:700 14px Inter,system-ui,sans-serif;border:2px solid #0B3258;background:#fff;color:#0B3258;border-radius:10px;padding:10px 12px;cursor:pointer;min-height:44px}
#ncAcessoPainel button[aria-pressed="true"]{background:#0B3258;color:#fff}
#ncAcessoPainel .l{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
#ncAcessoPainel .l button{flex:1}
</style>`;
const JS_ACESSO = `<script id="ncAcessoJs">(function(){var d=document.documentElement,K='ncAcesso',e={};try{e=JSON.parse(localStorage.getItem(K)||'{}')}catch(x){}
function salvar(){try{localStorage.setItem(K,JSON.stringify(e))}catch(x){}}
function aplicar(){d.style.fontSize=(e.t||100)+'%';d.classList.toggle('nc-links',!!e.l);d.classList.toggle('nc-quieto',!!e.q);[].forEach.call(document.querySelectorAll('#ncAcessoPainel [data-k]'),function(b){var k=b.getAttribute('data-k');if(k==='l'||k==='q')b.setAttribute('aria-pressed',e[k]?'true':'false');});var v=document.getElementById('ncAcessoTam');if(v)v.textContent=(e.t||100)+'%';}
var b=document.createElement('button');b.id='ncAcessoBtn';b.type='button';b.setAttribute('aria-label','Opções de acessibilidade');b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','ncAcessoPainel');b.innerHTML='<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a2 2 0 110 4 2 2 0 010-4zm8 6.5v2l-5 1v2.2l2.6 6.6-1.9.7L12.8 15h-1.6l-2.9 6-1.9-.7L9 13.7v-2.2l-5-1v-2l8 1.1 8-1.1z"/></svg>';
var p=document.createElement('div');p.id='ncAcessoPainel';p.setAttribute('role','dialog');p.setAttribute('aria-label','Acessibilidade');
p.innerHTML='<div style="font-weight:800;font-size:15px">Acessibilidade</div><div style="margin-top:10px">Tamanho do texto: <span id="ncAcessoTam">100%</span></div><div class="l"><button type="button" data-k="menos" aria-label="Diminuir o texto">A−</button><button type="button" data-k="mais" aria-label="Aumentar o texto">A+</button><button type="button" data-k="zero">Padrão</button></div><div class="l"><button type="button" data-k="l" aria-pressed="false">Sublinhar links</button></div><div class="l"><button type="button" data-k="q" aria-pressed="false">Reduzir movimento</button></div>';
document.body.appendChild(p);document.body.appendChild(b);
b.addEventListener('click',function(){var a=p.classList.toggle('aberto');b.setAttribute('aria-expanded',a?'true':'false');});
document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&p.classList.contains('aberto')){p.classList.remove('aberto');b.setAttribute('aria-expanded','false');b.focus();}});
p.addEventListener('click',function(ev){var t=ev.target.closest('[data-k]');if(!t)return;var k=t.getAttribute('data-k');if(k==='mais')e.t=Math.min(150,(e.t||100)+10);else if(k==='menos')e.t=Math.max(90,(e.t||100)-10);else if(k==='zero'){e.t=100;}else e[k]=!e[k];salvar();aplicar();});
aplicar();})();</script>`;

function formCardume(origem) {
  return `<form id="ncCardume" class="${CARD} max-w-xl" novalidate>
<h3 class="text-on-secondary-fixed font-headline-sm text-headline-sm">Entre para o Cardume Criativo</h3>
<p class="text-on-surface-variant font-body-sm text-body-sm">Receba novos cursos, episódios, treinos, e-books e oportunidades.</p>
<label class="block"><span class="text-label-md font-label-md uppercase text-on-surface-variant block mb-1">E-mail</span><input name="email" type="email" autocomplete="email" required class="w-full px-4 py-3 bg-surface-container-low rounded-lg outline-none focus:ring-2 focus:ring-primary-container"/></label>
<label class="block"><span class="text-label-md font-label-md uppercase text-on-surface-variant block mb-1">Seu perfil</span><select name="perfil" class="w-full px-4 py-3 bg-surface-container-low rounded-lg outline-none focus:ring-2 focus:ring-primary-container"><option value="professor">Professor ou profissional</option><option value="gestor">Gestor de escola</option><option value="familia">Família</option><option value="aluno">Aluno ou nadador</option><option value="outro">Outro</option></select></label>
<label class="flex items-start gap-2 text-body-sm text-on-surface-variant"><input type="checkbox" name="ok" required class="mt-1"/><span>Aceito receber e-mails da Natação Criativa e a <a class="underline text-primary" href="/privacidade" target="_blank" rel="noopener">Política de Privacidade</a>.</span></label>
<p id="ncCardumeMsg" role="alert" class="text-body-sm text-error"></p>
<button class="${BTN}" type="submit">Quero entrar</button>
</form>
<script>(function(){var f=document.getElementById('ncCardume');if(!f)return;var m=document.getElementById('ncCardumeMsg');f.addEventListener('submit',function(e){e.preventDefault();m.className='text-body-sm text-error';m.textContent='';if(!f.elements.ok.checked){m.textContent='É preciso aceitar para continuar.';return;}var b=f.querySelector('button');b.disabled=true;fetch('/api/public/cardume',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:f.elements.email.value,profileType:f.elements.perfil.value,sourcePage:${JSON.stringify(origem)}})}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error);return j;});}).then(function(){f.innerHTML='<p class="font-semibold text-on-secondary-fixed">Pronto! Você já está no Cardume.</p>';}).catch(function(x){m.textContent=x.message||'Não foi possível enviar. Tente de novo.';b.disabled=false;});});})();</script>`;
}

// ---------- conteúdo de cada página ----------
function paginas(cfg) {
  const play = externo(cfg.treinosUrl) ? cfg.treinosUrl : PLAY_PADRAO;
  const apple = externo(cfg.appStoreUrl) ? cfg.appStoreUrl : APPLE_PADRAO;
  const agenda = externo(cfg.aquagendaUrl) ? cfg.aquagendaUrl : AQUAGENDA_PADRAO;
  const num = (n) => (Number(n) > 0 ? Number(n).toLocaleString('pt-BR') : '');
  const metricas = [
    [num(cfg.experienceYears), 'anos de experiência profissional'],
    [num(cfg.certificatesIssued) && `+${num(cfg.certificatesIssued)}`, 'certificados emitidos'],
    [num(cfg.studentsImpacted) && `+${num(cfg.studentsImpacted)}`, 'alunos impactados'],
    [num(cfg.ebooksPublished), 'e-books publicados'],
  ].filter((m) => m[0]);

  const recursos = (lista) => grade(lista.map(([i, t, d]) => cartao(i, t, d)));

  return {
    treinos: {
      titulo: 'Natação Criativa Treinos', icone: 'fitness_center', rotulo: 'Treinos',
      descricao: 'O app de treinos da Natação Criativa: plano personalizado, treino de piscina e águas abertas, evolução e comunidade.',
      chamada: 'Treinos de natação para o nadador e para o professor: planeje, execute, acompanhe a evolução e receba retorno.',
      corpo: [
        `<div class="flex flex-wrap gap-3">${link(play, 'Baixar no Google Play', BTN, 'download')}${link(apple, 'Baixar na App Store', BTN, 'download')}${link('/educativos', 'Vídeos de educativos', BTN2, 'smart_display')}</div>`,
        '<!--PLANEJADOR-->',
        '<!--DESTAQUE-EDUCATIVOS-->',
        secao('Para o nadador', recursos([
          ['event_note', 'Plano por semanas', 'Treinos organizados por objetivo, nível, piscina ou águas abertas, com calendário.'],
          ['timer', 'Treino passo a passo', 'Distância, tempo e etapas do treino (ativação, preparação, desenvolvimento), com séries, descanso, pausa e repetição.'],
          ['monitor_heart', 'Percepção de esforço', 'Registre como foi o treino, a complexidade e observações, e salve para consultar depois.'],
          ['trending_up', 'Sua evolução', 'Metros, treinos, tempo, pontos, níveis e série de semanas, com histórico semanal e mensal e comparação com o período anterior.'],
        ])),
        secao('Para o professor', recursos([
          ['edit_note', 'Crie e envie treinos', 'Monte o treino, envie a um aluno ou publique na sua comunidade.'],
          ['library_books', 'Biblioteca de treinos', 'Escolha treinos da biblioteca e acompanhe o retorno dos alunos.'],
          ['groups', 'Comunidade', 'Reúna seus alunos em um grupo, com ranking opcional para quem quiser participar.'],
        ])),
        '<!--BIBLIOTECA-->',
      ],
    },
    educativos: {
      titulo: 'Vídeos de educativos', icone: 'smart_display', rotulo: 'Educativos',
      descricao: 'Vídeos de educativos de crawl, costas, peito e borboleta para entender como fazer cada exercício dos treinos.',
      chamada: 'Veja como fazer os educativos de crawl, costas, peito e borboleta usados nos treinos.',
      corpo: ['<!--EDUCATIVOS-->'],
    },
    sobre: {
      titulo: 'Sobre a Natação Criativa', icone: 'waves', rotulo: 'Sobre',
      descricao: 'Conheça a Natação Criativa: formação, tecnologia e conteúdo para quem vive a natação além da piscina.',
      chamada: cfg.brandTagline ? `${cfg.brandTagline}. Formação, tecnologia e conteúdo para professores, gestores, famílias e nadadores.` : 'Formação, tecnologia e conteúdo para professores, gestores, famílias e nadadores.',
      corpo: [
        metricas.length ? `<div class="rounded-3xl bg-gradient-to-br from-primary to-on-secondary-fixed text-on-primary p-6 md:p-10 shadow-lg"><div class="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">${metricas.map((m) => `<div class="flex flex-col gap-1"><span class="font-headline-lg text-headline-lg text-secondary-fixed">${esc(m[0])}</span><span class="font-body-sm text-body-sm opacity-90">${esc(m[1])}</span></div>`).join('')}</div></div>` : '',
        `<section class="grid grid-cols-1 md:grid-cols-5 gap-8 items-center rounded-3xl bg-surface-container-low p-5 md:p-8"><div class="md:col-span-2 flex justify-center"><figure class="relative w-full max-w-xs"><div class="absolute -inset-3 rounded-[2rem] bg-secondary-fixed -rotate-3" aria-hidden="true"></div><img src="/marca/renato-simon.jpg" width="600" height="760" loading="lazy" alt="Renato Simon, fundador da Natação Criativa, sorrindo de braços cruzados com a camiseta da marca" class="relative w-full aspect-[4/5] object-cover object-top rounded-[1.75rem] shadow-xl"/></figure></div><div class="md:col-span-3 space-y-3"><p class="text-primary font-label-caps text-label-caps uppercase">Quem começou tudo</p><h2 class="text-on-secondary-fixed font-headline-lg text-headline-lg">Renato Simon</h2><p class="text-on-surface-variant font-body-lg text-body-lg">Professor de natação e fundador da Natação Criativa.</p><p class="text-on-surface-variant font-body-md text-body-md">Em 7 de outubro de 2017, Renato levou para outros profissionais uma experiência construída ao longo de anos dentro da piscina. Dali nasceu uma comunidade que forma professores e cria conteúdo e tecnologia para a natação.</p></div></section>`,
        `<section class="space-y-3 max-w-3xl"><p class="text-primary font-label-caps text-label-caps uppercase">A natação além da piscina</p><h2 class="text-on-secondary-fixed font-headline-lg text-headline-lg">A história da Natação Criativa</h2><p class="text-on-surface-variant font-body-lg text-body-lg">Uma experiência na piscina que se transformou em formação, conteúdo, tecnologia e comunidade.</p><p class="text-on-surface-variant font-body-md text-body-md">A Natação Criativa nasceu da prática, da observação e da vontade de fazer diferente. Em 7 de outubro de 2017, o professor Renato Simon levou para outros profissionais uma experiência construída ao longo de anos dentro da piscina: usar jogos, brincadeiras, histórias e faz de conta para aumentar o envolvimento, a motivação e a permanência dos alunos.</p><p class="text-on-surface-variant font-body-md text-body-md">O que começou com um curso e uma comunidade de apoio cresceu para formar professores, compartilhar conhecimento, desenvolver ferramentas e criar novas possibilidades para quem vive a natação. Hoje, a Natação Criativa reúne formação, conteúdo, tecnologia, serviços e comunidade, sempre com o mesmo princípio: tornar a natação mais significativa, prática e humana.</p></section>`,
        secao('Nossa linha do tempo', linhaDoTempo(MARCOS_SOBRE), 'De uma experiência na piscina a uma comunidade que atravessa o Brasil.'),
        secao('Da experiência à construção de um ecossistema', grade([
          cartao('school', 'Formar', 'Pós-graduação, cursos, palestras, workshops, extensões, grupo de estudos e mentorias.'),
          cartao('podcasts', 'Compartilhar', 'Podcast, e-books, blog, redes sociais, treinos, comunidade e materiais para professores.'),
          cartao('insights', 'Desenvolver', 'Swim Track, Natação Criativa Treinos, Aquagenda e soluções para acompanhar evolução e gestão.'),
          cartao('handshake', 'Conectar', 'Aulas particulares, consultorias, parceiros, loja pedagógica e oportunidades de colaboração.'),
        ], 'md:grid-cols-2 lg:grid-cols-4'), 'A piscina é a origem, mas o aprendizado vai além da água.'),
        `<p class="text-on-surface font-body-lg text-body-lg max-w-3xl">O que começou como uma forma mais criativa de ensinar natação tornou-se uma rede de conhecimento, ferramentas e pessoas que acreditam que a natação pode ir além da piscina.</p>`,
        secao('Continue conhecendo', grade([
          cartao('school', 'Formações', 'Cursos, palestras e workshops para quem trabalha com natação.', link('/formacoes', 'Ver formações', BTN2)),
          cartao('fitness_center', 'Treinos', 'O app de treinos para nadadores e professores.', link('/treinos', 'Conhecer o app', BTN2)),
          cartao('podcasts', 'Podcast e conteúdos', 'Episódios, vídeos, artigos, e-books e planilhas.', link('/conteudos', 'Ver conteúdos', BTN2)),
          cartao('diversity_3', 'Entre para o Cardume', 'Receba novidades da comunidade.', link('/cardume', 'Entrar no Cardume', BTN2)),
          cartao('lightbulb', 'Soluções', 'Tecnologia e serviços para sua operação.', link('/solucoes', 'Conhecer as soluções', BTN2)),
          cartao('support_agent', 'Fale com a gente', 'Dúvidas, parcerias e suporte.', link('/atendimento', 'Ir para o atendimento', BTN2)),
        ], 'md:grid-cols-2 lg:grid-cols-4')),
      ],
    },
    produtos: {
      titulo: 'Produtos e soluções', icone: 'apps', rotulo: 'Produtos',
      descricao: 'Tudo o que a Natação Criativa oferece: formações, app de treinos, Aquagenda, conteúdos, clube de vantagens, loja e certificados.',
      chamada: 'O ecossistema da Natação Criativa em um só lugar. Escolha o que combina com você.',
      corpo: [
        secao('Aprender', grade([
          cartao('school', 'Formações', 'Pós-graduações, especializações, cursos, palestras, workshops e o Grupo de Estudos Quinzenal.', link('/formacoes', 'Ver formações', BTN2)),
          cartao('menu_book', 'E-books, materiais e podcast', 'O acervo de conteúdos, entrevistas e materiais para baixar.', link('/conteudos', 'Ver conteúdos', BTN2)),
          cartao('workspace_premium', 'Certificados digitais', 'Emissão, consulta e validação de certificados.', link('/certificados', 'Validar certificado', BTN2)),
        ])),
        secao('Tecnologia', grade([
          cartao('fitness_center', 'Natação Criativa Treinos', 'App para nadadores e professores.', link('/treinos', 'Conhecer o app', BTN2)),
          cartao('event_available', 'Aquagenda', 'Agenda, atendimento e relacionamento para a sua operação de aulas.', link(agenda, 'Abrir o Aquagenda', BTN2, 'open_in_new')),
          cartao('analytics', 'Swim Track', 'Tecnologia e dados para a natação, de um parceiro da Natação Criativa.', link('https://www.swimtrack.com.br', 'Ir para o Swim Track', BTN2, 'open_in_new')),
          cartao('hub', 'Plataforma EducAR', 'Plataforma de conteúdo e gestão para professores e gestores.', link('https://plataformaeducar.net', 'Conhecer a plataforma', BTN2, 'open_in_new')),
        ], 'md:grid-cols-2 lg:grid-cols-4')),
        secao('Benefícios e comunidade', grade([
          cartao('loyalty', 'Clube de Vantagens', 'Cupons e descontos, com plano grátis e plano pago.', link('/clube', 'Ver o clube', BTN2)),
          cartao('storefront', 'Loja virtual', 'Produtos da Natação Criativa.', link('/loja', 'Ir para a loja', BTN2)),
          cartao('diversity_3', 'Cardume Criativo', 'A comunidade que recebe novidades em primeira mão.', link('/cardume', 'Entrar no Cardume', BTN2)),
          cartao('support_agent', 'Mentorias e consultorias', 'Atendimento para professores e gestores.', link('/atendimento', 'Falar com a equipe', BTN2)),
        ], 'md:grid-cols-2 lg:grid-cols-4')),
        secao('Em desenvolvimento', grade([
          cartao('public', 'Innovative Swimming', 'Marca de internacionalização. Em breve.'),
          cartao('self_improvement', 'Inspiratto em Movimento', 'Projeto especial. Em breve.'),
          cartao('sailing', 'Mentoria Anfíbia', 'Programa de negócios aquáticos, em desenvolvimento.'),
        ])),
      ],
    },
    cardume: {
      titulo: 'Cardume Criativo', icone: 'diversity_3', rotulo: 'Cardume',
      descricao: 'Entre para o Cardume Criativo e receba novos cursos, episódios, treinos, e-books e oportunidades da Natação Criativa.',
      chamada: cfg.cardumeSubtitle || 'Receba novos cursos, episódios, treinos, e-books e oportunidades da Natação Criativa.',
      corpo: [formCardume('/cardume')],
    },
    'alunos-criativos': {
      titulo: 'Alunos Criativos', icone: 'emoji_events', rotulo: 'Alunos Criativos',
      descricao: 'Biblioteca colaborativa de exercícios, jogos, brincadeiras, dinâmicas e aulas temáticas de natação, enviados por alunos e professores.',
      chamada: 'A biblioteca de ideias para a sua próxima aula: jogos, brincadeiras, dinâmicas e aulas temáticas, enviadas por quem vive a natação. Tudo passa por aprovação da equipe.',
      corpo: ['<!--ATIVIDADES-->'],
    },
    blog: {
      titulo: 'Blog', icone: 'article', rotulo: 'Blog',
      descricao: 'Artigos, áudios e vídeos da Natação Criativa.',
      chamada: 'Artigos e conteúdos editoriais da Natação Criativa.',
      corpo: [
        secao('Em construção', vazio('Ainda não há artigos publicados aqui. Enquanto isso, veja os conteúdos disponíveis na biblioteca.')),
        `<div>${link('/conteudos', 'Ver a biblioteca de conteúdos', BTN, 'menu_book')}</div>`,
      ],
    },
    oportunidades: {
      titulo: 'Oportunidades', icone: 'work', rotulo: 'Oportunidades',
      descricao: 'Banco de vagas e Ache seu Personal, da Natação Criativa.',
      chamada: 'Vagas para professores e profissionais da natação. Anuncie uma vaga ou deixe o seu currículo no banco.',
      corpo: ['<!--VAGAS-->'],
    },
    entrar: { titulo: 'Entrar', icone: 'login', rotulo: 'Entrar', descricao: 'Entre na sua conta da Natação Criativa.', chamada: 'Entre com o seu e-mail e a sua senha.', corpo: ['<!--CONTA-->'] },
    cadastrar: { titulo: 'Criar conta', icone: 'person_add', rotulo: 'Criar conta', descricao: 'Crie a sua conta na Natação Criativa.', chamada: 'Crie a sua conta para montar planos, ver treinos e acompanhar a sua evolução.', corpo: ['<!--CONTA-->'] },
    'esqueci-senha': { titulo: 'Esqueci a senha', icone: 'lock_reset', rotulo: 'Esqueci a senha', descricao: 'Crie uma senha nova.', chamada: 'Enviamos um código de 6 números para o seu e-mail.', corpo: ['<!--CONTA-->'] },
    'minha-area': { titulo: 'Minha área', icone: 'account_circle', rotulo: 'Minha área', descricao: 'Sua conta na Natação Criativa.', chamada: 'Seus dados, seus treinos e a sua conta.', corpo: ['<!--CONTA-->'] },
  };
}

function lerSite(db) { return (db && db.settings) || {}; }

export function registrarPaginas(app, { rootDir, readDb, arquivosTreinos }) {
  let modelo = null;
  const carregar = () => {
    if (modelo) return modelo;
    modelo = fs.readFileSync(path.join(rootDir, 'clube_nata_o_criativa', 'code.html'), 'utf8');
    return modelo;
  };
  const base = (req) => `https://${req.headers['x-forwarded-host'] || req.headers.host}`;

  function montar(req, rota, p, status = 200) {
    let html = carregar();
    const url = base(req) + rota;
    const titulo = `${p.titulo} · Natação Criativa`;
    html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(titulo)}</title>`)
      .replace(/<meta name="description" content="[^"]*"\/?>/, `<meta name="description" content="${esc(p.descricao)}"/><link rel="canonical" href="${esc(url)}"/><meta property="og:title" content="${esc(titulo)}"/><meta property="og:description" content="${esc(p.descricao)}"/><meta property="og:url" content="${esc(url)}"/><meta property="og:type" content="website"/>`)
      .replace(/<script src="\/dados\/clube\.js"[^>]*><\/script>/, '');
    // Menu: tira o destaque do Clube (vem do modelo) e põe os itens novos, com o da página atual marcado
    const INATIVO = 'flex items-center gap-3 px-space-md py-2.5 rounded-lg text-on-primary/70 hover:text-on-primary hover:bg-on-secondary-fixed-variant transition-all font-label-lg text-label-lg';
    const ATIVO = 'flex items-center gap-3 px-space-md py-2.5 rounded-lg bg-primary-container text-on-primary font-bold shadow-sm transition-all font-label-lg text-label-lg';
    const item = (chave, href, icone, nome) => `<a ${rota === href ? 'aria-current="page" ' : ''}class="${rota === href ? ATIVO : INATIVO}" data-path="${chave}" href="${href}" title="${nome}"><span class="material-symbols-outlined text-[20px]">${icone}</span><span class="sidebar-label truncate">${nome}</span></a>`;
    html = html.replace(/<a class="[^"]*" data-path="(?:treinos|produtos|sobre|oportunidades|minha-area)" href="[^"]*"[^>]*>[\s\S]*?<\/a>/g, '') // o modelo já pode trazer estes itens: tira para não repetir
      .replace(/<a class="[^"]*" data-path="clube" href="\/clube">[\s\S]*?<\/a>/, '')
      .replace(/(<a class="[^"]*" data-path="loja" href="\/loja">[\s\S]*?<\/a>)/, `$1${item('treinos', '/treinos', 'fitness_center', 'Treinos')}${item('produtos', '/produtos', 'apps', 'Produtos')}${item('sobre', '/sobre', 'waves', 'Sobre')}${item('oportunidades', '/oportunidades', 'work', 'Vagas')}${item('minha-area', '/minha-area', 'account_circle', 'Minha área')}`);
    const ini = html.indexOf('<section class="relative pt-6 pb-4">');
    const fim = html.search(/<\/div>\s*<!-- Rodapé Institucional/);
    if (ini < 0 || fim < 0) throw new Error('Modelo de página mudou.');
    const miolo = `<section class="relative pt-6 pb-4"><nav aria-label="Navegação estrutural" class="flex items-center gap-2 mb-4 text-on-surface-variant font-body-sm text-body-sm"><a class="hover:text-primary transition-colors flex items-center gap-1" href="/"><span class="material-symbols-outlined text-[16px]">home</span> Início</a><span class="material-symbols-outlined text-[14px] text-outline-variant">chevron_right</span><span class="text-primary font-semibold truncate">${esc(p.rotulo)}</span></nav>
<div class="max-w-4xl space-y-3"><div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-label-caps font-label-caps uppercase tracking-wider"><span class="material-symbols-outlined text-[16px]">${esc(p.icone)}</span>${esc(p.rotulo)}</div><h1 class="font-display-hero-mobile text-display-hero-mobile md:font-display-hero md:text-display-hero text-on-secondary-fixed">${esc(p.titulo)}</h1><p class="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">${esc(p.chamada)}</p></div></section>
<div class="relative space-y-10 pb-10">${p.corpo.join('\n')}</div>
`;
    html = html.slice(0, ini) + miolo + html.slice(fim);
    // Acessibilidade: link para pular ao conteúdo, ícones decorativos escondidos do leitor de tela, página atual marcada, ajustes de texto
    html = html.replace('</head>', CSS_ACESSO + '</head>')
      .replace(/(<body[^>]*>)/, '$1<a class="nc-pular" href="#conteudo">Pular para o conteúdo</a>')
      .replace(/<main /, '<main id="conteudo" tabindex="-1" ')
      .replace(/<span class="material-symbols-outlined/g, '<span aria-hidden="true" class="material-symbols-outlined')
      .replace('</body>', JS_ACESSO + JS_VIDEO + '</body>');
    return { status, html };
  }

  const destaqueEducativos = () => {
    const { videos } = JSON.parse(fs.readFileSync(arquivosTreinos.videos, 'utf8'));
    const nados = [['Crawl', 'Rolamento, pegada e respiração'], ['Costas', 'Pernada, alinhamento e braçada'], ['Peito', 'Coordenação e pernada'], ['Borboleta', 'Ritmo e coordenação']];
    const cartoes = nados.map(([n, texto]) => {
      const lista = videos.filter((v) => v.nado === n);
      const v = lista[0];
      return `<a href="/educativos?nado=${encodeURIComponent(n)}" class="group bg-surface-container-lowest rounded-xl overflow-hidden shadow-[0_2px_10px_rgba(11,50,88,0.08)] flex flex-col hover:shadow-md transition-all"><span class="relative block aspect-video bg-on-secondary-fixed"><img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy" class="w-full h-full object-cover"/><span class="absolute inset-0 flex items-center justify-center"><span class="material-symbols-outlined text-[52px] text-white drop-shadow">play_circle</span></span></span><span class="p-4 flex flex-col gap-1"><span class="text-on-secondary-fixed font-headline-sm text-headline-sm">${esc(n)}</span><span class="text-on-surface-variant font-body-sm text-body-sm">${esc(texto)}</span><span class="text-primary font-label-lg text-label-lg">${lista.length} vídeos →</span></span></a>`;
    }).join('');
    return `<section class="rounded-2xl bg-secondary-fixed p-6 md:p-8 space-y-5"><div class="flex flex-wrap items-end justify-between gap-4"><div class="max-w-2xl"><p class="text-primary font-label-caps text-label-caps uppercase">Aprenda vendo</p><h2 class="text-on-secondary-fixed font-headline-lg text-headline-lg">Vídeos de educativos</h2><p class="text-on-surface-variant font-body-md text-body-md mt-1">${videos.length} vídeos mostram como fazer os exercícios dos treinos, nado por nado. Assista antes de nadar.</p></div>${link('/educativos', 'Ver todos os vídeos', BTN, 'smart_display')}</div><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${cartoes}</div></section>`;
  };

  const INPUT = 'w-full bg-surface-container-lowest border border-outline-variant/50 rounded-lg px-3 py-2.5 text-on-surface font-body-md text-body-md';
  const opt = (lista) => lista.map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join('');
  const filtro = (id, rotulo, lista) => `<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm">${rotulo}<select id="${id}" class="${INPUT}"><option value="">Todos</option>${opt(lista)}</select></label>`;
  const atividadesHtml = () => {
    const lista = publicadas(readDb());
    const cards = lista.map((a) => `<a href="/alunos-criativos/${esc(a.slug)}" class="ncAtiCard ${CARD} hover:shadow-md transition-all" data-tipo="${esc(a.tipo)}" data-faixas="${esc(a.faixas.join('|'))}" data-objetivos="${esc(a.objetivos.join('|'))}" data-momento="${esc(a.momento)}" data-local="${esc(a.local)}" data-busca="${esc(tirarAcentoBusca([a.titulo, a.descricao, a.objetivoPedagogico, a.materiais, a.autorNome, a.autorCidade, a.autorUF, a.tema].join(' ')))}"><div class="flex items-center justify-between gap-2"><span class="text-primary font-label-caps text-label-caps uppercase">${esc(a.tipo)}</span>${a.destaque ? '<span class="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-label-caps font-label-caps uppercase">Destaque</span>' : ''}</div><h3 class="text-on-secondary-fixed font-headline-sm text-headline-sm">${esc(a.titulo)}</h3><p class="text-on-surface-variant font-body-sm text-body-sm">${esc([a.faixas.join(', '), a.momento, a.materiais ? a.materiais : 'sem material informado'].filter(Boolean).join(' · '))}</p><p class="text-on-surface-variant font-body-sm text-body-sm">${esc(a.assinatura)}</p><span class="text-primary font-label-lg text-label-lg mt-1">Ver atividade →</span></a>`).join('');
    const biblioteca = lista.length
      ? `<div class="space-y-5"><div class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3"><label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm lg:col-span-2">Pesquisar uma ideia<input id="ncAtiQ" type="search" placeholder="Ex.: jogo para trabalhar respiração" class="${INPUT}"/></label>${filtro('ncAtiFaixa', 'Faixa etária', FAIXAS)}${filtro('ncAtiObj', 'Objetivo', OBJETIVOS)}${filtro('ncAtiTipo', 'Tipo', TIPOS)}${filtro('ncAtiMomento', 'Momento da aula', MOMENTOS)}</div><p id="ncAtiConta" class="text-on-surface-variant font-body-sm text-body-sm" aria-live="polite"></p><div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">${cards}</div></div>`
      : vazio('Ainda não há atividades publicadas. As primeiras ideias aparecem aqui assim que a equipe aprovar. Você pode ser o primeiro a enviar a sua.');
    const campo = (nome, rotulo, extra = '') => `<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm">${rotulo}<input name="${nome}" class="${INPUT}" ${extra}/></label>`;
    const area = (nome, rotulo, extra = '') => `<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm md:col-span-2">${rotulo}<textarea name="${nome}" rows="4" class="${INPUT}" ${extra}></textarea></label>`;
    const sel = (nome, rotulo, lista, extra = '') => `<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm">${rotulo}<select name="${nome}" class="${INPUT}" ${extra}><option value="">Escolha</option>${opt(lista)}</select></label>`;
    const form = `<form id="ncAtiForm" class="${CARD} gap-4" novalidate><div class="grid grid-cols-1 md:grid-cols-2 gap-4">${campo('titulo', 'Nome da atividade *', 'required maxlength="120"')}${sel('tipo', 'Tipo de atividade *', TIPOS, 'required')}${area('descricao', 'Descrição *', 'required maxlength="1500"')}${area('objetivoPedagogico', 'Objetivo pedagógico', 'maxlength="800"')}${area('passoAPasso', 'Passo a passo *', 'required maxlength="3000"')}${area('adaptacao', 'Adaptações (para quem tem mais dificuldade ou quer um desafio)', 'maxlength="1200"')}${area('resultado', 'Resultado esperado', 'maxlength="800"')}<fieldset class="md:col-span-2"><legend class="text-on-surface-variant font-body-sm text-body-sm mb-1">Faixa etária * (marque uma ou mais)</legend><div class="flex flex-wrap gap-3">${FAIXAS.map((x) => `<label class="inline-flex items-center gap-1.5 font-body-sm text-body-sm"><input type="checkbox" name="faixas" value="${esc(x)}"/>${esc(x)}</label>`).join('')}</div></fieldset><fieldset class="md:col-span-2"><legend class="text-on-surface-variant font-body-sm text-body-sm mb-1">Objetivos</legend><div class="flex flex-wrap gap-3">${OBJETIVOS.map((x) => `<label class="inline-flex items-center gap-1.5 font-body-sm text-body-sm"><input type="checkbox" name="objetivos" value="${esc(x)}"/>${esc(x)}</label>`).join('')}</div></fieldset>${sel('momento', 'Momento da aula *', MOMENTOS, 'required')}${sel('local', 'Local', LOCAIS)}${campo('materiais', 'Materiais (escreva "sem material" se não usar)', 'maxlength="600"')}${campo('quantidadeAlunos', 'Quantidade de alunos', 'maxlength="60"')}${campo('duracao', 'Duração estimada', 'maxlength="60" placeholder="Ex.: 10 minutos"')}${area('seguranca', 'Cuidados de segurança, supervisão e contraindicações *', 'required maxlength="1200"')}${campo('linkApoio', 'Link de foto ou vídeo (opcional, https)', 'type="url" maxlength="500" placeholder="https://"')}${campo('autorNome', 'Seu nome público *', 'required maxlength="80"')}${campo('autorVinculo', 'Profissão ou vínculo', 'maxlength="80" placeholder="Ex.: professora de natação"')}${campo('autorCidade', 'Cidade *', 'required maxlength="80"')}<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm">Estado *<select name="autorUF" required class="${INPUT}"><option value="">Escolha</option>${opt(UFS)}</select></label>${campo('autorEmail', 'Seu e-mail * (não aparece no site)', 'type="email" required maxlength="200"')}</div><input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;height:0;width:0;opacity:0"/><label class="inline-flex items-start gap-2 font-body-sm text-body-sm text-on-surface-variant"><input type="checkbox" name="ok" class="mt-1"/><span>Autorizo o uso desta atividade no site, assinada com meu nome, cidade e estado. Se eu enviar link de foto ou vídeo, confirmo que tenho autorização de uso de imagem e, quando houver menor de idade, do responsável. Li a <a class="text-primary underline" href="/privacidade">Política de Privacidade</a>.</span></label><p id="ncAtiMsg" class="text-body-sm font-body-sm" aria-live="polite"></p><div><button type="submit" class="${BTN}">Enviar para análise</button></div></form>`;
    const js = `(function(){var cards=[].slice.call(document.querySelectorAll('.ncAtiCard'));var q=document.getElementById('ncAtiQ');
function sem(s){return String(s).normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();}
function f(){if(!q)return;var s=sem(q.value.trim()),fa=ncAtiFaixa.value,ob=ncAtiObj.value,ti=ncAtiTipo.value,mo=ncAtiMomento.value,n=0;cards.forEach(function(c){var ok=(!fa||c.getAttribute('data-faixas').split('|').indexOf(fa)>=0)&&(!ob||c.getAttribute('data-objetivos').split('|').indexOf(ob)>=0)&&(!ti||c.getAttribute('data-tipo')===ti)&&(!mo||c.getAttribute('data-momento')===mo)&&(!s||c.getAttribute('data-busca').indexOf(s)>=0);c.style.display=ok?'':'none';if(ok)n++;});document.getElementById('ncAtiConta').textContent=n+' de '+cards.length+' atividades';}
if(q){[q,ncAtiFaixa,ncAtiObj,ncAtiTipo,ncAtiMomento].forEach(function(c){c.addEventListener('input',f);});f();}
var form=document.getElementById('ncAtiForm'),msg=document.getElementById('ncAtiMsg');var logada=false;
fetch('/api/conta/eu').then(function(r){return r.ok?r.json():null;}).then(function(j){var n=document.createElement('p');n.className='font-body-sm text-body-sm text-on-surface-variant';if(j&&j.conta){logada=true;var em=form.elements.autorEmail;em.required=false;em.value=j.conta.email;em.closest('label').style.display='none';if(!form.elements.autorNome.value)form.elements.autorNome.value=j.conta.nome;n.textContent='Você está logado como '+j.conta.nome+'. Pode acompanhar este envio em Minha área.';}else{n.textContent='Dica: entre na sua conta para acompanhar o envio e ajustar depois, se a equipe pedir.';var l=document.createElement('a');l.href='/entrar?voltar='+encodeURIComponent('/alunos-criativos#enviar');l.className='text-primary underline ml-1';l.textContent='Entrar';n.appendChild(l);}form.insertBefore(n,form.firstChild);}).catch(function(){});
form.addEventListener('submit',function(e){e.preventDefault();msg.className='font-body-sm text-body-sm text-error';msg.textContent='';var d=new FormData(form),o={};['titulo','tipo','descricao','objetivoPedagogico','passoAPasso','adaptacao','resultado','momento','local','materiais','quantidadeAlunos','duracao','seguranca','linkApoio','autorNome','autorVinculo','autorCidade','autorUF','autorEmail','website'].forEach(function(k){o[k]=d.get(k)||'';});o.faixas=d.getAll('faixas');o.objetivos=d.getAll('objetivos');o.consentimento=!!form.elements.ok.checked;
if(!o.consentimento){msg.textContent='É preciso aceitar a autorização para continuar.';return;}
var b=form.querySelector('button[type=submit]');b.disabled=true;fetch('/api/public/atividades/enviar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error);return j;});}).then(function(){form.innerHTML='<p class="font-semibold text-on-secondary-fixed">Recebemos a sua ideia! Ela vai para análise da equipe e só aparece no site depois de aprovada.</p>'+(logada?'<p class="mt-2"><a class="text-primary underline" href="/minha-area">Acompanhar em Minha área</a></p>':'');}).catch(function(x){msg.textContent=x.message||'Não foi possível enviar. Tente de novo.';b.disabled=false;});});})();`;
    return [
      `<div class="flex flex-wrap gap-3"><a class="${BTN}" href="#biblioteca"><span class="material-symbols-outlined text-[18px]">search</span><span>Explorar a biblioteca</span></a><a class="${BTN2}" href="#enviar"><span class="material-symbols-outlined text-[18px]">add_circle</span><span>Enviar minha ideia</span></a></div>`,
      `<div id="biblioteca">${secao('Biblioteca de atividades', biblioteca, 'Atividades aprovadas pela equipe, sempre com o nome e o local de quem enviou.')}</div>`,
      `<div id="enviar">${secao('Enviar minha ideia', form, 'Conte uma atividade que outro professor consiga aplicar. Ela só aparece no site depois de aprovada.')}</div><script>${js}</script>`,
    ].join('\n');
  };
  const detalheAtividade = (req, res) => {
    const a = (readDb().activities || []).find((x) => x.slug === req.params.slug && x.status === 'publicado');
    if (!a) {
      const p = { titulo: 'Atividade não encontrada', icone: 'emoji_events', rotulo: 'Alunos Criativos', descricao: 'Esta atividade não está publicada.', chamada: 'Esta atividade não está publicada ou o endereço mudou.', corpo: [`<div>${link('/alunos-criativos', 'Ver a biblioteca', BTN, 'emoji_events')}</div>`] };
      const r = montar(req, req.path, p, 404);
      return res.status(r.status).type('html').send(r.html);
    }
    const x = publica(a);
    const bloco = (titulo, texto) => (texto ? secao(titulo, `<div class="${CARD}"><p class="text-on-surface font-body-md text-body-md whitespace-pre-line">${esc(texto)}</p></div>`) : '');
    const info = [['Tipo', x.tipo], ['Faixa etária', x.faixas.join(', ')], ['Momento da aula', x.momento], ['Local', x.local], ['Duração', x.duracao], ['Quantidade de alunos', x.quantidadeAlunos]].filter((m) => m[1]);
    const p = {
      titulo: x.titulo, icone: 'emoji_events', rotulo: 'Alunos Criativos',
      descricao: (x.descricao || x.titulo).slice(0, 160),
      chamada: `${x.tipo} · ${x.assinatura} · publicado em ${new Date(x.publicadoEm || x.criadoEm).toLocaleDateString('pt-BR')}`,
      corpo: [
        `<div class="grid grid-cols-2 lg:grid-cols-3 gap-4">${info.map((m) => `<div class="${CARD} items-start"><span class="text-on-surface-variant font-body-sm text-body-sm">${esc(m[0])}</span><span class="text-on-secondary-fixed font-headline-sm text-headline-sm">${esc(m[1])}</span></div>`).join('')}</div>`,
        bloco('Sobre a atividade', x.descricao), bloco('Objetivo pedagógico', x.objetivoPedagogico), x.objetivos.length ? bloco('Objetivos trabalhados', x.objetivos.join(', ')) : '',
        bloco('Como fazer', x.passoAPasso), bloco('Materiais', x.materiais), bloco('Adaptações', x.adaptacao), bloco('Resultado esperado', x.resultado), bloco('Segurança', x.seguranca),
        x.linkApoio ? `<div>${link(x.linkApoio, 'Ver foto ou vídeo de apoio', BTN2, 'play_circle')}</div>` : '',
        `<p class="text-on-surface-variant font-body-sm text-body-sm max-w-3xl">Atividade enviada por ${esc(x.assinatura)}${x.autorVinculo ? ` (${esc(x.autorVinculo)})` : ''}. Adapte ao seu grupo e mantenha sempre a supervisão. Algo inadequado? <a class="text-primary underline" href="/atendimento">Fale com a equipe</a>.</p>`,
        `<div class="flex flex-wrap gap-3">${link('/alunos-criativos', 'Voltar à biblioteca', BTN2, 'arrow_back')}${link('/alunos-criativos#enviar', 'Enviar a minha ideia', BTN, 'add_circle')}</div>`,
      ],
    };
    const r = montar(req, req.path, p);
    res.status(r.status).type('html').send(r.html);
  };
  app.get('/alunos-criativos/:slug', detalheAtividade);

  // ---------- Banco de Vagas ----------
  const vagasHtml = () => {
    const lista = vagasPublicadas(readDb());
    const ufsUsadas = [...new Set(lista.map((v) => v.uf))].sort();
    const cards = lista.map((v) => `<a href="/oportunidades/${esc(v.slug)}" class="ncVagCard ${CARD} hover:shadow-md transition-all" data-funcao="${esc(v.funcao)}" data-uf="${esc(v.uf)}" data-contrato="${esc(v.contrato)}" data-busca="${esc(tirarAcentoBusca([v.titulo, v.empresa, v.cidade, v.uf, v.funcao, v.descricao].join(' ')))}"><div class="flex items-center justify-between gap-2"><span class="text-primary font-label-caps text-label-caps uppercase">${esc(v.funcao)}</span>${v.priorizaNC ? '<span class="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-label-caps font-label-caps uppercase">Prioridade NC</span>' : ''}</div><h3 class="text-on-secondary-fixed font-headline-sm text-headline-sm">${esc(v.titulo)}</h3><p class="text-on-surface-variant font-body-sm text-body-sm">${esc(v.empresa)} · ${esc(v.cidade)}/${esc(v.uf)}</p><p class="text-on-surface-variant font-body-sm text-body-sm">${esc(v.contrato)}${v.validadeAte ? ` · até ${esc(new Date(v.validadeAte + 'T12:00:00').toLocaleDateString('pt-BR'))}` : ''}</p><span class="text-primary font-label-lg text-label-lg mt-1">Ver vaga →</span></a>`).join('');
    const biblioteca = lista.length
      ? `<div class="space-y-5"><div class="grid grid-cols-1 md:grid-cols-4 gap-3"><label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm">Pesquisar<input id="ncVagQ" type="search" placeholder="Ex.: professor em Campinas" class="${INPUT}"/></label>${filtro('ncVagFuncao', 'Função', FUNCOES)}${filtro('ncVagUf', 'Estado', ufsUsadas)}${filtro('ncVagContrato', 'Contrato', CONTRATOS)}</div><p id="ncVagConta" class="text-on-surface-variant font-body-sm text-body-sm" aria-live="polite"></p><div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">${cards}</div></div>`
      : vazio('Ainda não há vagas publicadas. Quando a equipe aprovar as primeiras, elas aparecem aqui. Você pode anunciar uma vaga ou deixar o seu currículo no banco.');
    const campo = (nome, rotulo, extra = '', cls = '') => `<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm ${cls}">${rotulo}<input name="${nome}" class="${INPUT}" ${extra}/></label>`;
    const area = (nome, rotulo, extra = '') => `<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm md:col-span-2">${rotulo}<textarea name="${nome}" rows="3" class="${INPUT}" ${extra}></textarea></label>`;
    const sel = (nome, rotulo, itens, extra = '') => `<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm">${rotulo}<select name="${nome}" class="${INPUT}" ${extra}><option value="">Escolha</option>${opt(itens)}</select></label>`;
    const honey = '<input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;height:0;width:0;opacity:0"/>';
    const formVaga = `<form id="ncVagForm" class="${CARD} gap-4" novalidate><div class="grid grid-cols-1 md:grid-cols-2 gap-4">${campo('titulo', 'Título da vaga *', 'required maxlength="120"')}${sel('funcao', 'Função *', FUNCOES, 'required')}${sel('contrato', 'Tipo de contrato *', CONTRATOS, 'required')}${campo('empresa', 'Empresa, escola ou quem anuncia *', 'required maxlength="120"')}${campo('cidade', 'Cidade *', 'required maxlength="80"')}<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm">Estado *<select name="uf" required class="${INPUT}"><option value="">Escolha</option>${opt(UFS)}</select></label>${area('descricao', 'Descrição da vaga *', 'required maxlength="2000"')}${area('requisitos', 'Requisitos', 'maxlength="1200"')}${campo('jornada', 'Jornada ou horários', 'maxlength="200"')}${campo('remuneracao', 'Remuneração (só se quiser informar)', 'maxlength="200"')}${campo('beneficios', 'Benefícios', 'maxlength="400"')}${campo('validadeAte', 'A vaga vale até (opcional)', 'type="date"')}${area('comoCandidatar', 'Como a pessoa deve se candidatar * (aparece no site: e-mail, WhatsApp ou link)', 'required maxlength="400"')}${campo('contatoNome', 'Seu nome *', 'required maxlength="80"')}${campo('contatoEmail', 'Seu e-mail * (não aparece no site)', 'type="email" required maxlength="200"')}</div>${honey}<label class="inline-flex items-center gap-2 font-body-sm text-body-sm"><input type="checkbox" name="priorizaNC"/>Quero dar prioridade a formados da Natação Criativa</label><label class="inline-flex items-start gap-2 font-body-sm text-body-sm text-on-surface-variant"><input type="checkbox" name="ok" class="mt-1"/><span>Confirmo que as informações são verdadeiras, que posso anunciar esta vaga e que ela pode ser publicada depois da aprovação da equipe. Li a <a class="text-primary underline" href="/privacidade">Política de Privacidade</a>.</span></label><p id="ncVagMsg" class="text-body-sm font-body-sm" aria-live="polite"></p><div><button type="submit" class="${BTN}">Enviar vaga para análise</button></div></form>`;
    const formCur = `<form id="ncCurForm" class="${CARD} gap-4" novalidate><div class="grid grid-cols-1 md:grid-cols-2 gap-4">${campo('nome', 'Seu nome *', 'required maxlength="100"')}${campo('email', 'Seu e-mail *', 'type="email" required maxlength="200"')}${campo('telefone', 'Telefone ou WhatsApp', 'maxlength="30"')}${campo('cidade', 'Cidade *', 'required maxlength="80"')}<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm">Estado *<select name="uf" required class="${INPUT}"><option value="">Escolha</option>${opt(UFS)}</select></label><fieldset class="md:col-span-2"><legend class="text-on-surface-variant font-body-sm text-body-sm mb-1">Função que procura * (marque uma ou mais)</legend><div class="flex flex-wrap gap-3">${FUNCOES.map((x) => `<label class="inline-flex items-center gap-1.5 font-body-sm text-body-sm"><input type="checkbox" name="funcoes" value="${esc(x)}"/>${esc(x)}</label>`).join('')}</div></fieldset>${area('apresentacao', 'Apresentação (poucas linhas sobre você)', 'maxlength="800"')}${area('formacao', 'Formação', 'maxlength="1200"')}${area('formacoesNC', 'Cursos que fez na Natação Criativa (se fez)', 'maxlength="600"')}${area('experiencia', 'Experiência profissional * (formação ou experiência é obrigatório)', 'maxlength="2000"')}${campo('disponibilidade', 'Disponibilidade de horários', 'maxlength="300"')}${campo('linkPerfil', 'Link do LinkedIn ou portfólio (https, opcional)', 'type="url" maxlength="500" placeholder="https://"')}</div>${honey}<label class="inline-flex items-start gap-2 font-body-sm text-body-sm text-on-surface-variant"><input type="checkbox" name="ok" class="mt-1"/><span>Autorizo a Natação Criativa a guardar e analisar os meus dados para me indicar a oportunidades. Meu currículo não é publicado no site. Li a <a class="text-primary underline" href="/privacidade">Política de Privacidade</a>. *</span></label><label class="inline-flex items-start gap-2 font-body-sm text-body-sm text-on-surface-variant"><input type="checkbox" name="compartilhar" class="mt-1"/><span>Também autorizo a equipe a compartilhar meu currículo e meu contato com quem anuncia vagas compatíveis (opcional).</span></label><p id="ncCurMsg" class="text-body-sm font-body-sm" aria-live="polite"></p><div><button type="submit" class="${BTN}">Enviar currículo</button></div></form>`;
    const js = `(function(){var cards=[].slice.call(document.querySelectorAll('.ncVagCard')),q=document.getElementById('ncVagQ');
function sem(s){return String(s).normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();}
function f(){if(!q)return;var s=sem(q.value.trim()),fu=ncVagFuncao.value,uf=ncVagUf.value,co=ncVagContrato.value,n=0;cards.forEach(function(c){var ok=(!fu||c.getAttribute('data-funcao')===fu)&&(!uf||c.getAttribute('data-uf')===uf)&&(!co||c.getAttribute('data-contrato')===co)&&(!s||c.getAttribute('data-busca').indexOf(s)>=0);c.style.display=ok?'':'none';if(ok)n++;});document.getElementById('ncVagConta').textContent=n+' de '+cards.length+' vagas';}
if(q){[q,ncVagFuncao,ncVagUf,ncVagContrato].forEach(function(c){c.addEventListener('input',f);});f();}
function ligar(id,msgId,url,campos,listas,fim){var form=document.getElementById(id),msg=document.getElementById(msgId);
form.addEventListener('submit',function(e){e.preventDefault();msg.className='font-body-sm text-body-sm text-error';msg.textContent='';var d=new FormData(form),o={};campos.forEach(function(k){o[k]=d.get(k)||'';});listas.forEach(function(k){o[k]=d.getAll(k);});o.consentimento=!!form.elements.ok.checked;
if(form.elements.priorizaNC)o.priorizaNC=form.elements.priorizaNC.checked;if(form.elements.compartilhar)o.compartilhar=form.elements.compartilhar.checked;
if(!o.consentimento){msg.textContent='É preciso marcar a confirmação para continuar.';return;}
var b=form.querySelector('button[type=submit]');b.disabled=true;fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error);return j;});}).then(function(){form.innerHTML='<p class="font-semibold text-on-secondary-fixed">'+fim+'</p>';}).catch(function(x){msg.textContent=x.message||'Não foi possível enviar. Tente de novo.';b.disabled=false;});});}
ligar('ncVagForm','ncVagMsg','/api/public/vagas/enviar',['titulo','funcao','contrato','empresa','cidade','uf','descricao','requisitos','jornada','remuneracao','beneficios','validadeAte','comoCandidatar','contatoNome','contatoEmail','website'],[],'Recebemos a sua vaga! Ela vai para análise da equipe e só aparece no site depois de aprovada.');
ligar('ncCurForm','ncCurMsg','/api/public/curriculos/enviar',['nome','email','telefone','cidade','uf','apresentacao','formacao','formacoesNC','experiencia','disponibilidade','linkPerfil','website'],['funcoes'],'Recebemos o seu currículo! Ele fica guardado com a equipe e não aparece no site.');})();`;
    return [
      `<div class="flex flex-wrap gap-3"><a class="${BTN}" href="#vagas"><span class="material-symbols-outlined text-[18px]">work</span><span>Ver vagas</span></a><a class="${BTN2}" href="#anunciar"><span class="material-symbols-outlined text-[18px]">campaign</span><span>Anunciar uma vaga</span></a><a class="${BTN2}" href="#curriculo"><span class="material-symbols-outlined text-[18px]">description</span><span>Enviar meu currículo</span></a></div>`,
      `<div id="vagas">${secao('Vagas abertas', biblioteca, 'Vagas conferidas pela equipe. Confirme os detalhes direto com quem anuncia e nunca pague para se candidatar.')}</div>`,
      `<div id="anunciar">${secao('Anunciar uma vaga', formVaga, 'A vaga só aparece no site depois de aprovada e vale por 60 dias, a menos que você informe outra data.')}</div>`,
      `<div id="curriculo">${secao('Banco de currículos', formCur, 'Deixe seu currículo para a equipe indicar você a oportunidades. Formados pela Natação Criativa têm prioridade, depois que a equipe confere a formação.')}</div>`,
      `${secao('Ache seu Personal', vazio('O Ache seu Personal ainda não foi aberto. Entre no Cardume para ser avisado.'))}<div>${link('/cardume', 'Entrar no Cardume', BTN2, 'diversity_3')}</div><script>${js}</script>`,
    ].join('\n');
  };
  const contaHtml = (slug) => contaHtmlBase(slug, { INPUT, CARD, BTN, BTN2 });
  const avisoLogin = (rota) => avisoLoginBase(rota, { CARD, BTN, BTN2, esc });
  const treinosBloqueados = (req) => { const db = readDb(); return treinosExigemLogin(db) && !contaDaRequisicao(req, db); };
  app.get('/oportunidades/:slug', (req, res) => {
    const a = (readDb().vagas || []).find((x) => x.slug === req.params.slug);
    if (!a || !vagaVigente(a)) {
      const p = { titulo: 'Vaga não encontrada', icone: 'work', rotulo: 'Oportunidades', descricao: 'Esta vaga não está publicada.', chamada: 'Esta vaga não está publicada, já venceu ou o endereço mudou.', corpo: [`<div>${link('/oportunidades', 'Ver as vagas abertas', BTN, 'work')}</div>`] };
      const r = montar(req, req.path, p, 404);
      return res.status(r.status).type('html').send(r.html);
    }
    const x = vagaPublica(a);
    const bloco = (titulo, texto) => (texto ? secao(titulo, `<div class="${CARD}"><p class="text-on-surface font-body-md text-body-md whitespace-pre-line">${esc(texto)}</p></div>`) : '');
    const info = [['Função', x.funcao], ['Contrato', x.contrato], ['Local', `${x.cidade}/${x.uf}`], ['Jornada', x.jornada], ['Remuneração informada', x.remuneracao], ['Vale até', x.validadeAte ? new Date(x.validadeAte + 'T12:00:00').toLocaleDateString('pt-BR') : '']].filter((m) => m[1]);
    const p = {
      titulo: x.titulo, icone: 'work', rotulo: 'Oportunidades',
      descricao: (x.descricao || x.titulo).slice(0, 160),
      chamada: `${x.empresa} · ${x.cidade}/${x.uf}${x.priorizaNC ? ' · prioridade para formados da Natação Criativa' : ''}`,
      corpo: [
        `<div class="grid grid-cols-2 lg:grid-cols-3 gap-4">${info.map((m) => `<div class="${CARD} items-start"><span class="text-on-surface-variant font-body-sm text-body-sm">${esc(m[0])}</span><span class="text-on-secondary-fixed font-headline-sm text-headline-sm">${esc(m[1])}</span></div>`).join('')}</div>`,
        bloco('Sobre a vaga', x.descricao), bloco('Requisitos', x.requisitos), bloco('Benefícios', x.beneficios), bloco('Como se candidatar', x.comoCandidatar),
        `<p class="text-on-surface-variant font-body-sm text-body-sm max-w-3xl">Vaga divulgada por ${esc(x.empresa)}. A Natação Criativa confere os anúncios, mas não faz a contratação: confirme os detalhes direto com quem anuncia e desconfie de qualquer pedido de pagamento para se candidatar. Algo errado nesta vaga? <a class="text-primary underline" href="/atendimento">Fale com a equipe</a>.</p>`,
        `<div class="flex flex-wrap gap-3">${link('/oportunidades', 'Voltar às vagas', BTN2, 'arrow_back')}${link('/oportunidades#curriculo', 'Enviar meu currículo', BTN, 'description')}</div>`,
      ],
    };
    const r = montar(req, req.path, p);
    res.status(r.status).type('html').send(r.html);
  });

  const educativosHtml = () => {
    const { canal, canalUrl, videos } = JSON.parse(fs.readFileSync(arquivosTreinos.videos, 'utf8'));
    const nados = ['Crawl', 'Costas', 'Peito', 'Borboleta'];
    const chip = (n, ativo) => `<button type="button" data-nado="${esc(n)}" class="ncEduChip px-4 py-2 rounded-full font-label-lg text-label-lg border border-outline-variant/50 ${ativo ? 'bg-primary text-on-primary' : 'bg-surface-container-lowest text-on-surface'}">${esc(n || 'Todos')}</button>`;
    const cards = videos.map((v) => `<article class="ncEduCard ${CARD}" data-nado="${esc(v.nado)}" data-busca="${esc((v.titulo + ' ' + v.foco + ' ' + v.nado).toLowerCase())}"><button type="button" class="ncEduPlay relative block w-full aspect-video rounded-lg overflow-hidden bg-on-secondary-fixed" data-id="${esc(v.id)}" aria-label="Assistir: ${esc(v.titulo)}"><img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy" class="w-full h-full object-cover"/><span class="absolute inset-0 flex items-center justify-center"><span class="material-symbols-outlined text-[56px] text-white drop-shadow">play_circle</span></span></button><span class="text-primary font-label-caps text-label-caps uppercase">${esc(v.nado)}</span><h3 class="text-on-secondary-fixed font-headline-sm text-headline-sm">${esc(v.titulo)}</h3>${v.foco ? `<p class="text-on-surface-variant font-body-sm text-body-sm">Foco: ${esc(v.foco)}</p>` : ''}<a class="text-primary font-label-lg text-label-lg" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">Abrir no YouTube ↗</a></article>`).join('');
    const js = `(function(){var chips=[].slice.call(document.querySelectorAll('.ncEduChip')),cards=[].slice.call(document.querySelectorAll('.ncEduCard')),q=document.getElementById('ncEduQ'),c=document.getElementById('ncEduConta'),nado='';
function f(){var s=q.value.trim().toLowerCase(),n=0;cards.forEach(function(e){var ok=(!nado||e.getAttribute('data-nado')===nado)&&(!s||e.getAttribute('data-busca').indexOf(s)>=0);e.style.display=ok?'':'none';if(ok)n++;});c.textContent=n+' vídeos';}
chips.forEach(function(b){b.addEventListener('click',function(){nado=b.getAttribute('data-nado');chips.forEach(function(x){var on=x===b;x.classList.toggle('bg-primary',on);x.classList.toggle('text-on-primary',on);x.classList.toggle('bg-surface-container-lowest',!on);});f();});});
q.addEventListener('input',f);var pn=new URLSearchParams(location.search).get('nado');var ini=chips.filter(function(b){return b.getAttribute('data-nado')===pn;})[0];if(ini)ini.click();else f();
var modal=null,voltar=null;
function fechar(){if(modal){modal.remove();modal=null;document.body.style.overflow='';if(voltar)voltar.focus();}}
function abrir(btn){fechar();voltar=btn;var art=btn.closest('article'),h=art&&art.querySelector('h3,h2'),tit=h?h.textContent:'Vídeo de educativo';
modal=document.createElement('div');modal.className='fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 md:p-8';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label',tit);
var caixa=document.createElement('div');caixa.className='relative w-full max-w-4xl bg-surface rounded-2xl p-3 md:p-5 shadow-2xl';
var topo=document.createElement('div');topo.className='flex items-start justify-between gap-3 mb-3';var t=document.createElement('p');t.className='text-on-secondary-fixed font-headline-sm text-headline-sm';t.textContent=tit;
var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','Fechar vídeo');x.className='shrink-0 w-11 h-11 rounded-full bg-surface-container-low text-on-surface text-2xl leading-none';x.textContent='×';x.addEventListener('click',fechar);topo.appendChild(t);topo.appendChild(x);
var i=document.createElement('iframe');i.src='https://www.youtube-nocookie.com/embed/'+btn.getAttribute('data-id')+'?autoplay=1&rel=0';i.className='w-full aspect-video rounded-lg bg-black';i.allow='accelerometer; autoplay; encrypted-media; picture-in-picture';i.setAttribute('allowfullscreen','');i.title=tit;
caixa.appendChild(topo);caixa.appendChild(i);modal.appendChild(caixa);modal.addEventListener('click',function(ev){if(ev.target===modal)fechar();});document.body.appendChild(modal);document.body.style.overflow='hidden';x.focus();}
document.addEventListener('keydown',function(e){if(e.key==='Escape')fechar();});
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.ncEduPlay');if(!b)return;e.preventDefault();abrir(b);});})();`;
    return `<div class="space-y-5"><div class="flex flex-wrap gap-2">${chip('', true)}${nados.map((n) => chip(n, false)).join('')}</div><label class="flex flex-col gap-1 max-w-md text-on-surface-variant font-body-sm text-body-sm">Buscar<input id="ncEduQ" type="search" placeholder="Ex.: pernada, rolamento, borboleta" class="w-full bg-surface-container-lowest border border-outline-variant/50 rounded-lg px-3 py-2.5 text-on-surface font-body-md text-body-md"/></label><p id="ncEduConta" class="text-on-surface-variant font-body-sm text-body-sm" aria-live="polite"></p><div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">${cards}</div><p class="text-on-surface-variant font-body-sm text-body-sm max-w-3xl">Vídeos do canal <a class="text-primary underline" href="${esc(canalUrl)}" target="_blank" rel="noopener noreferrer">${esc(canal)}</a>. O vídeo só carrega quando você clica. Se a pessoa estiver com dor, ou for iniciante, faça os educativos com a orientação de um professor.</p><div>${link('/treinos', 'Ver os treinos', BTN2, 'fitness_center')}</div></div><script>${js}</script>`;
  };

  const fragmentoModal = (p, id) => `<div class="space-y-1"><p class="text-primary font-label-caps text-label-caps uppercase">${esc(p.chamada)}</p><h2 class="text-on-secondary-fixed font-headline-lg text-headline-lg">${esc(p.titulo)}</h2></div><div class="space-y-8 mt-6">${p.corpo.slice(0, -1).join('\n')}</div><div class="mt-6">${link('/treinos/' + id, 'Abrir página completa', BTN2, 'open_in_new')}</div>`;
  const SELECT = 'w-full bg-surface-container-lowest border border-outline-variant/50 rounded-lg px-3 py-2.5 text-on-surface font-body-md text-body-md';
  const planejador = () => planejadorHtml({ esc, secao, INPUT, BTN, BTN2 });
  const biblioteca = () => {
    const { treinos: todosT, dias } = carregarTreinos(arquivosTreinos);
    const treinos = todosT.filter((x) => x.programa !== 'app');
    const sel = (id, rotulo, ops) => `<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm">${rotulo}<select id="${id}" class="${SELECT}"><option value="">Todos</option>${ops.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;
    return secao('Biblioteca de treinos', `<div id="ncBib" class="space-y-5">
<div id="ncBibHoje"></div>
<div class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
<label class="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm">Buscar<input id="ncBibQ" type="search" placeholder="Ex.: técnica, velocidade, dia 12" class="${SELECT}"/></label>
${sel('ncBibProg', 'Programa', [['nc', 'Método NC (5 níveis)'], ['ciclo', 'Cada Dia 1 Treino']])}
${sel('ncBibNivel', 'Nível', [['nc1', 'Nível 1 · Aprendizado'], ['nc2', 'Nível 2 · Pré-condicionamento'], ['nc3', 'Nível 3 · Condicionamento'], ['nc4', 'Nível 4 · Aperfeiçoamento'], ['nc5', 'Nível 5 · Treinamento'], ['verde', 'Iniciante'], ['amarelo', 'Intermediário'], ['vermelho', 'Avançado']])}
${sel('ncBibFoco', 'Foco', [])}
${sel('ncBibBloco', 'Bloco', [])}
${sel('ncBibDist', 'Distância', [['ate1500', 'Até 1.500 m'], ['1500a2500', '1.500 a 2.500 m'], ['2500a3500', '2.500 a 3.500 m'], ['mais3500', 'Mais de 3.500 m']])}
</div>
<p id="ncBibConta" class="text-on-surface-variant font-body-sm text-body-sm" aria-live="polite"></p>
<div id="ncBibLista" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"></div>
<div class="text-center"><button id="ncBibMais" type="button" class="${BTN2}" style="display:none">Mostrar mais treinos</button></div>
</div><script>${SCRIPT_BIBLIOTECA}</script>`, `${treinos.length} treinos de piscina: o Método NC, com 5 níveis de 365 treinos cada, e o ciclo "Cada Dia 1 Treino" (${dias} dias em três níveis).`);
  };
  const videoDoEducativo = (nome) => {
    const id = mapaDeVideos(readDb(), arquivosTreinos)[nome];
    return id ? `<button type="button" data-video="${esc(id)}" data-titulo="${esc(nome)}" class="${BTN2}"><span class="material-symbols-outlined text-[18px]">play_circle</span><span>Ver vídeo do educativo</span></button>` : '';
  };
  function detalheN1(req, res, t) {
    const x = t.detalhe;
    const cfg = lerSite(readDb());
    const play = externo(cfg.treinosUrl) ? cfg.treinosUrl : PLAY_PADRAO;
    const apple = externo(cfg.appStoreUrl) ? cfg.appStoreUrl : APPLE_PADRAO;
    const { zonas } = carregarTreinos(arquivosTreinos);
    const bloco = (nome, itens) => (itens && itens.length ? secao(nome, `<ul class="space-y-2">${itens.map((i) => `<li class="${CARD}"><span class="text-on-secondary-fixed font-body-md text-body-md">${esc(i)}</span></li>`).join('')}</ul>`) : '');
    const usadas = [...new Set((JSON.stringify(x).match(/\[(A0|A1|A2|A3|AN1|AN2|AN3|AA)[ \]]/g) || []).map((m) => m.slice(1).replace(/[ \]]/g, '')))];
    const zs = zonas.filter((z) => usadas.includes(z.codigo));
    const nados = [['Crawl', x.m.crawl], ['Costas', x.m.costas], ['Peito', x.m.peito], ['Borboleta', x.m.borboleta]].filter((n) => n[1]);
    const prev = t.n > 1 ? `n${t.nc}-${String(t.n - 1).padStart(3, '0')}` : '';
    const prox = t.n < 365 ? `n${t.nc}-${String(t.n + 1).padStart(3, '0')}` : '';
    const p = {
      titulo: `Treino ${x.n} · ${x.foco}`, icone: 'fitness_center', rotulo: 'Treinos',
      descricao: `Treino ${x.n} do Método NC, ${t.nivelNome}: ${x.foco}. ${x.total.toLocaleString('pt-BR')} m, semana ${x.semana}.`,
      chamada: `Método NC · ${t.nivelNome} · Semana ${x.semana}, sessão ${x.sessao} · ${x.fase} · ${x.total.toLocaleString('pt-BR')} m`,
      corpo: [
        `<div class="grid grid-cols-2 lg:grid-cols-4 gap-4">${[['Fase', x.fase], ['Ambiente', x.ambiente], ['Função', x.funcao], ['Intensidade', x.zona]].map((m) => `<div class="${CARD} items-start"><span class="text-on-surface-variant font-body-sm text-body-sm">${esc(m[0])}</span><span class="text-on-secondary-fixed font-headline-sm text-headline-sm">${esc(m[1])}</span></div>`).join('')}</div>`,
        x.objetivo ? `<p class="text-on-surface-variant font-body-lg text-body-lg max-w-3xl"><strong>Objetivo da fase:</strong> ${esc(x.objetivo)}</p>` : '',
        bloco('Ativação', x.ativacao), bloco('Preparação e corretivo', x.preparacao), bloco('Desenvolvimento', x.desenvolvimento), bloco('Consolidação', x.consolidacao), bloco('Recuperação', x.recuperacao),
        x.educativo ? secao('Educativo do dia', cartao('school', x.educativo, x.comoFazer, videoDoEducativo(x.educativo))) : '',
        nados.length ? secao('Metragem por nado', `<div class="grid grid-cols-2 lg:grid-cols-5 gap-4">${nados.map((n) => `<div class="${CARD} items-start"><span class="text-on-surface-variant font-body-sm text-body-sm">${n[0]}</span><span class="text-on-secondary-fixed font-headline-sm text-headline-sm">${n[1].toLocaleString('pt-BR')} m</span></div>`).join('')}<div class="${CARD} items-start"><span class="text-on-surface-variant font-body-sm text-body-sm">Total</span><span class="text-primary font-headline-sm text-headline-sm">${x.total.toLocaleString('pt-BR')} m</span></div></div>`) : '',
        x.intensidade ? secao('Intensidade e pausas', `<div class="${CARD}"><p class="text-on-secondary-fixed font-body-md text-body-md">${esc(x.intensidade)}</p>${x.rpe ? `<p class="text-on-surface-variant font-body-md text-body-md">Esforço-alvo: ${esc(x.rpe)}</p>` : ''}${x.pausa ? `<p class="text-on-surface-variant font-body-md text-body-md">Pausa: ${esc(x.pausa)}</p>` : ''}</div>`) : '',
        zs.length ? secao('Zonas de intensidade deste treino', grade(zs.map((z) => cartao('speed', `${z.codigo} · ${z.nome}`, `${z.objetivo} Esforço: ${z.rpe}. Pausa: ${z.pausa}`)), 'md:grid-cols-2')) : '',
        grade([x.regressao && cartao('arrow_downward', 'Se estiver difícil', x.regressao), x.progressao && cartao('arrow_upward', 'Para evoluir', x.progressao), x.seguranca && cartao('health_and_safety', 'Segurança', x.seguranca)].filter(Boolean)),
        `<p class="text-on-surface-variant font-body-sm text-body-sm max-w-3xl">As zonas são um alvo de referência: confirme pelo esforço percebido, pelo seu ritmo e pela técnica. Em caso de dor ou mal-estar, pare. Águas abertas só com avaliação do local, dupla ou grupo e suporte.</p>`,
        `<div class="flex flex-wrap gap-3">${prev ? link(`/treinos/${prev}`, 'Treino anterior', BTN2, 'chevron_left') : ''}${prox ? link(`/treinos/${prox}`, 'Próximo treino', BTN2, 'chevron_right') : ''}${link('/educativos', 'Vídeos de educativos', BTN2, 'smart_display')}${link('/treinos', 'Voltar à biblioteca', BTN2, 'fitness_center')}${link(play, 'Baixar no Google Play', BTN, 'download')}${link(apple, 'Baixar na App Store', BTN, 'download')}</div>`,
      ],
    };
    if (req.query && req.query.modal) return res.type('html').send(fragmentoModal(p, t.id));
    const r = montar(req, req.path, p);
    res.status(r.status).type('html').send(r.html);
  }

  app.get('/api/public/treinos', (req, res) => {
    if (treinosBloqueados(req)) return res.status(401).json({ error: 'Entre na sua conta para ver os treinos.' });
    const { treinos, ancora, dias, appAncora, appDias } = carregarTreinos(arquivosTreinos);
    const mapa = mapaDeVideos(readDb(), arquivosTreinos);
    res.set('Cache-Control', 'public, max-age=60').json({ treinos: treinos.map((t) => { const r = resumo(t); r.video = r.edu ? (mapa[r.edu] || '') : ''; return r; }), hoje: diaDeHoje(ancora, dias), hojeApp: diaDeHoje(appAncora, appDias) });
  });
  app.get('/treinos/:id', (req, res) => {
    if (treinosBloqueados(req)) {
      if (req.query && req.query.modal) return res.type('html').send(avisoLogin(req.path));
      const pb = { titulo: 'Treino', icone: 'fitness_center', rotulo: 'Treinos', descricao: 'Entre para ver os treinos.', chamada: 'Entre na sua conta para ver este treino.', corpo: [avisoLogin(req.path)] };
      const rb = montar(req, req.path, pb, 401);
      return res.status(rb.status).type('html').send(rb.html);
    }
    const { treinos, glossario } = carregarTreinos(arquivosTreinos);
    const t = treinos.find((x) => x.id === req.params.id);
    if (!t) {
      const p = { titulo: 'Treino não encontrado', icone: 'fitness_center', rotulo: 'Treinos', descricao: 'Este treino não existe.', chamada: 'Não encontramos este treino.', corpo: [`<div>${link('/treinos', 'Ver a biblioteca de treinos', BTN, 'fitness_center')}</div>`] };
      const r = montar(req, req.path, p, 404);
      return res.status(r.status).type('html').send(r.html);
    }
    if (t.programa === 'nc') return detalheN1(req, res, t);
    const cfg = lerSite(readDb());
    const play = externo(cfg.treinosUrl) ? cfg.treinosUrl : PLAY_PADRAO;
    const apple = externo(cfg.appStoreUrl) ? cfg.appStoreUrl : APPLE_PADRAO;
    const fases = t.fases.map((f) => secao(f.nome, `<ul class="space-y-2">${f.series.map((s) => `<li class="${CARD}"><span class="text-on-secondary-fixed font-headline-sm text-headline-sm">${esc(s.serie)}</span>${s.detalhes.length ? `<ul class="list-disc pl-5 text-on-surface-variant font-body-md text-body-md">${s.detalhes.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}${s.intervalo ? `<span class="text-on-surface-variant font-body-sm text-body-sm">Intervalo: ${esc(s.intervalo)}</span>` : ''}${s.corretivo ? `<span class="text-on-surface-variant font-body-sm text-body-sm">Corretivo: ${esc(s.corretivo.nome || '')}${s.corretivo.objetivo ? ' · ' + esc(s.corretivo.objetivo) : ''}${s.corretivo.dica ? ' · Dica: ' + esc(s.corretivo.dica) : ''}</span>${s.corretivo.nome ? videoDoEducativo(s.corretivo.nome) : ''}` : ''}</li>`).join('')}</ul>`)).join('');
    const termos = glossario.filter((g) => JSON.stringify(t.fases).toUpperCase().includes(String(g.termo).split(' ')[0].toUpperCase()));
    const p = {
      titulo: `${t.foco} · ${t.nivelNome} · Dia ${t.dia}`, icone: 'fitness_center', rotulo: 'Treinos',
      descricao: `Treino de ${t.foco.toLowerCase()} (${t.nivelNome.toLowerCase()}), dia ${t.dia} do ciclo Cada Dia 1 Treino, ${t.metros.toLocaleString('pt-BR')} m.`,
      chamada: `${t.nivelNome}${t.rotulo ? " (" + t.rotulo + ")" : ""} · Semana ${t.semana} · Bloco ${t.bloco} · ${t.metros.toLocaleString('pt-BR')} m no total`,
      corpo: [
        t.extra ? `<div class="${CARD} gap-1">${t.extra.objetivo ? `<p class="text-on-surface font-body-md text-body-md"><strong>Objetivo:</strong> ${esc(t.extra.objetivo)}</p>` : ''}${t.extra.ajuste ? `<p class="text-on-surface-variant font-body-md text-body-md"><strong>Ajuste:</strong> ${esc(t.extra.ajuste)}</p>` : ''}${t.extra.minutos ? `<p class="text-on-surface-variant font-body-sm text-body-sm">Cerca de ${Number(t.extra.minutos)} minutos${t.zona ? ' · zona ' + esc(t.zona) : ''}</p>` : ''}</div>` : '',
        fases,
        termos.length ? secao('Entenda os termos', grade(termos.map((g) => cartao('menu_book', g.termo, g.texto)), 'md:grid-cols-2')) : '',
        `<p class="text-on-surface-variant font-body-sm text-body-sm max-w-3xl">A metragem é a soma das séries. Treino de piscina: adapte ao seu nível e nade com supervisão sempre que possível. Em caso de dor ou mal-estar, pare.</p>`,
        secao('Faça no app', `<div class="flex flex-wrap gap-3">${link(play, 'Baixar no Google Play', BTN, 'download')}${link(apple, 'Baixar na App Store', BTN, 'download')}${link('/treinos', 'Voltar à biblioteca', BTN2, 'arrow_back')}</div>`, 'Execute passo a passo, registre o esforço e acompanhe sua evolução.'),
      ],
    };
    if (req.query && req.query.modal) return res.type('html').send(fragmentoModal(p, t.id));
    const r = montar(req, req.path, p);
    res.status(r.status).type('html').send(r.html);
  });

  const rotulosFixos = Object.keys(paginas({}));
  for (const slug of rotulosFixos) {
    app.get(`/${slug}`, (req, res) => {
      try {
        const cfg = lerSite(readDb());
        const pg = paginas(cfg)[slug];
        if (slug === 'alunos-criativos') pg.corpo = pg.corpo.map((c) => (c === '<!--ATIVIDADES-->' ? atividadesHtml() : c));
        if (['entrar', 'cadastrar', 'esqueci-senha', 'minha-area'].includes(slug)) pg.corpo = pg.corpo.map((c) => (c === '<!--CONTA-->' ? contaHtml(slug) : c));
        if (slug === 'treinos' && treinosBloqueados(req)) pg.corpo = [avisoLogin('/treinos')];
        if (slug === 'oportunidades') pg.corpo = pg.corpo.map((c) => (c === '<!--VAGAS-->' ? vagasHtml() : c));
        if (slug === 'educativos') pg.corpo = pg.corpo.map((c) => (c === '<!--EDUCATIVOS-->' ? educativosHtml() : c));
        if (slug === 'treinos') pg.corpo = pg.corpo.map((c) => (c === '<!--PLANEJADOR-->' ? planejador() : c === '<!--BIBLIOTECA-->' ? biblioteca() : c === '<!--DESTAQUE-EDUCATIVOS-->' ? destaqueEducativos() : c));
        const r = montar(req, `/${slug}`, pg);
        res.status(r.status).type('html').send(r.html);
      } catch (e) {
        console.error('[paginas]', slug, e.message);
        res.status(500).send('Não foi possível abrir esta página agora.');
      }
    });
  }
  app.get('/cupons', (req, res) => res.redirect(301, '/clube'));
  app.get('/eventos/:slug', (req, res) => {
    const p = { titulo: 'Evento não encontrado', icone: 'event', rotulo: 'Eventos', descricao: 'Este evento ainda não foi publicado.', chamada: 'Este evento ainda não foi publicado ou o endereço mudou.', corpo: [`<div>${link('/formacoes', 'Ver as formações', BTN, 'school')}</div>`] };
    const r = montar(req, req.path, p, 404);
    res.status(r.status).type('html').send(r.html);
  });

  const PUBLICAS = ['/', '/formacoes', '/treinos', '/educativos', '/sobre', '/produtos', '/cardume', '/conteudos', '/solucoes', '/clube', '/loja', '/certificados', '/atendimento', '/alunos-criativos', '/blog', '/oportunidades', '/privacidade'];
  app.get('/sitemap.xml', (req, res) => {
    const b = base(req);
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PUBLICAS.map((r) => `<url><loc>${esc(b + r)}</loc></url>`).join('\n')}\n</urlset>\n`);
  });
  app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /painel\nDisallow: /gestao\nDisallow: /api/\nDisallow: /minha-area\nDisallow: /esqueci-senha\n\nSitemap: ${base(req)}/sitemap.xml\n`);
  });
}
