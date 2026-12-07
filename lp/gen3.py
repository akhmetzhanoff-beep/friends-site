import os, json, urllib.parse
WA = "https://wa.me/77010999592?text="
def wa(t): return WA + urllib.parse.quote(t)

THEMES = {
 # mint glow: light, airy, from palette 051F20 0B2B26 163832 235347 8EB69B DAF1DE
 "mint": dict(fonts="Manrope:wght@400;600;800", head="Manrope", body="Manrope", hw=800, ls="-.04em", up="none",
   bg="#DAF1DE", bg2="#FFFFFF", fg="#051F20", mut="#3E5C52", acc="#235347", acc2="#163832", onacc="#DAF1DE",
   pills=["#051F20", "#0B2B26", "#163832", "#235347", "#8EB69B", "#F4FBF5"], pilltxt=["#DAF1DE"]*4+["#051F20", "#051F20"],
   glow="radial-gradient(60% 50% at 20% 0%,#FFFFFF 0%,rgba(255,255,255,0) 70%),linear-gradient(180deg,#DAF1DE 0%,#8EB69B 140%)",
   dark="#051F20", darkfg="#DAF1DE", line="rgba(5,31,32,.12)", radius="28px"),
 # navy + coral: bold, uppercase
 "coral": dict(fonts="Oswald:wght@500;700&family=Inter:wght@400;500;600", head="Oswald", body="Inter", hw=700, ls="-.01em", up="uppercase",
   bg="#161E2F", bg2="#242F49", fg="#F5F1EE", mut="#A9B1C3", acc="#FFA586", acc2="#B51A2B", onacc="#161E2F",
   pills=["#161E2F", "#242F49", "#384358", "#FFA586", "#B51A2B", "#541A2E"], pilltxt=["#F5F1EE", "#F5F1EE", "#F5F1EE", "#161E2F", "#F5F1EE", "#F5F1EE"],
   glow="linear-gradient(180deg,#541A2E 0%,#B51A2B 18%,#FFA586 36%,#384358 60%,#161E2F 85%)",
   dark="#541A2E", darkfg="#F5F1EE", line="rgba(255,165,134,.25)", radius="999px"),
 # espresso cinematic: premium warm
 "espresso": dict(fonts="Cormorant+Garamond:wght@500;700&family=Inter:wght@400;500;600", head="Cormorant Garamond", body="Inter", hw=700, ls="-.01em", up="none",
   bg="#2B1D17", bg2="#3A2820", fg="#FAF6F0", mut="#C9B8A6", acc="#C48A5A", acc2="#E7D6C1", onacc="#2B1D17",
   pills=["#2B1D17", "#6B4A3A", "#C48A5A", "#E7D6C1", "#FAF6F0", "#FAF6F0"], pilltxt=["#FAF6F0", "#FAF6F0", "#2B1D17", "#2B1D17", "#2B1D17", "#2B1D17"],
   glow="radial-gradient(50% 40% at 70% 10%,rgba(196,138,90,.35) 0%,rgba(43,29,23,0) 70%),#2B1D17",
   dark="#1E140F", darkfg="#FAF6F0", line="rgba(231,214,193,.18)", radius="999px"),
}

def page(slug, th, title, desc, eb, h1, lead, pills, scenes, nums, cards_h, cards, cta2=None):
    art = ART[slug]
    t = THEMES[th]
    pay = f"https://friendscommunity.kz/?s=lp_{slug}#pay"
    w = cta2 or ("Задать вопрос", wa(f"Здравствуйте! Я со страницы Friends «{title}». Хочу узнать подробнее."))
    pill_html = "".join(f'<div class="pill" style="--i:{i};background:{t["pills"][i]};color:{t["pilltxt"][i]}"><span>{p[0]}</span><b>{p[1]}</b></div>' for i, p in enumerate(pills))
    scene_html = "".join(f'<div class="scene" data-t="{s[0]}"><div class="sv">{s[2]}</div></div>' for s in scenes)
    scene_txt = json.dumps([[s[0], s[1]] for s in scenes], ensure_ascii=False)
    num_html = "".join(f'<div><b data-n="{n}" data-s="{sfx}">0</b><span>{lab}</span></div>' for n, sfx, lab in nums)
    card_html = "".join(f'<div class="card"><span class="n">{i+1:02d}</span><h3>{a}</h3><p>{b}</p></div>' for i, (a, b) in enumerate(cards))
    return f"""<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · FRIENDS</title><meta name="description" content="{desc}"><meta name="theme-color" content="{t['bg']}"><link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family={t['fonts']}&display=swap" rel="stylesheet">
<style>
:root{{--bg:{t['bg']};--bg2:{t['bg2']};--fg:{t['fg']};--mut:{t['mut']};--acc:{t['acc']};--acc2:{t['acc2']};--on:{t['onacc']};--line:{t['line']};--r:{t['radius']}}}
*{{box-sizing:border-box;margin:0;padding:0}}html{{scroll-behavior:smooth}}
body{{background:var(--bg);color:var(--fg);font:400 17px/1.6 '{t['body']}',system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:hidden}}
.w{{max-width:1120px;margin:0 auto;padding:0 22px}}
h1,h2,h3{{font-family:'{t['head']}',sans-serif;font-weight:{t['hw']};letter-spacing:{t['ls']};line-height:1.02;text-transform:{t['up']}}}
h1{{font-size:clamp(46px,8vw,104px)}}h2{{font-size:clamp(34px,5vw,62px);margin-bottom:28px}}h3{{font-size:22px;margin-bottom:6px}}
.eb{{display:block;font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:var(--acc);font-weight:600;margin-bottom:16px}}
.ac{{color:var(--acc)}}section{{padding:96px 0}}
nav{{position:sticky;top:0;z-index:30;backdrop-filter:blur(12px);background:color-mix(in srgb,var(--bg) 82%,transparent);border-bottom:1px solid var(--line)}}
nav .w{{display:flex;align-items:center;justify-content:space-between;height:62px}}
.logo{{font-family:'{t['head']}';font-weight:{t['hw']};font-size:22px;color:var(--fg);text-decoration:none;text-transform:{t['up']}}}
.btn{{display:inline-block;padding:17px 28px;border-radius:999px;font-weight:600;text-decoration:none;transition:.25s;text-align:center}}
.btn.p{{background:var(--acc);color:var(--on)}}.btn.p:hover{{transform:translateY(-2px);filter:brightness(1.08)}}
.btn.o{{border:1px solid var(--fg);color:var(--fg)}}.btn.s{{padding:10px 18px;font-size:14px}}
.hero{{background:{t['glow']}}}
.hgrid{{min-height:calc(100vh - 62px);display:grid;grid-template-columns:1.1fr .9fr;align-items:center;gap:40px;padding:50px 0}}
.hgrid p{{font-size:19px;color:var(--mut);max-width:540px;margin:24px 0 32px}}
.ctas{{display:flex;gap:12px;flex-wrap:wrap}}
.stack{{position:relative;height:520px}}
.art{{position:relative;height:540px;display:flex;align-items:center;justify-content:center}}.art svg{{width:100%;height:100%;overflow:visible}}
.pill{{position:absolute;left:8%;right:8%;height:120px;border-radius:999px;display:flex;flex-direction:column;justify-content:flex-start;padding:12px 46px 0;box-shadow:0 26px 50px rgba(0,0,0,.28);
 top:calc(var(--i) * 66px);transform:translateY(40px) scale(.96);opacity:0;animation:in .9s cubic-bezier(.2,.7,.2,1) forwards;animation-delay:calc(var(--i) * .14s)}}
.pill span{{font-size:12px;letter-spacing:.14em;text-transform:uppercase;opacity:.75}}.pill b{{font-family:'{t['head']}';font-size:22px;line-height:1.15;font-weight:{t['hw']};text-transform:{t['up']}}}
@keyframes in{{to{{transform:none;opacity:1}}}}
.stack:hover .pill{{transform:translateY(calc(var(--i) * 6px))}}
/* reel */
.reel{{position:relative}}
.reel .pin{{position:sticky;top:62px;height:calc(100vh - 62px);overflow:hidden;background:{t['dark']}}}
.scene{{position:absolute;inset:0;opacity:0;transition:opacity .6s}}.scene.on{{opacity:1}}
.sv{{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}}
.sv video,.sv img{{width:100%;height:100%;object-fit:cover;filter:saturate(.9) brightness(.62)}}
.sv .big{{font-family:'{t['head']}';font-size:clamp(70px,14vw,200px);font-weight:{t['hw']};color:{t['darkfg']};opacity:.12;text-transform:{t['up']}}}
.rtxt{{position:absolute;left:0;right:0;bottom:12%;z-index:5;color:#fff;text-align:left}}
.rtxt .k{{font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:var(--acc);margin-bottom:10px}}
.rtxt h2{{color:#fff;margin:0 0 10px;min-height:1.1em}}.rtxt p{{max-width:560px;color:rgba(255,255,255,.82);font-size:18px}}
.dots{{position:absolute;right:22px;top:50%;transform:translateY(-50%);display:grid;gap:10px;z-index:6}}.dots i{{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.35);display:block}}.dots i.on{{background:var(--acc)}}
.pix{{position:absolute;inset:0;z-index:4;pointer-events:none;display:grid;grid-template-columns:repeat(12,1fr);grid-template-rows:repeat(8,1fr)}}
.pix i{{background:{t['dark']};opacity:0;transition:opacity .25s}}
.nums{{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}}
.nums b{{display:block;font-family:'{t['head']}';font-size:clamp(42px,5.4vw,70px);color:var(--acc);font-weight:{t['hw']}}}.nums span{{color:var(--mut)}}
.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}}
.card{{background:var(--bg2);border:1px solid var(--line);border-radius:26px;padding:26px;opacity:0;transform:translateY(40px);transition:.7s cubic-bezier(.2,.7,.2,1)}}
.card.in{{opacity:1;transform:none}}.card p{{color:var(--mut);font-size:15.5px}}.card .n{{font-family:'{t['head']}';color:var(--acc);display:block;margin-bottom:10px}}
.res img{{width:76px;height:76px;border-radius:50%;object-fit:cover;margin-bottom:12px}}
.price{{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px}}.price .card{{opacity:1;transform:none;display:flex;flex-direction:column;gap:10px}}
.bigp{{font-family:'{t['head']}';font-size:48px;font-weight:{t['hw']}}}
ul.ck{{list-style:none;display:grid;gap:8px;margin:6px 0 16px}}ul.ck li:before{{content:"✓  ";color:var(--acc)}}
.offer{{margin-top:22px;border:1px solid var(--acc);border-radius:20px;padding:18px 22px}}
footer{{padding:36px 0;border-top:1px solid var(--line);font-size:14px;color:var(--mut)}}footer a{{color:var(--acc)}}
.stick{{position:fixed;left:0;right:0;bottom:0;padding:10px 14px;background:var(--bg);border-top:1px solid var(--line);display:none;gap:10px;z-index:40}}.stick .btn{{flex:1;padding:13px 10px;font-size:15px}}
@media(max-width:820px){{.art{{height:400px}}.hgrid{{grid-template-columns:1fr;min-height:auto}}.stack{{height:470px}}.pill{{height:104px;padding:10px 30px 0;top:calc(var(--i) * 60px)}}.nums{{grid-template-columns:1fr 1fr}}.stick{{display:flex}}body{{padding-bottom:70px}}}}
@media(prefers-reduced-motion:reduce){{*{{animation:none!important;transition:none!important}}.pill,.card{{opacity:1;transform:none}}}}
</style>
<script>!function(f,b,e,v,n,t,s){{if(f.fbq)return;n=f.fbq=function(){{n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)}};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','1106102117865663');fbq('init','194551026765792');fbq('track','PageView');
document.addEventListener('click',function(e){{var a=e.target.closest('a');if(!a)return;if(a.href.indexOf('wa.me')>-1)fbq('track','Contact');if(a.href.indexOf('#pay')>-1)fbq('track','InitiateCheckout');}});</script>
</head><body>
<nav><div class="w"><a class="logo" href="/">Friends.</a><a class="btn p s" href="{pay}">Оплатить</a></div></nav>
<header class="hero"><div class="w hgrid">
<div><span class="eb">{eb}</span><h1>{h1}</h1><p>{lead}</p>
<div class="ctas"><a class="btn p" href="{pay}">Вступить в Friends</a><a class="btn o" href="{w[1]}">{w[0]}</a></div></div>
<div class="art">{art}</div>
</div></header>

<section class="reel" id="reel" style="height:{len(scenes)*100+60}vh;padding:0"><div class="pin">
{scene_html}
<div class="pix" id="pix"></div>
<div class="rtxt"><div class="w"><div class="k" id="rk">01 / 0{len(scenes)}</div><h2 id="rh"></h2><p id="rp"></p></div></div>
<div class="dots" id="dots">{''.join('<i></i>' for _ in scenes)}</div>
</div></section>

<section><div class="w"><div class="nums">{num_html}</div></div></section>
<section style="padding-top:0"><div class="w"><span class="eb">Что внутри</span><h2>{cards_h}</h2><div class="grid">{card_html}</div></div></section>
<section style="padding-top:0"><div class="w"><span class="eb">Кто внутри</span><h2>Рядом с теми, кто <span class="ac">уже построил</span> бизнес</h2><div class="grid">
<div class="card res"><img src="/lp/media/azimov.jpg" alt=""><h3>Аят Азимов</h3><p>Global Coffee, 180+ точек</p></div>
<div class="card res"><img src="/lp/media/tasbolatov.jpg" alt=""><h3>Адиль Тасболатов</h3><p>Royal Flowers, 34 магазина в 3 странах</p></div>
<div class="card res"><img src="/lp/media/kazi.jpg" alt=""><h3>Асылжан Кази</h3><p>Espresso Day, 130+ точек</p></div>
<div class="card res"><img src="/lp/media/iskaliev.jpg" alt=""><h3>Ерхат Искалиев</h3><p>Экс-вице-президент КТЖ, логистика</p></div>
<div class="card res"><img src="/lp/media/alibekov.jpg" alt=""><h3>Бейбит Алибеков</h3><p>Блогер, бренд ALIBEKOV</p></div>
<div class="card res"><img src="/lp/media/kazantsev.jpg" alt=""><h3>Дмитрий Казанцев</h3><p>Эксперт по налогам</p></div>
<div class="card res"><img src="/lp/media/baryshev.jpg" alt=""><h3>Максим Барышев</h3><p>Бухучёт и налоги</p></div>
</div></div></section>
<section id="price" style="padding-top:0"><div class="w"><span class="eb">Сколько стоит</span><h2>Вход в <span class="ac">Friends</span></h2><div class="price">
<div class="card"><h3>Резидент · Астана и Алматы</h3><div class="bigp">200 000 ₸</div><p>или ~16 700 ₸ в месяц в рассрочку Kaspi</p>
<ul class="ck"><li>100+ встреч в год</li><li>Фокус-группа (ценность 400 000 ₸)</li><li>Стратегическая сессия по бизнесу</li><li>Приложение, курсы, мини-MBA</li></ul><a class="btn p" href="{pay}">Оплатить в Kaspi</a></div>
<div class="card"><h3>Онлайн · другие города</h3><div class="bigp">100 000 ₸</div><p>для предпринимателей из всех регионов</p>
<ul class="ck"><li>Приложение: курсы, библиотека, тесты</li><li>Онлайн-встречи и нетворкинг</li><li>Закрытые чаты с 500+ предпринимателями</li><li>Бесплатный вход на встречи в Астане</li></ul><a class="btn o" href="{wa('Здравствуйте! Хочу онлайн-участие в Friends за 100 000 ₸ (мой город: )')}">Оформить онлайн</a></div>
</div><div class="offer"><b class="ac">Весь декабрь: женщинам −50%</b> — годовое участие 100 000 ₸ вместо 200 000 ₸. Акция до 31 декабря.</div></div></section>
<footer><div class="w">Friends — бизнес-сообщество предпринимателей Казахстана · <a href="/">friendscommunity.kz</a> · WhatsApp <a href="https://wa.me/77010999592">+7 701 099 9592</a> · <a href="/privacy.html">Политика конфиденциальности</a></div></footer>
<div class="stick"><a class="btn p" href="{pay}">Оплатить</a><a class="btn o" href="https://wa.me/77010999592">WhatsApp</a></div>
<script>
const S={scene_txt},reel=document.getElementById('reel'),scs=[...document.querySelectorAll('.scene')],dots=[...document.querySelectorAll('#dots i')],rh=document.getElementById('rh'),rp=document.getElementById('rp'),rk=document.getElementById('rk'),pix=document.getElementById('pix');
for(let i=0;i<96;i++)pix.appendChild(document.createElement('i'));const px=[...pix.children];
const CH='АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ0123456789';let cur=-1,timer;
function scramble(txt){{clearInterval(timer);let f=0;timer=setInterval(()=>{{f++;rh.textContent=txt.split('').map((c,i)=>i<f*1.4||c===' '?c:CH[Math.floor(Math.random()*CH.length)]).join('');if(f*1.4>=txt.length)clearInterval(timer)}},28)}}
function pixel(){{const o=[...px].sort(()=>Math.random()-.5);o.forEach((p,i)=>setTimeout(()=>p.style.opacity=1,i*3));setTimeout(()=>o.forEach((p,i)=>setTimeout(()=>p.style.opacity=0,i*3)),330)}}
function go(i){{if(i===cur)return;const first=cur<0;cur=i;if(!first)pixel();setTimeout(()=>{{scs.forEach((s,k)=>{{s.classList.toggle('on',k===i);const v=s.querySelector('video');if(v){{k===i?v.play().catch(()=>{{}}):v.pause()}}}});dots.forEach((d,k)=>d.classList.toggle('on',k===i));rk.textContent=String(i+1).padStart(2,'0')+' / '+String(S.length).padStart(2,'0');scramble(S[i][0]);rp.textContent=S[i][1]}},first?0:300)}}
function onS(){{const r=reel.getBoundingClientRect(),t=Math.min(.999,Math.max(0,-r.top/(reel.offsetHeight-innerHeight)));go(Math.floor(t*S.length))}}
addEventListener('scroll',onS,{{passive:true}});onS();
const io=new IntersectionObserver(es=>es.forEach(e=>{{if(!e.isIntersecting)return;const el=e.target;if(el.classList.contains('card')){{el.classList.add('in');io.unobserve(el);return}}
const n=+el.dataset.n,sfx=el.dataset.s;let v=0;const st=setInterval(()=>{{v+=Math.ceil(n/45);if(v>=n){{v=n;clearInterval(st)}}el.textContent=v.toLocaleString('ru-RU')+sfx}},28);io.unobserve(el)}}),{{threshold:.3}});
document.querySelectorAll('.card,[data-n]').forEach((el,i)=>{{if(el.classList.contains('card'))el.style.transitionDelay=(i%3)*.12+'s';io.observe(el)}});
</script></body></html>"""

V = lambda n: f'<video src="/lp/media/{n}.mp4" poster="/lp/media/{n}.jpg" muted loop playsinline preload="none"></video>'
BIG = lambda w: f'<div class="big">{w}</div>'

ART = {}
# 1. START (mint): city grows, windows light up, entrepreneur walks in, sun rises
ART["start"] = """<svg viewBox="0 0 520 520" aria-hidden="true"><style>
.sun{animation:sun 6s ease-in-out infinite alternate}@keyframes sun{from{transform:translateY(30px)}to{transform:translateY(-10px)}}
.bd{transform-box:fill-box;transform-origin:bottom;animation:grow 1.4s cubic-bezier(.2,.7,.2,1) both}@keyframes grow{from{transform:scaleY(0)}}
.wn{animation:win 3s steps(1) infinite}@keyframes win{0%,40%{opacity:.15}41%,100%{opacity:1}}
.wk{animation:walk 8s linear infinite}@keyframes walk{from{transform:translateX(-60px)}to{transform:translateX(560px)}}
.lg{transform-origin:0 -16px;animation:lg .45s ease-in-out infinite alternate}@keyframes lg{from{transform:rotate(22deg)}to{transform:rotate(-22deg)}}
.cl{animation:cl 14s linear infinite}@keyframes cl{from{transform:translateX(-120px)}to{transform:translateX(600px)}}
</style>
<circle class="sun" cx="380" cy="150" r="70" fill="#F4FBF5"/>
<g class="cl" opacity=".8"><ellipse cx="80" cy="110" rx="46" ry="16" fill="#fff"/><ellipse cx="110" cy="100" rx="30" ry="14" fill="#fff"/></g>
<g fill="#163832"><rect class="bd" x="40" y="250" width="70" height="230" style="animation-delay:.1s"/><rect class="bd" x="120" y="180" width="80" height="300" style="animation-delay:.25s"/><rect class="bd" x="210" y="120" width="90" height="360" style="animation-delay:.4s" fill="#0B2B26"/><rect class="bd" x="310" y="210" width="76" height="270" style="animation-delay:.55s"/><rect class="bd" x="396" y="270" width="84" height="210" style="animation-delay:.7s" fill="#235347"/></g>
<g fill="#DAF1DE">""" + "".join(f'<rect class="wn" x="{x}" y="{y}" width="12" height="16" rx="2" style="animation-delay:{(i*0.37)%3:.2f}s"/>' for i,(x,y) in enumerate([(x,y) for x in (226,250,274) for y in range(140,460,34)]+[(x,y) for x in (136,166) for y in range(200,460,40)]+[(x,y) for x in (326,356) for y in range(230,460,40)])) + """</g>
<text x="255" y="108" text-anchor="middle" fill="#235347" font-family="Manrope" font-weight="800" font-size="22">FRIENDS</text>
<rect x="0" y="480" width="520" height="40" fill="#051F20"/>
<g class="wk"><g transform="translate(0,480)"><circle cx="0" cy="-58" r="10" fill="#051F20"/><line x1="0" y1="-48" x2="0" y2="-18" stroke="#051F20" stroke-width="7" stroke-linecap="round"/><line class="lg" x1="0" y1="-18" x2="0" y2="0" stroke="#051F20" stroke-width="7" stroke-linecap="round"/><line class="lg" style="animation-direction:alternate-reverse" x1="0" y1="-18" x2="0" y2="0" stroke="#051F20" stroke-width="7" stroke-linecap="round"/><rect x="6" y="-38" width="16" height="12" rx="2" fill="#8EB69B"/></g></g>
</svg>"""
# 2. ONLINE (coral): Kazakhstan network, cities light up and connect to Astana
CITIES=[("Астана",300,170),("Алматы",400,360),("Шымкент",250,400),("Караганда",320,230),("Актобе",120,190),("Атырау",60,260),("Павлодар",380,130),("Өскемен",455,200),("Костанай",200,110),("Кызылорда",190,330),("Тараз",320,390),("Актау",40,350)]
ART["online"] = """<svg viewBox="0 0 520 480" aria-hidden="true"><style>
.ln{stroke:#FFA586;stroke-width:2;stroke-dasharray:6 8;animation:dash 2.4s linear infinite;opacity:.8}@keyframes dash{to{stroke-dashoffset:-56}}
.pt{animation:pt 2.4s ease-out infinite;transform-box:fill-box;transform-origin:center}@keyframes pt{0%{transform:scale(.6);opacity:1}100%{transform:scale(3.2);opacity:0}}
.ct{font-family:Oswald;font-size:15px;fill:#F5F1EE;text-transform:uppercase;letter-spacing:.04em}
.msg{animation:msg 6s ease-in-out infinite}@keyframes msg{0%,10%{opacity:0;transform:translateY(10px)}20%,80%{opacity:1;transform:none}90%,100%{opacity:0}}
</style>
<path d="M30 230 L110 150 L210 90 L330 95 L420 110 L500 170 L490 260 L450 330 L420 390 L300 420 L220 420 L170 360 L90 360 L30 330 Z" fill="#242F49" stroke="#384358" stroke-width="2"/>
""" + "".join(f'<line class="ln" x1="300" y1="170" x2="{x}" y2="{y}" style="animation-delay:{i*0.2:.1f}s"/>' for i,(n,x,y) in enumerate(CITIES[1:])) + \
"".join(f'<circle class="pt" cx="{x}" cy="{y}" r="7" fill="#FFA586" style="animation-delay:{i*0.2:.1f}s"/><circle cx="{x}" cy="{y}" r="{8 if i==0 else 5}" fill="{"#B51A2B" if i==0 else "#FFA586"}"/><text class="ct" x="{x+10}" y="{y-8}">{n}</text>' for i,(n,x,y) in enumerate(CITIES)) + """
<g class="msg"><rect x="300" y="20" width="200" height="54" rx="27" fill="#FFA586"/><text x="400" y="53" text-anchor="middle" font-family="Inter" font-weight="600" font-size="14" fill="#161E2F">+1 партнёр из Шымкента</text></g>
<g class="msg" style="animation-delay:3s"><rect x="20" y="410" width="220" height="54" rx="27" fill="#B51A2B"/><text x="130" y="443" text-anchor="middle" font-family="Inter" font-weight="600" font-size="14" fill="#F5F1EE">Эфир: разбор бизнеса</text></g>
</svg>"""
# 3. OBUCHENIE (espresso): coins fall into a growing chart, books + graduation cap, success
ART["obuchenie"] = """<svg viewBox="0 0 520 520" aria-hidden="true"><style>
.cn{animation:fall 3s cubic-bezier(.5,0,.8,.6) infinite}@keyframes fall{0%{transform:translateY(-80px);opacity:0}15%{opacity:1}85%{opacity:1}100%{transform:translateY(300px);opacity:0}}
.br{transform-box:fill-box;transform-origin:bottom;animation:br 4s ease-in-out infinite}@keyframes br{0%{transform:scaleY(.2)}60%,100%{transform:scaleY(1)}}
.cap{animation:cap 4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}@keyframes cap{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-16px) rotate(4deg)}}
.ar{stroke-dasharray:500;stroke-dashoffset:500;animation:ar 4s ease-in-out infinite}@keyframes ar{0%{stroke-dashoffset:500}60%,100%{stroke-dashoffset:0}}
.sp{animation:sp 2s ease-in-out infinite}@keyframes sp{0%,100%{opacity:.2}50%{opacity:1}}
</style>
<circle cx="300" cy="230" r="200" fill="#3A2820"/>
""" + "".join(f'<g class="cn" style="animation-delay:{d}s"><circle cx="{x}" cy="60" r="16" fill="#C48A5A"/><circle cx="{x}" cy="60" r="11" fill="none" stroke="#E7D6C1" stroke-width="2"/><text x="{x}" y="66" text-anchor="middle" font-family="Inter" font-weight="700" font-size="14" fill="#2B1D17">₸</text></g>' for x,d in [(260,0),(330,.7),(400,1.4),(300,2.1),(370,2.6)]) + """
<g><rect class="br" x="230" y="300" width="44" height="120" rx="6" fill="#6B4A3A"/><rect class="br" x="290" y="250" width="44" height="170" rx="6" fill="#C48A5A" style="animation-delay:.3s"/><rect class="br" x="350" y="190" width="44" height="230" rx="6" fill="#E7D6C1" style="animation-delay:.6s"/><rect class="br" x="410" y="130" width="44" height="290" rx="6" fill="#FAF6F0" style="animation-delay:.9s"/></g>
<path class="ar" d="M230 300 L300 250 L360 200 L440 120" fill="none" stroke="#C48A5A" stroke-width="5" stroke-linecap="round"/><path d="M440 120 l-22 2 m22 -2 l-4 22" stroke="#C48A5A" stroke-width="5" stroke-linecap="round"/>
<g><rect x="60" y="390" width="150" height="30" rx="4" fill="#6B4A3A"/><rect x="72" y="360" width="130" height="30" rx="4" fill="#C48A5A"/><rect x="66" y="330" width="140" height="30" rx="4" fill="#E7D6C1"/>
<text x="136" y="351" text-anchor="middle" font-family="Cormorant Garamond" font-weight="700" font-size="17" fill="#2B1D17">мини-MBA</text></g>
<g class="cap"><polygon points="136,250 206,280 136,310 66,280" fill="#FAF6F0"/><rect x="106" y="290" width="60" height="26" rx="4" fill="#FAF6F0"/><line x1="200" y1="282" x2="200" y2="318" stroke="#C48A5A" stroke-width="3"/><circle cx="200" cy="320" r="5" fill="#C48A5A"/></g>
<g fill="#E7D6C1"><circle class="sp" cx="470" cy="90" r="4"/><circle class="sp" cx="200" cy="200" r="3" style="animation-delay:.6s"/><circle class="sp" cx="480" cy="250" r="3" style="animation-delay:1.2s"/></g>
<rect x="40" y="420" width="440" height="6" rx="3" fill="#6B4A3A"/>
</svg>"""

PAGES = {
 "start": ("mint", "Открыть бизнес с поддержкой", "Как открыть бизнес в Казахстане и не ошибиться: 500+ предпринимателей рядом, разбор идеи, рассрочка Kaspi.",
   "Для тех, кто открывает бизнес", 'Свой бизнес — <span class="ac">не в одиночку</span>',
   "Спросите 500+ предпринимателей до того, как вложите деньги: какую нишу выбрать, сколько нужно на старт, где найти поставщиков и первых клиентов.",
   [("Шаг 1", "Идея"), ("Шаг 2", "Разбор и цифры"), ("Шаг 3", "Поставщики"), ("Шаг 4", "Первые клиенты"), ("Шаг 5", "Рост"), ("Friends", "Рядом на каждом шаге")],
   [("Идея", "Вопрос в закрытый чат — и в тот же день ответы предпринимателей из вашей ниши.", BIG("идея")),
    ("Разбор", "Стратегическая сессия: бюджет на старт, риски, точка безубыточности.", BIG("план")),
    ("Свои люди", "Поставщики, юристы, подрядчики — проверенные, через сообщество.", V("vecher")),
    ("Старт", "Первые клиенты часто приходят изнутри: свои рекомендуют своих.", V("futbol"))],
   [(500, "+", "предпринимателей"), (100, "+", "встреч в год"), (16700, " ₸", "в месяц в рассрочку"), (400, " тыс", "ценность фокус-группы")],
   'Идея, деньги, <span class="ac">клиенты</span>',
   [("Проверка идеи", "Ответы предпринимателей из вашей ниши в тот же день."), ("Стратегическая сессия", "Финансы, маркетинг, продажи: конкретный план."), ("Первые клиенты", "Свои рекомендуют своих."), ("Поставщики", "Проверенные контакты вместо поиска вслепую."), ("Обучение", "Курсы и школа профессий в приложении."), ("Окружение", "Рядом те, кто прошёл путь от идеи до прибыли.")])
 ,
 "online": ("coral", "Friends онлайн для всех городов Казахстана", "Бизнес-сообщество онлайн для предпринимателей из всех городов Казахстана: 100 000 ₸ в год.",
   "Для предпринимателей из регионов", 'Весь Казахстан — <span class="ac">одно окружение</span>',
   "Шымкент, Караганда, Актобе, Атырау, Павлодар и любой другой город. Онлайн-участие: приложение, курсы, онлайн-встречи, закрытые чаты и 500+ предпринимателей по всей стране.",
   [("Шымкент", "Онлайн-эфиры"), ("Караганда", "Закрытые чаты"), ("Актобе", "Курсы и мини-MBA"), ("Атырау", "Партнёры по стране"), ("Павлодар", "Разборы бизнеса"), ("Весь Казахстан", "100 000 ₸ в год")],
   [("Онлайн", "Эфиры, разборы и мастер-классы — смотрите из любого города.", BIG("эфир")),
    ("Чаты", "Вопрос — и помощь сотен предпринимателей со всей страны в тот же день.", BIG("чат")),
    ("Встречи", "Приезжаете в Астану — проходите на встречи бесплатно.", V("vecher")),
    ("Сообщество", "Спорт, вечера и путешествия с предпринимателями.", V("futbol"))],
   [(500, "+", "предпринимателей"), (100000, " ₸", "онлайн в год"), (17, "", "регионов Казахстана"), (100, "+", "встреч в год")],
   'Сообщество <span class="ac">в телефоне</span>',
   [("Приложение Friends", "Эксперты, CRM, курсы, библиотека."), ("Онлайн-встречи", "Эфиры, разборы и мастер-классы."), ("Закрытые чаты", "Помощь сотен предпринимателей."), ("Партнёры по стране", "Поставщики и клиенты в других городах."), ("Вход на встречи в Астане", "Бесплатно для резидентов."), ("Вдвое дешевле", "100 000 ₸ в год вместо 200 000 ₸.")],
   ("Оформить за 100 000 ₸", wa("Здравствуйте! Хочу онлайн-участие в Friends за 100 000 ₸ (мой город: )"))),
 "obuchenie": ("espresso", "Бизнес-обучение для предпринимателей", "Бизнес-школа практиков: курсы, программа мини-MBA, разборы бизнеса, фокус-группа.",
   "Бизнес-обучение для предпринимателей", 'Учиться у тех, кто <span class="ac">уже построил</span>',
   "Курсы, программа мини-MBA, разборы реальных бизнесов и фокус-группа на результат. Учитесь у предпринимателей с сетями на 100+ точек и сразу применяйте в своём деле.",
   [("Модуль", "Стратегия"), ("Модуль", "Финансы"), ("Модуль", "Маркетинг и продажи"), ("Практика", "Разборы бизнеса"), ("Итог", "Сертификат с QR"), ("Friends", "Знания + окружение")],
   [("Курсы", "Финансы, продажи, команда — в приложении, в удобное время.", BIG("курс")),
    ("Мини-MBA", "Программа и школа профессий с сертификатом по QR.", BIG("MBA")),
    ("Разборы", "Живые разборы бизнесов резидентов каждую неделю.", V("vecher")),
    ("Окружение", "Применяете знания вместе с теми, кто идёт рядом.", V("futbol"))],
   [(300, " тыс", "ценность мини-MBA"), (150, " тыс", "ценность курсов"), (400, " тыс", "ценность фокус-группы"), (200, " тыс", "всё за год")],
   'Чему <span class="ac">учитесь</span>',
   [("Программа мини-MBA", "Уроки, профессии и сертификат с проверкой по QR."), ("Фокус-группа", "8 встреч, ежедневные отчёты, разбор вашего бизнеса."), ("Разборы", "Финансы, маркетинг, продажи на вашем примере."), ("Мастер-классы", "Практики делятся тем, что сработало."), ("Библиотека", "Конспекты и аудио на русском и казахском."), ("Диагностика", "Тесты на здоровье бизнеса в приложении.")]),
}
for slug, a in PAGES.items():
    html = page(slug, *a)
    os.makedirs(f"/home/claude/lp/v3/out/{slug}", exist_ok=True)
    open(f"/home/claude/lp/v3/out/{slug}/index.html", "w").write(html)
print("ok")
