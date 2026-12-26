/* Счётчик Friends: визиты, источники, ключевые слова, прокрутка, блоки, кнопки, время. Без личных данных. */
(function(){
  var LS,SS;try{LS=localStorage;SS=sessionStorage}catch(e){}
  try{if(/[?&]notrack=1/.test(location.search))LS.setItem('fr_nt','1');if(LS.getItem('fr_nt'))return}catch(e){}
  if(/bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent))return;
  var EP='/ft.php',q=new URLSearchParams(location.search);
  function id(k,s){try{var v=s.getItem(k);if(!v){v=Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);s.setItem(k,v)}return v}catch(e){return 'x'+Math.random().toString(36).slice(2,9)}}
  var first=0;try{first=LS.getItem('fr_v')?0:1}catch(e){}
  var vid=id('fr_v',LS),sid=id('fr_s',SS),at=null;
  try{at=JSON.parse(SS.getItem('fr_a')||'null')}catch(e){}
  if(!at){
    var rh='';try{rh=document.referrer?new URL(document.referrer).hostname:''}catch(e){}
    if(rh===location.hostname)rh='';
    at={ref:rh,src:q.get('utm_source')||'',med:q.get('utm_medium')||'',camp:q.get('utm_campaign')||'',term:q.get('utm_term')||'',mt:q.get('mt')||'',gclid:(q.get('gclid')||q.get('gbraid')||q.get('wbraid'))?'1':''};
    try{SS.setItem('fr_a',JSON.stringify(at))}catch(e){}
  }
  function send(e,x){
    var d={e:e,sid:sid,vid:vid,p:location.pathname};for(var k in x)d[k]=x[k];
    var b=JSON.stringify(d);
    try{if(navigator.sendBeacon&&navigator.sendBeacon(EP,new Blob([b],{type:'text/plain'})))return}catch(_){}
    try{fetch(EP,{method:'POST',body:b,keepalive:true})}catch(_){}
  }
  var pv={w:innerWidth,h:innerHeight,lang:(navigator.language||'').slice(0,5),nw:first};for(var k in at)pv[k]=at[k];
  send('pv',pv);
  var marks=[25,50,75,100];
  addEventListener('scroll',function(){var h=document.documentElement.scrollHeight-innerHeight;if(h<=0)return;var pc=Math.round(scrollY/h*100);while(marks.length&&pc>=marks[0])send('sc',{v:marks.shift()})},{passive:true});
  function txt(el){return (el.innerText||el.textContent||'').replace(/\s+/g,' ').trim().slice(0,50)}
  function lblOf(s,i){var h=s.querySelector('h1,h2,h3');return h?txt(h):(i===0?'Первый экран':'Блок '+(i+1))}
  var secs=[].slice.call(document.querySelectorAll('header,section,footer')).slice(0,20);
  secs.forEach(function(s,i){s.setAttribute('data-fr',(i<9?'0':'')+(i+1)+'. '+lblOf(s,i))});
  function secOf(el){var s=el.closest&&el.closest('[data-fr]');return s?s.getAttribute('data-fr'):'Другое'}
  if('IntersectionObserver' in window){
    var seen={},io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var n=e.target.getAttribute('data-fr');if(!seen[n]){seen[n]=1;send('sec',{lbl:n})}io.unobserve(e.target)}})},{threshold:.2});
    secs.forEach(function(s){io.observe(s)});
  }
  document.addEventListener('click',function(e){
    var t=e.target;if(!t.closest)return;var a=t.closest('a,button,summary');if(!a)return;
    var href=a.getAttribute('href')||'',L=txt(a),S=secOf(a);
    if(/wa\.me|whatsapp/i.test(href)){var m='';try{m=decodeURIComponent((href.split('text=')[1]||'')).slice(0,180)}catch(_){}send('wa',{lbl:L,sec:S,v:m});return}
    if(/^tel:/.test(href)){send('tel',{lbl:L,sec:S});return}
    if(/#pay$/.test(href)){send('nav',{lbl:L});return} // only the way to the form
    if(/kaspi|pay/i.test(href)||/оплат|вступить|купить|тариф/i.test(L)){send('pay',{lbl:L,sec:S});return}
    if(/\/app\/|\/live\/|\/download|apps\.apple|play\.google|\.apk/i.test(href)||/приложени|скачать/i.test(L)){send('app',{lbl:L,sec:S});return}
    if(a.tagName==='SUMMARY'){send('faq',{lbl:L});return}
    if(/^https?:/.test(href)&&href.indexOf(location.hostname)<0){send('out',{lbl:L,sec:S,v:href.slice(0,120)});return}
    if(/^#/.test(href)){send('nav',{lbl:L});return}
  },true);
  addEventListener('fr:lead',function(){send('lead',{lbl:'Анкета отправлена'})}); // the server has stored the request
  var act=0,last=Date.now(),vis=!document.hidden;
  function tick(){if(vis){var n=Date.now();act+=Math.min(n-last,30000);last=n}}
  setInterval(tick,5000);
  function flush(){tick();send('tm',{v:Math.round(act/1000)})}
  document.addEventListener('visibilitychange',function(){if(document.hidden){flush();vis=false}else{vis=true;last=Date.now()}});
  addEventListener('pagehide',flush);
})();
