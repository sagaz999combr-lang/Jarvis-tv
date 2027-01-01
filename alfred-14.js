(function(){
  function novo(id){ var e=document.createElement('div'); e.id=id; document.body.appendChild(e); return e; }
  function cor(){ document.body.classList.toggle('bat',ler('cor')!=='azul'); }
  cor();

  /* abertura de cinema depois da senha */
  var cine=novo('cine'); cine.innerHTML='<i></i><i></i><b>ACESSO LIBERADO</b>';
  function abertura(){
    cine.className=''; void cine.offsetWidth; cine.className='on';
    document.body.classList.remove('entrada'); void document.body.offsetWidth; document.body.classList.add('entrada');
    setTimeout(function(){ cine.className=''; document.body.classList.remove('entrada'); },2600);
  }
  var antes=diz;
  diz=function(q,a){ if(q==='acesso') abertura(); return antes(q,a); };

  /* aviso falado 10 minutos antes do compromisso */
  setInterval(function(){
    var l; try{ l=JSON.parse(ler('agenda')||'[]'); }catch(e){ return; }
    var ja=(ler('avisados')||'').split(',');
    l.forEach(function(a){
      var falta=new Date(a.d)-Date.now(), id=String(new Date(a.d).getTime());
      if(!a.ok && falta>0 && falta<=600000 && ja.indexOf(id)<0 && !speaking){ ja.push(id); gravar('avisados',ja.slice(-50).join(',')); bip(880); diz('lembrete','Senhor, em '+Math.ceil(falta/60000)+' minutos: '+a.n+'.'); }
    });
  },20000);

  /* junta o MENU antigo dentro do menu único */
  var mx=$('menux'), velho=$('menu');
  if(mx&&velho){ Array.from(velho.children).forEach(function(b){ b.classList.add('abtn'); mx.appendChild(b); });
    Array.from($('micbtn').parentNode.children).forEach(function(e){ if(e.tagName==='SPAN'&&e.textContent==='MENU') e.remove(); }); }

  var base=alfred;
  alfred=function(q){
    var m=q.match(/\b(cor|tema) (azul|amarel\w+|batman)/i);
    if(m){ gravar('cor',/azul/i.test(m[2])?'azul':'amarelo'); cor(); return diz(q,'Tema alterado, senhor.'); }
    base(q);
  };
})();
