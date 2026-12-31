(function(){
  function novo(id,html){ var e=document.createElement('div'); e.id=id; e.innerHTML=html||''; document.body.appendChild(e); return e; }
  function lista(k){ try{return JSON.parse(ler(k)||'[]')}catch(e){return []} }
  function horas(){ try{return JSON.parse(ler('horas')||'{}')}catch(e){return {}} }
  function somar(min){ var h=horas(), d=new Date().toDateString(); h[d]=(h[d]||0)+min; gravar('horas',JSON.stringify(h)); }
  function esc(x){ return String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;'); }
  function txt(m){ return Math.floor(m/60)+'h'+pad(Math.round(m%60)); }

  /* painel: estudo, agenda, tarefas e notas */
  var pn=novo('meupainel');
  function bloco(t,l){ return '<section><h3>'+t+'</h3>'+(l.length?l.map(function(x){return '<p>'+esc(x)+'</p>'}).join(''):'<p>Nada ainda.</p>')+'</section>'; }
  function painel(){
    var h=horas(), dias=[], total=0, i;
    for(i=6;i>=0;i--){ var d=new Date(Date.now()-i*864e5), m=h[d.toDateString()]||0; total+=m; dias.push([d.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.',''),m]); }
    var max=Math.max.apply(null,dias.map(function(x){return x[1]}).concat(60));
    pn.innerHTML='<section class="larga"><h3>ESTUDO // 7 DIAS: '+txt(total)+'</h3><div class="bs">'+dias.map(function(x){return '<div><b>'+txt(x[1])+'</b><i style="height:'+(x[1]/max*90+2)+'px"></i><span>'+x[0]+'</span></div>'}).join('')+'</div></section>'
      +bloco('AGENDA',lista('agenda').filter(function(a){return !a.ok}).map(function(a){return quando(a.d)+' — '+a.n}))
      +bloco('TAREFAS',lista('tarefas'))+bloco('NOTAS',ler('notas').split('. ').filter(Boolean))+'<button class="abtn">FECHAR</button>';
    pn.querySelector('button').onclick=function(){ pn.className=''; };
    pn.className='on';
  }
  var b=document.createElement('button'); b.className='abtn'; b.textContent='PAINEL'; b.onclick=painel; $('micbtn').parentNode.insertBefore(b,$('micbtn'));

  /* fotos na conversa (Wikipédia) */
  var fo=novo('foto','<img alt=""><span></span>'), tf=null;
  fo.onclick=function(){ fo.className=''; };
  function foto(termo){
    fetch('https://pt.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=4&prop=pageimages&pithumbsize=600&gsrsearch='+encodeURIComponent(termo))
    .then(function(r){return r.json()}).then(function(j){
      var p=Object.values((j.query||{}).pages||{}).sort(function(a,b){return a.index-b.index}).filter(function(x){return x.thumbnail})[0]; if(!p) return;
      fo.firstChild.src=p.thumbnail.source; fo.lastChild.textContent=p.title+' // Wikipédia'; fo.className='on';
      clearTimeout(tf); tf=setTimeout(function(){ fo.className=''; },20000);
    }).catch(function(){});
  }
  var minutos=0, dizAntes=diz;
  diz=function(q,a){
    if(/Tempo de estudo encerrado/.test(a)&&minutos){ somar(minutos); minutos=0; }
    var s=String(q).toLowerCase();
    if(/resumo do dia/.test(s)) foto('Imbituba');
    else if(/(o que|quem) (é|foi|são)|fale sobre|me fala (de|sobre)|conte sobre|mostr\w+ (uma )?fotos? d/.test(s))
      foto(s.replace(/.*?((o que|quem) (é|foi|são)|fale sobre|me fala (de|sobre)|conte sobre|fotos? d[eoa])\s*(o |a |os |as |um |uma )?/,'').replace(/\?/g,''));
    return dizAntes(q,a);
  };
  var est=estudar; estudar=function(q,min){ minutos=+min; return est(q,min); };

  /* câmeras: abre direto */
  var CAMS=[[/rosa/i,'Praia do Rosa','https://www.janelas.tv.br/camera-ao-vivo/sc/imbituba/rosa/'],
    [/br.?101|rodovia|estrada/i,'BR-101','https://rodovias.motiva.com.br/viacosteira/'],
    [/floripa|florian[oó]polis|ponte/i,'Florianópolis','https://maaxcam.com.br/cameras'],
    [/imbituba/i,'Imbituba','https://conexaodctv.com.br/'],
    [/surf|praia/i,'praias de SC','https://curtonautica.com.br/praias-ao-vivo']];

  var base=alfred;
  alfred=function(q){
    var t=q.replace(/^(alfred|jarvis)[, ]*/i,'').trim(), m;
    if(m=t.match(/^estudei (\d+(?:[.,]\d+)?) ?(h|hora|min)/i)){ somar(Math.round(parseFloat(m[1].replace(',','.'))*(/min/i.test(m[2])?1:60))); painel(); return diz(q,'Estudo registrado, senhor.'); }
    if(/(meu painel|minhas horas|horas de estudo|(ver|mostr\w+) (a |minhas? )?(agenda|notas))/i.test(t)) return painel();
    if(/c[aâ]mera/i.test(t)){ var c=CAMS.filter(function(x){return x[0].test(t)})[0];
      if(c){ if(!window.open(c[2],'_blank')) return typeAnswer('PERMITA POP-UPS PARA EU ABRIR AS CÂMERAS.'); return diz(q,'Abrindo a câmera: '+c[1]+', senhor.'); } }
    if(/^bloquear$/i.test(t)) return travar();
    base(q);
  };

  /* bloqueio por senha: é uma cortina, não proteção de verdade */
  var tr=novo('trava','<div><h2>A.L.F.R.E.D</h2><p></p><input type="password" inputmode="numeric" autocomplete="off"><button class="abtn">ENTRAR</button></div>');
  var inp=tr.querySelector('input'), msg=tr.querySelector('p');
  function hash(s){ return crypto.subtle.digest('SHA-256',new TextEncoder().encode('alfred'+s)).then(function(d){ return Array.from(new Uint8Array(d)).join('.'); }); }
  function travar(){ tr.className='on'; inp.value=''; msg.textContent=ler('pin')?'CONFIRME SUA IDENTIDADE':'CRIE UMA SENHA (MÍNIMO 4 DÍGITOS)'; inp.focus(); }
  function entrar(){
    var v=inp.value; if(v.length<4) return;
    hash(v).then(function(h){
      if(!ler('pin')) gravar('pin',h);
      if(ler('pin')===h){ tr.className=''; diz('acesso','Identidade confirmada. Bem-vindo, senhor.'); }
      else { msg.textContent='ACESSO NEGADO'; inp.value=''; }
    });
  }
  tr.querySelector('button').onclick=entrar;
  tr.onkeydown=function(e){ e.stopPropagation(); if(e.key==='Enter') entrar(); };
  travar();
})();
