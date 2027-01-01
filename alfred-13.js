(function(){
  function novo(id,html){ var e=document.createElement('div'); e.id=id; e.innerHTML=html||''; document.body.appendChild(e); return e; }

  /* notícias narradas com foto */
  var nt=novo('jornal','<div class="cartao"><img alt=""><small></small><h2></h2><em></em><button class="abtn">PARAR</button></div>');
  var img=nt.querySelector('img'), vez=0, relogio=null;
  function parar(){ vez++; clearTimeout(relogio); nt.className=''; speechSynthesis.cancel(); }
  nt.querySelector('button').onclick=function(){ parar(); speak('Certo, senhor.'); };
  function ilustrar(n,eu){
    var leg=nt.querySelector('em'); img.style.display='none'; leg.textContent='';
    function por(u,l){ if(eu!==vez||!u) return; img.src=u; img.style.display='block'; leg.textContent=l; }
    if(n.img) return por(n.img,'Foto: '+n.src);
    var t=(n.title.match(/[A-ZÀ-Ú][a-zà-ú]{3,}(?: [A-ZÀ-Ú][a-zà-ú]+)*/g)||[]).slice(0,2).join(' ')||n.title;
    fetch('https://pt.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=1&prop=pageimages&pithumbsize=700&gsrsearch='+encodeURIComponent(t))
    .then(function(r){return r.json()}).then(function(j){ var p=Object.values((j.query||{}).pages||{})[0]; if(p&&p.thumbnail) por(p.thumbnail.source,'Imagem ilustrativa: '+p.title+' // Wikipédia'); }).catch(function(){});
  }
  function jornal(){
    parar(); var eu=vez, lista=pool.slice(0,5);
    if(!lista.length) return speak('Ainda não recebi as notícias, senhor.');
    nt.className='on';
    function item(i){
      if(eu!==vez) return;
      var n=lista[i]; if(!n){ nt.className=''; return speak('Essas são as principais notícias, senhor.'); }
      nt.querySelector('small').textContent=(i+1)+' / '+lista.length+' // '+n.src; nt.querySelector('h2').textContent=n.title; ilustrar(n,eu);
      var ja=false; function prox(){ if(ja||eu!==vez) return; ja=true; clearTimeout(relogio); relogio=setTimeout(function(){ item(i+1); },2500); }
      speak(n.title+'.',prox); relogio=setTimeout(prox,18000);
    }
    speak('Bem-vindo, senhor Davi. Estas são as notícias.',function(){ item(0); });
  }
  /* depois da senha: notícias (espera carregarem) */
  var antes=diz;
  diz=function(q,a){
    if(q==='acesso'){ gravar('briefing',new Date().toDateString()); var n=0, t=setInterval(function(){ if(pool.length||++n>20){ clearInterval(t); jornal(); } },500); return; }
    return antes(q,a);
  };

  /* Terra vista de longe */
  var st=novo('terra','<h3>TERRA AO VIVO // SATÉLITE GOES-19</h3><img alt="Terra vista pelo satélite"><p></p><button class="abtn">FECHAR</button>'), tt=null;
  function terra(){ st.className='on'; var i=st.querySelector('img'), p=st.querySelector('p');
    function up(){ i.src='https://cdn.star.nesdis.noaa.gov/GOES19/ABI/FD/GEOCOLOR/678x678.jpg?'+Date.now(); p.textContent='Fonte: NOAA. Nova imagem a cada 10 minutos. Atualizado '+new Date().toLocaleTimeString('pt-BR'); }
    i.onerror=function(){ p.textContent='Sem sinal do satélite.'; }; up(); clearInterval(tt); tt=setInterval(up,600000); }
  st.querySelector('button').onclick=function(){ st.className=''; clearInterval(tt); };

  /* modo alerta */
  var al=novo('alarme','<div class="radar"></div><h1>⚠ MODO ALERTA ⚠</h1><p></p><button class="abtn">ENCERRAR ALERTA</button>'), sir=null;
  function fim(){ al.className=''; clearInterval(sir); }
  al.querySelector('button').onclick=fim;
  alerta=function(q){
    if(al.className) { fim(); return diz(q,'Alerta encerrado, senhor.'); }
    al.className='on'; var k=0; clearInterval(sir); sir=setInterval(function(){ bip(k%2?520:880); if(++k>11) clearInterval(sir); },350);
    al.querySelector('p').textContent='PERÍMETRO EM VIGILÂNCIA // '+new Date().toLocaleTimeString('pt-BR');
    diz(q,'Modo alerta ativado, senhor.');
  };

  /* menu único: junta os botões do topo */
  var mic=$('micbtn'), menu=novo('menux');
  Array.from(mic.parentNode.querySelectorAll('button')).forEach(function(b){ if(b===mic) return; if(b.textContent.trim()==='MENU') b.textContent='APLICATIVOS'; menu.appendChild(b); });
  [['NOTÍCIAS',jornal],['SATÉLITE',terra],['BLOQUEAR',function(){ alfred('bloquear'); }]].forEach(function(x){ var b=document.createElement('button'); b.className='abtn'; b.textContent=x[0]; b.onclick=x[1]; menu.appendChild(b); });
  var bm=document.createElement('button'); bm.className='abtn'; bm.textContent='☰ MENU'; mic.parentNode.insertBefore(bm,mic.nextSibling);
  bm.onclick=function(e){ e.stopPropagation(); menu.classList.toggle('on'); };
  document.addEventListener('click',function(){ menu.classList.remove('on'); });

  var base=alfred;
  alfred=function(q){
    var t=q.replace(/^(alfred|jarvis)[, ]*/i,'').trim();
    if(/^(as |me (fala|conte) as |ler as )?not[íi]cias( do dia| de hoje)?$/i.test(t)) return jornal();
    if(/^(parar|chega de) not[íi]cias$|^parar$/i.test(t)) parar();
    if(/sat[eé]lite|terra ao vivo|terra de longe/i.test(t)) return terra();
    if(/^(modo )?alerta$/i.test(t)) return alerta(q);
    base(q);
  };
})();
