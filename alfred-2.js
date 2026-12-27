
/* ===== ALFRED: voz, microfone e novas funções ===== */
var W='https://jarvis.sagaz999-com-br.workers.dev', convo=[], cont=false, ouv=false, fila=0, vez=0;
function ler(k){try{return localStorage.getItem(k)||''}catch(e){return ''}}
function gravar(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function speak(t,done){
  var v=speechSynthesis.getVoices().filter(function(v){return /^pt/i.test(v.lang)});
  var voz=v.filter(function(x){return x.name===ler('voz')})[0]||v.filter(function(x){return /daniel|antonio|male|masc/i.test(x.name)&&!/female/i.test(x.name)})[0]||v[0];
  var partes=chunkText(t), minha=++vez;
  speechSynthesis.cancel(); speaking=true; duck(); setVoice('FALANDO'); fila=partes.length;
  if(ouv) rec.abort();
  function fim(){ if(minha!==vez||--fila>0) return; speaking=false; unduck(); setVoice('OK'); if(done) done(); if(cont) setTimeout(ouvir,400); }
  partes.forEach(function(s){
    var u=new SpeechSynthesisUtterance(s); u.lang='pt-BR'; if(voz) u.voice=voz;
    var nat=voz&&/natural/i.test(voz.name); u.pitch=nat?0.7:0.45; u.rate=nat?0.95:0.92; u.onend=u.onerror=fim; speechSynthesis.speak(u);
  });
}
function diz(q,a){ $('cq').textContent='VOCÊ > '+q.substring(0,120); typeAnswer(a); speak(a); }
function cmd(q,c,a,app){ handleRelay(JSON.stringify({t:'cmd',cmd:c,q:q,a:a,app:app})); }
function lerTimers(){ try{return JSON.parse(ler('timers')||'[]')}catch(e){return []} }
function armarTimer(fim){
  setTimeout(function(){
    var l=lerTimers(); if(l.indexOf(fim)<0) return;
    gravar('timers',JSON.stringify(l.filter(function(x){return x!==fim})));
    diz('timer','Senhor, o tempo acabou.');
  },Math.max(0,fim-Date.now()));
}
function novoTimer(ms){ var fim=Date.now()+ms; gravar('timers',JSON.stringify(lerTimers().concat(fim))); armarTimer(fim); }
setTimeout(function(){ lerTimers().forEach(armarTimer); },8000);
function alfred(q){
  var cn=q.match(/^\s*canal\s+(\S+)\s*$/i);
  if(cn){
    if(!/^[\w-]{16,64}$/.test(cn[1])) return typeAnswer('USE DE 16 A 64 LETRAS E NÚMEROS, SENHOR.');
    gravar('alfred_canal',cn[1]); return location.reload();
  }
  var t=q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/^(alfred|jarvis)[, ]*/,''), m;
  var notas=ler('notas');
  if(m=t.match(/(?:timer|alarme).*?(\d+)\s*(seg|min|hora)/)){ novoTimer(m[1]*{seg:1,min:60,hora:3600}[m[2]]*1000); return diz(q,'Cronômetro iniciado, senhor.'); }
  if(/^anot[ae]r? /.test(t)){ gravar('notas',notas+q.replace(/^.*?anot\S+ /i,'')+'. '); return diz(q,'Anotado, senhor.'); }
  if(/(ler|minhas) (as )?notas/.test(t)) return diz(q,notas||'Não há notas, senhor.');
  if(/apag\w+ (as )?notas/.test(t)){ gravar('notas',''); return diz(q,'Notas apagadas, senhor.'); }
  if(/resumo do dia|relatorio/.test(t)) return diz(q,weatherSpeech()+' '+financeSpeech()+' '+newsSpeech());
  if(m=t.match(/^abr\w+.*(youtube|spotify|netflix|globoplay|google|g1|whatsapp|gmail|maps|instagram|tiktok|twitch|disney|prime|drive|tradutor|github|steam)/)) return cmd(q,'open','',m[1]);
  var busca=/pesquis|busqu|procur|(noticias?|manchetes?) (de|do|da|em|sobre|no|na) (?!mundo|dia|hoje)/.test(t);
  if(!busca && t.split(' ').length<=8){
    if(/clima|vai chover|temperatura/.test(t)) return cmd(q,'weather');
    if(/noticia|manchete/.test(t)) return cmd(q,'news');
    if(/dolar|euro|bitcoin|cotacao/.test(t)) return cmd(q,'finance');
    if(/paus\w+|parar? a musica/.test(t)) return cmd(q,'pause','Música pausada, senhor.');
    if(/(toca|tocar|toque) (a )?musica/.test(t)) return cmd(q,'play','Retomando a música, senhor.');
  }
  var tok=ler('jarvis_token')||prompt('Senha do Alfred (a mesma usada no celular):')||'';
  if(!tok) return diz(q,'Preciso da senha para pensar, senhor.');
  gravar('jarvis_token',tok); setChatState('thinking');
  convo.push({role:'user',content:q});
  fetch(W,{method:'POST',headers:{'content-type':'application/json','x-token':tok},body:JSON.stringify({messages:convo.slice(-11),now:new Date().toLocaleString('pt-BR')})})
  .then(function(r){ if(r.status===401) gravar('jarvis_token',''); return r.json(); })
  .then(function(j){ if(!j.reply) throw new Error(j.error||'sem resposta'); convo.push({role:'assistant',content:j.reply}); diz(q,j.reply); })
  .catch(function(e){ convo.pop(); diz(q,'Lamento, senhor. Falha: '+e.message); });
}
var SR=window.SpeechRecognition||window.webkitSpeechRecognition, rec=SR?new SR():null;
function ouvir(){ if(rec&&!ouv&&!speaking){ try{rec.start()}catch(e){} } }
if(rec){
  rec.lang='pt-BR';
  rec.onstart=function(){ouv=true;duck();setChatState('listening')};
  rec.onresult=function(e){var t=e.results[0][0].transcript; if(!cont||/alfred|jarvis/i.test(t)) alfred(t)};
  rec.onerror=function(e){ if(e.error==='not-allowed'){cont=false;$('micbtn').textContent='FALAR'} };
  rec.onend=function(){ouv=false; if(!speaking){unduck();setChatState('idle')} if(cont) setTimeout(ouvir,600)};
}
$('micbtn').onclick=function(){ cont=false; this.textContent='FALAR'; speechSynthesis.cancel(); speaking=false; ouvir(); };
$('micbtn').ondblclick=function(){ cont=true; this.textContent='OUVINDO SEMPRE'; ouvir(); };

/* mais apps, abrindo em nova aba */
[['whatsapp','https://web.whatsapp.com'],['gmail','https://mail.google.com'],['maps','https://maps.google.com'],['instagram','https://www.instagram.com'],['tiktok','https://www.tiktok.com'],['twitch','https://www.twitch.tv'],['disney','https://www.disneyplus.com'],['prime','https://www.primevideo.com'],['drive','https://drive.google.com'],['tradutor','https://translate.google.com'],['github','https://github.com'],['steam','steam://open/main']].forEach(function(x){
  var i=APPS.length; APPS.push({k:x[0],n:x[0].toUpperCase(),u:x[1]});
  var d=document.createElement('div'); d.className='at'; d.id='at'+i; d.textContent=APPS[i].n; d.onclick=function(){openApp(x[0])}; $('atiles').appendChild(d);
});
function openApp(k){
  var a=APPS.filter(function(x){return x.k===k})[0]; if(!a) return false;
  hideApps(); $('cq').textContent='COMANDO > ABRIR '+a.n; typeAnswer('ABRINDO '+a.n+', SENHOR.');
  var w=window.open(a.u,'_blank'); if(!w) location.href=a.u;
  return true;
}

/* ===== voz Antonio (Azure) pelo Worker, com a voz do navegador de reserva ===== */
var vozNavegador=speak, pedido=0, tocador=new Audio();
speak=function(t,done){
  var eu=++pedido, tok=ler('jarvis_token');
  tocador.pause(); speechSynthesis.cancel(); vez++;
  if(!tok) return vozNavegador(t,done);
  speaking=true; duck(); setVoice('FALANDO'); if(ouv) rec.abort();
  function reserva(){ if(eu===pedido){ eu=0; vozNavegador(t,done); } }
  fetch(W+'/tts',{method:'POST',headers:{'content-type':'application/json','x-token':tok},body:JSON.stringify({text:t})})
  .then(function(r){ if(!r.ok) throw 0; return r.blob(); })
  .then(function(b){
    if(eu!==pedido) return;
    tocador.src=URL.createObjectURL(b);
    tocador.onended=function(){ URL.revokeObjectURL(tocador.src); speaking=false; unduck(); setVoice('OK'); if(done) done(); if(cont) setTimeout(ouvir,400); };
    return tocador.play();
  }).catch(reserva);
};

$('vozbtn').onclick=function(){
  var v=speechSynthesis.getVoices().filter(function(x){return /^pt/i.test(x.lang)});
  if(!v.length) return typeAnswer('NENHUMA VOZ EM PORTUGUÊS ENCONTRADA.');
  var i=v.map(function(x){return x.name}).indexOf(ler('voz'));
  var n=v[(i+1)%v.length]; gravar('voz',n.name);
  $('cq').textContent='VOZ '+((i+1)%v.length+1)+' DE '+v.length;
  typeAnswer(n.name); speak('Às suas ordens, senhor.');
};

/* ===== memória, Wikipédia e contexto em tempo real ===== */
try{ convo=JSON.parse(ler('conversa')||'[]'); }catch(e){}
var rede=window.fetch.bind(window);
window.fetch=function(u,o){
  if(u!==W) return rede(u,o);
  var b=JSON.parse(o.body), ult=b.messages[b.messages.length-1], q=ult.content;
  gravar('conversa',JSON.stringify(b.messages.slice(-12)));
  var m=q.match(/(?:quem (?:é|foi|e)|o que (?:é|e|foi)|me fale sobre|pesquise sobre|explique) (.+)/i);
  var wiki=m?rede('https://pt.wikipedia.org/w/api.php?origin=*&format=json&action=query&generator=search&gsrlimit=1&prop=extracts&exintro&explaintext&gsrsearch='+encodeURIComponent(m[1]))
    .then(function(r){return r.json()}).then(function(j){var k=Object.values(j.query.pages)[0];return k.title+': '+k.extract.slice(0,900)}).catch(function(){return ''}):Promise.resolve('');
  return wiki.then(function(w){
    var pergunta=q.slice(0,1500), fim=']\nPergunta: '+pergunta;
    var ctx='[Responda como o computador da Batcaverna: preciso, técnico, frio e leal, chamando de senhor, curto para perguntas simples e mais detalhado quando pedirem explicação. Se não souber, diga que não sabe, sem inventar. Dados de apoio, use só se ajudarem. Fatos que o usuário pediu para lembrar: '+(ler('fatos').slice(-900)||'nenhum')+(/clima|chuva|d[óo]lar|not[íi]cia|hoje|agora/i.test(q)?'. Dados ao vivo: '+[weatherSpeech(),financeSpeech(),busca?'':newsSpeech()].join(' ').slice(0,500):'')+(/tarefa|agenda|compromisso|fazer|plano|organiz/i.test(q)?'. Tarefas: '+ler('tarefas').slice(0,250)+'. Agenda: '+(JSON.parse(ler('agenda')||'[]').filter(function(x){return !x.ok}).slice(0,4).map(function(x){return quando(x.d)+' '+x.n}).join('; ')||'livre'):'')+(/surf|onda|mar\b/i.test(q)&&window.NOTA?'. Nota do surf agora: '+window.NOTA:'')+(w?'. Wikipédia: '+w:'');
    var c=ctx.slice(0,Math.max(0,1990-fim.length))+fim;
    b.messages=b.messages.slice(0,-1).concat({role:'user',content:c});
    return rede(u,Object.assign({},o,{body:JSON.stringify(b)}));
  });
};
var comandoBase=alfred;
alfred=function(q){
  var t=q.replace(/^(alfred|jarvis)[, ]*/i,''), m;
  if(m=t.match(/^(?:lembre|lembra)(?:-se)? (?:que |de que )?(.+)/i)){ gravar('fatos',ler('fatos')+m[1]+'. '); return diz(q,'Registrado na memória, senhor.'); }
  if(/o que (voc[eê] )?(sabe|lembra) (sobre|de) mim/i.test(t)) return diz(q,ler('fatos')||'Minha memória sobre o senhor está vazia.');
  if(/(apague|limpe|esque[cç]a) (a )?(sua )?mem[oó]ria/i.test(t)){ gravar('fatos',''); gravar('conversa',''); convo=[]; return diz(q,'Memória apagada, senhor.'); }
  comandoBase(q);
};

/* ===== palmas, modo caverna, tarefas e mar ===== */
var audioCtx=null, ultimaPalma=0;
function palmas(){
  if(audioCtx){ audioCtx.fluxo.getTracks().forEach(function(x){x.stop()}); audioCtx.close(); audioCtx=null; $('palmabtn').textContent='PALMAS'; return; }
  navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}}).then(function(s){
    var c=new AudioContext(), a=c.createAnalyser(), d=new Uint8Array(1024), baixo=true;
    a.fftSize=1024; c.createMediaStreamSource(s).connect(a); c.fluxo=s; audioCtx=c; $('palmabtn').textContent='PALMAS: ON';
    (function medir(){
      if(audioCtx!==c) return;
      a.getByteTimeDomainData(d);
      var pico=0; for(var i=0;i<d.length;i++) pico=Math.max(pico,Math.abs(d[i]-128));
      var agora=Date.now();
      if(pico>70&&baixo&&!speaking&&!ouv){
        var dif=agora-ultimaPalma;
        if(dif>150&&dif<800){ ultimaPalma=0; speak('Sim, senhor?',ouvir); } else if(dif>=800) ultimaPalma=agora;
        baixo=false;
      }
      if(pico<30) baixo=true;
      setTimeout(medir,15);
    })();
  }).catch(function(){ typeAnswer('PERMITA O MICROFONE, SENHOR.'); });
}
function caverna(){
  var on=document.body.classList.toggle('caverna');
  if(on) cmd('modo caverna','play','Modo caverna ativado, senhor.');
  else cmd('modo caverna','pause','Modo caverna desativado.');
}
function mar(q){
  rede('https://marine-api.open-meteo.com/v1/marine?latitude=-28.24&longitude=-48.63&current=wave_height,wave_period,wave_direction,sea_surface_temperature&daily=wave_height_max&timezone=America%2FSao_Paulo&forecast_days=2')
  .then(function(r){return r.json()}).then(function(j){
    var c=j.current, n=function(x){return String(Math.round(x*10)/10).replace('.',',')};
    var dir=['norte','nordeste','leste','sudeste','sul','sudoeste','oeste','noroeste'][Math.round(c.wave_direction/45)%8];
    diz(q,'Mar em Imbituba: ondas de '+n(c.wave_height)+' metro, período de '+Math.round(c.wave_period)+' segundos, vindas de '+dir+'. Água a '+Math.round(c.sea_surface_temperature)+' graus. Máxima amanhã: '+n(j.daily.wave_height_max[1])+' metro.');
  }).catch(function(){ diz(q,'Não consegui ler os sensores do mar, senhor.'); });
}
$('palmabtn').onclick=palmas;
$('cavebtn').onclick=caverna;
var comandoMemoria=alfred;
alfred=function(q){
  var t=q.replace(/^(alfred|jarvis)[, ]*/i,'').trim(), m, l=JSON.parse(ler('tarefas')||'[]');
  function salva(){ gravar('tarefas',JSON.stringify(l)); }
  if(m=t.match(/^(?:adicione?|adicionar|nova) (?:a )?tarefa:? (.+)/i)){ l.push(m[1]); salva(); return diz(q,'Tarefa '+l.length+' registrada, senhor.'); }
  if(/(minhas|ler|listar?|quais) .*tarefas/i.test(t)) return diz(q,l.length?l.map(function(x,i){return (i+1)+': '+x}).join('. '):'Nenhuma tarefa pendente, senhor.');
  if(m=t.match(/^(?:conclu\S+|remov\S+|apag\S+) (?:a )?tarefa (\d+|um|uma|dois|duas|três)/i)){ var n=+m[1]||{um:1,uma:1,dois:2,duas:2,'três':3}[m[1].toLowerCase()]; if(!l[n-1]) return diz(q,'Não encontrei essa tarefa.'); var x=l.splice(n-1,1); salva(); return diz(q,'Concluída: '+x[0]); }
  if(/modo caverna/i.test(t)) return caverna();
  if(/\b(ondas?|mar)\b/i.test(t)) return mar(q);
  comandoMemoria(q);
};

/* ===== música própria, guardada só neste navegador ===== */
function banco(f){ var r=indexedDB.open('alfred',1); r.onupgradeneeded=function(){r.result.createObjectStore('m')}; r.onsuccess=function(){f(r.result.transaction('m','readwrite').objectStore('m'))}; }
function usaFaixa(b){ audio.src=URL.createObjectURL(b); }
$('faixabtn').onclick=function(){ $('faixa').click(); };
$('faixa').onchange=function(){ var f=this.files[0]; if(!f) return; usaFaixa(f); audio.volume=1; audio.play().catch(function(e){ typeAnswer('NÃO CONSEGUI TOCAR: '+e.message); }); banco(function(s){s.put(f,'faixa')}); typeAnswer('FAIXA CARREGADA: '+f.name); };
setTimeout(function(){ banco(function(s){ var g=s.get('faixa'); g.onsuccess=function(){ if(g.result) usaFaixa(g.result); }; }); },1500);

/* ===== bom dia, estudo, tradutor, radar e quiz ===== */
function radar(){
  var r=$('radar'), abrir=r.style.display==='none';
  r.style.display=abrir?'block':'none';
  r.innerHTML=abrir?'<iframe title="Radar de chuva" style="width:100%;height:100%;border:0" src="https://embed.windy.com/embed2.html?lat=-28.24&lon=-48.67&zoom=7&overlay=radar"></iframe>':'';
}
$('radarbtn').onclick=radar;
var estudo=null;
function estudar(q,min){
  clearInterval(estudo); var fim=Date.now()+min*60000;
  estudo=setInterval(function(){
    var s=Math.max(0,Math.round((fim-Date.now())/1000));
    $('cq').textContent='ESTUDO > '+Math.floor(s/60)+':'+('0'+s%60).slice(-2);
    if(!s){ clearInterval(estudo); diz('estudo','Tempo de estudo encerrado, senhor. Descanse cinco minutos.'); }
  },1000);
  diz(q,'Cronômetro de '+min+' minutos iniciado. Bons estudos, senhor.');
}
var IDIOMAS={ingles:['en','en-US'],espanhol:['es','es-ES'],frances:['fr','fr-FR'],italiano:['it','it-IT'],alemao:['de','de-DE']};
function traduzir(q,texto,id){
  rede('https://api.mymemory.translated.net/get?langpair=pt-BR|'+id[0]+'&q='+encodeURIComponent(texto))
  .then(function(r){return r.json()}).then(function(j){
    var t=j.responseData.translatedText; typeAnswer(t); speechSynthesis.cancel();
    var u=new SpeechSynthesisUtterance(t); u.lang=id[1]; speechSynthesis.speak(u);
  }).catch(function(){ diz(q,'O tradutor não respondeu, senhor.'); });
}
var PERGUNTAS=[['Qual é o maior planeta do sistema solar?','jupiter'],['Em que cidade fictícia vive o Batman?','gotham'],['Qual é a capital de Santa Catarina?','florianopolis'],['Quanto é sete vezes oito?','56|cinquenta e seis'],['Qual é o maior oceano da Terra?','pacifico'],['Qual gás as plantas absorvem do ar?','carbonico|carbono|co2']];
var quiz=null, pontos=0, num=0;
function pergunta(intro){ quiz=PERGUNTAS[num%PERGUNTAS.length]; diz('quiz',intro+quiz[0]); }
var comandoExtra=alfred;
alfred=function(q){
  var t=q.replace(/^(alfred|jarvis)[, ]*/i,'').trim(), s=t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''), m;
  if(quiz){
    if(/(parar|sair|encerrar)/.test(s)){ quiz=null; return diz(q,'Jogo encerrado. Pontos: '+pontos); }
    var ok=new RegExp(quiz[1]).test(s); if(ok) pontos++;
    var certa=quiz[1].split('|')[0]; num++;
    return pergunta((ok?'Correto. ':'Errado, era '+certa+'. ')+'Pontos: '+pontos+'. Próxima: ');
  }
  if(/(jogo|quiz|perguntas e respostas)/.test(s)){ pontos=0; num=0; return pergunta('Vamos lá, senhor. Aperte falar para responder. '); }
  if(/^bom dia/.test(s)){
    var l=JSON.parse(ler('tarefas')||'[]');
    var resto=' Tarefas: '+(l.length?l.join(', '):'nenhuma pendente')+'.';
    return rede('https://marine-api.open-meteo.com/v1/marine?latitude=-28.24&longitude=-48.63&current=wave_height').then(function(r){return r.json()}).then(function(j){return ' Ondas de '+String(j.current.wave_height).replace('.',',')+' metro.'}).catch(function(){return ''}).then(function(o){ diz(q,'Bom dia, senhor. '+weatherSpeech()+o+resto); });
  }
  if(/(parar|cancelar) (o )?(estudo|cronometro)/.test(s)){ clearInterval(estudo); return diz(q,'Cronômetro cancelado.'); }
  if((m=s.match(/(?:estudar|estudo|cronometro)\D*(\d+)? ?(?:min)?/))&&/^(iniciar|comecar|modo|vou|cronometro|estudar)/.test(s)) return estudar(q,+m[1]||25);
  if(m=s.match(/^traduz\w* (?:para|pra|em) (?:o )?(ingles|espanhol|frances|italiano|alemao):? /)) return traduzir(q,t.slice(m[0].length),IDIOMAS[m[1]]);
  if(/radar|mapa da chuva/.test(s)) return radar();
  comandoExtra(q);
};

/* ===== texto, agenda, alerta de surf e contas ===== */
$('caixa').onsubmit=function(e){ e.preventDefault(); var v=$('txt').value.trim(); $('txt').value=''; if(v) alfred(v); };
$('txt').onkeydown=function(e){ e.stopPropagation(); };
function agenda(){ return JSON.parse(ler('agenda')||'[]'); }
function quando(d){ return new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}); }
setInterval(function(){
  var a=agenda(), agora=Date.now();
  a.forEach(function(x){ if(!x.ok&&x.d<=agora){ x.ok=true; gravar('agenda',JSON.stringify(a)); diz('agenda','Senhor, compromisso agora: '+x.n); } });
},20000);
var ultimoSurf=0;
function surf(){
  rede('https://marine-api.open-meteo.com/v1/marine?latitude=-28.24&longitude=-48.63&current=wave_height,wave_period')
  .then(function(r){return r.json()}).then(function(j){
    var h=j.current.wave_height, t=j.current.wave_period;
    if(h>=0.8&&h<=2&&t>=8&&!speaking&&Date.now()-ultimoSurf>108e5){ ultimoSurf=Date.now(); diz('alerta de surf','Senhor, a previsão indica boas ondas: '+String(h).replace('.',',')+' metro, período de '+Math.round(t)+' segundos. Confira o mar antes de entrar.'); }
  }).catch(function(){});
}
setTimeout(surf,20000); setInterval(surf,18e5);
var comandoAgenda=alfred;
alfred=function(q){
  var t=q.replace(/^(alfred|jarvis)[, ]*/i,'').trim(), m, a=agenda();
  if(m=t.match(/^(?:agendar?|marcar?) (.+?) (hoje|amanh[ãa]|dia \d{1,2}) (?:[àa]s )?(\d{1,2})(?:[h:](\d\d)?)?(?: horas?)?\.?$/i)){
    var d=new Date(), dia=m[2].toLowerCase();
    if(/^amanh/.test(dia)) d.setDate(d.getDate()+1);
    else if(/^dia/.test(dia)){ var n=+dia.slice(4); if(n<d.getDate()) d.setMonth(d.getMonth()+1,n); else d.setDate(n); }
    d.setHours(+m[3],+m[4]||0,0,0);
    a.push({n:m[1],d:+d}); a.sort(function(x,y){return x.d-y.d}); gravar('agenda',JSON.stringify(a));
    return diz(q,'Agendado: '+m[1]+', '+quando(d)+'. Mantenha o painel aberto para o aviso.');
  }
  if(/(minha agenda|meus compromissos)/i.test(t)){ var f=a.filter(function(x){return !x.ok}); return diz(q,f.length?f.map(function(x){return quando(x.d)+', '+x.n}).join('. '):'Agenda livre, senhor.'); }
  if(/(limpar|apagar) (a )?agenda/i.test(t)){ gravar('agenda','[]'); return diz(q,'Agenda limpa.'); }
  if(m=t.match(/^(?:quanto [ée] )?(\d+(?:,\d+)?) ?(\+|mais|-|menos|x|\*|vezes|\/|dividido por) ?(\d+(?:,\d+)?)\??$/i)){
    var x=+m[1].replace(',','.'), y=+m[3].replace(',','.'), o=m[2].toLowerCase();
    var res=/\+|mais/.test(o)?x+y:/-|menos/.test(o)?x-y:/x|\*|vezes/.test(o)?x*y:x/y;
    return diz(q,isFinite(res)?'O resultado é '+String(Math.round(res*1e6)/1e6).replace('.',',')+', senhor.':'Não é possível dividir por zero.');
  }
  comandoAgenda(q);
};

(function(){
  var b=$('micbtn'), m=$('menu'), botao=document.createElement('span');
  botao.className='abtn'; botao.textContent='MENU'; b.parentNode.insertBefore(botao,b.nextSibling);
  ['appsbtn','musbtn','vozbtn','faixabtn','radarbtn','palmabtn','cavebtn'].forEach(function(id){ if($(id)) m.appendChild($(id)); });
  botao.onclick=function(){ m.classList.toggle('aberto'); };
  m.addEventListener('click',function(){ m.classList.remove('aberto'); });
})();

/* ===== inicialização, telemetria real e sons ===== */
(function(){
  var linhas=['> COMPUTADOR DA CAVERNA // A.L.F.R.E.D','> verificando núcleo ........ OK','> sensores de clima ........ OK','> sensores do mar .......... OK','> canal de voz ............. OK','','> Toque para iniciar, senhor.'], i=0, b=$('boot2');
  var t=setInterval(function(){ b.textContent+=linhas[i++]+'\n'; if(i===linhas.length) clearInterval(t); },300);
  b.onclick=function(){ clearInterval(t); b.remove(); bip(440); setTimeout(function(){bip(880)},120); speak('Sistemas operacionais. Às suas ordens, senhor.'); };
  var inicio=Date.now();
  setInterval(function(){
    var s=Math.floor((Date.now()-inicio)/1000);
    var pend=JSON.parse(ler('tarefas')||'[]').length;
    $('tele').textContent='REDE      '+(navigator.onLine?'ONLINE':'SEM SINAL')+'\nSESSÃO    '+Math.floor(s/60)+'m '+(s%60)+'s\nTAREFAS   '+pend+'\nCOORD     28.24 S  48.67 O';
  },1000);
})();
var sons=null;
function bip(f){
  try{ sons=sons||new AudioContext(); var o=sons.createOscillator(), g=sons.createGain(); o.frequency.value=f; g.gain.setValueAtTime(.05,sons.currentTime); g.gain.exponentialRampToValueAtTime(.001,sons.currentTime+.1); o.connect(g); g.connect(sons.destination); o.start(); o.stop(sons.currentTime+.1); }catch(e){}
}
document.addEventListener('click',function(e){ if(e.target.closest('.abtn,#caixa button')) bip(660); });

/* ===== alerta, ondas sonoras, tela cheia, contagem, gráfico, placar e modo jogo ===== */
for(var k=0;k<24;k++){ var bar=document.createElement('i'); bar.style.animationDelay=(k%7)*0.08+'s'; $('ondas').appendChild(bar); }
setInterval(function(){ $('ondas').classList.toggle('on',speaking); },150);
function alerta(q){ var on=document.documentElement.classList.toggle('alerta'); bip(on?220:660); diz(q,on?'Modo alerta ativado, senhor.':'Alerta encerrado.'); }
function telaCheia(){ if(document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function(){ typeAnswer('APERTE F11, SENHOR.'); }); }
function grafico(){
  var g=$('graf'); if(g.style.display==='block'){ g.style.display='none'; return; }
  g.style.display='block'; g.textContent='CARREGANDO SENSORES...';
  rede('https://marine-api.open-meteo.com/v1/marine?latitude=-28.24&longitude=-48.63&hourly=wave_height&forecast_hours=12&timezone=America%2FSao_Paulo').then(function(r){return r.json()}).then(function(j){
    var v=j.hourly.wave_height, max=Math.max.apply(null,v)||1;
    g.innerHTML='ONDAS // PRÓXIMAS 12 HORAS (m)<svg viewBox="0 0 600 220" style="width:100%;height:85%">'+v.map(function(h,i){var a=h/max*160;return '<rect x="'+(i*50+10)+'" y="'+(190-a)+'" width="30" height="'+a+'" fill="#3c82f0"/><text x="'+(i*50+25)+'" y="'+(182-a)+'" fill="#d7e8ff" font-size="13" text-anchor="middle">'+h+'</text><text x="'+(i*50+25)+'" y="210" fill="#8fbcff" font-size="13" text-anchor="middle">'+j.hourly.time[i].slice(11,13)+'h</text>';}).join('')+'</svg>';
  }).catch(function(){ g.textContent='SEM DADOS DO MAR.'; });
}
$('graf').onclick=grafico;
function diasAte(d,m){ var h=new Date(); h.setHours(0,0,0,0); var a=new Date(h.getFullYear(),m-1,d); if(a<h) a.setFullYear(a.getFullYear()+1); return Math.round((a-h)/864e5); }
function placar(){ var lim=Date.now()-6048e5; return JSON.parse(ler('estudos')||'[]').filter(function(x){return x.d>lim}).reduce(function(s,x){return s+x.m},0); }
var minutosAtuais=0, estudarBase=estudar;
estudar=function(q,min){ minutosAtuais=min; estudarBase(q,min); };
var dizBase=diz;
diz=function(q,a){
  if(q==='estudo'){ var l=JSON.parse(ler('estudos')||'[]'); l.push({d:Date.now(),m:minutosAtuais}); gravar('estudos',JSON.stringify(l.slice(-200))); }
  if(pontos>(+ler('recorde')||0)){ gravar('recorde',String(pontos)); a='Novo recorde! '+a; }
  dizBase(q,a);
};
[['Qual planeta é conhecido como planeta vermelho?','marte'],['Quem é o mordomo do Batman?','alfred'],['Quantos lados tem um hexágono?','seis|6'],['Qual é o símbolo químico da água?','h2o|h 2 o|agagadoisso'],['Em que continente fica o Egito?','africa'],['Qual é o maior animal do planeta?','baleia']].forEach(function(x){ PERGUNTAS.push(x); });
function modoJogo(q){ audio.play().catch(function(){}); diz(q,'Modo jogo ativado. Bom divertimento, senhor.'); setTimeout(function(){ location.href='steam://open/main'; },1500); }
[['ALERTA',function(){alerta('modo alerta')}],['TELA CHEIA',telaCheia],['GRÁFICO',grafico],['MODO JOGO',function(){modoJogo('modo jogo')}]].forEach(function(x){ var s=document.createElement('span'); s.className='abtn'; s.textContent=x[0]; s.onclick=x[1]; $('menu').appendChild(s); });
setInterval(function(){ $('tele').textContent+='\nANO NOVO  '+diasAte(1,1)+' dias\nESTUDO 7D '+placar()+' min\nRECORDE   '+(+ler('recorde')||0); },1000);
var comandoFinal=alfred;
alfred=function(q){
  var s=q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/^(alfred|jarvis)[, ]*/,''), m;
  if(/(modo )?alerta/.test(s)) return alerta(q);
  if(/modo jogo/.test(s)) return modoJogo(q);
  if(/grafico/.test(s)) return grafico();
  if(/ano novo/.test(s)) return diz(q,'Faltam '+diasAte(1,1)+' dias para o Ano Novo, senhor.');
  if(m=s.match(/(?:faltam?|contagem).*?(\d{1,2})\/(\d{1,2})/)) return diz(q,'Faltam '+diasAte(+m[1],+m[2])+' dias, senhor.');
  if(/placar|horas estudadas|quanto (eu )?estudei/.test(s)){ var min=placar(); return diz(q,'Nos últimos 7 dias: '+Math.floor(min/60)+' horas e '+(min%60)+' minutos de estudo.'); }
  if(/recorde/.test(s)) return diz(q,'Seu recorde no jogo é '+(+ler('recorde')||0)+' pontos.');
  comandoFinal(q);
};

/* ===== água, frase do dia, histórico, backup e partículas ===== */
var agua=null, estudarComAgua=estudar;
estudar=function(q,min){
  clearInterval(agua); estudarComAgua(q,min); var fim=Date.now()+min*60000;
  agua=setInterval(function(){ if(Date.now()>=fim-60000||!estudo) return clearInterval(agua); if(!speaking) speak('Senhor, hora de beber água.'); },20*60000);
};
var FRASES=['Disciplina hoje, liberdade amanhã.','Um passo pequeno ainda é um passo.','Quem treina no calmo aguenta a onda grande.','Comece antes de se sentir pronto.','Constância vence pressa.','Errar faz parte de aprender.','Descansar também é estratégia.'];
var frase=FRASES[Math.floor(Date.now()/864e5)%FRASES.length];
var dizHist=diz;
diz=function(q,a){ var h=JSON.parse(ler('historico')||'[]'); h.push({q:q,a:a}); gravar('historico',JSON.stringify(h.slice(-40))); dizHist(q,a); };
function historico(){ var e=$('hist'); if(e.style.display==='block'){ e.style.display='none'; return; } var h=JSON.parse(ler('historico')||'[]'); e.style.display='block'; e.textContent='HISTÓRICO (clique para fechar)\n\n'+(h.map(function(x){return 'VOCÊ > '+x.q+'\nALFRED > '+x.a}).join('\n\n')||'Vazio.'); e.scrollTop=e.scrollHeight; }
$('hist').onclick=historico;
function backup(){ var d={tarefas:JSON.parse(ler('tarefas')||'[]'),agenda:JSON.parse(ler('agenda')||'[]')}; var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'})); a.download='alfred-backup.json'; a.click(); typeAnswer('BACKUP SALVO EM DOWNLOADS, SENHOR.'); }
[['HISTÓRICO',historico],['BACKUP',backup]].forEach(function(x){ var s=document.createElement('span'); s.className='abtn'; s.textContent=x[0]; s.onclick=x[1]; $('menu').appendChild(s); });
var comandoHist=alfred;
alfred=function(q){ if(/hist[óo]rico/i.test(q)) return historico(); if(/backup/i.test(q)) return backup(); comandoHist(q); };
setTimeout(function(){ var b=$('boot2'); if(b) b.textContent+='\n\n> FRASE DO DIA: '+frase; },2600);
(function(){
  var c=$('fx'), x=c.getContext('2d'), P=[];
  function medir(){ c.width=innerWidth; c.height=innerHeight; } medir(); onresize=medir;
  for(var i=0;i<60;i++) P.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,vx:Math.random()-.5,vy:Math.random()-.5});
  (function anima(){
    x.clearRect(0,0,c.width,c.height); x.fillStyle='#5f93e8';
    P.forEach(function(a,i){
      a.x=(a.x+a.vx*.4+c.width)%c.width; a.y=(a.y+a.vy*.4+c.height)%c.height; x.fillRect(a.x,a.y,2,2);
      for(var j=i+1;j<P.length;j++){ var d=Math.hypot(a.x-P[j].x,a.y-P[j].y); if(d<130){ x.strokeStyle='rgba(60,130,240,'+(1-d/130)*.35+')'; x.beginPath(); x.moveTo(a.x,a.y); x.lineTo(P[j].x,P[j].y); x.stroke(); } }
    });
    setTimeout(function(){ requestAnimationFrame(anima); },40);
  })();
})();
