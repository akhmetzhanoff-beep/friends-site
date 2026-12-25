/* Friends · T109 «Найти нужного человека» (нетворкер, MVP-консьерж).
 *
 * Подключение: одна строка в apps/web/index.html ПОСЛЕ client.js (и guest-pass.js, newbie-start.js):
 *   <script src="networker.js?v=20261130"></script>
 * client.js не трогаем.
 *
 * Что делает:
 *  - на главной (overview) карточка «Кого ищете?»: резидент пишет запрос
 *    («поставщик упаковки», «юрист по ТОО», «маркетолог в Алматы»);
 *  - модуль сам подбирает до 3 резидентов из /v1/members по нише, описанию, компании и городу
 *    (синонимы RU/ҚАЗ/ENG, без платных ИИ-сервисов);
 *  - кнопка «Попросить знакомство»: двойное согласие. Если на сервере есть /v1/intros
 *    (см. BACKEND.md), заявка уходит туда и второй резидент сам жмёт «да».
 *    Пока эндпоинта нет: заявка уходит в чат поддержки (POST /v1/chats/support), команда Friends
 *    спрашивает второго резидента и только после его «да» соединяет. Контакты никому не показываются.
 *  - если подходящих нет: «Разместить запрос» (уходит команде тем же путём), чтобы запрос не терялся.
 */
(() => {
  "use strict";
  if (window.__friendsNetworker) return;
  window.__friendsNetworker = true;

  const cfg = window.FRIENDS_CONFIG || {};
  const apiBase = (cfg.apiBaseUrl || "").replace(/\/$/, "");
  const KEY = "friends.access_token";
  const I18N = window.FriendsI18n;
  const locale = () => { try { return (I18N && I18N.getLocale && I18N.getLocale()) || "ru"; } catch { return "ru"; } };

  const TXT = {
    ru: {
      inTitle: "Вас хотят познакомить",
      inSub: "Знакомство откроется, только если вы нажмёте «Да». Контакты до этого никому не показываются.",
      looks: "ищет",
      yes: "Да, познакомиться",
      no: "Нет",
      opened: "Знакомство открыто. Диалог в сообщениях.",
      openChat: "Открыть диалог",
      declined: "Хорошо, запрос закрыт. Человек не узнает причину.",
      outTitle: "Ваши запросы на знакомство",
      stPending: "ждёт ответа",
      stAccepted: "согласен(на)",
      stClosed: "закрыт",
      already: "Вы уже отправили запрос этому резиденту. Дождитесь ответа.",
      limit: "На сегодня запросов достаточно. Завтра можно отправить ещё.",
      title: "Кого ищете в Friends?",
      sub: "Напишите, кто нужен. Подберём резидентов и познакомим, если обе стороны согласны.",
      ph: "Например: поставщик упаковки, юрист по ТОО, маркетолог в Алматы",
      find: "Найти",
      found: "Подходят по вашему запросу",
      none: "Пока не нашли точного совпадения. Разместите запрос, команда Friends поищет среди резидентов.",
      post: "Разместить запрос",
      ask: "Попросить знакомство",
      sent: "Заявка отправлена. Знакомство откроется, когда резидент согласится.",
      posted: "Запрос передан команде Friends.",
      err: "Не получилось отправить. Попробуйте ещё раз.",
      short: "Опишите запрос чуть подробнее (от 3 букв).",
      why: "Совпало: ",
      msgIntro: "Прошу познакомить с резидентом: {name} (id {id}). Мой запрос: «{q}». Знакомство только если он согласен.",
      msgPost: "Ищу в Friends: «{q}». Подходящего резидента в поиске не нашлось, прошу помочь."
    },
    kk: {
      inTitle: "Сізді таныстырғысы келеді",
      inSub: "Таныстық тек «Иә» бассаңыз ашылады. Оған дейін байланыс ешкімге көрсетілмейді.",
      looks: "іздейді",
      yes: "Иә, танысу",
      no: "Жоқ",
      opened: "Таныстық ашылды. Сұхбат хабарламаларда.",
      openChat: "Сұхбатты ашу",
      declined: "Жақсы, сұрау жабылды. Адам себебін білмейді.",
      outTitle: "Таныстыру сұрауларыңыз",
      stPending: "жауап күтуде",
      stAccepted: "келісті",
      stClosed: "жабық",
      already: "Бұл резидентке сұрау жібердіңіз. Жауабын күтіңіз.",
      limit: "Бүгінге сұрау жеткілікті. Ертең тағы жіберуге болады.",
      title: "Friends-тен кімді іздейсіз?",
      sub: "Кім керек екенін жазыңыз. Резиденттерді таңдап, екі жақ келіссе таныстырамыз.",
      ph: "Мысалы: қаптама жеткізушісі, ЖШС бойынша заңгер, Алматыдағы маркетолог",
      find: "Іздеу",
      found: "Сұрауыңызға сай келеді",
      none: "Әзірге дәл сәйкестік жоқ. Сұрау қалдырыңыз, Friends командасы резиденттер арасынан іздейді.",
      post: "Сұрау қалдыру",
      ask: "Таныстыруды сұрау",
      sent: "Өтінім жіберілді. Резидент келіскенде таныстық ашылады.",
      posted: "Сұрау Friends командасына жіберілді.",
      err: "Жіберу мүмкін болмады. Қайталап көріңіз.",
      short: "Сұрауды толығырақ жазыңыз (3 әріптен бастап).",
      why: "Сәйкестік: ",
      msgIntro: "Резидентпен таныстыруды сұраймын: {name} (id {id}). Менің сұрауым: «{q}». Тек ол келіссе.",
      msgPost: "Friends-тен іздеймін: «{q}». Іздеуде сай резидент табылмады, көмектесуіңізді сұраймын."
    },
    en: {
      inTitle: "Someone wants to meet you",
      inSub: "The intro opens only if you tap Yes. Until then no contacts are shown to anyone.",
      looks: "is looking for",
      yes: "Yes, introduce us",
      no: "No",
      opened: "Intro opened. The dialogue is in Messages.",
      openChat: "Open dialogue",
      declined: "OK, the request is closed. The person will not see a reason.",
      outTitle: "Your intro requests",
      stPending: "waiting",
      stAccepted: "agreed",
      stClosed: "closed",
      already: "You have already asked this resident. Please wait for the answer.",
      limit: "That is enough requests for today. You can send more tomorrow.",
      title: "Who are you looking for in Friends?",
      sub: "Tell us who you need. We match residents and introduce you when both sides agree.",
      ph: "E.g. packaging supplier, company lawyer, marketer in Almaty",
      find: "Find",
      found: "Good matches for your request",
      none: "No exact match yet. Post your request and the Friends team will look among residents.",
      post: "Post request",
      ask: "Ask for an intro",
      sent: "Request sent. The intro opens when the resident agrees.",
      posted: "Your request was passed to the Friends team.",
      err: "Could not send. Please try again.",
      short: "Please describe it in a bit more detail (3+ letters).",
      why: "Matched: ",
      msgIntro: "Please introduce me to resident {name} (id {id}). My request: \"{q}\". Only if they agree.",
      msgPost: "Looking in Friends for: \"{q}\". No matching resident found in search, please help."
    }
  };
  const T = k => (TXT[locale()] || TXT.ru)[k] || TXT.ru[k];
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (o[k] == null ? "" : String(o[k])));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  async function api(path, options = {}) {
    const h = new Headers(options.headers || {});
    const tk = sessionStorage.getItem(KEY);
    if (tk) h.set("authorization", "Bearer " + tk);
    if (options.body && !h.has("content-type")) h.set("content-type", "application/json");
    h.set("accept-language", locale());
    const r = await fetch(apiBase + path, { ...options, headers: h });
    const ct = r.headers.get("content-type") || "";
    const d = ct.includes("application/json") ? await r.json() : await r.text();
    if (!r.ok) { const e = Error("api " + r.status); e.status = r.status; e.data = d; throw e; }
    return d;
  }

  /* ---------- подбор ---------- */
  // Группы синонимов: слово из запроса находит резидента, у которого в профиле любое слово группы.
  const GROUPS = [
    ["юрист", "юридическ", "адвокат", "право", "договор", "заңгер", "lawyer", "legal", "тоо", "регистрац"],
    ["бухгалтер", "бухгалтерия", "налог", "учет", "учёт", "аудит", "есеп", "салық", "accountant", "tax", "audit"],
    ["упаковк", "пакет", "коробк", "тара", "қаптама", "packag", "box"],
    ["поставщик", "поставк", "опт", "оптов", "дистрибьют", "жеткізуш", "supplier", "wholesale", "distribut"],
    ["маркетинг", "маркетолог", "реклам", "таргет", "smm", "продвижени", "marketing", "ads"],
    ["дизайн", "дизайнер", "брендинг", "логотип", "design", "brand"],
    ["ресторан", "кафе", "общепит", "кофейн", "бар", "лаунж", "мейрамхана", "restaurant", "cafe", "horeca"],
    ["it", "айти", "разработ", "программ", "сайт", "приложени", "software", "developer", "app"],
    ["строител", "ремонт", "стройк", "отделк", "құрылыс", "construction", "build"],
    ["логист", "доставк", "грузоперевоз", "перевозк", "карго", "logistic", "delivery", "cargo"],
    ["недвижимост", "аренд", "риелтор", "помещени", "жылжымайтын", "real estate", "rent"],
    ["финанс", "инвест", "кредит", "банк", "лизинг", "қаржы", "finance", "invest"],
    ["hr", "персонал", "рекрут", "подбор", "кадр", "найм", "recruit", "staff"],
    ["производств", "завод", "цех", "өндіріс", "factory", "manufactur"],
    ["красот", "салон", "косметолог", "барбер", "beauty", "salon"],
    ["медицин", "клиник", "стоматолог", "врач", "медицина", "clinic", "dental", "doctor"],
    ["обучени", "курс", "тренинг", "школ", "оқыту", "education", "training"],
    ["туризм", "туроператор", "путешеств", "отел", "гостиниц", "travel", "hotel"],
    ["продаж", "сейлз", "отдел продаж", "сату", "sales"],
    ["фото", "видео", "съемк", "съёмк", "продакшн", "photo", "video"],
    ["одежд", "текстил", "швейн", "fashion", "textile", "clothes"],
    ["продукт", "магазин", "ритейл", "торговл", "сауда", "retail", "shop"],
    ["авто", "автосервис", "машин", "автомобил", "car", "auto"]
  ];
  const CITIES = [
    ["астана", "нур-султан", "astana"], ["алматы", "almaty"], ["шымкент", "shymkent"],
    ["караганд", "қарағанды", "karaganda"], ["актобе", "ақтөбе", "aktobe"], ["атырау", "atyrau"],
    ["павлодар", "pavlodar"], ["костанай", "қостанай", "kostanay"], ["усть-каменогорск", "өскемен", "oskemen"],
    ["тараз", "taraz"], ["кокшетау", "көкшетау", "kokshetau"], ["туркестан", "түркістан", "turkistan"],
    ["семей", "semey"], ["уральск", "орал", "uralsk"], ["актау", "ақтау", "aktau"], ["кызылорда", "қызылорда", "kyzylorda"],
    ["петропавловск", "петропавл", "petropavl"], ["талдыкорган", "талдықорған", "taldykorgan"], ["конаев", "қонаев", "konaev"],
    ["жезказган", "жезқазған", "zhezkazgan"]
  ];
  const STOP = new Set(["ищу", "нужен", "нужна", "нужно", "нужны", "кто", "для", "по", "в", "на", "и", "с", "из", "меня", "мне",
    "хочу", "найти", "можно", "есть", "керек", "іздеймін", "маған", "need", "looking", "for", "the", "a", "in", "who"]);
  const norm = s => String(s || "").toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}\s-]/gu, " ");
  const words = s => norm(s).split(/\s+/).filter(w => w.length >= 2 && !STOP.has(w));

  const pick = (o, ks) => { for (const k of ks) { const v = o && o[k]; if (v) return v; } return ""; };
  const nameOf = m => pick(m, ["full_name", "display_name", "name"]) || [m.first_name, m.last_name].filter(Boolean).join(" ") || "Резидент";
  const idOf = m => pick(m, ["id", "user_id", "member_id", "uid"]);
  const cityOf = m => pick(m, ["city", "region", "location"]);
  const roleOf = m => pick(m, ["occupation", "niche", "activity", "position", "title", "role", "industry", "sphere"]);
  const bizOf = m => pick(m, ["company", "business", "business_name", "company_name"]);
  const avatarOf = m => pick(m, ["avatar_url", "photo_url", "avatar", "photo"]);
  const profileText = m => {
    const extra = [m.about, m.bio, m.description, m.services, m.offer, m.needs_text,
      Array.isArray(m.tags) ? m.tags.join(" ") : m.tags, Array.isArray(m.skills) ? m.skills.join(" ") : m.skills];
    return norm([roleOf(m), bizOf(m), cityOf(m)].concat(extra).filter(Boolean).join(" "));
  };

  // Слово запроса совпадает со словом профиля по общему началу (минимум 4 буквы или всё короткое слово).
  const stemHit = (w, text) => {
    const s = w.length > 5 ? w.slice(0, Math.max(4, w.length - 2)) : w;
    return text.includes(s);
  };
  const groupsFor = w => GROUPS.filter(g => g.some(x => w.startsWith(x) || x.startsWith(w.length >= 4 ? w : "\u0000")));

  function score(m, q) {
    const text = profileText(m);
    if (!text) return { s: 0, why: [] };
    const qw = words(q);
    let s = 0; const why = new Set();
    const role = norm(roleOf(m) + " " + bizOf(m));
    for (const w of qw) {
      if (CITIES.some(c => c.some(x => w.startsWith(x.slice(0, 5))))) continue; // город считаем отдельно
      if (stemHit(w, text)) { s += stemHit(w, role) ? 3 : 2; why.add(w); continue; }
      for (const g of groupsFor(w)) {
        const hit = g.find(x => text.includes(x));
        if (hit) { s += stemHit(hit, role) ? 2 : 1; why.add(g[0]); break; }
      }
    }
    if (s === 0) return { s: 0, why: [] };
    const city = CITIES.find(c => qw.some(w => c.some(x => w.startsWith(x.slice(0, 5)))));
    if (city) {
      const mc = norm(cityOf(m) || text);
      if (city.some(x => mc.includes(x.slice(0, 5)))) { s += 2; why.add(cityOf(m) || city[0]); }
      else s -= 1;
    }
    if (avatarOf(m)) s += 0.3; // заполненный профиль чуть выше
    return { s, why: [...why] };
  }

  function match(list, q, meId) {
    return list
      .filter(m => m && idOf(m) && String(idOf(m)) !== String(meId || ""))
      .map(m => ({ m, ...score(m, q) }))
      .filter(x => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 3);
  }

  let membersCache = null, meCache = null;
  async function members() {
    if (membersCache && Date.now() - membersCache.at < 5 * 60000) return membersCache.v;
    const d = await api("/v1/members?limit=500");
    const v = Array.isArray(d) ? d : (d.items || d.members || d.data || d.results || []);
    membersCache = { at: Date.now(), v };
    return v;
  }
  async function me() {
    if (meCache) return meCache;
    try { const d = await api("/v1/me/profile"); meCache = d.profile || d; } catch { meCache = {}; }
    return meCache;
  }

  /* ---------- отправка заявки ---------- */
  async function supportMessage(body) {
    const r = await api("/v1/chats/support", { method: "POST", body: "{}" });
    await api("/v1/chats/" + r.room_id + "/messages", { method: "POST", body: JSON.stringify({ body }) });
  }
  async function askIntro(m, q) {
    try { // сервер с двойным согласием (BACKEND.md)
      await api("/v1/intros", { method: "POST", body: JSON.stringify({ to_user_id: idOf(m), request: q }) });
      return;
    } catch (e) {
      if (e.status === 409) { const x = Error("already"); x.note = T("already"); throw x; }
      if (e.status === 429) { const x = Error("limit"); x.note = T("limit"); throw x; }
      if (e.status && e.status !== 404 && e.status !== 405) throw e;
    }
    await supportMessage(fill(T("msgIntro"), { name: nameOf(m), id: idOf(m), q }));
  }
  const track = (view, extra) => { try { window.dispatchEvent(new CustomEvent("friends:networker", { detail: { view, ...extra } })); } catch { /* old browsers */ } };

  /* ---------- интерфейс ---------- */
  const CSS = `
  .fn-card{margin:16px 0;padding:18px;border-radius:16px;background:var(--surface,rgba(255,255,255,.04));border:1px solid var(--border,rgba(255,255,255,.1))}
  .fn-card h3{margin:0 0 4px;font-size:18px}.fn-card .fn-sub{margin:0 0 12px;opacity:.75;font-size:14px;line-height:1.4}
  .fn-row{display:flex;gap:8px}.fn-row input{flex:1;min-width:0;padding:12px 14px;border-radius:12px;border:1px solid var(--border,rgba(255,255,255,.18));background:transparent;color:inherit;font:inherit}
  .fn-btn{padding:12px 16px;border-radius:12px;border:0;background:#1f56d6;color:#fff;font:inherit;font-weight:600;cursor:pointer;white-space:nowrap}
  .fn-btn.ghost{background:transparent;border:1px solid #1f56d6;color:#1f56d6}
  .fn-btn[disabled]{opacity:.55;cursor:default}
  .fn-res{margin-top:12px}.fn-res .fn-h{font-size:13px;opacity:.7;margin:4px 0 8px}
  .fn-m{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--border,rgba(255,255,255,.08))}
  .fn-av{width:44px;height:44px;border-radius:50%;flex:none;background:var(--accent,#2f6bff);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;overflow:hidden}
  .fn-av img{width:100%;height:100%;object-fit:cover}
  .fn-i{flex:1;min-width:0}.fn-i b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .fn-i small{display:block;opacity:.7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .fn-acts{display:flex;gap:8px;flex-wrap:wrap}.fn-in{border-color:#1f56d6}.fn-in .fn-i small{white-space:normal}:root:not([data-theme="light"]) .fn-btn.ghost{color:#8fb0ff;border-color:#4d7cf0}
  .fn-note{margin-top:10px;font-size:14px;opacity:.85}.fn-m .fn-ok{flex-basis:100%;margin:6px 0 0}
  @media(max-width:480px){.fn-m{flex-wrap:wrap}.fn-m .fn-btn{width:100%}.fn-acts{flex-basis:100%}.fn-acts .fn-btn{flex:1;width:auto}}`;

  function injectCss() {
    if (document.getElementById("fn-css")) return;
    const s = document.createElement("style"); s.id = "fn-css"; s.textContent = CSS; document.head.appendChild(s);
  }

  function avatar(m) {
    const raw = avatarOf(m), n = nameOf(m);
    const src = raw && !/^(https?:|data:)/.test(raw) ? apiBase + raw : raw;
    const init = esc((n.trim()[0] || "F").toUpperCase());
    return src ? `<div class="fn-av" data-init="${init}"><img src="${esc(src)}" alt=""></div>` : `<div class="fn-av">${init}</div>`;
  }

  function render(host) {
    const card = document.createElement("section");
    card.className = "fn-card"; card.id = "fn-card"; card.dataset.loc = locale();
    card.innerHTML = `<h3>${esc(T("title"))}</h3><p class="fn-sub">${esc(T("sub"))}</p>
      <form class="fn-row" novalidate><input type="text" maxlength="160" placeholder="${esc(T("ph"))}" aria-label="${esc(T("title"))}"><button class="fn-btn" type="submit">${esc(T("find"))}</button></form>
      <div class="fn-res" aria-live="polite"></div>`;
    const form = card.querySelector("form"), input = card.querySelector("input"), res = card.querySelector(".fn-res");
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const q = input.value.trim();
      if (q.replace(/\s/g, "").length < 3) { res.innerHTML = `<p class="fn-note">${esc(T("short"))}</p>`; return; }
      const btn = form.querySelector("button"); btn.disabled = true;
      try {
        const [list, my] = await Promise.all([members(), me()]);
        const top = match(list, q, idOf(my) || my.user_id);
        track("search", { q, found: top.length });
        if (!top.length) {
          res.innerHTML = `<p class="fn-note">${esc(T("none"))}</p><button class="fn-btn ghost" type="button" data-fn-post>${esc(T("post"))}</button>`;
          res.querySelector("[data-fn-post]").addEventListener("click", async ev => {
            const b = ev.currentTarget; b.disabled = true;
            try { await supportMessage(fill(T("msgPost"), { q })); res.innerHTML = `<p class="fn-note">${esc(T("posted"))}</p>`; track("post", { q }); }
            catch { b.disabled = false; res.insertAdjacentHTML("beforeend", `<p class="fn-note">${esc(T("err"))}</p>`); }
          });
          return;
        }
        res.innerHTML = `<p class="fn-h">${esc(T("found"))}</p>` + top.map((x, i) => {
          const m = x.m, line = [roleOf(m), bizOf(m), cityOf(m)].filter(Boolean).join(" · ");
          return `<div class="fn-m">${avatar(m)}<div class="fn-i"><b>${esc(nameOf(m))}</b><small>${esc(line)}</small>${x.why.length ? `<small>${esc(T("why") + x.why.slice(0, 3).join(", "))}</small>` : ""}</div><button class="fn-btn" type="button" data-fn-ask="${i}">${esc(T("ask"))}</button></div>`;
        }).join("");
        res.querySelectorAll(".fn-av img").forEach(img => {
          const fb = () => { const p = img.parentNode; if (p) p.textContent = p.dataset.init || "F"; };
          if (img.complete && !img.naturalWidth) fb(); else img.addEventListener("error", fb);
        });
        res.querySelectorAll("[data-fn-ask]").forEach(b => b.addEventListener("click", async () => {
          const x = top[Number(b.dataset.fnAsk)]; b.disabled = true;
          try { await askIntro(x.m, q); b.insertAdjacentHTML("afterend", `<p class="fn-note fn-ok">${esc(T("sent"))}</p>`); b.remove(); track("ask", { q, to: idOf(x.m) }); }
          catch (er) { b.disabled = !!er.note; b.insertAdjacentHTML("afterend", `<p class="fn-note">${esc(er.note || T("err"))}</p>`); }
        }));
      } catch {
        res.innerHTML = `<p class="fn-note">${esc(T("err"))}</p>`;
      } finally { btn.disabled = false; }
    });
    // Ставим после блоков guest-pass / newbie-start, иначе в начало главной.
    const after = host.querySelector("#ns-card, .ns-card, #gp-card, .gp-card");
    if (after && after.parentNode === host) after.insertAdjacentElement("afterend", card);
    else host.insertAdjacentElement("afterbegin", card);
  }


  /* ---------- входящие знакомства: «Да» / «Нет» (двойное согласие, /v1/intros) ---------- */
  let introsCache = null, introsLoading = null;
  async function intros(force) {
    if (!force && introsCache && Date.now() - introsCache.at < 60000) return introsCache.v;
    if (introsLoading) return introsLoading;
    introsLoading = api("/v1/intros").then(v => { introsCache = { at: Date.now(), v }; return v; }).catch(() => ({ incoming: [], outgoing: [] })).finally(() => { introsLoading = null; });
    return introsLoading;
  }
  const focusIntro = (() => { try { const v = new URLSearchParams(location.search).get("intro"); return v && /^[0-9a-f-]{36}$/i.test(v) ? v : null; } catch { return null; } })();
  const openChat = room => { if (window.FriendsOpenChat) window.FriendsOpenChat(room); else document.querySelector('[data-view="messages"]')?.click(); };

  function renderInbox(host, d, anchor) {
    const inc = d.incoming || [], out = (d.outgoing || []).filter(o => o.status === "accepted" && o.room_id && Date.now() - new Date(o.answered_at || o.created_at).getTime() < 7 * 864e5);
    if (!inc.length && !out.length) return;
    const card = document.createElement("section");
    card.className = "fn-card fn-in"; card.id = "fn-in"; card.dataset.loc = locale();
    const rows = inc.map(i => {
      const line = [i.headline, i.city].filter(Boolean).join(" · ");
      return `<div class="fn-m" data-fn-in="${esc(i.id)}"${i.id === focusIntro ? ' tabindex="-1"' : ""}>${avatar({ name: i.name, avatar_url: i.avatar_url })}<div class="fn-i"><b>${esc(i.name)}</b>${line ? `<small>${esc(line)}</small>` : ""}<small>${esc(T("looks"))}: «${esc(i.request)}»</small></div><div class="fn-acts"><button class="fn-btn" type="button" data-fn-yes>${esc(T("yes"))}</button><button class="fn-btn ghost" type="button" data-fn-no>${esc(T("no"))}</button></div></div>`;
    }).join("");
    const done = out.map(o => `<div class="fn-m"><div class="fn-i"><b>${esc(o.name)}</b><small>${esc(T("stAccepted"))}: «${esc(o.request)}»</small></div><button class="fn-btn ghost" type="button" data-fn-chat="${esc(o.room_id)}">${esc(T("openChat"))}</button></div>`).join("");
    card.innerHTML = (inc.length ? `<h3>${esc(T("inTitle"))}</h3><p class="fn-sub">${esc(T("inSub"))}</p>${rows}` : "") + (done ? `${inc.length ? "" : `<h3>${esc(T("outTitle"))}</h3>`}${done}` : "");
    card.querySelectorAll("[data-fn-chat]").forEach(b => b.addEventListener("click", () => openChat(b.dataset.fnChat)));
    card.querySelectorAll("[data-fn-in]").forEach(row => {
      const id = row.dataset.fnIn;
      const answer = async accept => {
        row.querySelectorAll("button").forEach(b => { b.disabled = true; });
        try {
          const r = await api("/v1/intros/" + encodeURIComponent(id) + "/answer", { method: "POST", body: JSON.stringify({ accept }) });
          introsCache = null; track(accept ? "intro_yes" : "intro_no", { id });
          const acts = row.querySelector(".fn-acts");
          if (accept && r.room_id) { acts.innerHTML = `<p class="fn-note fn-ok">${esc(T("opened"))}</p><button class="fn-btn" type="button">${esc(T("openChat"))}</button>`; acts.querySelector("button").addEventListener("click", () => openChat(r.room_id)); }
          else acts.innerHTML = `<p class="fn-note fn-ok">${esc(T("declined"))}</p>`;
        } catch { row.querySelectorAll("button").forEach(b => { b.disabled = false; }); row.insertAdjacentHTML("beforeend", `<p class="fn-note">${esc(T("err"))}</p>`); }
      };
      row.querySelector("[data-fn-yes]").addEventListener("click", () => answer(true));
      row.querySelector("[data-fn-no]").addEventListener("click", () => answer(false));
    });
    card.querySelectorAll(".fn-av img").forEach(img => { const fb = () => { const p = img.parentNode; if (p) p.textContent = p.dataset.init || "F"; }; if (img.complete && !img.naturalWidth) fb(); else img.addEventListener("error", fb); });
    if (anchor && anchor.parentNode === host) anchor.insertAdjacentElement("afterend", card); else host.insertAdjacentElement("afterbegin", card);
    const f = focusIntro && card.querySelector(`[data-fn-in="${focusIntro}"]`);
    if (f && !window.__fnFocused) { window.__fnFocused = true; f.scrollIntoView({ block: "center" }); f.focus({ preventScroll: true }); }
  }
  let inboxBusy = false;
  async function tickInbox(host, where) {
    const old = host.querySelector("#fn-in");
    if (old && old.dataset.loc === locale() && old.dataset.where === where) return;
    if (inboxBusy) return; inboxBusy = true;
    try {
      const d = await intros();
      const again = host.querySelector("#fn-in"); if (again) again.remove();
      if (!document.body.contains(host)) return;
      const anchor = where === "overview" ? host.querySelector("#ns-card, .ns-card, #gp-card, .gp-card") : host.querySelector(".block-tabs");
      renderInbox(host, d, anchor);
      const c = host.querySelector("#fn-in"); if (c) c.dataset.where = where;
    } finally { inboxBusy = false; }
  }

  const currentView = () => {
    const tab = document.querySelector("#view-content .chip-tab.active");
    if (tab) return tab.dataset.view;
    const a = document.querySelector(".nav-item.active");
    return a ? a.dataset.view : "";
  };
  const onOverview = () => {
    const a = document.querySelector(".nav-item.active");
    return a ? a.dataset.view === "overview" : false;
  };
  function tick() {
    const host = document.querySelector("#view-content");
    if (!host || !sessionStorage.getItem(KEY)) return;
    if (!onOverview() && !["messages", "notifications"].includes(currentView())) return;
    if (host.querySelector(".login-panel, .paywall, .expired-panel, .expired")) return;
    const view = currentView();
    if (host.children.length && ["overview", "messages", "notifications"].includes(view)) { injectCss(); tickInbox(host, view); }
    if (!onOverview()) return;
    const old = host.querySelector("#fn-card");
    if (old && old.dataset.loc === locale()) return;
    if (old) old.remove();
    if (!host.children.length) return;
    injectCss(); render(host);
  }
  let pending = false;
  const schedule = () => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; tick(); }); };
  const start = () => {
    const host = document.querySelector("#view-content");
    if (host) new MutationObserver(schedule).observe(host, { childList: true });
    document.addEventListener("click", e => { if (e.target.closest && e.target.closest("[data-view],[data-locale-option]")) setTimeout(schedule, 50); });
    schedule();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  // для тестов
  window.__friendsNetworkerMatch = match;
})();
