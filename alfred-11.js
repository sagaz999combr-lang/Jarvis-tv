(function(){
  /* passos, calorias e atalhos para os aplicativos */
  function dia(){ var h=new Date().toDateString(), d; try{ d=JSON.parse(ler('saude')||'{}'); }catch(e){ d={}; } return d.dia===h?d:{dia:h,passos:0,kcal:0}; }
  function resumo(q){ var d=dia(), mp=ler('metapassos'), mk=ler('metakcal'); diz(q,'Hoje, senhor: '+d.passos+' passos'+(mp?' de '+mp:'')+' e '+d.kcal+' calorias'+(mk?' de '+mk:'')+' registradas.'); }
  /* dados do iPhone enviados por um Atalho, pelo mesmo canal do celular */
  var relay=handleRelay;
  handleRelay=function(raw){
    var o; try{ o=JSON.parse(raw); }catch(e){ return; }
    if(o.t!=='saude') return relay(raw);
    var d=dia(); if(+o.passos>=0) d.passos=Math.round(+o.passos); if(+o.kcal>=0) d.kcal=Math.round(+o.kcal);
    gravar('saude',JSON.stringify(d)); resumo('saúde do celular');
  };
  var base=alfred;
  alfred=function(q){
    var t=q.replace(/^(alfred|jarvis)[, ]*/i,'').trim(), m;
    if(m=t.match(/^meta (?:de )?(passos|calorias) (\d+)$/i)){ gravar(/passos/i.test(m[1])?'metapassos':'metakcal',m[2]); return resumo(q); }
    if(m=t.match(/^(?:passos (\d+)|(\d+) passos)$/i)){ var d=dia(); d.passos=+(m[1]||m[2]); gravar('saude',JSON.stringify(d)); return resumo(q); }
    if(m=t.match(/^(?:comi (\d+)(?: calorias| kcal)?|(\d+) (?:calorias|kcal))$/i)){ var e=dia(); e.kcal+=+(m[1]||m[2]); gravar('saude',JSON.stringify(e)); return resumo(q); }
    if(/^(meu dia|meus passos|minha dieta)$/i.test(t)) return resumo(q);
    if(m=t.match(/^abr\w+ (?:o )?(insta\w*|whats\w*|zap)$/i)){ window.open(/insta/i.test(m[1])?'https://www.instagram.com/':'https://web.whatsapp.com/','_blank'); return diz(q,'Abrindo, senhor.'); }
    base(q);
  };
})();
