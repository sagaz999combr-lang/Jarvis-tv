
/* ===== CONFIGURACAO: mude aqui ===== */
var CONFIG = {
  city: 'IMBITUBA',
  cityName: 'Imbituba',
  lat: -28.24,
  lon: -48.67,
  tzOffsetMin: -180,           // horario de Brasilia (UTC-3)
  appsKeys: [49, 97],          // teclas que abrem os apps: 1 do controle (49) e 1 do teclado numerico (97). Os botoes coloridos sao do navegador da TV
  briefing: true,              // apos a saudacao, fala o clima e o dolar
  greeting: 'auto',            // 'auto' = bom dia/boa tarde/boa noite; ou um texto fixo, ex: 'BOM DIA, SENHOR'
  music: 'back_in_black.mp3.mp3',  // arquivo de audio na mesma pasta do HTML
  volume: 0.6,
  ttsUrl: 'https://jarvis.sagaz999-com-br.workers.dev/tts',                  // endereco da voz no Worker, ex: https://jarvis.seunome.workers.dev/tts
  voice: true,                 // JARVIS fala as respostas e a saudacao pela TV
  topic: (function(){ try { return localStorage.getItem('alfred_canal') || ''; } catch(e){ return ''; } })(), // definido pelo comando: canal NOME
  feeds: [
    {name: 'G1 MUNDO', url: 'https://g1.globo.com/rss/g1/mundo/'},
    {name: 'BBC BRASIL', url: 'https://feeds.bbci.co.uk/portuguese/rss.xml'}
  ]
};

function $(id){ return document.getElementById(id); }
function pad(n){ return n < 10 ? '0' + n : '' + n; }

function getJSON(url, ok, fail){
  var x = new XMLHttpRequest();
  x.open('GET', url, true);
  x.timeout = 15000;
  x.onload = function(){
    if (x.status >= 200 && x.status < 300){
      var j;
      try { j = JSON.parse(x.responseText); } catch (e) { if (fail) fail(); return; }
      ok(j);
    } else if (fail) { fail(); }
  };
  x.onerror = function(){ if (fail) fail(); };
  x.ontimeout = function(){ if (fail) fail(); };
  x.send();
}

function fmt(n, dec){
  var s = n.toFixed(dec).split('.');
  s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return s.join(',');
}
function stamp(){ var d = nowBR(); $('st-upd').textContent = pad(d.h) + ':' + pad(d.m); }
function setSt(id, ok){ $(id).textContent = ok ? 'OK' : 'SEM SINAL'; $(id).style.color = ok ? '#3dffb0' : '#ff5a6e'; }

/* ===== marcas do anel ===== */
(function(){
  var t = $('ticks'), html = '';
  for (var i = 0; i < 72; i++){
    var r = i * 5;
    html += '<div class="tm' + (i % 6 === 0 ? ' tl' : '') + '" style="-webkit-transform:rotate(' + r + 'deg);transform:rotate(' + r + 'deg)"></div>';
  }
  t.innerHTML = html;
})();

/* ===== relogio ===== */
var DAYS = ['DOMINGO','SEGUNDA','TERÇA','QUARTA','QUINTA','SEXTA','SÁBADO'];
var MONTHS = ['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
var timeOffsetMs = 0;
function nowBR(){
  var b = new Date(Date.now() + timeOffsetMs + CONFIG.tzOffsetMin * 60000);
  return {h: b.getUTCHours(), m: b.getUTCMinutes(), s: b.getUTCSeconds(), dow: b.getUTCDay(), day: b.getUTCDate(), mon: b.getUTCMonth()};
}
function syncTime(){
  getJSON('https://worldtimeapi.org/api/timezone/America/Sao_Paulo', function(j){
    if (j && j.unixtime) timeOffsetMs = j.unixtime * 1000 - Date.now();
  }, function(){
    getJSON('https://timeapi.io/api/Time/current/zone?timeZone=America/Sao_Paulo', function(j){
      if (j && j.year) timeOffsetMs = Date.UTC(j.year, j.month - 1, j.day, j.hour, j.minute, j.seconds) - CONFIG.tzOffsetMin * 60000 - Date.now();
    });
  });
}
function updateClock(){
  var n = nowBR();
  $('time').textContent = pad(n.h) + ':' + pad(n.m);
  $('sec').textContent = pad(n.s);
  $('date').textContent = DAYS[n.dow] + ' // ' + pad(n.day) + ' ' + MONTHS[n.mon];
}
updateClock(); setInterval(updateClock, 1000);
syncTime(); setInterval(syncTime, 30 * 60 * 1000);

var lastWx = null, lastFx = {};
/* ===== clima (Open-Meteo, sem chave) ===== */
function wxText(c){
  if (c === 0) return 'CÉU LIMPO';
  if (c === 1) return 'POUCAS NUVENS';
  if (c === 2) return 'PARCIALMENTE NUBLADO';
  if (c === 3) return 'NUBLADO';
  if (c === 45 || c === 48) return 'NEVOEIRO';
  if (c >= 51 && c <= 57) return 'GAROA';
  if (c === 61) return 'CHUVA FRACA';
  if (c === 63) return 'CHUVA';
  if (c === 65 || c === 66 || c === 67) return 'CHUVA FORTE';
  if (c >= 71 && c <= 77) return 'NEVE';
  if (c >= 80 && c <= 82) return 'PANCADAS DE CHUVA';
  if (c === 85 || c === 86) return 'NEVE';
  if (c === 95) return 'TEMPESTADE';
  if (c === 96 || c === 99) return 'TEMPESTADE COM GRANIZO';
  return 'CONDIÇÃO DESCONHECIDA';
}
function loadWeather(){
  $('city').textContent = CONFIG.city;
  var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + CONFIG.lat + '&longitude=' + CONFIG.lon +
    '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m' +
    '&daily=temperature_2m_max,temperature_2m_min&timezone=auto';
  getJSON(url, function(j){
    try {
      var c = j.current;
      lastWx = {t: Math.round(c.temperature_2m), c: wxText(c.weather_code), f: Math.round(c.apparent_temperature), mx: Math.round(j.daily.temperature_2m_max[0]), mn: Math.round(j.daily.temperature_2m_min[0])};
      $('temp').innerHTML = Math.round(c.temperature_2m) + '&deg;C';
      $('cond').textContent = wxText(c.weather_code);
      $('feel').innerHTML = Math.round(c.apparent_temperature) + '&deg;C';
      $('hum').textContent = Math.round(c.relative_humidity_2m) + '%';
      $('wind').textContent = Math.round(c.wind_speed_10m) + ' KM/H';
      $('mm').innerHTML = Math.round(j.daily.temperature_2m_max[0]) + '&deg; / ' + Math.round(j.daily.temperature_2m_min[0]) + '&deg;';
      setSt('st-wx', true); stamp();
    } catch (e) { setSt('st-wx', false); }
  }, function(){ setSt('st-wx', false); });
}

/* ===== financas (AwesomeAPI, sem chave) ===== */
var FX = ['USDBRL','EURBRL','BTCBRL','ETHBRL'];
function loadFinance(){
  getJSON('https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,BTC-BRL,ETH-BRL', function(j){
    var any = false;
    for (var i = 0; i < FX.length; i++){
      var k = FX[i], o = j[k];
      if (!o) continue;
      any = true;
      var v = parseFloat(o.bid), p = parseFloat(o.pctChange);
      lastFx[k] = v;
      $('v-' + k).textContent = 'R$ ' + fmt(v, v > 1000 ? 0 : 2);
      var pe = $('p-' + k);
      pe.textContent = (p >= 0 ? '+' : '') + p.toFixed(2).replace('.', ',') + '%';
      pe.className = 'pc ' + (p >= 0 ? 'up' : 'down');
    }
    setSt('st-fx', any); if (any) stamp();
  }, function(){ setSt('st-fx', false); });
}

/* ===== noticias (RSS via rss2json) ===== */
var feedItems = [], pool = [], newsIdx = 0, PAGE = 4;
function clean(s){ return String(s).replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').replace(/&#8211;/g,'-'); }
function rebuildPool(){
  pool = [];
  var max = 0, i, f;
  for (f = 0; f < feedItems.length; f++){ if (feedItems[f] && feedItems[f].length > max) max = feedItems[f].length; }
  for (i = 0; i < max; i++){
    for (f = 0; f < feedItems.length; f++){
      if (feedItems[f] && feedItems[f][i]) pool.push(feedItems[f][i]);
    }
  }
  var parts = [];
  for (i = 0; i < pool.length; i++){ parts.push(pool[i].title.toUpperCase()); }
  if (parts.length){
    var txt = parts.join('   //   ') + '   //   ';
    var tk = $('tk');
    tk.textContent = txt + txt;
    var dur = Math.max(60, Math.round(txt.length * 0.17)) + 's';
    tk.style.webkitAnimationDuration = dur; tk.style.animationDuration = dur;
  }
}
function showNews(){
  if (!pool.length) return;
  var box = $('newslist');
  box.style.opacity = 0;
  setTimeout(function(){
    box.innerHTML = '';
    for (var i = 0; i < PAGE && i < pool.length; i++){
      var it = pool[(newsIdx + i) % pool.length];
      var d = document.createElement('div'); d.className = 'ni';
      var s = document.createElement('div'); s.className = 'src'; s.textContent = it.src;
      var t = document.createElement('div'); t.className = 'nt'; t.textContent = it.title;
      d.appendChild(s); d.appendChild(t); box.appendChild(d);
    }
    newsIdx = (newsIdx + PAGE) % pool.length;
    box.style.opacity = 1;
  }, 400);
}
function getText(url, ok, fail){
  var x = new XMLHttpRequest();
  x.open('GET', url, true);
  x.timeout = 15000;
  x.onload = function(){ if (x.status >= 200 && x.status < 300) ok(x.responseText); else if (fail) fail(); };
  x.onerror = function(){ if (fail) fail(); };
  x.ontimeout = function(){ if (fail) fail(); };
  x.send();
}
function parseRss(xml, name){
  var arr = [];
  try {
    var doc = (new DOMParser()).parseFromString(xml, 'text/xml');
    var items = doc.getElementsByTagName('item');
    for (var i = 0; i < items.length && i < 10; i++){
      var t = items[i].getElementsByTagName('title')[0];
      if (t) arr.push({src: name, title: clean(t.textContent)});
    }
  } catch (e) {}
  return arr;
}
var PROXIES = [
  function(u){ return 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u); },
  function(u){ return 'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(u); },
  function(u){ return 'https://corsproxy.io/?' + encodeURIComponent(u); }
];
function fetchFeed(fd, cb){
  var finished = false, pending = 1 + PROXIES.length;
  function got(arr){
    if (finished) return;
    if (arr && arr.length){ finished = true; cb(arr); return; }
    pending--;
    if (pending <= 0){ finished = true; cb([]); }
  }
  getJSON('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(fd.url), function(j){
    var arr = [];
    if (j && j.items){
      for (var i = 0; i < j.items.length && i < 10; i++){ arr.push({src: fd.name, title: clean(j.items[i].title), img: j.items[i].thumbnail || (j.items[i].enclosure && j.items[i].enclosure.link) || ''}); }
    }
    got(arr);
  }, function(){ got([]); });
  for (var p = 0; p < PROXIES.length; p++){
    (function(i){
      getText(PROXIES[i](fd.url), function(t){ got(parseRss(t, fd.name)); }, function(){ got([]); });
    })(p);
  }
}
function loadNewsExternal(){
  for (var n = 0; n < CONFIG.feeds.length; n++){
    (function(idx){
      fetchFeed(CONFIG.feeds[idx], function(arr){ feedItems[idx] = arr; finishNews(); });
    })(n);
  }
}
function loadNews(){
  $('st-nw').textContent = 'CARREGANDO'; $('st-nw').style.color = '#ffb84d';
  getJSON('news.json?t=' + new Date().getTime(), function(j){
    if (j && j.items && j.items.length){
      for (var f = 0; f < CONFIG.feeds.length; f++){
        var arr = [];
        for (var i = 0; i < j.items.length; i++){ if (j.items[i].src === CONFIG.feeds[f].name) arr.push({src: j.items[i].src, title: clean(j.items[i].title)}); }
        feedItems[f] = arr;
      }
      finishNews();
    } else { loadNewsExternal(); }
  }, loadNewsExternal);
}
var newsShown = false;
function finishNews(){
  rebuildPool();
  setSt('st-nw', pool.length > 0);
  if (pool.length){ stamp(); if (!newsShown){ newsShown = true; showNews(); } }
}
setInterval(showNews, 12000);

/* ===== audio ===== */
var audio = $('music'), musicWanted = false;
function setAudio(t, ok){ $('st-audio').textContent = t; $('st-audio').style.color = ok ? '#3dffb0' : '#ff5a6e'; }
audio.addEventListener('playing', function(){ setAudio('TOCANDO', true); });
audio.addEventListener('pause', function(){ setAudio('PAUSADO', true); });
audio.addEventListener('ended', function(){ setAudio('FINALIZADO', true); });
audio.addEventListener('error', function(){ setAudio('SEM ARQUIVO', false); });
audio.volume = CONFIG.volume;
audio.src = CONFIG.music;
function startMusic(){
  musicWanted = true;
  var p;
  try { p = audio.play(); } catch (e) {}
  if (p && p.catch){ p.catch(function(){ setAudio('PRESSIONE OK', false); }); }
}
function toggleMusic(e){
  if (!musicWanted) return;
  if (audio.paused){ try { audio.play(); } catch (x) {} } else { audio.pause(); }
}
setAudio('AGUARDANDO', true);

/* ===== abertura ===== */
function greetingText(){
  if (CONFIG.greeting !== 'auto') return CONFIG.greeting;
  var h = nowBR().h;
  if (h >= 5 && h < 12) return 'BOM DIA, SENHOR';
  if (h >= 12 && h < 18) return 'BOA TARDE, SENHOR';
  return 'BOA NOITE, SENHOR';
}
var voice = $('voice'), vq = [], vdone = null, savedVol = null, speaking = false, vtimer = null;
function duck(){ try { if (!audio.paused && savedVol === null){ savedVol = audio.volume; audio.volume = Math.min(savedVol, 0.15); } } catch (e) {} }
function unduck(){ try { if (savedVol !== null){ audio.volume = savedVol; savedVol = null; } } catch (e) {} }
function chunkText(text){
  var parts = String(text).match(/[^.!?]+[.!?]*/g) || [String(text)], out = [], cur = '';
  for (var i = 0; i < parts.length; i++){
    var p = parts[i].replace(/^\s+|\s+$/g, '');
    while (p.length > 180){ out.push(p.substring(0, 180)); p = p.substring(180); }
    if ((cur + ' ' + p).length > 180){ if (cur) out.push(cur); cur = p; } else { cur = cur ? cur + ' ' + p : p; }
  }
  if (cur) out.push(cur);
  return out;
}
function finishVoice(){
  vq = []; unduck(); speaking = false; clearTimeout(vtimer);
  if (vdone){ var d = vdone; vdone = null; d(); }
}
function playNext(){
  if (!vq.length){ setVoice('OK'); finishVoice(); return; }
  duck(); speaking = true;
  voice.src = (CONFIG.ttsUrl ? CONFIG.ttsUrl + '?q=' : 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=pt-BR&q=') + encodeURIComponent(vq.shift());
  try { voice.play(); } catch (e) { finishVoice(); return; }
  clearTimeout(vtimer);
  vtimer = setTimeout(function(){ setVoice('FALHOU'); fallbackSpeak(); }, 25000);
}
function setVoice(t){ var e = $('st-voice'); e.textContent = t; e.style.color = (t === 'FALHOU') ? '#ff5a6e' : '#3dffb0'; }
voice.addEventListener('playing', function(){ setVoice('FALANDO'); });
voice.addEventListener('ended', playNext);
voice.addEventListener('error', function(){ setVoice('FALHOU'); fallbackSpeak(); });
var lastSpoken = '';
function fallbackSpeak(){
  var t = lastSpoken;
  try {
    if (window.speechSynthesis && window.SpeechSynthesisUtterance && t){
      var u = new SpeechSynthesisUtterance(t.toLowerCase());
      u.lang = 'pt-BR';
      window.speechSynthesis.speak(u);
    }
  } catch (e) {}
  finishVoice();
}
function speak(t, done){
  lastSpoken = String(t);
  vdone = done || null;
  vq = chunkText(t);
  playNext();
}
function show(id, delay){ setTimeout(function(){ $(id).className += ' on'; }, delay); }
var gt = greetingText();
$('greet').textContent = gt;
show('b1', 300); show('b2', 1100); show('b3', 1900);
var musicKicked = false;
function kickMusic(){ if (musicKicked) return; musicKicked = true; startMusic(); }
function safeKick(){ if (musicKicked) return; if (speaking){ setTimeout(safeKick, 3000); return; } kickMusic(); }
setTimeout(function(){ $('greet').style.opacity = 1; if (CONFIG.voice){ speak(gt, function(){ if (CONFIG.briefing && lastWx){ speak(briefingText(), kickMusic); } else { kickMusic(); } }); setTimeout(safeKick, 20000); } else { kickMusic(); } }, 2900);
setTimeout(function(){ $('boot').style.opacity = 0; }, 7500);
setTimeout(function(){ $('boot').style.display = 'none'; }, 8700);

/* ===== conversa com a IA (mensagens vindas do celular) ===== */
var aiOk = false, lastId = null, primed = false, inflight = false, tw = null;
function setBusy(b){
  $('core').className = b ? 'core busy' : 'core';
  $('chat').className = b ? 'panel talk' : 'panel';
}
function setChatState(s){
  var map = {listening: 'OUVINDO...', thinking: 'PROCESSANDO...', speaking: 'TRANSMITINDO', idle: 'AGUARDANDO'};
  $('cst').textContent = map[s] || 'AGUARDANDO';
  setBusy(s === 'listening' || s === 'thinking' || s === 'speaking');
}
function typeAnswer(text){
  if (tw) clearInterval(tw);
  var el = $('ca'), i = 0;
  el.textContent = '';
  setChatState('speaking');
  tw = setInterval(function(){
    i += 2;
    el.textContent = text.substring(0, i);
    if (i >= text.length){ clearInterval(tw); tw = null; setChatState('idle'); }
  }, 28);
}
function weatherSpeech(){
  if (!lastWx) return 'Ainda não consegui os dados do clima, senhor.';
  return 'Em ' + CONFIG.cityName + ' faz ' + lastWx.t + ' graus. Condição atual: ' + lastWx.c.toLowerCase() + '. A sensação é de ' + lastWx.f + ' graus, com máxima de ' + lastWx.mx + ' e mínima de ' + lastWx.mn + ' graus hoje.';
}
function financeSpeech(){
  var p = [];
  if (lastFx.USDBRL) p.push('o dólar está em ' + fmt(lastFx.USDBRL, 2) + ' reais');
  if (lastFx.EURBRL) p.push('o euro em ' + fmt(lastFx.EURBRL, 2));
  if (lastFx.BTCBRL) p.push('e o bitcoin em ' + Math.round(lastFx.BTCBRL / 1000) + ' mil reais');
  if (!p.length) return 'Ainda não consegui as cotações, senhor.';
  var t = p.join(', ');
  return t.charAt(0).toUpperCase() + t.substring(1) + '.';
}
function newsSpeech(){
  if (!pool.length) return 'Ainda não carreguei as manchetes, senhor.';
  var t = 'Estas são as principais manchetes, senhor. ';
  for (var i = 0; i < 3 && i < pool.length; i++){
    var h = pool[i].title.replace(/[.!?]+$/, '');
    t += (i + 1) + '. ' + h + '. ';
  }
  return t;
}
function briefingText(){
  var t = 'Em ' + CONFIG.cityName + ', faz ' + lastWx.t + ' graus, ' + lastWx.c.toLowerCase() + '.';
  if (lastFx.USDBRL) t += ' O dólar está em ' + fmt(lastFx.USDBRL, 2) + ' reais.';
  return t;
}

/* ===== aplicativos ===== */
var APPS = [
  {k: 'youtube', n: 'YOUTUBE', u: 'https://www.youtube.com/tv'},
  {k: 'spotify', n: 'SPOTIFY', u: 'https://open.spotify.com'},
  {k: 'netflix', n: 'NETFLIX', u: 'https://www.netflix.com'},
  {k: 'globoplay', n: 'GLOBOPLAY', u: 'https://globoplay.globo.com'},
  {k: 'google', n: 'GOOGLE', u: 'https://www.google.com'},
  {k: 'g1', n: 'G1', u: 'https://g1.globo.com'}
];
var appsOpen = false, appSel = 0;
function renderApps(){
  for (var i = 0; i < APPS.length; i++){ $('at' + i).className = 'at' + (i === appSel ? ' sel' : ''); }
}
(function(){
  var h = '';
  for (var i = 0; i < APPS.length; i++){ h += '<div class="at" id="at' + i + '">' + APPS[i].n + '</div>'; }
  $('atiles').innerHTML = h;
  for (var j = 0; j < APPS.length; j++){
    $('at' + j).onclick = (function(k){ return function(){ openApp(APPS[k].k); }; })(j);
  }
})();
function showApps(){ appsOpen = true; appSel = 0; $('apps').className = 'show'; renderApps(); }
function hideApps(){ appsOpen = false; $('apps').className = ''; }
$('appsbtn').onclick = showApps;
function openApp(key){
  var a = null;
  for (var i = 0; i < APPS.length; i++){ if (APPS[i].k === key) a = APPS[i]; }
  if (!a) return false;
  hideApps();
  $('cq').textContent = 'COMANDO > ABRIR ' + a.n;
  typeAnswer('ABRINDO ' + a.n + ', SENHOR. PARA VOLTAR, USE O BOTÃO VOLTAR DO CONTROLE.');
  setTimeout(function(){ window.location.href = a.u; }, 1800);
  return true;
}
function appsKey(k){
  var n = APPS.length;
  if (k === 37) appSel = Math.max(0, appSel - 1);
  else if (k === 39) appSel = Math.min(n - 1, appSel + 1);
  else if (k === 38) appSel = Math.max(0, appSel - 3);
  else if (k === 40) appSel = Math.min(n - 1, appSel + 3);
  else if (k === 13){ openApp(APPS[appSel].k); return; }
  else if (k === 461 || k === 27 || k === 8){ hideApps(); return; }
  renderApps();
}
function inList(v, arr){ for (var i = 0; i < arr.length; i++){ if (arr[i] === v) return true; } return false; }
function inApps(el){ while (el){ if (el.id === 'apps' || el.id === 'appsbtn') return true; el = el.parentNode; } return false; }
document.addEventListener('keydown', function(e){
  var k = e.keyCode;
  $('st-key').textContent = k;
  if (appsOpen){ appsKey(k); e.preventDefault(); return; }
  if (inList(k, CONFIG.appsKeys)){ showApps(); e.preventDefault(); return; }
  if (k === 50 || k === 98 || k === 415 || k === 19 || k === 179){ toggleMusic(null); }
});
$('musbtn').onclick = function(){ toggleMusic(null); };

function handleRelay(raw){
  var o;
  try { o = JSON.parse(raw); } catch (e) { return; }
  if (o.t === 'state'){ setChatState(o.s); }
  else if (o.t === 'chat'){
    $('cq').textContent = 'VOCÊ > ' + String(o.q).substring(0, 120);
    typeAnswer(String(o.a));
    if (CONFIG.voice) speak(String(o.a));
  }
  else if (o.t === 'cmd'){
    var shown = String(o.a || 'COMANDO EXECUTADO, SENHOR.'), spoken = shown;
    if (o.cmd === 'pause'){ audio.pause(); }
    else if (o.cmd === 'play'){ musicWanted = true; try { audio.play(); } catch (e1) {} }
    else if (o.cmd === 'volup'){ try { audio.volume = Math.min(1, audio.volume + 0.15); } catch (e2) {} }
    else if (o.cmd === 'voldown'){ try { audio.volume = Math.max(0, audio.volume - 0.15); } catch (e3) {} }
    else if (o.cmd === 'weather'){ shown = spoken = weatherSpeech(); }
    else if (o.cmd === 'finance'){ shown = spoken = financeSpeech(); }
    else if (o.cmd === 'news'){ spoken = newsSpeech(); shown = pool.length ? 'LENDO AS MANCHETES, SENHOR.' : spoken; }
    else if (o.cmd === 'open'){
      if (openApp(o.app)) return;
      shown = spoken = 'Não conheço esse aplicativo, senhor.';
    }
    $('cq').textContent = 'COMANDO > ' + String(o.q || o.cmd).substring(0, 100);
    typeAnswer(shown);
    if (CONFIG.voice) speak(spoken);
  }
}
function pollRelay(){
  if (!CONFIG.topic || inflight) return;
  inflight = true;
  var x = new XMLHttpRequest();
  x.open('GET', 'https://ntfy.sh/' + CONFIG.topic + '/json?poll=1&since=' + (lastId || 'latest'), true);
  x.timeout = 10000;
  x.onload = function(){
    inflight = false;
    if (x.status !== 200){ aiOk = false; setSt('st-ai', false); return; }
    aiOk = true; setSt('st-ai', true);
    var lines = x.responseText.split('\n');
    for (var i = 0; i < lines.length; i++){
      if (!lines[i]) continue;
      var m;
      try { m = JSON.parse(lines[i]); } catch (e) { continue; }
      if (m.event !== 'message') continue;
      lastId = m.id;
      if (primed) handleRelay(m.message);
    }
    primed = true;
  };
  x.onerror = function(){ inflight = false; aiOk = false; setSt('st-ai', false); };
  x.ontimeout = function(){ inflight = false; aiOk = false; setSt('st-ai', false); };
  x.send();
}
function connectRelay(){
  try {
    var es = new EventSource('https://ntfy.sh/' + CONFIG.topic + '/sse');
    es.onopen = function(){ aiOk = true; setSt('st-ai', true); };
    es.onmessage = function(e){
      var m;
      try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.event === 'message') handleRelay(m.message);
    };
    es.onerror = function(){
      aiOk = false; setSt('st-ai', false);
      if (es.readyState === 2){ setTimeout(connectRelay, 15000); }
    };
  } catch (err) {
    setInterval(pollRelay, 10000); pollRelay();
  }
}
if (CONFIG.topic){
  connectRelay();
} else {
  $('st-ai').textContent = 'NÃO CONFIGURADO'; $('st-ai').style.color = '#ffb84d';
  $('ca').textContent = 'CONTROLE PELO CELULAR DESLIGADO. DIGITE: canal SEU-NOME-SECRETO';
}

/* ===== medidores e hex decorativos ===== */
function hx(){ var h = Math.floor(Math.random() * 65536).toString(16).toUpperCase(); while (h.length < 4) h = '0' + h; return h; }
setInterval(function(){
  var out = [];
  for (var r = 0; r < 3; r++){ var l = []; for (var c = 0; c < 6; c++) l.push(hx()); out.push(l.join(' ')); }
  $('hex').textContent = out.join('\n');
}, 600);
setInterval(function(){
  for (var i = 1; i <= 6; i++){
    var w = 35 + Math.round(Math.random() * 63);
    if (i === 5) w = aiOk ? 96 : 8;
    $('gf' + i).style.width = w + '%';
  }
}, 2200);

/* ===== iniciar dados ===== */
loadWeather(); loadFinance(); loadNews();
setInterval(loadWeather, 15 * 60 * 1000);
setInterval(loadFinance, 60 * 1000);
setInterval(loadNews, 10 * 60 * 1000);
