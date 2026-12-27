
(function(){
  var a=document.createElement('div'); a.id='ajuda';
  a.innerHTML=[['canal NOME','liga o controle pelo celular'],['resumo do dia','clima, finanças e notícias'],['nota do surf','nota de 0 a 10'],['ondas / mar','condições do mar'],['modo foco / sair do foco','25 minutos sem distração'],['timer 10 min','cronômetro'],['adicionar tarefa X','nova tarefa'],['minhas tarefas','lista as tarefas'],['concluir tarefa 1','conclui'],['minha agenda','compromissos'],['anote X / minhas notas','notas'],['lembre que X','memória'],['abrir youtube','abre apps'],['modo caverna','visual e música']].map(function(x){return '<b>'+x[0]+'</b> — '+x[1]}).join('<br>')+'<br><br>Clique para fechar.';
  document.body.appendChild(a); a.onclick=function(){a.className=''};
  var bt=document.createElement('button'); bt.className='abtn'; bt.textContent='AJUDA';
  bt.onclick=function(e){ e.stopPropagation(); a.className=a.className?'':'on'; };
  $('micbtn').parentNode.insertBefore(bt,$('micbtn'));

  function calcular(){
    var u='https://marine-api.open-meteo.com/v1/marine?latitude=-28.24&longitude=-48.63&current=wave_height,wave_period';
    var w='https://api.open-meteo.com/v1/forecast?latitude=-28.24&longitude=-48.67&current=wind_speed_10m,wind_direction_10m';
    return Promise.all([u,w].map(function(x){return fetch(x).then(function(r){return r.json()})})).then(function(r){
      var h=r[0].current.wave_height, t=r[0].current.wave_period, v=r[1].current.wind_speed_10m, d=r[1].current.wind_direction_10m;
      var terral=d>=225&&d<=315;
      var nota=Math.max(0,4-Math.abs(h-1.3)*3)+Math.min(3,Math.max(0,(t-5)*0.5))+((v<10||terral)?3:Math.max(0,3-(v-10)/5));
      return window.NOTA=String(Math.round(nota))+' / 10';
    });
  }
  calcular().catch(function(){}); setInterval(function(){ calcular().catch(function(){}); },900000);
  var base=alfred;
  alfred=function(q){
    if(/^(alfred[, ]*)?(comandos|ajuda)$/i.test(q.trim())){ a.className='on'; return; }
    if(/nota (do |de )?surf/i.test(q)) return calcular().then(function(n){ diz(q,'Nota do surf agora: '+n+', senhor. É uma estimativa por ondas e vento.'); }).catch(function(){ diz(q,'Sem sinal dos sensores do mar, senhor.'); });
    base(q);
  };
})();
