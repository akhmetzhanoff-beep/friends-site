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
    } catch (e) { if (e.status && e.status !== 404 && e.status !== 405) throw e; }
    await supportMessage(fill(T("msgIntro"), { name: nameOf(m), id: idOf(m), q }));
  }
  const track = (view, extra) => { try { window.dispatchEvent(new CustomEvent("friends:networker", { detail: { view, ...extra } })); } catch { /* old browsers */ } };

  /* ---------- интерфейс ---------- */
  const CSS = `
  .fn-card{margin:16px 0;padding:18px;border-radius:16px;background:var(--surface,rgba(255,255,255,.04));border:1px solid var(--border,rgba(255,255,255,.1))}
  .fn-card h3{margin:0 0 4px;font-size:18px}.fn-card .fn-sub{margin:0 0 12px;opacity:.75;font-size:14px;line-height:1.4}
  .fn-row{display:flex;gap:8px}.fn-row input{flex:1;min-width:0;padding:12px 14px;border-radius:12px;border:1px solid var(--border,rgba(255,255,255,.18));background:transparent;color:inherit;font:inherit}
  .fn-btn{padding:12px 16px;border-radius:12px;border:0;background:var(--accent,#2f6bff);color:#fff;font:inherit;font-weight:600;cursor:pointer;white-space:nowrap}
  .fn-btn.ghost{background:transparent;border:1px solid var(--accent,#2f6bff);color:var(--accent,#2f6bff)}
  .fn-btn[disabled]{opacity:.55;cursor:default}
  .fn-res{margin-top:12px}.fn-res .fn-h{font-size:13px;opacity:.7;margin:4px 0 8px}
  .fn-m{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--border,rgba(255,255,255,.08))}
  .fn-av{width:44px;height:44px;border-radius:50%;flex:none;background:var(--accent,#2f6bff);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;overflow:hidden}
  .fn-av img{width:100%;height:100%;object-fit:cover}
  .fn-i{flex:1;min-width:0}.fn-i b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .fn-i small{display:block;opacity:.7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .fn-note{margin-top:10px;font-size:14px;opacity:.85}.fn-m .fn-ok{flex-basis:100%;margin:6px 0 0}
  @media(max-width:480px){.fn-m{flex-wrap:wrap}.fn-m .fn-btn{width:100%}}`;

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
          catch { b.disabled = false; b.insertAdjacentHTML("afterend", `<p class="fn-note">${esc(T("err"))}</p>`); }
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

  const onOverview = () => {
    const a = document.querySelector(".nav-item.active");
    return a ? a.dataset.view === "overview" : false;
  };
  function tick() {
    const host = document.querySelector("#view-content");
    if (!host || !onOverview() || !sessionStorage.getItem(KEY)) return;
    if (host.querySelector(".login-panel, .paywall, .expired-panel")) return;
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
