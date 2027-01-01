(function(){
  var c=document.createElement('canvas'); c.id='ceu'; document.body.insertBefore(c,document.body.firstChild);
  var x=c.getContext('2d'), p=[], cores=['#35d6ff','#35d6ff','#7ee8ff','#a46bff','#3dffb0','#ff7ad9'], i;
  function medir(){ c.width=innerWidth; c.height=innerHeight; } medir(); addEventListener('resize',medir);
  for(i=0;i<130;i++) p.push({x:Math.random(),y:Math.random(),vx:(Math.random()-.5)*.0004,vy:(Math.random()-.5)*.0004,r:Math.random()*2+.6,c:cores[i%6]});
  function desenhar(){
    if(document.body.classList.contains('telacheia')) return setTimeout(desenhar,300);
    var W=c.width,H=c.height; x.clearRect(0,0,W,H);
    p.forEach(function(a,i){
      a.x=(a.x+a.vx+1)%1; a.y=(a.y+a.vy+1)%1;
      for(var j=i+1;j<p.length;j++){ var b=p[j], d=Math.hypot((a.x-b.x)*W,(a.y-b.y)*H);
        if(d<130){ x.globalAlpha=(1-d/130)*.45; x.strokeStyle=a.c; x.beginPath(); x.moveTo(a.x*W,a.y*H); x.lineTo(b.x*W,b.y*H); x.stroke(); } }
      x.globalAlpha=.9; x.fillStyle=a.c; x.shadowColor=a.c; x.shadowBlur=10; x.beginPath(); x.arc(a.x*W,a.y*H,a.r,0,7); x.fill(); x.shadowBlur=0;
    });
    setTimeout(desenhar,40);
  }
  desenhar();

  var cx=document.createElement('div'); cx.id='globo';
  cx.innerHTML='<div id="ginfo">CARREGANDO GLOBO...</div><button class="abtn" id="gfechar">FECHAR</button>';
  document.body.appendChild(cx);
  var cena,cam,render,mundo,iss,aberto=false,timer;
  function pos(lat,lon,r){ var f=lat*Math.PI/180,l=lon*Math.PI/180; return new THREE.Vector3(r*Math.cos(f)*Math.cos(l),r*Math.sin(f),-r*Math.cos(f)*Math.sin(l)); }
  function ponto(cor,t){ return new THREE.Mesh(new THREE.SphereGeometry(t,12,12),new THREE.MeshBasicMaterial({color:cor})); }
  function montar(){
    cena=new THREE.Scene(); cam=new THREE.PerspectiveCamera(45,innerWidth/innerHeight,.1,100); cam.position.z=3.2;
    render=new THREE.WebGLRenderer({antialias:true,alpha:true}); render.setSize(innerWidth,innerHeight); cx.appendChild(render.domElement);
    mundo=new THREE.Group(); cena.add(mundo);
    /* dia e noite pela posição real do sol */
    var img='https://cdn.jsdelivr.net/npm/three-globe@2.31.0/example/img/', tl=new THREE.TextureLoader();
    var mat=new THREE.MeshBasicMaterial({color:0x123a78,wireframe:true}), bola=new THREE.Mesh(new THREE.SphereGeometry(1,96,96),mat); mundo.add(bola);
    function tex(n){ return new Promise(function(ok,no){ tl.load(img+n,ok,undefined,no); }); }
    Promise.all([tex('earth-blue-marble.jpg'),tex('earth-night.jpg')]).then(function(t){
      var ag=new Date(), dec=-23.44*Math.cos(6.283*((ag-new Date(ag.getFullYear(),0,1))/864e5+10)/365.25), lon=180-(ag.getUTCHours()+ag.getUTCMinutes()/60)*15;
      bola.material=new THREE.ShaderMaterial({uniforms:{dia:{value:t[0]},noite:{value:t[1]},sol:{value:pos(dec,lon,1)}},
        vertexShader:'varying vec2 v; varying vec3 n; void main(){ v=uv; n=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader:'uniform sampler2D dia; uniform sampler2D noite; uniform vec3 sol; varying vec2 v; varying vec3 n; void main(){ float l=smoothstep(-0.15,0.25,dot(normalize(n),sol)); gl_FragColor=mix(texture2D(noite,v)*1.3,texture2D(dia,v),l); }'});
    }).catch(function(){});
    tl.load(img+'night-sky.png',function(t){ cena.add(new THREE.Mesh(new THREE.SphereGeometry(30,32,32),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide}))); });
    [[-23.5,-46.6],[-15.8,-47.9],[-22.9,-43.2],[40.7,-74],[51.5,-0.1],[35.7,139.7],[-34.6,-58.4]].forEach(function(c){ var p=ponto(0x7ee8ff,.009); p.position.copy(pos(c[0],c[1],1.005)); mundo.add(p); });
    fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson').then(function(r){return r.json()}).then(function(j){
      j.features.forEach(function(f){ var c=f.geometry.coordinates, p=ponto(0xff4d5e,.006+f.properties.mag*.0025); p.position.copy(pos(c[1],c[0],1.008)); mundo.add(p); });
    }).catch(function(){});
    mundo.add(new THREE.Mesh(new THREE.SphereGeometry(1.04,48,48),new THREE.MeshBasicMaterial({color:0x35d6ff,transparent:true,opacity:.1,side:THREE.BackSide})));
    var casa=ponto(0x3dffb0,.018); casa.position.copy(pos(-28.24,-48.67,1.01)); mundo.add(casa);
    iss=ponto(0xffb547,.028); iss.visible=false; mundo.add(iss);
    mundo.rotation.set(-.35,-.72,0);
    var arr=null, el=render.domElement; el.style.touchAction='none';
    el.onpointerdown=function(e){ arr=[e.clientX,e.clientY]; };
    addEventListener('pointerup',function(){ arr=null; });
    el.onpointermove=function(e){ if(!arr) return; mundo.rotation.y+=(e.clientX-arr[0])*.005; mundo.rotation.x+=(e.clientY-arr[1])*.005; arr=[e.clientX,e.clientY]; };
  }
  var rastro=[];
  function rastrear(){
    fetch('https://api.wheretheiss.at/v1/satellites/25544').then(function(r){return r.json()}).then(function(j){
      iss.position.copy(pos(j.latitude,j.longitude,1.12)); iss.visible=true;
      var r=ponto(0xffb547,.007); r.position.copy(iss.position); mundo.add(r); rastro.push(r); if(rastro.length>120) mundo.remove(rastro.shift());
      $('ginfo').textContent='VERDE: IMBITUBA // AZUL: CIDADES // VERMELHO: TERREMOTOS 24h // LARANJA: ESTAÇÃO ESPACIAL, '+Math.round(j.altitude)+' km de altura, '+Math.round(j.velocity)+' km/h';
    }).catch(function(){ $('ginfo').textContent='VERDE: IMBITUBA // SEM SINAL DO SATÉLITE'; });
  }
  function girar(){ if(!aberto) return; mundo.rotation.y+=.0012; render.render(cena,cam); requestAnimationFrame(girar); }
  function abrir(){
    cx.className='on';
    function ligar(){ if(!render) montar(); if(aberto) return; aberto=true; rastrear(); timer=setInterval(rastrear,5000); girar(); }
    if(window.THREE) return ligar();
    var s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.onload=ligar; s.onerror=function(){ $('ginfo').textContent='SEM INTERNET PARA CARREGAR O GLOBO'; }; document.head.appendChild(s);
  }
  $('gfechar').onclick=function(){ cx.className=''; aberto=false; clearInterval(timer); };
  var bt=document.createElement('button'); bt.className='abtn'; bt.textContent='GLOBO'; bt.onclick=abrir;
  $('micbtn').parentNode.insertBefore(bt,$('micbtn'));
  var base=alfred;
  alfred=function(q){
    if(/\b(globo|sat[eé]lites?|esta[cç][aã]o espacial)\b/i.test(q)) return abrir();
    if(/c[aâ]meras?|tr[aâ]nsito/i.test(q)){ window.open('https://rodovias.motiva.com.br/viacosteira/','_blank'); return diz(q,'Abrindo a página da concessionária da BR-101, senhor.'); }
    base(q);
  };
})();
