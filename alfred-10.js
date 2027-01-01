(function(){
  /* voz do Pocket TTS no notebook: comandos "voz local" e "voz normal" */
  var anterior=speak, som=new Audio(), pedido=0;
  /* escreve números e siglas por extenso para a voz ler certo */
  var U='zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split(' '),
      D=['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'],
      C=['','cento','duzentos','trezentos','quatrocentos','quinhentos','seiscentos','setecentos','oitocentos','novecentos'];
  function ext(n){
    if(n<20) return U[n];
    if(n<100) return D[Math.floor(n/10)]+(n%10?' e '+U[n%10]:'');
    if(n===100) return 'cem';
    if(n<1000) return C[Math.floor(n/100)]+(n%100?' e '+ext(n%100):'');
    if(n<1000000){ var m=Math.floor(n/1000), r=n%1000; return (m>1?ext(m)+' ':'')+'mil'+(r?((r<100||r%100===0)?' e ':' ')+ext(r):''); }
    return String(n);
  }
  function num(s){ var p=s.replace(/\./g,'').split(','); return ext(+p[0])+(p[1]?' vírgula '+(p[1][0]==='0'?'zero ':'')+ext(+p[1]):''); }
  var N='\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:,\\d+)?';
  var PADRAO={'Davi':'Daví','Alfred':'Álfred','boa noite':'bôa nôite','IA':'i á','BR':'bê érre','SC':'Santa Catarina','EUA':'Estados Unidos','G1':'gê um','BBC':'bê bê cê','km':'quilômetros','WhatsApp':'uatisápi','Instagram':'instagrã','online':'onlaine','surf':'sârf','Spotify':'espotifai','Wi-Fi':'uai fai'};
  function dicionario(){ var d={}; try{ d=JSON.parse(ler('pronuncias')||'{}'); }catch(e){} return Object.assign({},PADRAO,d); }
  function preparar(t){
    var dic=dicionario();
    Object.keys(dic).forEach(function(k){ var x=k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); t=String(t).replace(new RegExp('(^|[^A-Za-zÀ-ÿ])'+x+'(?![A-Za-zÀ-ÿ])','gi'),function(_,a){ return a+dic[k]; }); });
    return String(t)
      .replace(/A\.L\.F\.R\.E\.D\.?/gi,'Alfred')
      .replace(new RegExp('R\\$ ?('+N+')','g'),function(_,v){ var p=v.split(','); return num(p[0])+' reais'+(+p[1]?' e '+ext(+p[1])+' centavos':''); })
      .replace(/(\d{1,2}):(\d{2})/g,function(_,h,m){ return ext(+h)+' e '+ext(+m); })
      .replace(/°C|°/g,' graus').replace(/%/g,' por cento').replace(/km\/h/gi,'quilômetros por hora')
      .replace(/(\d) ?m\b/g,'$1 metros')
      .replace(new RegExp(N,'g'),num)
      .replace(/[*#_()\[\]"]/g,' ').replace(/\s*\/+\s*/g,', ').replace(/\s+/g,' ').trim();
  }
  function parar(){ pedido++; som.pause(); }
  speak=function(t,done){
    parar();
    if(ler('vozlocal')!=='1') return anterior(t,done);
    var eu=pedido;
    speechSynthesis.cancel(); speaking=true; duck(); setVoice('FALANDO'); if(ouv) rec.abort();
    function fim(){ if(eu!==pedido) return; speaking=false; unduck(); setVoice('OK'); if(done) done(); if(cont) setTimeout(ouvir,400); }
    function reserva(){ if(eu!==pedido) return; speaking=false; unduck(); anterior(t,done); }
    /* uma frase por vez erra menos; a próxima já é gerada enquanto a atual toca */
    var partes=(preparar(t).slice(0,1500).match(/[^.!?;]+[.!?;]*/g)||[]).filter(function(p){return /[A-Za-zÀ-ÿ]/.test(p)})
      .reduce(function(l,p){ p=p.trim(); var u=l.length-1; if(u>=0 && (l[u].length<60||p.length<20) && l[u].length+p.length<220) l[u]+=' '+p; else l.push(p); return l; },[]); /* frases muito curtas saem erradas */
    function gerar(i){ var p=partes[i]; if(!p) return null; var r=fetch('http://localhost:8001/?t='+encodeURIComponent(p.trim().slice(0,400))).then(function(r){ if(!r.ok) throw 0; return r.blob(); }); r.catch(function(){}); return r; }
    function tocar(i,audio){
      if(!audio) return fim();
      audio.then(function(b){ if(eu!==pedido) return; var prox=gerar(i+1); if(som.src) URL.revokeObjectURL(som.src); som.src=URL.createObjectURL(b); som.onended=function(){ if(eu===pedido) tocar(i+1,prox); }; return som.play(); })
      .catch(function(){ if(i===0) reserva(); else fim(); });
    }
    tocar(0,gerar(0));
  };
  $('micbtn').addEventListener('click',function(){ parar(); speaking=false; unduck(); });
  var base=alfred;
  alfred=function(q){
    if(/\bvoz (local|do notebook)\b/i.test(q)){ gravar('vozlocal','1'); return diz(q,'Voz do notebook ativada, senhor.'); }
    if(/\bvoz normal\b/i.test(q)){ gravar('vozlocal','0'); return diz(q,'Voz normal restaurada, senhor.'); }
    var m=q.match(/^(?:alfred[, ]*)?(?:pron[uú]ncia|fale) (.+?) (?:como|=) (.+)$/i);
    if(m){ var d={}; try{ d=JSON.parse(ler('pronuncias')||'{}'); }catch(e){} d[m[1].trim()]=m[2].trim(); gravar('pronuncias',JSON.stringify(d)); return diz(q,'Aprendido, senhor: '+m[1]+'.'); }
    base(q);
  };
})();
