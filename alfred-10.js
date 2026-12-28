(function(){
  /* voz do Pocket TTS no notebook: comandos "voz local" e "voz normal" */
  var anterior=speak, som=new Audio(), pedido=0;
  function parar(){ pedido++; som.pause(); }
  speak=function(t,done){
    parar();
    if(ler('vozlocal')!=='1') return anterior(t,done);
    var eu=pedido;
    speechSynthesis.cancel(); speaking=true; duck(); setVoice('FALANDO'); if(ouv) rec.abort();
    function fim(){ if(eu!==pedido) return; speaking=false; unduck(); setVoice('OK'); if(done) done(); if(cont) setTimeout(ouvir,400); }
    function reserva(){ if(eu!==pedido) return; speaking=false; unduck(); anterior(t,done); }
    fetch('http://localhost:8001/?t='+encodeURIComponent(String(t).slice(0,1000)))
      .then(function(r){ if(!r.ok) throw 0; return r.blob(); })
      .then(function(b){ if(eu!==pedido) return; if(som.src) URL.revokeObjectURL(som.src); som.src=URL.createObjectURL(b); som.onended=fim; return som.play(); })
      .catch(reserva);
  };
  $('micbtn').addEventListener('click',function(){ parar(); speaking=false; unduck(); });
  var base=alfred;
  alfred=function(q){
    if(/\bvoz (local|do notebook)\b/i.test(q)){ gravar('vozlocal','1'); return diz(q,'Voz do notebook ativada, senhor.'); }
    if(/\bvoz normal\b/i.test(q)){ gravar('vozlocal','0'); return diz(q,'Voz normal restaurada, senhor.'); }
    base(q);
  };
})();
