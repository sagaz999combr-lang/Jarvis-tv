(function(){
  function novo(id){ var d=document.createElement('div'); d.id=id; document.body.appendChild(d); return d; }
  var g=novo('semana'), d=novo('descanso'), ultimo=Date.now();
  g.onclick=function(){ g.className=''; };
  function barras(t,v,dias,un){
    var max=Math.max.apply(null,v.concat(0.1));
    return '<h3>'+t+'</h3><div class="bs">'+v.map(function(x,i){return '<div><b>'+String(Math.round(x*10)/10).replace('.',',')+un+'</b><i style="height:'+Math.max(0,x/max*100)+'px"></i><span>'+dias[i]+'</span></div>'}).join('')+'</div>';
  }
  function semana(){
    g.className='on'; g.innerHTML='CARREGANDO...';
    var q='&timezone=America%2FSao_Paulo&forecast_days=7';
    Promise.all(['https://api.open-meteo.com/v1/forecast?latitude=-28.24&longitude=-48.67&daily=temperature_2m_max'+q,
      'https://marine-api.open-meteo.com/v1/marine?latitude=-28.24&longitude=-48.63&daily=wave_height_max'+q]
      .map(function(u){return fetch(u).then(function(r){return r.json()})})).then(function(r){
      var dias=r[0].daily.time.map(function(x){return new Date(x+'T12:00').toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','')});
      g.innerHTML=barras('TEMPERATURA MÁXIMA',r[0].daily.temperature_2m_max,dias,'°')+barras('ONDAS (MÁXIMA)',r[1].daily.wave_height_max,dias,' m')+'<p>Clique para fechar</p>';
    }).catch(function(){ g.innerHTML='SEM SINAL. Clique para fechar.'; });
  }
  var base=alfred;
  alfred=function(q){ if(/(gr[aá]fico|previs[aã]o).*semana/i.test(q)) return semana(); base(q); };
  function acordar(){ ultimo=Date.now(); d.className=''; }
  ['mousemove','mousedown','keydown','touchstart'].forEach(function(e){ document.addEventListener(e,acordar); });
  setInterval(function(){
    if(speaking||ouv||document.body.classList.contains('foco')){ acordar(); return; }
    if(Date.now()-ultimo<180000) return;
    var a=new Date(); d.className='on';
    d.innerHTML='<b>'+pad(a.getHours())+':'+pad(a.getMinutes())+'</b><span>'+a.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})+'</span><span>'+$('temp').textContent+' em Imbituba</span>';
  },1000);
})();
