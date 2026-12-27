(function(){
  /* "senhor Davi" de vez em quando */
  var dizBase=diz;
  diz=function(q,a){
    if(Math.random()<0.35) a=String(a).replace(/\b([Ss])enhor\b(?! Davi)/,'$1enhor Davi');
    return dizBase(q,a);
  };
  function novo(tag,id,html){ var e=document.createElement(tag); e.id=id; if(html) e.innerHTML=html; document.body.appendChild(e); return e; }
  function botao(nome,fn){ var b=document.createElement('button'); b.className='abtn'; b.textContent=nome; b.onclick=fn; $('micbtn').parentNode.insertBefore(b,$('micbtn')); return b; }
  novo('div','varre'); novo('div','moldura','<i></i><i></i><i></i><i></i>');

  /* Olho de Deus: somente câmeras publicadas para o público */
  var fontes=[['Praia do Rosa (Imbituba)','https://www.janelas.tv.br/camera-ao-vivo/sc/imbituba/rosa/'],
    ['Imbituba e cidades de SC','https://conexaodctv.com.br/'],
    ['Praias de SC para surf','https://curtonautica.com.br/praias-ao-vivo'],
    ['Trânsito e pontes de Floripa','https://maaxcam.com.br/cameras'],
    ['Praias para surf e kite (SC)','https://condicaoatual.com.br/cameras/santa-catarina/'],
    ['Florianópolis (várias)','https://camerasdomundo.com/brasil/santa-catarina/florianopolis-ao-vivo/'],
    ['BR-101 Sul (concessionária)','https://rodovias.motiva.com.br/viacosteira/']];
  var olho=novo('div','olho','<h3>OLHO DE DEUS // CÂMERAS PÚBLICAS</h3>'+fontes.map(function(f){return '<a class="abtn" target="_blank" rel="noopener" href="'+f[1]+'">'+f[0]+'</a>'}).join('')+'<button class="abtn" id="ofechar">FECHAR</button>');
  $('ofechar').onclick=function(){ olho.className=''; };
  botao('CÂMERAS',function(){ olho.className=olho.className?'':'on'; });

  /* controle pela mão: indicador move, pinça clica e arrasta */
  var cursor=novo('div','maocursor'), video=document.createElement('video'), ligado=false, stream=null, modelo=null, x=0, y=0, pinca=false, alvo=null;
  video.id='maovideo'; video.muted=true; video.playsInline=true; document.body.appendChild(video);
  function ev(el,tipo){ if(el) el.dispatchEvent(new PointerEvent(tipo,{bubbles:true,clientX:x,clientY:y})); }
  function quadro(){
    if(!ligado) return;
    if(video.readyState>=2){
      var maos=modelo.detectForVideo(video,performance.now()).landmarks, h=maos[0]; gestos(maos);
      if(h){
        var px=Math.min(1,Math.max(0,(1-h[8].x-0.15)/0.7))*innerWidth, py=Math.min(1,Math.max(0,(h[8].y-0.15)/0.7))*innerHeight;
        x+=(px-x)*0.4; y+=(py-y)*0.4;
        cursor.style.display='block'; cursor.style.left=x+'px'; cursor.style.top=y+'px';
        var mao=Math.hypot(h[0].x-h[9].x,h[0].y-h[9].y), d=Math.hypot(h[4].x-h[8].x,h[4].y-h[8].y)/mao;
        if(!pinca && d<0.3){ pinca=[x,y]; alvo=document.elementFromPoint(x,y); ev(alvo,'pointerdown'); }
        else if(pinca && d>0.45){ ev(alvo,'pointerup'); if(Math.hypot(x-pinca[0],y-pinca[1])<40 && alvo) alvo.click(); pinca=false; }
        else if(pinca) ev(alvo,'pointermove');
        cursor.className=pinca?'aperta':'';
      } else cursor.style.display='none';
    }
    requestAnimationFrame(quadro);
  }
  function desligar(){ ligado=false; pinca=false; if(stream) stream.getTracks().forEach(function(t){t.stop()}); video.style.display=cursor.style.display='none'; }
  async function ligar(){
    if(ligado) return desligar();
    try{
      ligado=true; typeAnswer('CARREGANDO CONTROLE DE MÃO...');
      if(!modelo){
        var base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
        var v=await import(base+'/vision_bundle.mjs'), arq=await v.FilesetResolver.forVisionTasks(base+'/wasm');
        modelo=await v.HandLandmarker.createFromOptions(arq,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},runningMode:'VIDEO',numHands:2});
      }
      stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480}});
      video.srcObject=stream; await video.play(); video.style.display='block';
      typeAnswer('MÃO ATIVA. INDICADOR MOVE, PINÇA CLICA.'); quadro();
    }catch(e){ desligar(); typeAnswer('NÃO CONSEGUI LIGAR A CÂMERA OU O SENSOR DE MÃO.'); }
  }
  /* gestos: palma parada pausa, punho fecha, V abre o cérebro, deslizar a palma troca o painel */
  var atual='', desde=0, feito=false, rastro=[], dist0=0;
  function gestos(maos){
    var h=maos[0], agora=Date.now(); if(!h){ atual=''; rastro=[]; dist0=0; return; }
    function r(i){ return Math.hypot(h[i].x-h[0].x,h[i].y-h[0].y); }
    function pincando(m){ return Math.hypot(m[4].x-m[8].x,m[4].y-m[8].y)/Math.hypot(m[0].x-m[9].x,m[0].y-m[9].y)<0.35; }
    if(maos.length===2 && pincando(maos[0]) && pincando(maos[1])){
      var d=Math.hypot(maos[0][8].x-maos[1][8].x,maos[0][8].y-maos[1][8].y);
      if(dist0) window.zoomCerebro=Math.min(3,Math.max(.4,window.zoomCerebro*d/dist0)); dist0=d; return;
    }
    dist0=0;
    var e=[8,12,16,20].map(function(i){return r(i)>r(i-2)*1.15});
    var g=e.every(Boolean)?'palma':!e.some(Boolean)&&!pincando(h)&&r(4)<r(9)*1.2?'punho':e[0]&&e[1]&&!e[2]&&!e[3]?'v':'';
    if(g!==atual){ atual=g; desde=agora; feito=false; rastro=[]; }
    if(g==='palma'){
      rastro.push([h[9].x,agora]); rastro=rastro.filter(function(p){return agora-p[1]<400});
      if(!feito && Math.abs(h[9].x-rastro[0][0])>0.25){ feito=true; if($('giro')) $('giro').click(); return; }
    }
    if(!feito && g && agora-desde>900){ feito=true; if(g==='palma') alfred('pausar música'); else if(g==='punho') fecharTudo(); else abrirCerebro(); }
  }
  botao('MÃO',ligar);
  var base=alfred;
  alfred=function(q){
    if(/controle (de|da|pela|com a) m[aã]o/i.test(q)) return ligar();
    if(/olho de deus|c[aâ]meras?|tr[aâ]nsito/i.test(q)){ olho.className='on'; return; }
    base(q);
  };
})();
