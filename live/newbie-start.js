/* Friends · T124 «Первые 3 минуты новичка»: блок «С чего начать» вверху главной.
 * 1) Профиль заполнен на N%: чек-лист (фото, имя и фамилия, город, чем занимаюсь, соцсеть) с переходом в «Данные».
 * 2) «С кем познакомиться»: 3 резидента из той же ниши или города (/v1/members), кнопка ведёт в «Резиденты».
 * 3) Ближайшее мероприятие (/v1/events) с кнопкой «Иду» (POST /v1/events/{id}/register), при ошибке открывает «Мероприятия».
 * Показывается новичкам (аккаунт моложе 14 дней или профиль заполнен меньше чем на 100%), можно скрыть крестиком.
 * Отдельный файл, client.js не меняется. Подключение ПОСЛЕ client.js: <script src="newbie-start.js?v=..."></script>
 * 4) Окно «Добро пожаловать» (06.12): один раз сразу после регистрации, 3 шага: профиль, бесплатный курс или тест, ближайшее мероприятие.
 * 5) «Смотреть трансляцию» у ближайшего мероприятия, если у него есть online_url (в том числе у офлайн-встречи).
 * Ничего не выдумывает: нет данных из API = нет блока. Видео-приветствие только если задан window.FRIENDS_WELCOME_VIDEO.
 */
(function () {
  "use strict";
  var TXT = {
    ru: {
      title: "С чего начать в Friends",
      lead: "Три шага, чтобы вас нашли и вы нашли нужных людей.",
      profile: "Профиль заполнен на {p}%",
      fill: "Заполнить профиль",
      done: "Профиль заполнен",
      f_avatar: "Фото", f_name: "Имя и фамилия", f_city: "Город", f_niche: "Чем занимаюсь", f_social: "Instagram или другая соцсеть",
      meet: "С кем познакомиться",
      meetSame: "из вашей сферы или города",
      open: "Открыть резидентов",
      event: "Ближайшее мероприятие",
      going: "Иду",
      registered: "Вы записаны",
      allEvents: "Все мероприятия",
      video: "Приветствие от основателя",
      hide: "Скрыть",
      stream: "Смотреть трансляцию",
      wTitle: "Добро пожаловать в Friends",
      wLead: "Вы в сообществе предпринимателей. Начните с трёх шагов.",
      w1: "Заполните профиль",
      w1t: "Имя, сфера и город: так резиденты поймут, чем вы занимаетесь.",
      w1b: "Заполнить",
      w2: "Бесплатный курс или тест",
      w2t: "Курсы и тесты для предпринимателя в разделах «Библиотека» и «Тесты».",
      w2b: "Курсы",
      w2c: "Тесты",
      w3: "Ближайшее мероприятие",
      w3none: "Все встречи сообщества собраны в афише.",
      w3b: "Афиша",
      wStart: "Начать",
      wClose: "Закрыть"
    },
    kk: {
      title: "Friends-те неден бастау керек",
      lead: "Сізді табу үшін және керекті адамдарды табу үшін үш қадам.",
      profile: "Профиль {p}% толтырылған",
      fill: "Профильді толтыру",
      done: "Профиль толтырылды",
      f_avatar: "Фото", f_name: "Аты-жөні", f_city: "Қала", f_niche: "Немен айналысамын", f_social: "Instagram немесе басқа әлеуметтік желі",
      meet: "Кіммен танысу керек",
      meetSame: "сіздің салаңыздан немесе қалаңыздан",
      open: "Резиденттерді ашу",
      event: "Жақын іс-шара",
      going: "Барамын",
      registered: "Сіз тіркелдіңіз",
      allEvents: "Барлық іс-шаралар",
      video: "Негізін қалаушының сәлемдесуі",
      hide: "Жасыру",
      stream: "Трансляцияны көру",
      wTitle: "Friends-ке қош келдіңіз",
      wLead: "Сіз кәсіпкерлер қауымдастығындасыз. Үш қадамнан бастаңыз.",
      w1: "Профильді толтырыңыз",
      w1t: "Аты-жөні, сала және қала: резиденттер немен айналысатыныңызды түсінеді.",
      w1b: "Толтыру",
      w2: "Тегін курс немесе тест",
      w2t: "Кәсіпкерге арналған курстар мен тесттер «Кітапхана» және «Тесттер» бөлімдерінде.",
      w2b: "Курстар",
      w2c: "Тесттер",
      w3: "Жақын іс-шара",
      w3none: "Қауымдастықтың барлық кездесулері афишада.",
      w3b: "Афиша",
      wStart: "Бастау",
      wClose: "Жабу"
    },
    en: {
      title: "Getting started in Friends",
      lead: "Three steps so people find you and you find the right people.",
      profile: "Profile {p}% complete",
      fill: "Complete profile",
      done: "Profile complete",
      f_avatar: "Photo", f_name: "First and last name", f_city: "City", f_niche: "What I do", f_social: "Instagram or other social link",
      meet: "People to meet",
      meetSame: "from your field or city",
      open: "Open members",
      event: "Next event",
      going: "I'm going",
      registered: "You're registered",
      allEvents: "All events",
      video: "Welcome from the founder",
      hide: "Hide",
      stream: "Watch the stream",
      wTitle: "Welcome to Friends",
      wLead: "You are in a community of entrepreneurs. Start with three steps.",
      w1: "Complete your profile",
      w1t: "Name, field and city, so members understand what you do.",
      w1b: "Complete",
      w2: "A free course or test",
      w2t: "Courses and tests for entrepreneurs in Library and Tests.",
      w2b: "Courses",
      w2c: "Tests",
      w3: "Next event",
      w3none: "All community meetings are on the calendar.",
      w3b: "Calendar",
      wStart: "Get started",
      wClose: "Close"
    }
  };
  var HIDE_KEY = "friends.nbHidden";
  var NEW_DAYS = 14;

  function lang() { var l = (document.documentElement.lang || "ru").slice(0, 2); return TXT[l] ? l : "ru"; }
  function tr(k, v) {
    var s = TXT[lang()][k] || TXT.ru[k] || k;
    Object.keys(v || {}).forEach(function (x) { s = s.split("{" + x + "}").join(String(v[x])); });
    return s;
  }
  function escH(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function hidden() { try { return localStorage.getItem(HIDE_KEY) === "1"; } catch (e) { return false; } }
  function setHidden() { try { localStorage.setItem(HIDE_KEY, "1"); } catch (e) {} }
  // Свой запрос к API: api() в client.js закрыта в замыкании и снаружи не видна (найдено интеграционным тестом 30.11).
  function ownApi(path, opts) {
    var cfg = window.FRIENDS_CONFIG || {};
    var base = (cfg.apiBaseUrl || "").replace(/\/$/, "");
    var tk = null; try { tk = sessionStorage.getItem("friends.access_token"); } catch (e) {}
    if (!base || !tk) return Promise.reject(new Error("no session"));
    opts = opts || {};
    var h = new Headers(opts.headers || {});
    h.set("authorization", "Bearer " + tk);
    if (opts.body && !h.has("content-type")) h.set("content-type", "application/json");
    try { h.set("accept-language", (window.FriendsI18n && window.FriendsI18n.getLocale()) || "ru"); } catch (e) {}
    return fetch(base + path, Object.assign({}, opts, { headers: h })).then(function (r) {
      var ct = r.headers.get("content-type") || "";
      return (ct.indexOf("application/json") >= 0 ? r.json() : r.text()).then(function (d) {
        if (!r.ok) { var e = new Error("api " + r.status); e.status = r.status; e.data = d; throw e; }
        return d;
      });
    });
  }
  function call(path, opts) {
    if (typeof api !== "function") return ownApi(path, opts);
    return opts ? api(path, opts) : api(path);
  }
  function soft(p) { return p.then(function (x) { return x; }, function () { return null; }); }
  function list(r) { if (!r) return []; if (Array.isArray(r)) return r; return r.items || r.members || r.events || r.data || []; }
  function pick(o, keys) { for (var i = 0; i < keys.length; i++) { var v = o && o[keys[i]]; if (v != null && String(v).trim() !== "") return v; } return null; }
  function norm(s) { return String(s || "").toLowerCase().trim(); }

  // Профиль: поля в ответах называются по-разному, берём что есть.
  function readProfile(r) {
    if (!r) return null;
    var p = r.profile || r.user || r;
    var first = pick(p, ["first_name", "name", "display_name"]);
    var last = pick(p, ["last_name", "surname"]);
    var full = pick(p, ["display_name", "name"]);
    var nameOk = !!(first && last) || (!!full && String(full).trim().split(/\s+/).length >= 2);
    var checks = [
      { k: "f_avatar", ok: !!pick(p, ["avatar_url", "photo_url", "avatar"]) },
      { k: "f_name", ok: nameOk },
      { k: "f_city", ok: !!pick(p, ["city_name", "city", "city_id"]) },
      { k: "f_niche", ok: !!pick(p, ["niche", "headline", "about", "occupation"]) },
      { k: "f_social", ok: !!pick(p, ["social_url", "instagram", "instagram_url"]) }
    ];
    var n = checks.filter(function (c) { return c.ok; }).length;
    return {
      id: pick(p, ["id", "user_id", "member_id"]),
      niche: norm(pick(p, ["niche"])),
      city: norm(pick(p, ["city_name", "city"])),
      created: pick(p, ["created_at", "joined_at", "registered_at"]),
      checks: checks,
      pct: Math.round((n / checks.length) * 100)
    };
  }
  // «Вид участника» for staff (client.js): the newcomer blocks show as for a new client.
  function viewGuest() { try { return localStorage.getItem("friends.viewAs") === "guest"; } catch (e) { return false; } }
  function isNew(me) {
    if (viewGuest() || me.pct < 100) return true;
    var t = new Date(me.created || "").getTime();
    return isFinite(t) && Date.now() - t < NEW_DAYS * 86400000;
  }
  function suggest(me, members) {
    var scored = members.filter(function (m) {
      var id = pick(m, ["id", "user_id", "member_id"]);
      return !(me.id != null && id != null && String(id) === String(me.id)) && pick(m, ["display_name", "name"]);
    }).map(function (m) {
      var s = 0;
      if (me.niche && norm(m.niche) === me.niche) s += 2;
      if (me.city && norm(m.city_name || m.city) === me.city) s += 1;
      if (m.avatar_url) s += 0.5;
      return { m: m, s: s };
    }).filter(function (x) { return x.s >= 1; });
    scored.sort(function (a, b) { return b.s - a.s; });
    return scored.slice(0, 3).map(function (x) { return x.m; });
  }
  function nextEvent(events) {
    var now = Date.now();
    var fut = events.filter(function (e) { var t = new Date(e.starts_at).getTime(); return isFinite(t) && t > now && e.title; });
    fut.sort(function (a, b) { return new Date(a.starts_at) - new Date(b.starts_at); });
    return fut[0] || null;
  }
  function fmtDate(iso) {
    var loc = { ru: "ru-RU", kk: "kk-KZ", en: "en-GB" }[lang()];
    try {
      return new Date(iso).toLocaleString(loc, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Almaty" });
    } catch (e) { return new Date(iso).toLocaleString(); }
  }
  // Ссылка на трансляцию: у любого мероприятия с online_url (и у офлайн-бранча тоже), только https.
  function streamUrl(ev) { var u = ev && ev.online_url; return typeof u === "string" && /^https:\/\//i.test(u.trim()) ? u.trim() : ""; }
  function streamLink(ev) {
    var u = streamUrl(ev);
    return u ? '<a class="outline-button nb-stream" href="' + escH(u) + '" target="_blank" rel="noopener noreferrer">' + escH(tr("stream")) + "</a>" : "";
  }

  // Приветствие новичку: один раз на устройстве, сразу после регистрации.
  // Новичок = профиля ещё нет (вход по номеру создаёт только аккаунт) или профиль создан меньше 3 дней назад.
  var WELCOME_KEY = "friends.welcomeSeen";
  var WELCOME_DAYS = 3;
  function welcomeSeen() { try { return localStorage.getItem(WELCOME_KEY) === "1"; } catch (e) { return true; } }
  function setWelcomeSeen() { try { localStorage.setItem(WELCOME_KEY, "1"); } catch (e) {} }
  function needsWelcome(profileStatus, profile, now) {
    if (profileStatus === 404) return true;
    if (profileStatus !== 200 || !profile) return false;
    var t = new Date((profile.profile || profile).created_at || "").getTime();
    var age = (now || Date.now()) - t;
    return isFinite(age) && age >= -60000 && age < WELCOME_DAYS * 86400000;
  }
  function welcomeHtml(ev) {
    var step = function (n, title, text, actions) {
      return '<li class="wl-step"><span class="wl-num" aria-hidden="true">' + n + '</span><div><strong>' + escH(title) + "</strong>" +
        (text ? '<p class="muted">' + text + "</p>" : "") + '<div class="wl-act">' + actions + "</div></div></li>";
    };
    var evText = ev ? "<b>" + escH(ev.title) + "</b> · " + escH(fmtDate(ev.starts_at)) : escH(tr("w3none"));
    var evAct = (ev && !(ev.registration_status === "registered" || ev.registered || ev.is_registered)
      ? '<button type="button" class="primary-button nb-rsvp" data-ev="' + escH(ev.id) + '">' + escH(tr("going")) + "</button>" : "") +
      streamLink(ev) + '<button type="button" class="outline-button wl-go" data-go="events">' + escH(tr("w3b")) + "</button>";
    return '<div class="wl-card" role="dialog" aria-modal="true" aria-labelledby="wl-title">' +
      '<button type="button" class="text-button wl-x" aria-label="' + escH(tr("wClose")) + '">×</button>' +
      '<h2 id="wl-title">' + escH(tr("wTitle")) + '</h2><p class="muted">' + escH(tr("wLead")) + "</p>" +
      '<ol class="wl-steps">' +
      step(1, tr("w1"), escH(tr("w1t")), '<button type="button" class="primary-button wl-go" data-go="profile">' + escH(tr("w1b")) + "</button>") +
      step(2, tr("w2"), escH(tr("w2t")), '<button type="button" class="outline-button wl-go" data-go="learn">' + escH(tr("w2b")) + '</button><button type="button" class="outline-button wl-go" data-go="tests">' + escH(tr("w2c")) + "</button>") +
      step(3, tr("w3"), evText, evAct) +
      '</ol><button type="button" class="primary-button wl-start">' + escH(tr("wStart")) + "</button></div>";
  }
  function closeWelcome() { setWelcomeSeen(); var w = document.querySelector(".wl-wrap"); if (w) w.remove(); }
  function rawProfile() {
    return call("/v1/me/profile").then(function (p) { return { status: 200, p: p }; }, function (e) { return { status: (e && e.status) || 0, p: null }; });
  }
  var wBusy = false;
  function maybeWelcome() {
    var vc = document.querySelector("#view-content");
    if (!vc || vc.querySelector(".loading-panel, .login-panel, .expired")) return; // not before the person is really in
    if (wBusy || welcomeSeen() || document.querySelector(".wl-wrap") || !onOverview()) return;
    wBusy = true;
    Promise.all([rawProfile(), soft(call("/v1/events"))]).then(function (r) {
      wBusy = false;
      if (welcomeSeen() || document.querySelector(".wl-wrap") || !(viewGuest() || needsWelcome(r[0].status, r[0].p))) return;
      var box = document.createElement("div");
      box.className = "wl-wrap";
      box.innerHTML = welcomeHtml(nextEvent(list(r[1])));
      document.body.appendChild(box);
      var first = box.querySelector(".wl-go");
      if (first) first.focus();
    }, function () { wBusy = false; });
  }

  function initials(n) { return String(n || "").trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0] || ""; }).join("").toUpperCase(); }

  function onOverview() {
    var c = document.querySelector("#view-content");
    if (!c || c.querySelector(".login-panel, .expired")) return false;
    var navActive = document.querySelector('.nav-item.active[data-view="overview"]');
    var title = document.querySelector("#page-title");
    return !!navActive || (title && /обзор|шолу|overview|friends/i.test(title.textContent || ""));
  }

  var busy = false;
  function render() {
    var c = document.querySelector("#view-content");
    if (busy || hidden() || !onOverview() || c.querySelector(".nb-card")) return;
    busy = true;
    Promise.all([
      soft(call("/v1/me/profile")),
      soft(call("/v1/members")),
      soft(call("/v1/events"))
    ]).then(function (r) {
      busy = false;
      if (hidden() || !onOverview() || c.querySelector(".nb-card")) return;
      var me = readProfile(r[0]);
      if (!me || !isNew(me)) return;
      var people = suggest(me, list(r[1]));
      var ev = nextEvent(list(r[2]));
      var vid = typeof window.FRIENDS_WELCOME_VIDEO === "string" && /^https:\/\//.test(window.FRIENDS_WELCOME_VIDEO) ? window.FRIENDS_WELCOME_VIDEO : "";

      var h = '<div class="card-cta nb-card" role="region" aria-labelledby="nb-title">' +
        '<div class="nb-head"><div><strong id="nb-title">' + escH(tr("title")) + '</strong><p class="muted">' + escH(tr("lead")) + "</p></div>" +
        '<button type="button" class="text-button nb-hide" aria-label="' + escH(tr("hide")) + '">×</button></div>';
      if (vid) h += '<a class="nb-video" href="' + escH(vid) + '" target="_blank" rel="noopener">' + escH(tr("video")) + "</a>";

      // Шаг 1: профиль
      h += '<div class="nb-step"><div class="nb-row"><span>' + escH(me.pct === 100 ? tr("done") : tr("profile", { p: me.pct })) + "</span>" +
        (me.pct < 100 ? '<button type="button" class="primary-button nb-go" data-go="profile">' + escH(tr("fill")) + "</button>" : "") + "</div>" +
        '<div class="nb-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + me.pct + '"><i style="width:' + me.pct + '%"></i></div>' +
        '<ul class="nb-checks">' + me.checks.map(function (x) {
          return '<li class="' + (x.ok ? "ok" : "") + '"><span aria-hidden="true">' + (x.ok ? "✓" : "○") + "</span> " + escH(tr(x.k)) + "</li>";
        }).join("") + "</ul></div>";

      // Шаг 2: знакомства
      if (people.length) {
        h += '<div class="nb-step"><div class="nb-row"><span>' + escH(tr("meet")) + ' <small class="muted">' + escH(tr("meetSame")) + "</small></span></div>" +
          '<div class="nb-people">' + people.map(function (m) {
            var name = pick(m, ["display_name", "name"]);
            var sub = [m.niche || m.headline, m.city_name].filter(Boolean).join(" · ");
            var av = m.avatar_url && /^https?:\/\//.test(m.avatar_url) ? '<img src="' + escH(m.avatar_url) + '" alt="" loading="lazy">' : '<span class="nb-ini">' + escH(initials(name)) + "</span>";
            return '<button type="button" class="nb-person nb-go" data-go="members">' + av +
              '<span class="nb-pt"><b>' + escH(name) + "</b><small>" + escH(sub) + "</small></span></button>";
          }).join("") + "</div></div>";
      }

      // Шаг 3: мероприятие
      if (ev) {
        h += '<div class="nb-step"><div class="nb-row"><span>' + escH(tr("event")) + "</span></div>" +
          '<div class="nb-row nb-ev"><span><b>' + escH(ev.title) + "</b><small>" + escH(fmtDate(ev.starts_at)) + "</small></span>" +
          (ev.registration_status === "registered" || ev.registered || ev.is_registered
            ? '<span class="nb-ok">' + escH(tr("registered")) + "</span>"
            : '<button type="button" class="primary-button nb-rsvp" data-ev="' + escH(ev.id) + '">' + escH(tr("going")) + "</button>") +
          streamLink(ev) + "</div></div>";
      }
      h += "</div>";
      var box = document.createElement("div");
      box.className = "nb-wrap";
      box.innerHTML = h;
      var gp = c.querySelector(".gp-wrap");
      if (gp) gp.after(box); else c.prepend(box);
    }, function () { busy = false; });
  }

  function go(view) {
    var b = document.querySelector('.nav-item[data-view="' + view + '"]') || (view === "profile" && document.querySelector('.nav-item[data-view="me"]')) || (view === "tests" && document.querySelector('.nav-item[data-view="learn"]'));
    if (b) b.click();
  }

  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t.closest) return;
    var hb = t.closest(".nb-hide");
    if (hb) { setHidden(); var w = hb.closest(".nb-wrap"); if (w) w.remove(); return; }
    if (t.closest(".wl-x") || t.closest(".wl-start") || (t.classList && t.classList.contains("wl-wrap"))) { closeWelcome(); return; }
    var wg = t.closest(".wl-go");
    if (wg) { closeWelcome(); go(wg.getAttribute("data-go")); return; }
    var g = t.closest(".nb-go");
    if (g) { go(g.getAttribute("data-go")); return; }
    var rs = t.closest(".nb-rsvp");
    if (rs) {
      var id = rs.getAttribute("data-ev");
      rs.disabled = true;
      call("/v1/events/" + encodeURIComponent(id) + "/register", { method: "POST" }).then(function () {
        var s = document.createElement("span");
        s.className = "nb-ok";
        s.textContent = tr("registered");
        rs.replaceWith(s);
      }, function () { rs.disabled = false; if (rs.closest(".wl-wrap")) closeWelcome(); go("events"); });
    }
  });

  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && document.querySelector(".wl-wrap")) closeWelcome(); });

  // Фото не загрузилось: показать инициалы вместо пустой рамки.
  document.addEventListener("error", function (ev) {
    var img = ev.target;
    if (!img || img.tagName !== "IMG" || !img.closest || !img.closest(".nb-person")) return;
    var n = img.closest(".nb-person").querySelector("b");
    var sp = document.createElement("span");
    sp.className = "nb-ini";
    sp.textContent = initials(n ? n.textContent : "");
    img.replaceWith(sp);
  }, true);

  function boot() {
    var c = document.querySelector("#view-content");
    if (!c) return;
    var st = document.createElement("style");
    st.textContent = ".nb-wrap{margin-bottom:16px}.nb-card{display:grid;gap:14px}.nb-head{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}" +
      ".nb-head p{margin:4px 0 0}.nb-hide{font-size:22px;line-height:1;padding:4px 8px;min-width:44px;min-height:44px}" +
      ".nb-step{display:grid;gap:8px;border-top:1px solid rgba(127,127,127,.2);padding-top:12px}" +
      ".nb-row{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.nb-row small{display:block;opacity:.75}" +
      ".nb-bar{height:6px;border-radius:3px;background:rgba(127,127,127,.25);overflow:hidden}.nb-bar i{display:block;height:100%;background:var(--accent,#3b82f6)}" +
      ".nb-checks{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px}.nb-checks li{opacity:.7}.nb-checks li.ok{opacity:1}" +
      ".nb-people{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px}" +
      ".nb-person{display:flex;align-items:center;gap:10px;text-align:left;background:rgba(127,127,127,.12);border:0;border-radius:12px;padding:10px;color:inherit;cursor:pointer;min-height:44px}" +
      ".nb-person img,.nb-ini{width:40px;height:40px;border-radius:50%;flex:0 0 40px;object-fit:cover}.nb-ini{display:grid;place-items:center;background:rgba(127,127,127,.3);font-weight:700}" +
      ".nb-pt{display:grid;min-width:0}.nb-pt b,.nb-pt small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nb-pt small{opacity:.75}" +
      ".nb-ok{font-weight:600}.nb-video{font-weight:600}" +
      ".nb-stream{white-space:nowrap}" +
      ".wl-wrap{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:16px;overflow:auto}" +
      ".wl-card{position:relative;max-width:520px;width:100%;background:var(--surface,var(--card,#fff));color:inherit;border-radius:20px;padding:24px 20px 20px;display:grid;gap:12px;box-shadow:0 20px 60px rgba(0,0,0,.3)}" +
      ".wl-card h2{margin:0;padding-right:40px}.wl-card>p{margin:0}.wl-x{position:absolute;top:8px;right:8px;font-size:24px;min-width:44px;min-height:44px}" +
      ".wl-steps{list-style:none;margin:0;padding:0;display:grid;gap:12px}.wl-step{display:flex;gap:12px;align-items:flex-start;border-top:1px solid rgba(127,127,127,.2);padding-top:12px}" +
      ".wl-step p{margin:4px 0 0}.wl-num{flex:0 0 32px;height:32px;border-radius:50%;display:grid;place-items:center;font-weight:700;background:var(--accent,#3b82f6);color:#fff}" +
      ".wl-act{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.wl-act>*{min-height:44px}.wl-start{width:100%;min-height:48px}" +
      "@media (max-width:480px){.nb-row .primary-button{width:100%}}";
    document.head.appendChild(st);
    new MutationObserver(function () { render(); maybeWelcome(); }).observe(c, { childList: true });
    render();
    maybeWelcome();
  }
  window.FriendsNewbie = { needsWelcome: needsWelcome, welcomeHtml: welcomeHtml, streamUrl: streamUrl, nextEvent: nextEvent, WELCOME_KEY: WELCOME_KEY };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
