
(function(){
  var veu=document.createElement('div'); veu.id='veu';
  var rel=document.createElement('div'); rel.id='foco';
  document.body.appendChild(veu); document.body.appendChild(rel);

  function noite(){ var h=new Date().getHours(); document.body.classList.toggle('noite',ler('semnoite')!=='1'&&(h>=23||h<6)); }
  noite(); setInterval(noite,60000);

  var timer=null;
  function sairFoco(){ clearInterval(timer); timer=null; document.body.classList.remove('foco'); }
  function entrarFoco(q){
    sairFoco(); var fim=Date.now()+25*60000; document.body.classList.add('foco');
    function t(){
      var r=Math.max(0,Math.round((fim-Date.now())/1000));
      rel.textContent='FOCO '+pad(Math.floor(r/60))+':'+pad(r%60);
      if(!r){ sairFoco(); diz('foco','Senhor, os 25 minutos de foco terminaram. Faça uma pausa.'); }
    }
    t(); timer=setInterval(t,1000); diz(q,'Modo foco ativado por 25 minutos, senhor.');
  }
  var base=alfred;
  alfred=function(q){
    var t=q.replace(/^(alfred|jarvis)[, ]*/i,'').trim();
    if(/(sair|desativar|parar|encerrar).*foco/i.test(t)){ sairFoco(); return diz(q,'Modo foco encerrado, senhor.'); }
    if(/^(ativar |iniciar )?(o )?modo foco$/i.test(t)) return entrarFoco(q);
    var mn=t.match(/^(desligar|desativar|tirar|ligar|ativar) (o )?modo (noite|noturno)$/i);
    if(mn){ var off=/^(des|tirar)/i.test(mn[1]); gravar('semnoite',off?'1':'0'); noite(); return diz(q,off?'Modo noite desligado, senhor.':'Modo noite ligado, senhor. Ele atua das 23 às 6 horas.'); }
    base(q);
  };

  function briefing(){
    var hoje=new Date().toDateString(); if(ler('briefing')===hoje) return;
    if(!/\d/.test($('temp').textContent)) return;
    gravar('briefing',hoje);
    var l=[]; try{ l=JSON.parse(ler('tarefas')||'[]'); }catch(e){}
    diz('resumo do dia',weatherSpeech()+' '+financeSpeech()+' '+newsSpeech()+(l.length?' Tarefas pendentes: '+l.join('. '):' Nenhuma tarefa pendente.'));
  }
  // o navegador só libera áudio depois de um clique ou tecla
  function primeiro(e){ if(e.target.closest&&e.target.closest('#micbtn,#caixa')) return; setTimeout(briefing,500); }
  document.addEventListener('click',primeiro); document.addEventListener('keydown',primeiro);

  var ultimo=0;
  function chuva(){
    if(Date.now()-ultimo<3*3600000) return;
    fetch('https://api.open-meteo.com/v1/forecast?latitude=-28.24&longitude=-48.67&hourly=precipitation_probability&forecast_hours=3&timezone=America%2FSao_Paulo')
    .then(function(r){return r.json()}).then(function(j){
      var m=Math.max.apply(null,j.hourly.precipitation_probability);
      if(m>=70&&!speaking&&!ouv){ ultimo=Date.now(); diz('alerta de chuva','Atenção, senhor: '+m+'% de chance de chuva nas próximas 3 horas.'); }
    }).catch(function(){});
  }
  setTimeout(chuva,30000); setInterval(chuva,900000);
})();
