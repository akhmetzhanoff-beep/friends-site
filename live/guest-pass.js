/* Friends · T110 «Гостевой пропуск»: две карточки вверху главной.
 * 1) Пробный доступ без оплаты: «осталось N дней» + кнопка «Оформить» (с 3 дней до конца акцентная).
 * 2) Оплаченный резидент: «Подарите другу доступ» + «Поделиться» (ссылка из /v1/me/invite) и счётчик приглашённых.
 * Отдельный файл: client.js не меняется. Подключение: <script src="guest-pass.js?v=..."></script> ПОСЛЕ client.js.
 * Сроки и цены не задаёт: срок пробного берёт из API, оплату из счёта (/v1/me/invoices) или экрана «Подписка».
 */
(function () {
  "use strict";
  var TXT = {
    ru: {
      trialTitle: "Пробный доступ: осталось {n} {d}",
      trialLast: "Пробный доступ заканчивается сегодня",
      trialText: "Чтобы не потерять доступ к резидентам, мероприятиям и библиотеке, оформите подписку.",
      pay: "Оформить",
      giftTitle: "Подарите другу доступ в Friends",
      hide: "Скрыть",
      giftText: "Друг получит пробный доступ по вашей ссылке. Когда он оплатит, вам добавятся бонусные месяцы.",
      share: "Поделиться ссылкой",
      copied: "Ссылка скопирована",
      stats: "Приглашено: {inv} · оплатили: {paid}",
      shareText: "Привет! Зову тебя в Friends, бизнес-сообщество предпринимателей. По моей ссылке будет пробный доступ:",
      days: ["день", "дня", "дней"]
    },
    kk: {
      trialTitle: "Сынақ қолжетімділік: {n} {d} қалды",
      trialLast: "Сынақ қолжетімділік бүгін аяқталады",
      trialText: "Резиденттерге, іс-шараларға және кітапханаға қолжетімділікті жоғалтпау үшін жазылымды рәсімдеңіз.",
      pay: "Рәсімдеу",
      giftTitle: "Досыңызға Friends қолжетімділігін сыйлаңыз",
      hide: "Жасыру",
      giftText: "Досыңыз сіздің сілтемеңіз бойынша сынақ қолжетімділік алады. Ол төлегенде сізге бонус айлар қосылады.",
      share: "Сілтемемен бөлісу",
      copied: "Сілтеме көшірілді",
      stats: "Шақырылды: {inv} · төледі: {paid}",
      shareText: "Сәлем! Сені кәсіпкерлердің Friends бизнес-қауымдастығына шақырамын. Менің сілтемем бойынша сынақ қолжетімділік бар:",
      days: ["күн", "күн", "күн"]
    },
    en: {
      trialTitle: "Trial access: {n} {d} left",
      trialLast: "Trial access ends today",
      trialText: "Subscribe to keep access to members, events and the library.",
      pay: "Subscribe",
      giftTitle: "Give a friend access to Friends",
      hide: "Hide",
      giftText: "Your friend gets trial access through your link. When they pay, you get bonus months.",
      share: "Share link",
      copied: "Link copied",
      stats: "Invited: {inv} · paid: {paid}",
      shareText: "Hi! I invite you to Friends, a business community for entrepreneurs. My link gives you trial access:",
      days: ["day", "days", "days"]
    }
  };

  function lang() {
    var l = (document.documentElement.lang || "ru").slice(0, 2);
    return TXT[l] ? l : "ru";
  }
  function tr(k, vars) {
    var s = TXT[lang()][k] || TXT.ru[k] || k;
    Object.keys(vars || {}).forEach(function (v) { s = s.split("{" + v + "}").join(String(vars[v])); });
    return s;
  }
  function plural(n) {
    var f = TXT[lang()].days;
    if (lang() !== "ru") return n === 1 ? f[0] : f[1];
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return f[0];
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return f[1];
    return f[2];
  }
  function escH(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  // Глобальная api() из client.js (сессия, базовый адрес, ошибки). Без неё модуль молчит.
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
  function call(path) {
    if (typeof api !== "function") return ownApi(path);
    return api(path);
  }
  function soft(p) { return p.then(function (x) { return x; }, function () { return null; }); }

  // Дата окончания пробного и признак оплаты: поля в разных ответах называются по-разному, берём что есть.
  function readAccess(ent) {
    if (!ent) return null;
    var e = ent.entitlements || ent;
    var paid = !!(e.paid || e.is_paid || e.active_paid || (e.plan && e.plan !== "trial" && e.status === "active"));
    var until = e.trial_until || (e.trial && e.trial.until) || (!paid ? e.ends_at || e.access_until : null);
    return { paid: paid, trialUntil: until || null };
  }
  function daysLeft(iso) {
    var end = new Date(iso).getTime();
    if (!isFinite(end)) return null;
    return Math.max(0, Math.ceil((end - Date.now()) / 86400000));
  }

  var busy = false, lastKey = "";
  function onOverview() {
    var title = document.querySelector("#page-title");
    var navActive = document.querySelector('.nav-item.active[data-view="overview"]');
    var c = document.querySelector("#view-content");
    if (!c || c.querySelector(".login-panel, .expired") || (window.FRIENDS_CONFIG || {}).freeTrial !== true) return false; // 25.12: no free entry, so no «give a friend a trial» card
    return !!navActive || (title && /обзор|шолу|overview|friends/i.test(title.textContent || ""));
  }

  function render() {
    var c = document.querySelector("#view-content");
    if (busy || !onOverview() || c.querySelector(".gp-card")) return;
    busy = true;
    Promise.all([
      soft(call("/v1/me/entitlements")),
      soft(call("/v1/me/invoices?limit=5")),
      soft(call("/v1/me/invite")),
      soft(call("/v1/me/referrals"))
    ]).then(function (r) {
      busy = false;
      if (!onOverview() || c.querySelector(".gp-card")) return;
      var acc = readAccess(r[0]);
      var unpaid = r[1] && (r[1].items || []).find(function (i) { return i.status !== "paid" && i.payment_url; });
      var html = "";
      if (acc && !acc.paid && acc.trialUntil) {
        var n = daysLeft(acc.trialUntil);
        if (n !== null) {
          var hot = n <= 3;
          html += '<div class="card-cta partner-cta gp-card gp-trial' + (hot ? " gp-hot" : "") + '" role="status">' +
            "<div><strong>" + escH(n === 0 ? tr("trialLast") : tr("trialTitle", { n: n, d: plural(n) })) + "</strong>" +
            "<p>" + escH(tr("trialText")) + "</p></div>" +
            '<button type="button" class="primary-button gp-pay" data-pay="' + escH(unpaid ? unpaid.payment_url : "") + '">' + escH(tr("pay")) + "</button></div>";
        }
      }
      var link = r[2] && (r[2].link || (r[2].invite && r[2].invite.link));
      if (acc && acc.paid && link && !giftHidden()) {
        var ref = r[3] || {};
        var invited = ref.invited != null ? ref.invited : (ref.items ? ref.items.length : null);
        var paidN = ref.paid != null ? ref.paid : (ref.items ? ref.items.filter(function (x) { return x.paid || x.status === "paid"; }).length : null);
        html += '<div class="card-cta partner-cta gp-card gp-gift"><button type="button" class="gp-close" aria-label="' + escH(tr("hide")) + '" title="' + escH(tr("hide")) + '">&times;</button>' +
          "<div><strong>" + escH(tr("giftTitle")) + "</strong><p>" + escH(tr("giftText")) + "</p>" +
          (invited != null ? '<small class="muted gp-stats">' + escH(tr("stats", { inv: invited, paid: paidN || 0 })) + "</small>" : "") +
          '</div><button type="button" class="primary-button gp-share" data-link="' + escH(link) + '">' + escH(tr("share")) + "</button></div>";
      }
      if (!html) return;
      var box = document.createElement("div");
      box.className = "gp-wrap";
      box.innerHTML = html;
      c.prepend(box);
    }, function () { busy = false; });
  }

  var GIFT_KEY = "friends.gpGiftHiddenUntil";
  function giftHidden() { try { return Number(localStorage.getItem(GIFT_KEY) || 0) > Date.now(); } catch (e) { return false; } }

  document.addEventListener("click", function (ev) {
    var cl = ev.target.closest && ev.target.closest(".gp-close");
    if (cl) {
      try { localStorage.setItem(GIFT_KEY, String(Date.now() + 30 * 86400000)); } catch (e) {}
      var card = cl.closest(".gp-card"), wrap = card && card.parentNode;
      if (card) card.remove();
      if (wrap && wrap.classList && wrap.classList.contains("gp-wrap") && !wrap.children.length) wrap.remove();
      return;
    }
    var pay = ev.target.closest && ev.target.closest(".gp-pay");
    if (pay) {
      var u = pay.getAttribute("data-pay");
      if (u && /^https:\/\//.test(u)) { window.open(u, "_blank", "noopener"); return; }
      var m = document.querySelector('[data-view="membership"]');
      if (m) m.click();
      return;
    }
    var sh = ev.target.closest && ev.target.closest(".gp-share");
    if (sh) {
      var link = sh.getAttribute("data-link");
      var text = tr("shareText");
      if (navigator.share) {
        navigator.share({ title: "Friends", text: text, url: link }).catch(function () {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text + " " + link).then(function () {
          sh.textContent = tr("copied");
          setTimeout(function () { sh.textContent = tr("share"); }, 2000);
        }, function () {});
      }
    }
  });

  function boot() {
    var c = document.querySelector("#view-content");
    if (!c) return;
    var st = document.createElement("style");
    st.textContent = ".gp-wrap{display:grid;gap:12px;margin-bottom:16px}.gp-card{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}" +
      ".gp-card p{margin:4px 0 0}.gp-gift{position:relative;padding-right:44px}.gp-close{position:absolute;top:8px;right:8px;width:32px;height:32px;border:0;border-radius:50%;background:rgba(255,255,255,.14);color:inherit;font-size:22px;line-height:32px;cursor:pointer;padding:0}.gp-close:hover{background:rgba(255,255,255,.24)}.gp-card .primary-button{flex:0 0 auto}.gp-hot{outline:2px solid var(--accent,#3b82f6);outline-offset:-2px}" +
      "@media (max-width:480px){.gp-card .primary-button{width:100%}}";
    document.head.appendChild(st);
    new MutationObserver(function () {
      var key = (document.querySelector("#page-title") || {}).textContent + "|" + c.childElementCount;
      if (key === lastKey && c.querySelector(".gp-card")) return;
      lastKey = key;
      render();
    }).observe(c, { childList: true });
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
