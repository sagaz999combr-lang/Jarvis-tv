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

  /* segundo cérebro: nuvem de partículas em forma de cérebro */
  var cb=novo('div','cerebro','<canvas></canvas><div id="cinfo">ARRASTE PARA GIRAR // RODA OU DUAS PINÇAS PARA APROXIMAR</div><button class="abtn" id="cfechar">FECHAR</button>');
  var cv=cb.firstChild, cx=cv.getContext('2d'), pts=[], rot=[], rx=-.12, ry=1.05, arr=null, rodando=false;
  window.zoomCerebro=1;
  var CORES=['#2f6bff','#35d6ff','#3dffb0','#a46bff','#ff5ad0','#8fe36b','#2a7fc4'];
  (function(){
    var i,u,v,x,y,z,f,dx,dy,dz,lado,n=0;
    function cor(y,z){ return z>.38?0:z<-.55?3:y>.12?2:y<-.42?1:4; } /* lobos */
    /* hemisférios: só as cristas das dobras, o que deixa os sulcos escuros */
    for(i=0;i<90000 && n<13000;i++){
      lado=i%2?1:-1; u=Math.random()*6.283; v=Math.acos(2*Math.random()-1);
      dx=Math.abs(Math.sin(v)*Math.cos(u)); dy=Math.cos(v); dz=Math.sin(v)*Math.sin(u);
      f=Math.sin(11*dz+2.6*Math.sin(7*dy+2*dx*lado))+Math.sin(10*dy+2.4*Math.sin(8*dz+3*dx))*.8;
      if(Math.abs(f)>.34) continue;
      x=lado*(.035+dx*.62); y=dy*(dy>0?.42:.72)-.18; z=dz*1.05;
      if(dy>0) y+=.24*Math.exp(-Math.pow((dz-.18)/.32,2))*Math.min(1,dy*3); /* lobo temporal */
      pts.push([x,y,z,cor(y,z)]); n++;
    }
    /* cerebelo, em faixas finas */
    for(i=0;i<2600;i++){ u=Math.random()*6.283; v=Math.acos(2*Math.random()-1); y=Math.round(Math.cos(v)*9)/9;
      pts.push([Math.sin(v)*Math.cos(u)*.45,.34+y*.24,-.62+Math.sin(v)*Math.sin(u)*.36,5]); }
    /* tronco */
    for(i=0;i<900;i++){ u=Math.random()*6.283; f=Math.random(); v=.13-.06*f;
      pts.push([Math.cos(u)*v,.22+f*.72,-.2-f*.18+Math.sin(u)*v,3]); }
    /* busto: cabeça, pescoço, ombros e peito */
    for(i=0;i<3200;i++){ u=i*2.39996; v=Math.acos(1-2*(i+.5)/3200); x=Math.sin(v)*Math.cos(u)*.98; y=Math.cos(v)*1.2+.02; z=Math.sin(v)*Math.sin(u)*1.25;
      if(z>1&&Math.abs(x)<.16&&y>0&&y<.55) z+=.22*(y/.55); pts.push([x,y,z,6]); }
    for(i=0;i<5200;i++){ u=Math.random()*6.283; y=.95+Math.random()*2.1; f=Math.max(0,Math.min(1,(y-1.65)/.7)); f=Math.sin(f*1.5708);
      y=Math.round(y*22)/22; pts.push([Math.cos(u)*(.46+1.7*f),y,Math.sin(u)*(.5+.3*f)-.15,6]); }
  })();
  function rotulos(){
    var g=[['TAREFAS',lista('tarefas')],['AGENDA',lista('agenda').map(function(a){return a.n})],['NOTAS',ler('notas').split('. ')],['MEMÓRIA',ler('fatos').split('. ')],['MAR',[]],['MUNDO',[]]];
    var pos=[[-.95,-.45,.35],[.95,-.45,.35],[-.9,0,-.55],[.9,0,-.55],[-.45,-.85,0],[.45,.25,.8]];
    rot=g.map(function(a,i){ return {p:pos[i],c:CORES[i],t:a[0],sub:a[1].filter(Boolean).slice(0,2).map(function(s){return String(s).slice(0,30)})}; });
  }
  function desenhar(){
    if(cb.className!=='on'){ rodando=false; return; }
    var W=innerWidth,H=innerHeight,E=Math.min(W,H)*.21*window.zoomCerebro, t=Date.now()/1000;
    if(cv.width!==W||cv.height!==H){ cv.width=W; cv.height=H; }
    if(!arr) ry+=.003;
    var a=Math.cos(ry),b=Math.sin(ry),c=Math.cos(rx),d=Math.sin(rx);
    function proj(p){ var py=p[1]-.85, x=p[0]*a+p[2]*b, z=p[2]*a-p[0]*b, y=py*c-z*d; z=py*d+z*c; var k=3/(3+z); return [W/2+x*E*k,H/2+y*E*k,k,z]; }
    cx.globalCompositeOperation='source-over'; cx.clearRect(0,0,W,H); cx.globalCompositeOperation='lighter';
    var tela=pts.map(proj);
    CORES.forEach(function(cor,n){
      cx.fillStyle=cor;
      [[.18,1.4],[.85,2.3]].forEach(function(f,lado){ /* atrás apagado, frente forte: dá volume */
        cx.globalAlpha=n===6?f[0]*.6:f[0];
        for(var i=0;i<pts.length;i++) if(pts[i][3]===n && (tela[i][3]<0)===(lado===1)){ var q=tela[i], s=q[2]*f[1]; cx.fillRect(q[0],q[1],s,s); }
      });
    });
    cx.globalAlpha=.9; cx.fillStyle='#fff';
    for(var i=0;i<60;i++){ var q=tela[(i*149+Math.floor(t*3+i)*37)%pts.length]; cx.fillRect(q[0]-1,q[1]-1,3,3); }
    cx.strokeStyle='#bfefff'; cx.globalAlpha=.16; cx.beginPath();
    for(i=0;i<40;i++){ var m=tela[(i*211)%pts.length], n2=tela[(i*587+90)%pts.length]; cx.moveTo(m[0],m[1]); cx.quadraticCurveTo(W/2,H/2-E*.2,n2[0],n2[1]); }
    cx.stroke();
    rot.forEach(function(r){
      var q=proj(r.p); cx.globalAlpha=q[3]>0.4?.45:1; cx.fillStyle=r.c; cx.beginPath(); cx.arc(q[0],q[1],5*q[2],0,7); cx.fill();
      cx.fillStyle='#e8f6ff'; cx.font='13px sans-serif'; cx.fillText(r.t,q[0]+10,q[1]+4);
      cx.font='11px sans-serif'; r.sub.forEach(function(s,i){ cx.fillText(s,q[0]+10,q[1]+19+i*13); });
    });
    /* mira e leituras ao redor */
    cx.strokeStyle='#35d6ff'; cx.lineWidth=1;
    [1.45,1.6].forEach(function(k,i){ cx.globalAlpha=.25; cx.setLineDash(i?[2,10]:[60,30]); cx.lineDashOffset=t*(i?-14:9); cx.beginPath(); cx.arc(W/2,H/2,E*k,0,7); cx.stroke(); });
    cx.setLineDash([]); cx.globalAlpha=.8; cx.fillStyle='#7ee8ff'; cx.font='12px monospace';
    ['CÓRTEX // ATIVO','SINAPSES '+(1200+Math.floor(t*7)%300),'NÓS '+pts.length,new Date().toLocaleTimeString('pt-BR')].forEach(function(s,i){ cx.fillText(s,24,36+i*18); });
    cx.globalAlpha=1; requestAnimationFrame(desenhar);
  }
  function cerebro(){ rotulos(); cb.className='on'; if(!rodando){ rodando=true; desenhar(); } }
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
