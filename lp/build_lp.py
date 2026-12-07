import os, urllib.parse
WA = "https://wa.me/77010999592?text="
def wa(t): return WA + urllib.parse.quote(t)

CSS = """
:root{--bg:#14110E;--bg2:#1d1916;--cream:#F4EEE3;--gold:#C9A24B;--gold2:#D9BD7B;--muted:#9a9388;--line:rgba(201,162,75,.28)}
*{box-sizing:border-box;margin:0;padding:0}html{scroll-behavior:smooth}
body{background:var(--bg);color:var(--cream);font:400 17px/1.55 Onest,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.wrap{max-width:1040px;margin:0 auto;padding:0 20px}
h1,h2,h3{font-family:Unbounded,sans-serif;letter-spacing:-.03em;line-height:1.1}
h1{font-size:clamp(30px,6vw,60px);font-weight:800;margin-bottom:18px}
h2{font-size:clamp(24px,3.6vw,40px);font-weight:700;margin-bottom:24px}
h3{font-size:18px;font-weight:700;margin-bottom:6px}
.eb{display:block;font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:var(--gold);font-weight:600;margin-bottom:14px}
.gold{color:var(--gold)}.muted{color:var(--muted)}
section{padding:64px 0}
nav{position:sticky;top:0;z-index:20;background:rgba(20,17,14,.88);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
nav .wrap{display:flex;align-items:center;justify-content:space-between;height:58px}
.logo{font-family:Unbounded;font-weight:800;font-size:19px;color:var(--cream);text-decoration:none}
.btn{display:inline-block;padding:16px 26px;border-radius:14px;font-weight:600;text-decoration:none;text-align:center;transition:.2s}
.btn.p{background:var(--gold);color:#14110E}.btn.p:hover{background:var(--gold2)}
.btn.o{border:1px solid var(--gold);color:var(--gold)}
.btn.s{padding:10px 16px;font-size:14px}
.hero{padding:56px 0 48px;background-image:radial-gradient(rgba(201,162,75,.14) 1px,transparent 1px);background-size:22px 22px}
.lead{font-size:clamp(17px,2.2vw,21px);color:#d8d0c2;max-width:720px;margin-bottom:28px}
.ctas{display:flex;gap:12px;flex-wrap:wrap}
.offer{margin-top:30px;border:1px solid var(--gold);border-radius:18px;padding:20px 22px;background:rgba(201,162,75,.08);max-width:720px}
.offer b{color:var(--gold2)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}
.card{background:var(--bg2);border:1px solid var(--line);border-radius:18px;padding:22px}
.card p{color:#cfc7b8;font-size:15.5px}
.card .n{font-family:Unbounded;color:var(--gold);font-size:13px;margin-bottom:10px;display:block}
.cream{background:var(--cream);color:#14110E}.cream .card{background:#fff;border-color:#e6dccb}.cream .card p{color:#5c564c}
.cream .muted{color:#6b6459}
.price{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px}
.price .card{display:flex;flex-direction:column;gap:10px}
.big{font-family:Unbounded;font-size:34px;font-weight:800}
ul.ck{list-style:none;display:grid;gap:8px;margin:6px 0 14px}ul.ck li:before{content:"✓ ";color:var(--gold)}
.q{border-top:1px solid var(--line);padding:16px 0}.q b{display:block;margin-bottom:4px}
footer{padding:36px 0;border-top:1px solid var(--line);font-size:14px;color:var(--muted)}
footer a{color:var(--gold)}
.res img{width:72px;height:72px;border-radius:50%;object-fit:cover;margin-bottom:12px}
.vids{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,320px));gap:18px}.vids video{width:100%;border-radius:18px;border:1px solid var(--line);background:#000;aspect-ratio:9/16;margin-bottom:8px}
.stick{position:fixed;left:0;right:0;bottom:0;padding:10px 14px;background:rgba(20,17,14,.95);border-top:1px solid var(--line);display:none;gap:10px;z-index:30}
.stick .btn{flex:1;padding:13px 10px;font-size:15px}
@media(max-width:700px){.res img{width:72px;height:72px;border-radius:50%;object-fit:cover;margin-bottom:12px}
.vids{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,320px));gap:18px}.vids video{width:100%;border-radius:18px;border:1px solid var(--line);background:#000;aspect-ratio:9/16;margin-bottom:8px}
.stick{display:flex}body{padding-bottom:70px}}
"""

PIXEL = """<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','1106102117865663');fbq('init','194551026765792');fbq('track','PageView');
document.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;if(a.href.indexOf('wa.me')>-1)fbq('track','Contact');if(a.href.indexOf('/live/')>-1)fbq('track','Lead');});</script>"""

PRICE = """
<section id="price"><div class="wrap">
<span class="eb">Сколько стоит</span><h2>Вход в Friends</h2>
<div class="price">
<div class="card"><h3>Резидент · Астана и Алматы</h3><div class="big">200 000 ₸<span class="muted" style="font-size:15px"> / год</span></div><p>или ~16 700 ₸ в месяц в рассрочку Kaspi без переплат</p>
<ul class="ck"><li>100+ встреч в год</li><li>Фокус-группа (ценность 400 000 ₸)</li><li>Стратегическая сессия по бизнесу</li><li>Приложение, курсы, мини-MBA</li></ul>
<a class="btn p" href="{live}">Оплатить в Kaspi</a></div>
<div class="card"><h3>Онлайн · другие города</h3><div class="big">100 000 ₸<span class="muted" style="font-size:15px"> / год</span></div><p>Для предпринимателей из всех регионов Казахстана.</p>
<ul class="ck"><li>Приложение Friends: курсы, библиотека, тесты</li><li>Онлайн-встречи и нетворкинг</li><li>Закрытые чаты с 500+ предпринимателями</li><li>Бесплатный вход на встречи в Астане</li></ul>
<a class="btn o" href="{wareg}">Оформить онлайн</a></div>
</div>
<div class="offer" style="margin-top:22px"><b>Весь декабрь: женщинам 50%</b> — годовое участие 100 000 ₸ вместо 200 000 ₸. Акция до 31 декабря. <a class="gold" href="{wawomen}">Написать в WhatsApp →</a></div>
</div></section>"""

def page(slug, title, desc, nav_cta, hero, blocks, faq):
    live = "https://friendscommunity.kz/?s=lp_"+slug+"#pay"
    wa_main = wa(f"Здравствуйте! Я со страницы «{title}». Хочу узнать про Friends.")
    wareg = wa("Здравствуйте! Хочу онлайн-участие в Friends за 100 000 ₸ (мой город: )")
    wawomen = wa("Здравствуйте! Хочу оформить Friends по декабрьской акции для женщин: 100 000 ₸.")
    fmt = dict(live=live, wa=wa_main, wareg=wareg, wawomen=wawomen)
    body = hero.format(**fmt) + "".join(b.format(**fmt) for b in blocks) + PRICE.format(**fmt)
    fq = "".join(f'<div class="q"><b>{q}</b><span class="muted">{a}</span></div>' for q, a in faq)
    return f"""<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · FRIENDS</title><meta name="description" content="{desc}">
<meta property="og:title" content="{title} · FRIENDS"><meta property="og:description" content="{desc}"><meta property="og:image" content="https://friendscommunity.kz/academy/poster-feed.png">
<meta name="theme-color" content="#14110E"><link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@600;700;800&family=Onest:wght@400;500;600&display=swap" rel="stylesheet">
<style>{CSS}</style>{PIXEL}</head><body>
<nav><div class="wrap"><a class="logo" href="/">FRIENDS<span class="gold">.</span></a><a class="btn p s" href="{live}">{nav_cta}</a></div></nav>
{body}
<section><div class="wrap"><span class="eb">Вопросы</span><h2>Частые вопросы</h2>{fq}
<div class="ctas" style="margin-top:26px"><a class="btn p" href="{live}">Вступить в Friends</a><a class="btn o" href="{wa_main}">Задать вопрос в WhatsApp</a></div></div></section>
<footer><div class="wrap">FRIENDS — бизнес-сообщество предпринимателей Казахстана · <a href="/">friendscommunity.kz</a> · WhatsApp <a href="https://wa.me/77010999592">+7 701 099 9592</a> · <a href="/privacy.html">Политика конфиденциальности</a></div></footer>
<div class="stick"><a class="btn p" href="{live}">Оплатить</a><a class="btn o" href="{wa_main}">WhatsApp</a></div>
</body></html>"""

RESIDENTS = """<section class="cream"><div class="wrap"><span class="eb">Кто внутри</span><h2>Рядом с теми, кто уже построил бизнес</h2>
<div class="grid">
<div class="card res"><img src="/lp/media/azimov.jpg" alt="" loading="lazy"><h3>Аят Азимов</h3><p>Global Coffee, 180+ точек</p></div>
<div class="card res"><img src="/lp/media/tasbolatov.jpg" alt="" loading="lazy"><h3>Адиль Тасболатов</h3><p>Royal Flowers, 34 магазина в 3 странах</p></div>
<div class="card res"><img src="/lp/media/kazi.jpg" alt="" loading="lazy"><h3>Асылжан Кази</h3><p>Espresso Day, 130+ точек</p></div>
<div class="card res"><img src="/lp/media/iskaliev.jpg" alt="" loading="lazy"><h3>Ерхат Искалиев</h3><p>Экс-вице-президент КТЖ, логистика</p></div>
</div><p class="muted" style="margin-top:16px">И ещё 500+ предпринимателей из десятков ниш по всему Казахстану.</p></div></section>"""

EVENTS = """<section><div class="wrap"><span class="eb">Как это выглядит</span><h2>Живые встречи Friends</h2><div class="vids">
<div><video src="/lp/media/vecher.mp4" poster="/lp/media/vecher.jpg" controls playsinline preload="none"></video><p class="muted">Вечер Friends: Тимур, производство полуфабрикатов, о том, что ценит в сообществе</p></div>
<div><video src="/lp/media/futbol.mp4" poster="/lp/media/futbol.jpg" controls playsinline preload="none"></video><p class="muted">Футбол бизнес-сообщества: Берик о том, зачем вступил в Friends</p></div>
</div></div></section>"""

REVIEWS = """<section><div class="wrap"><span class="eb">Отзывы резидентов</span><h2>Что говорят внутри</h2><div class="grid">
<div class="card"><p>«За два часа разбора мы выявили со всеми затратами, сколько должен быть приход и куда больше ставить акцент. Уже нашли доп сотрудников.»</p><h3 style="margin-top:12px;font-size:15px">Айза, типография</h3></div>
<div class="card"><p>«Нашли место куда расти. Над чем работать. Выданы конкретные рекомендации что делать. Приступил к реализации.»</p><h3 style="margin-top:12px;font-size:15px">Ануар К., после бизнес-разбора</h3></div>
<div class="card"><p>«Многие предложили свою помощь. Если есть задачи, лучше всего обращаться в сообщество, так намного легче и быстрее решить.»</p><h3 style="margin-top:12px;font-size:15px">Дамир Е., резидент</h3></div>
</div></div></section>"""

# 1. START
start_hero = """<header class="hero"><div class="wrap"><span class="eb">Для тех, кто открывает бизнес</span>
<h1>Открыть бизнес и не наступить на чужие <span class="gold">грабли</span></h1>
<p class="lead">В Friends 500+ предпринимателей, которые уже прошли путь от идеи до прибыли. Спросите их до того, как вложите деньги: какую нишу выбрать, сколько нужно на старт, где найти поставщиков и первых клиентов.</p>
<div class="ctas"><a class="btn p" href="{live}">Вступить в Friends</a><a class="btn o" href="{wa}">Задать вопрос в WhatsApp</a></div>
<div class="offer"><b>Сразу после оплаты:</b> закрытые чаты с 500+ предпринимателями, стратегическая сессия по вашей идее, курсы и школа профессий в приложении. ~16 700 ₸ в месяц в рассрочку Kaspi.</div>
</div></header>"""
start_blocks = ["""<section><div class="wrap"><span class="eb">Что даёт Friends на старте</span><h2>Идея, деньги, клиенты</h2><div class="grid">
<div class="card"><span class="n">01</span><h3>Проверка идеи</h3><p>Задайте вопрос в закрытом чате: предприниматели из вашей ниши ответят в тот же день, стоит ли заходить и сколько это реально стоит.</p></div>
<div class="card"><span class="n">02</span><h3>Стратегическая сессия</h3><p>Разбор вашего бизнеса или идеи: финансы, маркетинг, продажи. Уходите с конкретным планом действий.</p></div>
<div class="card"><span class="n">03</span><h3>Первые клиенты и партнёры</h3><p>Внутри сообщества находят подрядчиков, поставщиков и первых клиентов: свои рекомендуют своих.</p></div>
<div class="card"><span class="n">04</span><h3>Знания без воды</h3><p>Курсы, школа профессий и мини-MBA, записи разборов, библиотека бизнес-книг с аудио на русском и казахском.</p></div>
</div></div></section>""", EVENTS, RESIDENTS, REVIEWS]
start_faq = [("Я только думаю открыть бизнес. Мне рано?", "Нет. Начинающим окружение даёт больше всего: ответы на вопросы и людей, которые уже прошли этот путь."),
("Я не из Астаны и не из Алматы.", "Есть онлайн-участие для всех городов Казахстана за 100 000 ₸ в год: приложение, онлайн-встречи, чаты и нетворкинг."),
("Можно в рассрочку?", "Да, через Kaspi: около 16 700 ₸ в месяц без переплат.")]

# 2. EDUCATION
edu_hero = """<header class="hero"><div class="wrap"><span class="eb">Бизнес-обучение для предпринимателей</span>
<h1>Бизнес-школа, где учат <span class="gold">практики</span>, а не лекторы</h1>
<p class="lead">Курсы, мини-MBA, разборы реальных бизнесов и фокус-группа на результат. Учитесь у предпринимателей, которые построили сети на 100+ точек, и сразу применяйте в своём деле.</p>
<div class="ctas"><a class="btn p" href="{live}">Получить доступ к обучению</a><a class="btn o" href="{wa}">Задать вопрос в WhatsApp</a></div>
<div class="offer"><b>Всё обучение входит в участие:</b> школа профессий и мини-MBA (ценность 300 000 ₸), знания и курсы (150 000 ₸), фокус-группа (400 000 ₸). Для резидентов — 200 000 ₸ в год за всё.</div>
</div></header>"""
edu_blocks = ["""<section><div class="wrap"><span class="eb">Программа</span><h2>Чему учитесь</h2><div class="grid">
<div class="card"><span class="n">01</span><h3>Школа профессий и мини-MBA</h3><p>Быстрые профессии, уроки и сертификат с проверкой по QR.</p></div>
<div class="card"><span class="n">02</span><h3>Фокус-группа, 2 месяца</h3><p>8 встреч раз в неделю, ежедневные отчёты, разбор вашего бизнеса и окружение тех, кто идёт в том же темпе.</p></div>
<div class="card"><span class="n">03</span><h3>Разборы бизнеса</h3><p>Стратегическая сессия по финансам, маркетингу и продажам. Конкретный план, а не теория.</p></div>
<div class="card"><span class="n">04</span><h3>Мастер-классы и спикеры</h3><p>Каждую неделю: практики делятся тем, что сработало у них. Записи — в приложении.</p></div>
<div class="card"><span class="n">05</span><h3>Библиотека</h3><p>Сотни бизнес-книг: короткие конспекты и аудио на русском и казахском.</p></div>
<div class="card"><span class="n">06</span><h3>Тесты и диагностика</h3><p>Здоровье бизнеса, кассовый разрыв, потери в продажах: слабые места бизнеса в приложении.</p></div>
</div></div></section>
<section class="cream"><div class="wrap"><span class="eb">Сравните</span><h2>Обычная бизнес-школа и Friends</h2><div class="grid">
<div class="card"><h3>Обычная бизнес-школа</h3><p>Лекции по программе, один поток, общение заканчивается вместе с курсом. Стоит сотни тысяч или миллионы тенге.</p></div>
<div class="card"><h3>Friends</h3><p>Обучение на ваших задачах, 100+ встреч в год, 500+ предпринимателей рядом весь год. 200 000 ₸ в год или ~16 700 ₸ в месяц.</p></div>
</div></div></section>""", EVENTS, RESIDENTS, REVIEWS]
edu_faq = [("Есть сертификат?", "Да, в школе профессий выдаётся сертификат с проверкой по QR."),
("Обучение онлайн или вживую?", "И так, и так: курсы и записи в приложении, встречи и фокус-группа — вживую в Астане и онлайн."),
("Сколько стоит отдельно курс?", "Отдельно курсы не продаются: всё обучение входит в участие в Friends — 200 000 ₸ в год или ~16 700 ₸ в месяц в рассрочку Kaspi."),
("Я из региона.", "Онлайн-участие для всех городов Казахстана — 100 000 ₸ в год.")]

# 3. CLUB
club_hero = """<header class="hero"><div class="wrap"><span class="eb">Бизнес-клуб предпринимателей Казахстана</span>
<h1>Окружение, которое <span class="gold">растит</span> ваш бизнес</h1>
<p class="lead">500+ предпринимателей, 100+ встреч в год, своё приложение, разборы, партнёрства и клиенты внутри сообщества. Вы покупаете не мероприятия, а доступ к людям, которые уже прошли ваш путь.</p>
<div class="ctas"><a class="btn p" href="{live}">Вступить в Friends</a><a class="btn o" href="https://friendscommunity.kz/#pay">Задать вопрос в WhatsApp</a></div>
<div class="offer"><b>Одна встреча — около 2 000 ₸.</b> Обычный билет на такое мероприятие стоит от 10 000 ₸, а у резидентов 100+ встреч в год входят в участие.</div>
</div></header>"""
club_blocks = ["""<section><div class="wrap"><span class="eb">Форматы</span><h2>Что происходит в клубе</h2><div class="grid">
<div class="card"><span class="n">01</span><h3>Бизнес-бранчи по средам</h3><p>Каждую неделю: знакомства, запросы и предложения, новые партнёры.</p></div>
<div class="card"><span class="n">02</span><h3>Разборы и мастер-классы</h3><p>Разбираем бизнесы резидентов и учимся у практиков.</p></div>
<div class="card"><span class="n">03</span><h3>Ужины, спорт, вечеринки</h3><p>Экскурсии, футбол, путешествия, закрытые вечера: отдыхать тоже среди своих.</p></div>
<div class="card"><span class="n">04</span><h3>Закрытые чаты</h3><p>Вопрос — и в тот же день помощь от сотен предпринимателей.</p></div>
<div class="card"><span class="n">05</span><h3>Приложение Friends</h3><p>Эксперты, CRM, знания, лента и поиск партнёров среди резидентов.</p></div>
<div class="card"><span class="n">06</span><h3>Подкаст и медиа</h3><p>Участие в подкасте DOSBOL & FRIENDS: ваш бизнес увидят тысячи людей.</p></div>
</div></div></section>""", EVENTS, RESIDENTS, REVIEWS]
club_faq = [("Встречи только в Астане?", "Основные встречи — в Астане. Резиденты из других городов пользуются приложением, чатами, онлайн-форматами и приезжают на ключевые события бесплатно."),
("Кому подходит клуб?", "Владельцам бизнеса и тем, кто только начинает: в сообществе есть и начинающие, и опытные предприниматели."),
("Можно в рассрочку?", "Да, через Kaspi: около 16 700 ₸ в месяц без переплат.")]

pages = {
 "start": page("start", "Открыть бизнес с поддержкой", "Как открыть бизнес в Казахстане и не ошибиться: 500+ предпринимателей, разбор идеи и рассрочка Kaspi.", "Оплатить", start_hero, start_blocks, start_faq),
 "obuchenie": page("obuchenie", "Бизнес-обучение для предпринимателей", "Бизнес-школа практиков: курсы, мини-MBA, разборы бизнеса, фокус-группа. Вступить в Friends.", "Оплатить", edu_hero, edu_blocks, edu_faq),
 "club": page("club", "Бизнес-клуб предпринимателей Казахстана", "Бизнес-клуб Friends: 500+ предпринимателей, 100+ встреч в год, разборы, партнёрства.", "Оплатить", club_hero, club_blocks, club_faq),
}

GEN_BLOCK = """<section><div class="wrap"><span class="eb">Что внутри</span><h2>Что вы получаете</h2><div class="grid">
<div class="card"><span class="n">01</span><h3>Связи и партнёрства</h3><p>Клиенты, подрядчики и партнёры приходят изнутри сообщества.</p></div>
<div class="card"><span class="n">02</span><h3>Разбор бизнеса</h3><p>Стратегическая сессия по финансам, маркетингу и продажам.</p></div>
<div class="card"><span class="n">03</span><h3>Обучение</h3><p>Курсы, мини-MBA, библиотека, записи разборов в приложении.</p></div>
<div class="card"><span class="n">04</span><h3>Закрытые чаты</h3><p>Ответ от сотен предпринимателей в тот же день.</p></div>
</div></div></section>"""

def hero(eb, h1, lead, b1, b1href, b2, b2href, offer):
    return f"""<header class="hero"><div class="wrap"><span class="eb">{eb}</span><h1>{h1}</h1><p class="lead">{lead}</p>
<div class="ctas"><a class="btn p" href="{b1href}">{b1}</a><a class="btn o" href="{b2href}">{b2}</a></div>
<div class="offer">{offer}</div></div></header>""".replace("{{","{").replace("}}","}")

FAQ_BASE = [("Можно в рассрочку?", "Да, через Kaspi: около 16 700 ₸ в месяц без переплат."),
("Я не из Астаны и не из Алматы.", "Онлайн-участие для всех городов Казахстана — 100 000 ₸ в год.")]

more = {
 "idei": ("Бизнес-идеи от практиков", "Бизнес-идеи для Казахстана 2026 от предпринимателей, которые уже открыли бизнес. Бесплатный тест и гид по рынку.", "Оплатить",
   hero("Бизнес-идеи 2026", "Бизнес-идеи, которые <span class=gold>уже работают</span> в Казахстане",
        "Не списки из интернета, а ниши, в которых резиденты Friends уже зарабатывают: кофейни, цветы, производство, услуги. Узнайте, какая подходит вам, и спросите у тех, кто там уже работает.",
        "Вступить в Friends", "{live}", "Задать вопрос в WhatsApp", "{wa}",
        "<b>После вступления:</b> разбор вашей идеи на стратегической сессии и ответы предпринимателей из нужной ниши в закрытых чатах. ~16 700 ₸ в месяц в рассрочку Kaspi."),
   [GEN_BLOCK], [("Мне подскажут, какую нишу выбрать?", "В закрытых чатах и на разборах предприниматели из разных ниш честно расскажут про деньги на старт и подводные камни.")]+FAQ_BASE),
 "mba": ("Мини-MBA для предпринимателей", "Мини-MBA и школа профессий с сертификатом. Входит в участие в Friends.", "Оплатить",
   hero("Мини-MBA и школа профессий", "Мини-MBA для предпринимателя <span class=gold>без миллиона за обучение</span>",
        "Уроки, быстрые профессии и сертификат с проверкой по QR. Плюс то, чего нет ни в одном MBA: 500+ предпринимателей рядом, которые помогут применить знания в вашем бизнесе.",
        "Начать обучение", "{live}", "Задать вопрос в WhatsApp", "{wa}",
        "<b>Школа профессий и мини-MBA (ценность 300 000 ₸)</b> входит в участие Friends: 200 000 ₸ в год или ~16 700 ₸ в месяц в рассрочку Kaspi."),
   [GEN_BLOCK], [("Сертификат настоящий?", "Сертификат выдаётся в школе профессий, его подлинность проверяется по QR-коду.")]+FAQ_BASE),
 "networking": ("Нетворкинг и бизнес-мероприятия", "100+ бизнес-мероприятий в год в Астане: бранчи, разборы, мастер-классы, ужины, спорт. Около 2 000 ₸ за встречу.", "Оплатить",
   hero("Бизнес-мероприятия Астаны", "100+ бизнес-встреч в год <span class=gold>по 2 000 ₸</span>",
        "Бизнес-бранчи каждую среду, разборы, мастер-классы, экскурсии, ужины, футбол и закрытые вечеринки. Обычный билет на такую встречу — от 10 000 ₸, у резидентов все встречи входят в участие.",
        "Вступить в Friends", "{live}", "Задать вопрос в WhatsApp", "{wa}",
        "<b>~550 ₸ в день</b> за окружение из 500+ предпринимателей и 100+ встреч в год."),
   [GEN_BLOCK], [("Где проходят встречи?", "Основные встречи — в Астане. Из других городов можно участвовать онлайн и приезжать на ключевые события.")]+FAQ_BASE),
 "online": ("Friends онлайн для всех городов Казахстана", "Бизнес-сообщество онлайн для предпринимателей из всех городов Казахстана: 100 000 ₸ в год.", "Оплатить",
   hero("Для предпринимателей из регионов", "Сильное окружение, даже если вы <span class=gold>не в Астане</span>",
        "Шымкент, Караганда, Актобе, Атырау, Павлодар, Усть-Каменогорск и любой другой город. Онлайн-участие в Friends: приложение, курсы, онлайн-встречи, закрытые чаты и 500+ предпринимателей по всему Казахстану.",
        "Вступить в Friends", "{live}", "Оформить за 100 000 ₸ / год", "{wareg}",
        "<b>Онлайн-участие — 100 000 ₸ в год</b>, вдвое дешевле очного. А на встречи в Астане резиденты из регионов приходят бесплатно."),
   [GEN_BLOCK], FAQ_BASE),
 "women": ("Бизнес-сообщество для женщин: −50% в декабре", "Весь декабрь: женщинам годовое участие в Friends 100 000 ₸ вместо 200 000 ₸.", "Оплатить",
   hero("Декабрь: женщинам −50%", "Год в Friends за <span class=gold>100 000 ₸</span> вместо 200 000 ₸",
        "Для женщин-предпринимательниц весь декабрь: годовое участие в бизнес-сообществе вдвое дешевле. 100+ встреч, разборы бизнеса, фокус-группа, приложение с курсами и 500+ предпринимателей рядом.",
        "Оформить по акции в WhatsApp", "{wawomen}", "Оплатить в Kaspi", "{live}",
        "<b>Акция до 31 декабря.</b> Напишите в WhatsApp — менеджер оформит участие по акции. Можно в рассрочку Kaspi."),
   [GEN_BLOCK], FAQ_BASE),
 "fokus": ("Фокус-группа Friends: 2 месяца на результат", "Фокус-группа: 2 месяца сопровождения, 8 встреч, ежедневные отчёты, разбор бизнеса. Ценность 400 000 ₸, входит в участие Friends.", "Оплатить",
   hero("Закрытая программа · 2 месяца", "Фокус-группа: 2 месяца работы <span class=gold>над вашим бизнесом</span>",
        "Не лекции, а работа над вашими задачами до результата: 8 встреч раз в неделю, ежедневные отчёты, глубокий разбор бизнеса и окружение тех, кто идёт в том же темпе.",
        "Хочу в фокус-группу", "{wa}", "Оплатить в Kaspi", "{live}",
        "<b>Ценность программы 400 000 ₸.</b> Для резидентов Friends (200 000 ₸ в год) фокус-группа входит в подписку."),
   ["""<section class="cream"><div class="wrap"><span class="eb">Что внутри</span><h2>Программа</h2><img src="/lp/media/fokus.jpg" alt="" style="width:100%;max-width:720px;border-radius:18px"></div></section>""", GEN_BLOCK], FAQ_BASE),
}
for slug,(t,d,cta,h,blocks,faq) in more.items():
    pages[slug]=page(slug,t,d,cta,h,blocks+[EVENTS, RESIDENTS, REVIEWS],faq)

for k, v in pages.items():
    os.makedirs(f"/home/claude/lp/out/{k}", exist_ok=True)
    open(f"/home/claude/lp/out/{k}/index.html", "w").write(v)
    print(k, len(v))
