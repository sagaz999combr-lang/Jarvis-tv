(function(){
  function novo(tag,id,html){ var e=document.createElement(tag); e.id=id; if(html) e.innerHTML=html; document.body.appendChild(e); return e; }
  function botao(n,f){ var b=document.createElement('button'); b.className='abtn'; b.textContent=n; b.onclick=f; $('micbtn').parentNode.insertBefore(b,$('micbtn')); }
  function lista(k){ try{return JSON.parse(ler(k)||'[]')}catch(e){return []} }

  /* estrelas e galáxias, em alta resolução */
  var f=document.createElement('canvas'); f.id='cosmos'; document.body.insertBefore(f,document.body.firstChild);
  function ceu(){
    var d=Math.min(devicePixelRatio||1,3), W=f.width=innerWidth*d, H=f.height=innerHeight*d, g=f.getContext('2d'), i,k;
    [[.2,.25,'90,60,255'],[.82,.7,'0,170,255'],[.72,.15,'200,60,200']].forEach(function(n){
      var cx=n[0]*W, cy=n[1]*H, R=W*.14, gr=g.createRadialGradient(cx,cy,0,cx,cy,R);
      gr.addColorStop(0,'rgba('+n[2]+',.3)'); gr.addColorStop(1,'rgba('+n[2]+',0)'); g.fillStyle=gr; g.fillRect(0,0,W,H);
      for(k=0;k<700;k++){ var r=Math.random()*R*.8, a=r/R*7+(k%3)*2.09+Math.random()*.5; g.fillStyle='rgba(215,230,255,'+Math.random()*.8+')'; g.fillRect(cx+Math.cos(a)*r,cy+Math.sin(a)*r*.45,d,d); }
    });
    for(i=0;i<1400;i++){ g.fillStyle='rgba(255,255,255,'+Math.random()*.8+')'; var s=(Math.random()<.04?2.2:1)*d*.8; g.fillRect(Math.random()*W,Math.random()*H,s,s); }
  }
  ceu(); addEventListener('resize',ceu);

  /* segundo cérebro em 3D */
  var cb=novo('div','cerebro','<canvas></canvas><div id="cinfo">ARRASTE PARA GIRAR // RODA OU DUAS PINÇAS PARA APROXIMAR</div><button class="abtn" id="cfechar">FECHAR</button>');
  var cv=cb.firstChild, cx=cv.getContext('2d'), nos=[], rx=-.3, ry=0, arr=null;
  window.zoomCerebro=1;
  function montar(){
    nos=[];
    var grupos=[['TAREFAS','#3dffb0',lista('tarefas')],['AGENDA','#ffb547',lista('agenda').map(function(a){return a.n})],['NOTAS','#ff7ad9',ler('notas').split('. ').filter(Boolean)],['MEMÓRIA','#a46bff',ler('fatos').split('. ').filter(Boolean)],['MAR','#35d6ff',['ondas','surf','vento']],['MUNDO','#7ee8ff',['notícias','finanças','clima']]];
    grupos.forEach(function(gp,i){
      var a=i/6*6.283, c={x:Math.cos(a),y:(i%2?.45:-.45),z:Math.sin(a),c:gp[1],t:gp[0],r:8}; nos.push(c);
      for(var j=0;j<28;j++){ var item=gp[2][j]; nos.push({x:c.x+(Math.random()-.5)*.8,y:c.y+(Math.random()-.5)*.8,z:c.z+(Math.random()-.5)*.8,c:gp[1],t:item?String(item).slice(0,28):'',r:item?4:1.6,pai:c}); }
    });
  }
  var brilhos={}, rodando=false;
  function brilho(c){
    if(brilhos[c]) return brilhos[c];
    var s=document.createElement('canvas'); s.width=s.height=64; var g=s.getContext('2d'), r=g.createRadialGradient(32,32,0,32,32,32);
    r.addColorStop(0,'#fff'); r.addColorStop(.25,c); r.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=r; g.fillRect(0,0,64,64);
    return brilhos[c]=s;
  }
  function desenhar(){
    if(cb.className!=='on'){ rodando=false; return; }
    var d=1, W=innerWidth, H=innerHeight;
    if(cv.width!==W||cv.height!==H){ cv.width=W; cv.height=H; }
    cx.globalCompositeOperation='source-over'; cx.clearRect(0,0,W,H);
    var E=Math.min(W,H)*.3*window.zoomCerebro;
    if(!arr) ry+=.003;
    nos.forEach(function(n){
      var x=n.x*Math.cos(ry)+n.z*Math.sin(ry), z=n.z*Math.cos(ry)-n.x*Math.sin(ry), y=n.y*Math.cos(rx)-z*Math.sin(rx); z=n.y*Math.sin(rx)+z*Math.cos(rx);
      n.p=3/(3+z); n.px=W/2+x*E*n.p; n.py=H/2+y*E*n.p;
    });
    cx.globalCompositeOperation='lighter';
    nos.forEach(function(n){
      var o=n.pai||nos[0]; cx.strokeStyle=n.c; cx.globalAlpha=.22; cx.beginPath(); cx.moveTo(n.px,n.py); cx.lineTo(o.px,o.py); cx.stroke();
      cx.globalAlpha=1; var t=Math.max(3,n.r*n.p*4); cx.drawImage(brilho(n.c),n.px-t/2,n.py-t/2,t,t);
      if(n.t){ cx.fillStyle='#e8f6ff'; cx.font=(n.pai?11:15)*d+'px sans-serif'; cx.fillText(n.t,n.px+10*d,n.py); }
    });
    requestAnimationFrame(desenhar);
  }
  function cerebro(){ montar(); cb.className='on'; if(!rodando){ rodando=true; desenhar(); } }
  setInterval(function(){ document.body.classList.toggle('telacheia',['cerebro','globo','mapa'].some(function(i){return $(i)&&$(i).className==='on'})); },300);
  cv.onpointerdown=function(e){ arr=[e.clientX,e.clientY]; };
  cv.onpointermove=function(e){ if(!arr) return; ry+=(e.clientX-arr[0])*.006; rx+=(e.clientY-arr[1])*.006; arr=[e.clientX,e.clientY]; };
  addEventListener('pointerup',function(){ arr=null; });
  cv.onwheel=function(e){ window.zoomCerebro=Math.min(3,Math.max(.4,window.zoomCerebro-e.deltaY*.001)); };
  $('cfechar').onclick=function(){ cb.className=''; };

  /* mapa de Imbituba (posições aproximadas) */
  var mp=novo('div','mapa','<div id="mtela"></div><button class="abtn" id="mfechar">FECHAR</button>'), leaf=null;
  $('mfechar').onclick=function(){ mp.className=''; };
  function mapa(){
    mp.className='on';
    function monta(){
      if(leaf) return leaf.invalidateSize();
      leaf=L.map('mtela').setView([-28.22,-48.67],12);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© OpenStreetMap'}).addTo(leaf);
      [['Praia do Rosa (tem câmera)',-28.128,-48.642,'https://www.janelas.tv.br/camera-ao-vivo/sc/imbituba/rosa/'],['Ibiraquera',-28.150,-48.650],['Praia da Vila',-28.233,-48.655],['Centro',-28.240,-48.670],['Itapirubá',-28.335,-48.705]].forEach(function(p){
        L.circleMarker([p[1],p[2]],{color:'#0057ff',radius:9}).addTo(leaf).bindPopup(p[0]+(p[3]?'<br><a href="'+p[3]+'" target="_blank">abrir câmera</a>':''));
      });
    }
    if(window.L) return setTimeout(monta,50);
    var c=document.createElement('link'); c.rel='stylesheet'; c.href='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'; document.head.appendChild(c);
    var s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'; s.onload=monta; document.head.appendChild(s);
  }

  /* alerta de ressaca e vento forte (estimativa, não é aviso oficial) */
  var avisado='';
  function ressaca(falar,q){
    var u=['https://marine-api.open-meteo.com/v1/marine?latitude=-28.24&longitude=-48.63&daily=wave_height_max','https://api.open-meteo.com/v1/forecast?latitude=-28.24&longitude=-48.67&daily=wind_gusts_10m_max'];
    Promise.all(u.map(function(x){return fetch(x+'&forecast_days=2&timezone=America%2FSao_Paulo').then(function(r){return r.json()})})).then(function(r){
      var o=Math.max.apply(null,r[0].daily.wave_height_max), v=Math.max.apply(null,r[1].daily.wind_gusts_10m_max), al=[];
      if(o>=2) al.push('ondas de até '+String(o).replace('.',',')+' metros');
      if(v>=50) al.push('rajadas de até '+Math.round(v)+' quilômetros por hora');
      if(al.length && (falar||avisado!==new Date().toDateString()) && !speaking){ avisado=new Date().toDateString(); diz(q||'alerta','Atenção, senhor: '+al.join(' e ')+' previstas até amanhã. Confira a Defesa Civil.'); }
      else if(falar) diz(q,'Sem sinal de ressaca ou vento forte até amanhã, senhor.');
    }).catch(function(){ if(falar) diz(q,'Sem sinal dos sensores, senhor.'); });
  }
  setTimeout(ressaca,45000); setInterval(ressaca,3600000);

  /* apresentação */
  function apresentar(){
    var passos=[[0,function(){diz('apresentação','Olá. Eu sou o Alfred, o assistente do senhor Davi, em Imbituba.')}],[8,function(){cerebro();speak('Este é o segundo cérebro: tarefas, notas e memórias.')}],[18,function(){cb.className='';mapa();speak('Este é o mapa de Imbituba.')}],[27,function(){mp.className='';alfred('globo')}],[36,function(){$('gfechar').click();diz('apresentação','Apresentação encerrada, senhor.')}]];
    passos.forEach(function(p){ setTimeout(p[1],p[0]*1000); });
  }

  /* WhatsApp: abre a mensagem pronta, você confirma o envio */
  function zap(q){
    var m=q.match(/salv\w* contato (.+?) ([\d\s()+-]{10,})$/i), c=lista('contatos');
    if(m){ var num=m[2].replace(/\D/g,''); if(num.length<12) num='55'+num; c.push([m[1].toLowerCase().trim(),num]); gravar('contatos',JSON.stringify(c)); diz('salvar contato','Contato salvo, senhor.'); return true; }
    m=q.match(/(?:mensagem|zap|whats\w*) (?:para|pra) ([^:,]+)[:,] *(.+)/i);
    if(!m) return false;
    var a=c.filter(function(x){return x[0]===m[1].toLowerCase().trim()}).pop();
    if(!a){ diz(q,'Não tenho esse contato. Diga: salvar contato, o nome e o número com DDD.'); return true; }
    var url='https://wa.me/'+a[1]+'?text='+encodeURIComponent(m[2]);
    if(!window.open(url,'_blank')) typeAnswer('O NAVEGADOR BLOQUEOU. PERMITA POP-UPS PARA ESTE SITE.');
    else diz('whatsapp','Mensagem pronta, senhor. Confirme o envio no WhatsApp.');
    return true;
  }

  botao('CÉREBRO',cerebro); botao('MAPA',mapa);
  window.fecharTudo=function(){ ['cerebro','mapa','olho','globo','ajuda','semana'].forEach(function(i){ if($(i)) $(i).className=''; }); };
  window.abrirCerebro=cerebro;
  var base=alfred;
  alfred=function(q){
    var t=q.replace(/^(alfred|jarvis)[, ]*/i,'');
    if(zap(t)) return;
    if(/c[eé]rebro/i.test(t)) return cerebro();
    if(/^(abr\w+ )?(o )?mapa/i.test(t)) return mapa();
    if(/ressaca|vento forte/i.test(t)) return ressaca(true,q);
    if(/apresenta(ção|cao|r)|se apresente/i.test(t)) return apresentar();
    base(q);
  };
})();
