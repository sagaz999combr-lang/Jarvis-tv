
(function(){
  var fin=document.querySelector('.cl .panel:nth-child(2)'), box=document.createElement('div');
  box.className='panel'; box.id='giro';
  box.innerHTML='<div class="ph"><span id="gt"></span><i></i></div><div id="gc"></div>';
  fin.parentNode.appendChild(box);
  var bat=document.createElement('div'); bat.className='kv';
  bat.innerHTML='<span>BATERIA</span><b id="st-bat">INDISPONÍVEL</b>';
  $('hex').parentNode.insertBefore(bat,$('hex'));
  if(navigator.getBattery) navigator.getBattery().then(function(b){
    function v(){ $('st-bat').textContent=Math.round(b.level*100)+'%'+(b.charging?' ⚡':''); $('st-bat').style.color=(b.level<0.2&&!b.charging)?'#ff5a6e':'#3dffb0'; }
    b.onlevelchange=b.onchargingchange=v; v();
  });
  function esc(x){ return String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;'); }
  function lin(a,b){ return '<div class="kv"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>'; }
  function lista(k){ try{ return JSON.parse(ler(k)||'[]'); }catch(e){ return []; } }
  function n(x){ return x==null?'--':String(Math.round(x*10)/10).replace('.',','); }
  var mar='', horas='', vez=0;
  function carregar(){
    fetch('https://marine-api.open-meteo.com/v1/marine?latitude=-28.24&longitude=-48.63&current=wave_height,wave_period,wave_direction,sea_surface_temperature&timezone=America%2FSao_Paulo')
    .then(function(r){return r.json()}).then(function(j){ var c=j.current;
      var d=['N','NE','L','SE','S','SO','O','NO'][Math.round(c.wave_direction/45)%8];
      mar=lin('ONDAS',n(c.wave_height)+' m')+lin('PERÍODO',n(c.wave_period)+' s')+lin('DIREÇÃO / ÁGUA',d+' / '+n(c.sea_surface_temperature)+' °C');
    }).catch(function(){ mar=lin('SEM SINAL',''); });
    fetch('https://api.open-meteo.com/v1/forecast?latitude=-28.24&longitude=-48.67&hourly=temperature_2m,precipitation_probability&forecast_hours=9&timezone=America%2FSao_Paulo')
    .then(function(r){return r.json()}).then(function(j){ var h=j.hourly; horas='';
      [1,3,5,7].forEach(function(i){ horas+=lin(h.time[i].slice(11,16),Math.round(h.temperature_2m[i])+'°  chuva '+h.precipitation_probability[i]+'%'); });
    }).catch(function(){ horas=lin('SEM SINAL',''); });
  }
  function mostrar(){
    var ag=lista('agenda').filter(function(x){return !x.ok}).slice(0,2).map(function(x){return lin(quando(x.d),x.n)}).join('');
    var tf=lista('tarefas').slice(0,2).map(function(x,i){return lin('TAREFA '+(i+1),x)}).join('');
    var telas=[['AGENDA // TAREFAS',ag+tf||lin('TUDO LIVRE','')],['MAR // IMBITUBA',mar?lin('NOTA DO SURF',window.NOTA||'--')+mar:lin('CARREGANDO...','')],['PRÓXIMAS HORAS',horas||lin('CARREGANDO...','')]];
    var t=telas[vez%3]; $('gt').textContent=t[0]; $('gc').innerHTML=t[1];
  }
  box.onclick=function(){ vez++; mostrar(); };
  carregar(); mostrar(); setInterval(carregar,900000); setInterval(function(){ vez++; mostrar(); },10000);
  setInterval(function(){
    var e=speaking?'falando':ouv?'ouvindo':$('cst').textContent==='PROCESSANDO...'?'pensando':'';
    if(e) document.body.setAttribute('data-e',e); else document.body.removeAttribute('data-e');
  },200);
})();
