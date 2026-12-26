(() => {
  "use strict";
  const I18N = window.FriendsI18n;
  const t = I18N.t;
  const cfg = window.FRIENDS_CONFIG || {};
  const apiBase = (cfg.apiBaseUrl || "").replace(/\/$/, "");
  const supabaseUrl = cfg.supabaseUrl || "";
  const supabaseKey = cfg.supabasePublishableKey || "";
  const privacyPolicyUrl = cfg.privacyPolicyUrl || "";
  const offerUrl = cfg.offerUrl || "";
  const crmUrl = cfg.crmUrl || "";
  // Owner, 25.12: no free entry, payment first. freeTrial: true in config.js brings back the free month, decPromo: true the December offer.
  const FREE_TRIAL = cfg.freeTrial === true, DEC_PROMO = cfg.decPromo === true;
  // One price for the personal session (90 minutes, 100 000 ₸). restoConsult: true brings back the one-hour restaurant consultation for 49 900 ₸.
  const RESTO_CONSULT = cfg.restoConsult === true;
  // Two apps share this client: the resident app (index.html) and the admin
  // app (admin.html, <body data-app="admin">). Admin screens are never shown
  // in the resident app; the API enforces roles either way.
  // "pilot" (owner-only artifact build) shows both menus without a role check.
  const APP = ["admin", "pilot"].includes(document.body.dataset.app) ? document.body.dataset.app : "resident";
  const ADMIN_VIEWS = ["admin-channels", "events-admin", "admin", "admin-experts", "admin-learn", "admin-announcements", "admin-discounts", "admin-stats", "admin-feedback", "admin-referrals", "admin-staff", "admin-loans", "admin-pulse", "admin-polls", "admin-learning-orders", "admin-chats", "admin-trust", "admin-deals", "admin-partners", "admin-proposals", "admin-signups", "admin-bans", "admin-activity", "admin-subscriptions"];
  const RESIDENT_ONLY = ["books", "reads", "blogger", "overview", "membership", "companies", "notifications", "profile", "my-card", "experts", "learn", "course", "lesson", "team", "announcements", "discounts", "card", "partner", "feedback", "business", "certificate", "checkin", "polls", "services", "me", "messages", "support", "together", "journal", "thanks", "chat", "tests", "test", "settings", "member", "trust", "deals", "deal", "host", "recordings", "templates", "professions", "partner-apply"];
  // Own phone sign-in (SMS code against our API) replaces Supabase when authMode is "phone".
  const ownAuth = cfg.authMode === "phone" && !!apiBase;
  let supabaseClient = null;
  function authClient() {
    if (!supabaseUrl || !supabaseKey) return Promise.reject(new Error(t("auth.notConfigured")));
    if (!supabaseClient) {
      supabaseClient = import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm")
        .then(({ createClient }) => createClient(supabaseUrl, supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }));
    }
    return supabaseClient;
  }
  const KEY = "friends.access_token", REFRESH = "friends.refresh_token", IDTOKEN = "friends.id_token";
  const content = document.querySelector("#view-content");
  // A picture that fails to load (expired link, missing file) falls back to the person's initial instead of a broken-image icon.
  document.addEventListener("error", e => { const im = e.target; if (im && im.tagName === "IMG" && im.dataset && im.dataset.fb !== undefined) { const sp = document.createElement("span"); sp.className = im.className; sp.setAttribute("aria-hidden", "true"); sp.textContent = im.dataset.fb; im.replaceWith(sp); } }, true);
  // YouTube videos play inside the app (YouTube embed, no cost for us); the link out stays as a fallback.
  document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("a[data-yt]"); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); const id = a.dataset.yt; const box = document.createElement("div"); box.className = "story-view video-view"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    box.innerHTML = '<div class="yt-frame"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0" title="YouTube" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div><a class="yt-out" href="https://www.youtube.com/watch?v=' + id + '" target="_blank" rel="noopener noreferrer">' + esc(t("video.openYoutube")) + '</a><button type="button" class="icon-button photo-close" aria-label="' + esc(t("stories.close")) + '">\u00d7</button>';
    const close = () => { box.remove(); document.removeEventListener("keydown", onKey); }; const onKey = ev => { if (ev.key === "Escape") close(); };
    document.addEventListener("keydown", onKey); box.querySelector("button").addEventListener("click", close); document.body.appendChild(box); box.querySelector("button").focus(); });
  // Photo gallery: tap a picture to see it large; tap anywhere to close.
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-gal-src]"); if (!b) return; const box = document.createElement("div"); box.className = "story-view photo-view"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    box.innerHTML = '<img class="story-img" alt="" src="' + b.dataset.galSrc.replace(/"/g, "&quot;") + '"><button type="button" class="icon-button photo-close" aria-label="' + esc(t("stories.close")) + '">\u00d7</button>';
    const close = () => { box.remove(); document.removeEventListener("keydown", onKey); }; const onKey = ev => { if (ev.key === "Escape") close(); };
    document.addEventListener("keydown", onKey); box.addEventListener("click", close); document.body.appendChild(box); box.querySelector("button").focus(); });
  // Resident page tabs (Photos, Videos, Businesses, About) and the round shortcuts under the header.
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-cv-tab]"); if (!b) return; const cv = b.closest(".cv"); if (!cv) return; const k = b.dataset.cvTab;
    cv.querySelectorAll(".cv-pane").forEach(x => { x.hidden = x.dataset.pane !== k; }); cv.querySelectorAll(".cv-tab").forEach(x => { const on = x.dataset.cvTab === k; x.classList.toggle("active", on); x.setAttribute("aria-selected", String(on)); });
    if (b.classList.contains("cv-hl-item")) cv.querySelector(".cv-tabs")?.scrollIntoView({ block: "start", behavior: "smooth" }); });
  const title = document.querySelector("#page-title");
  const subtitle = document.querySelector("#page-subtitle");
  const VIEW_KEYS = {
    overview: "overview", support: "messages", together: "together", journal: "journal", thanks: "thanks", events: "events", "events-admin": "eventsAdmin", members: "members", companies: "companies",
    membership: "membership", notifications: "notifications", profile: "profile", admin: "admin",
    experts: "experts", "admin-experts": "adminExperts", learn: "learn", reads: "reads", course: "learn", lesson: "learn", team: "team", "admin-learn": "adminLearn",
    announcements: "announcements", "admin-announcements": "adminAnnouncements",
    discounts: "discounts", card: "card", "my-card": "myCard", partner: "partner", "admin-discounts": "adminDiscounts", feedback: "feedback", "admin-stats": "adminStats", "admin-channels": "adminStats", "admin-feedback": "adminFeedback", "admin-referrals": "adminReferrals", "admin-staff": "adminStaff", business: "business", "admin-loans": "adminLoans", certificate: "certificate", checkin: "checkin", polls: "polls", "admin-pulse": "adminPulse", "admin-polls": "adminPolls", "admin-learning-orders": "adminLearningOrders", services: "services", messages: "messages", chat: "chat", "admin-chats": "adminChats", tests: "tests", test: "test", settings: "settings", member: "member", trust: "trust", "admin-trust": "adminTrust", deals: "deals", deal: "deal", "admin-deals": "adminDeals", "admin-partners": "adminPartners", blogger: "blogger", "admin-signups": "adminSignups", "admin-bans": "adminBans", "admin-activity": "adminActivity", "admin-subscriptions": "adminSubscriptions", "admin-proposals": "adminProposals", host: "host", recordings: "recordings", books: "books", templates: "templates", professions: "professions", "partner-apply": "partnerApply", me: "me"
  };
  let user = null, profile = null, roles = null, active = APP === "admin" ? "admin-stats" : "overview";
  const token = () => sessionStorage.getItem(KEY);
  // Own auth: the refresh token lives on the device (localStorage), so the phone stays signed in after one SMS code.
  const getRefresh = () => { try { return (ownAuth ? localStorage : sessionStorage).getItem(REFRESH); } catch { return null; } };
  const setRefresh = v => { try { (ownAuth ? localStorage : sessionStorage).setItem(REFRESH, v); } catch { /* private mode */ } };
  async function ownPost(path, payload) {
    let r;
    try { r = await fetch(apiBase + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) }); }
    catch { const e = Error(t("error.network")); e.status = 0; throw e; }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = Error(d && d.error === "sms_retry_later" ? t("error.sms_retry_later", { s: d.retry_after || RESEND_S }) : I18N.apiError(d && d.error, r.status)); e.status = r.status; e.code = d && d.error; e.retryAfter = d && d.retry_after; throw e; }
    return d;
  }
  async function ownChannels() {
    try { const r = await fetch(apiBase + "/v1/auth/channels"); const d = await r.json(); return { sms: true, whatsapp: d && d.whatsapp === true, waLink: d && d.wa_link === true }; }
    catch { return { sms: true, whatsapp: false, waLink: false }; }
  }
  function storeSession(d) { sessionStorage.setItem(KEY, d.access_token); if (d.refresh_token) setRefresh(d.refresh_token); }
  // Theme: dark by default (owner request), light on demand; remembered per device.
  const THEME_KEY = "friends.theme";
  const currentTheme = () => document.documentElement.dataset.theme === "light" ? "light" : "dark";
  const ACCENTS = ["blue", "teal", "violet", "green"];
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* this page only */ } } };
  // Visit statistics on our own server, also before sign-in (owner, 06.12): a random device id in localStorage (no name,
  // no phone), a session id, and short codes of screens and key buttons. A device where a team member has signed in
  // is marked «staff device» and sends nothing, so the owner's own visits never get into the report.
  const DEV_KEY = "friends.dev", STAFF_DEV_KEY = "friends.staffDevice";
  const trackCode = (v, max = 40) => String(v || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, max).replace(/-$/, "");
  const rid = () => { try { if (crypto.randomUUID) return crypto.randomUUID().toLowerCase(); } catch { /* old browser */ } return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12); };
  let devId = store.get(DEV_KEY), devNew = false;
  if (!/^[a-z0-9-]{8,40}$/.test(devId || "")) { devId = rid(); devNew = true; store.set(DEV_KEY, devId); }
  let sessId = ""; try { sessId = sessionStorage.getItem("friends.sess") || ""; if (!sessId) { sessId = rid().slice(0, 13); sessionStorage.setItem("friends.sess", sessId); } } catch { sessId = rid().slice(0, 13); }
  const isStaffDevice = () => store.get(STAFF_DEV_KEY) === "1";
  let trackQueue = [], trackTimer = null, trackMeta = null, leadEngaged = false;
  function trackFlush() {
    clearTimeout(trackTimer);
    if (!trackQueue.length) return;
    const body = Object.assign({ device: devId, session: sessId, events: trackQueue.splice(0, 10) }, trackMeta || {});
    trackMeta = null;
    try { fetch(apiBase + "/v1/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: true }).catch(() => undefined); } catch { /* never blocks the app */ }
    if (trackQueue.length) trackTimer = setTimeout(trackFlush, 300);
  }
  /** kind: first | view | click | signup; name: a short code. Never sent from the admin app or from a team device. */
  function atrack(kind, name) {
    if (APP === "admin" || isStaffDevice() || document.body.classList.contains("candidate-mode")) return;
    const n = trackCode(name);
    if (!n) return;
    if (kind === "click") leadEngaged = true;
    trackQueue.push({ kind, name: n });
    clearTimeout(trackTimer);
    trackTimer = setTimeout(trackFlush, trackQueue.length >= 10 ? 0 : 1500);
  }
  addEventListener("pagehide", trackFlush);
  document.addEventListener("visibilitychange", () => { if (document.hidden) trackFlush(); });
  /** First visit of this browser: where it came from (link codes s / ref / b / utm_source, and the referring site). */
  function trackFirstVisit() {
    if (!devNew) return;
    const q = new URLSearchParams(location.search);
    const source = trackCode(q.get("utm_source") || q.get("s") || q.get("ref") || q.get("b"));
    let referrer = "";
    try { const h = document.referrer ? new URL(document.referrer).hostname : ""; if (h && h !== location.hostname) referrer = trackCode(h.replace(/^www\./, "").replace(/\./g, "-"), 80); } catch { /* no referrer */ }
    // Which post or ad: utm_campaign, utm_content or p in the link (for example ?s=threads&p=t1208a).
    const campaign = trackCode(q.get("utm_campaign") || q.get("utm_content") || q.get("p"));
    trackMeta = {};
    if (source) trackMeta.source = source;
    if (campaign) trackMeta.campaign = campaign;
    // Browser kind only (no full user agent): in-app browsers of Instagram, Threads, WhatsApp, Telegram, or a plain browser.
    try {
      const ua = navigator.userAgent || "", os = /iPhone|iPad|iPod/.test(ua) ? "ios" : /Android/.test(ua) ? "android" : "desktop";
      const app = /Barcelona/i.test(ua) ? "threads" : /Instagram/.test(ua) ? "ig" : /FBAN|FBAV|FB_IAB/.test(ua) ? "fb" : /WhatsApp/i.test(ua) ? "wa" : /Telegram/i.test(ua) ? "tg" : /bot|crawl|spider|preview|headless/i.test(ua) ? "bot" : /CriOS|Chrome/.test(ua) ? "chrome" : /Safari/.test(ua) ? "safari" : "other";
      trackMeta.agent = app + "-" + os;
    } catch { /* statistics only */ }
    if (referrer) trackMeta.referrer = referrer;
    atrack("first", "visit");
  }
  /** After sign-in: links this device to the account (the path before registration); a team account marks the device. */
  async function linkDevice() {
    try {
      const r = await api("/v1/me/device", { method: "POST", body: JSON.stringify({ device: devId }) });
      if (r && r.staff) { store.set(STAFF_DEV_KEY, "1"); trackQueue = []; }
    } catch { /* statistics only */ }
  }
  // Palettes: id -> [base mode, theme-color]. Navy is the default.
  const PALETTES = {"mintfresh": ["light", "#DAF1DE"], "sunset": ["dark", "#161E2F"], "espresso": ["dark", "#2B1D17"], "olive": ["light", "#f3ead6"], "cherry": ["light", "#f5ece2"], "navy": ["dark", "#0b1220"], "light": ["light", "#ffffff"]};
  function applyTheme(mode) {
    const id = PALETTES[mode] ? mode : "olive";
    const m = PALETTES[id][0];
    const root = document.documentElement;
    root.dataset.theme = m;
    root.dataset.palette = id;
    const font = { mintfresh: "Manrope:wght@600;800", sunset: "Oswald:wght@500;700", espresso: "Cormorant+Garamond:wght@600;700" }[id];
    if (font && !document.getElementById("pal-font-" + id)) {
      const l = document.createElement("link"); l.id = "pal-font-" + id; l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=" + font + "&display=swap"; document.head.appendChild(l);
    }
    const accent = store.get("friends.accent");
    delete root.dataset.accent; void accent;
    const bg = getComputedStyle(root).getPropertyValue("--fb-bg").trim() || PALETTES[id][1];
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
  }
  const themeChoice = () => document.documentElement.dataset.palette || "olive";
  try { applyTheme(localStorage.getItem(THEME_KEY)); } catch { applyTheme("olive"); }
  const PAL_SW = {"mintfresh": "conic-gradient(#051F20 0 33%,#235347 0 66%,#DAF1DE 0)", "sunset": "conic-gradient(#161E2F 0 33%,#FFA586 0 66%,#B51A2B 0)", "espresso": "conic-gradient(#2B1D17 0 33%,#C48A5A 0 66%,#E7D6C1 0)", "olive": "conic-gradient(#6b6b3a 0 33%,#e3d3b0 0 66%,#b4532a 0)", "olivecream": "conic-gradient(#707a3c 0 33%,#f4ecdc 0 66%,#4a3020 0)", "olivesage": "conic-gradient(#5c6532 0 33%,#b7c4a1 0 66%,#faf6ee 0)", "mocha": "conic-gradient(#a47864 0 33%,#e8c4bb 0 66%,#f8f3ea 0)", "cloud": "conic-gradient(#f0eee9 0 33%,#3a3a3a 0 66%,#7a7d4a 0)", "sage": "conic-gradient(#a3b18a 0 33%,#f3ead8 0 66%,#c4673f 0)", "camel": "conic-gradient(#1f2a44 0 33%,#c19a6b 0 66%,#ffffff 0)", "butter": "conic-gradient(#f6e7a1 0 33%,#9caf88 0 66%,#ffffff 0)", "cherry": "conic-gradient(#9b1b30 0 33%,#e6d5c3 0 66%,#111111 0)", "lavender": "conic-gradient(#b8a6e0 0 33%,#d9c8f0 0 66%,#fbf7f0 0)", "emerald": "conic-gradient(#0f4d3c 0 33%,#d4af37 0 66%,#0d0d0d 0)", "skysand": "conic-gradient(#a7c7e7 0 33%,#e6d6bd 0 66%,#36393d 0)", "burgundy": "conic-gradient(#6d1a2a 0 33%,#e7a1a8 0 66%,#e9dccb 0)", "mint": "conic-gradient(#b8e2cf 0 33%,#f7b89a 0 66%,#ffffff 0)", "mustard": "conic-gradient(#d4a72c 0 33%,#1f7a7a 0 66%,#f5ecd7 0)", "choco": "conic-gradient(#4a2c1d 0 33%,#c08552 0 66%,#e6d2b5 0)", "rose": "conic-gradient(#c9a0a0 0 33%,#9a9a9a 0 66%,#ffffff 0)", "forest": "conic-gradient(#2d4a32 0 33%,#7d8a4f 0 66%,#ece4d4 0)", "cobalt": "conic-gradient(#1f4fbf 0 33%,#f2792b 0 66%,#ffffff 0)", "redblack": "conic-gradient(#111111 0 33%,#ffffff 0 66%,#d62828 0)", "navy": "conic-gradient(#0b1220 0 33%,#131c2e 0 66%,#4599ff 0)", "light": "conic-gradient(#f0f2f5 0 33%,#ffffff 0 66%,#1468d8 0)", "dark": "conic-gradient(#18191a 0 33%,#242526 0 66%,#4599ff 0)"};
  const themeButton = () => '<button type="button" class="theme-toggle palette-btn" data-theme-toggle aria-haspopup="true" aria-label="' + esc(t("theme.pick")) + '" title="' + esc(t("theme.pick")) + '"><span class="pal-dot" style="background:' + PAL_SW[themeChoice()] + '"></span></button>';
  const palName = id => t(["light", "navy", "dark"].includes(id) ? "settings.theme." + id : "theme.p." + id);
  function closePalette() { document.querySelector(".palette-pop")?.remove(); }
  document.addEventListener("click", e => {
    const opt = e.target.closest("[data-pal]");
    if (opt) {
      try { localStorage.setItem(THEME_KEY, opt.dataset.pal); } catch { /* this page only */ }
      applyTheme(opt.dataset.pal); closePalette();
      document.querySelectorAll("[data-theme-toggle]").forEach(x => { x.outerHTML = themeButton(); });
      return;
    }
    const b = e.target.closest("[data-theme-toggle]");
    if (!b) { if (!e.target.closest(".palette-pop")) closePalette(); return; }
    if (document.querySelector(".palette-pop")) { closePalette(); return; }
    const pop = document.createElement("div");
    pop.className = "palette-pop"; pop.setAttribute("role", "menu");
    pop.innerHTML = Object.keys(PALETTES).map(id => '<button type="button" role="menuitemradio" aria-checked="' + (themeChoice() === id) + '" class="pal-opt' + (themeChoice() === id ? " active" : "") + '" data-pal="' + id + '"><span class="pal-dot" style="background:' + PAL_SW[id] + '"></span>' + esc(palName(id)) + "</button>").join("");
    const r = b.getBoundingClientRect();
    pop.style.top = (r.bottom + 6 + window.scrollY) + "px";
    pop.style.right = Math.max(8, window.innerWidth - r.right) + "px";
    document.body.appendChild(pop);
  });
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Monochrome line icons (inherit the text colour) instead of colour emoji.
  const ICON_PATHS = { "lead-x": "M6 6l12 12M18 6L6 18", heart: "M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z", flag: "M5 21V4m0 0h11l-2 4 2 4H5",
    home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
    business: "M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3",
    qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2",
    learn: "M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6",
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6",
    users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c2.5.6 4 2.5 4 5.5",
    chat: "M4 5h16v11H9l-5 4z",
    bell: "M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
    calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
    star: "M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z",
    megaphone: "M3 10v4h4l8 4V6l-8 4zM18 9a4 4 0 0 1 0 6",
    pin: "M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    gift: "M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C10 5 6 5 6 7.5S9 9 12 9s6-.5 6-1.5S14 5 12 9",
    lock: "M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3",
    speaker: "M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12",
    attach: "M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.9-8.9a3.7 3.7 0 0 1 5.2 5.2l-8.9 8.9a1.8 1.8 0 0 1-2.6-2.6l8.2-8.2",
    smile: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 14a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01",
    file: "M7 3h7l5 5v13H7zM14 3v5h5",
    send: "M4 12l16-8-6 16-3-7z",
    stop: "M7 7h10v10H7z",
    deal: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
    building: "M5 21V4h10v17M15 9h4v12M3 21h18M8 8h1M11 8h1M8 12h1M11 12h1M8 16h1M11 16h1",
    bank: "M3 10l9-6 9 6zM5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18",
    receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
    help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01",
    test: "M8 3h8v3H8zM6 4.5H5V21h14V4.5h-1M9 14l2 2 4-4",
    pen: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
    tag: "M3 12V4h8l10 10-8 8zM7.5 8.5h.01",
    gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1",
    card: "M3 6h18v12H3zM7 10h5M7 14h8",
    grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    trend: "M3 17l6-6 4 4 8-8M15 7h6v6",
    spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z",
    coffee: "M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 11h2a2 2 0 0 1 0 4h-2M8 3v3M12 3v3",
    sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5",
    moon: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
    phone: "M7 2h10v20H7zM11 18h2",
    cake: "M4 21h16M5 21v-7h14v7M5 16c2 1.5 4.5 1.5 7 0s5-1.5 7 0M12 14v-4M12 7.5v-.01",
    wave: "M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 21c0-4 3-6 7-6M18 14v6M15 17h6",
    scale: "M12 3v18M5 21h14M5 7h14M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z",
    store: "M4 9l1.5-5h13L20 9M4 9h16v2a3 3 0 0 1-5.3 2 3 3 0 0 1-5.4 0A3 3 0 0 1 4 11zM5 13v8h14v-8",
    book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M19 19v2H6",
    percent: "M19 5 5 19M7 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    briefcase: "M4 7h16v12H4zM9 7V5h6v2M4 12h16",
    shield: "M12 3l8 3v6c0 4.5-3.5 8-8 9-4.5-1-8-4.5-8-9V6z M9 12l2 2 4-4",
    play: "M8 5v14l11-7z",
    pause: "M7 5h4v14H7z M13 5h4v14h-4z",
    mail: "M3 6h18v12H3zM3 7l9 6 9-6",
    logout: "M9 4H5v16h4M15 8l4 4-4 4M19 12H9",
    chevron: "M9 6l6 6-6 6",
    back: "M15 5l-7 7 7 7",
    face1: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 10h.01M15 10h.01M8 16.5c2.5-2.5 5.5-2.5 8 0",
    face2: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 10h.01M15 10h.01M9 16c2-1.3 4-1.3 6 0",
    face3: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 10h.01M15 10h.01M9 15.5h6",
    face4: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 10h.01M15 10h.01M9 14.5c2 1.5 4 1.5 6 0",
    face5: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 10h.01M15 10h.01M8 14c2.5 3 5.5 3 8 0"
  };
  const ic = (name, cls) => '<svg class="ic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + (ICON_PATHS[name] || ICON_PATHS.grid) + '"/></svg>';
  const paintIcons = (root = document) => root.querySelectorAll("[data-ic]").forEach(el => { if (!el.firstElementChild) el.innerHTML = ic(el.dataset.ic); });
  paintIcons();
  const safeUrl = v => { try { const u = new URL(String(v || ""), location.origin); return ["http:", "https:"].includes(u.protocol) ? u.href : ""; } catch { return ""; } };
  const date = v => I18N.formatDate(v);
  // Date without the time (subscriptions, badges).
  const day = v => { const x = date(v); return x.replace(/,?\s*(\u0432\s*)?\d{1,2}:\d{2}(\s*[AP]M)?$/i, "").replace(/\s+at$/, "").trim(); };
  const money = v => I18N.formatMoney(v);
  const clearTokens = () => { [KEY, REFRESH, IDTOKEN].forEach(k => sessionStorage.removeItem(k)); try { localStorage.removeItem(REFRESH); } catch { /* none */ } };

  function status(message, error = false) {
    let el = document.querySelector("#app-status");
    if (!el) {
      el = document.createElement("div");
      el.id = "app-status";
      el.className = "app-status";
      el.setAttribute("role", "status");
      document.querySelector(".main").prepend(el);
    }
    // Fixed toast above the tab bar: visible wherever the page is scrolled. Green = saved, red = error.
    el.textContent = message ? (error ? "\u2715 " : "\u2713 ") + message : "";
    el.hidden = !message;
    el.classList.toggle("error", error);
    el.onclick = () => { el.hidden = true; };
    clearTimeout(status.timer);
    if (message) status.timer = setTimeout(() => { el.hidden = true; }, error ? 9000 : 4000);
  }

  // ---------- Own sign-in dialogs: phone with a mask, code that fills itself from the SMS ----------
  function authDialog(html) {
    const wrap = document.createElement("div");
    wrap.className = "auth-overlay";
    wrap.innerHTML = '<div class="auth-card" role="dialog" aria-modal="true">' + html + "</div>";
    document.body.appendChild(wrap);
    return { root: wrap, q: sel => wrap.querySelector(sel), close: () => wrap.remove() };
  }
  const PAY_URL = "https://pay.kaspi.kz/pay/ua1nzukp"; // the Kaspi payment link: the button goes straight to payment
  let entCache = null;
  /** What this account may do: free-tier switch, paid or not, expired (no membership at all). Cached for a minute. */
  async function entitlements() {
    if (entCache && entCache.tk === token() && Date.now() - entCache.at < 60000) return entCache.v;
    let v = { free_tier_limits: false, paid: true, expired: false };
    try { v = await api("/v1/me/entitlements"); } catch { /* keep the permissive default */ }
    entCache = { tk: token(), at: Date.now(), v };
    return v;
  }
  // December 2026 promo: women 50% (100 000 ₸ instead of 200 000 ₸), until 31.12.2026 23:59 Almaty; hides itself after.
  const PROMO_END = Date.parse("2027-01-01T00:00:00+05:00");
  const promoBanner = () => !DEC_PROMO || Date.now() >= PROMO_END ? "" : '<div class="promo-dec"><b>' + esc(t("promo.dec.title")) + "</b><p>" + esc(t("promo.dec.text")) + '</p><a class="primary-button" href="https://wa.me/77010999592?text=' + encodeURIComponent(t("promo.dec.msg")) + '" target="_blank" rel="noopener noreferrer">' + esc(t("promo.dec.btn")) + "</a></div>";
  /** The Kaspi link carries no amount, so every button to it says which sum to enter. */
  const kaspiSum = price => '<p class="muted price-note">' + esc(t("join.kaspiSum", { sum: money(price) })) + "</p>";
  /** A guest pays without an account, so the only way to match the money with the person is the receipt in WhatsApp. */
  const receiptLine = item => token() ? "" : '<p class="muted price-note">' + esc(t("pay.receipt")) + ' <a target="_blank" rel="noopener noreferrer" href="' + esc("https://wa.me/" + HELP_WA + "?text=" + encodeURIComponent(t("pay.receiptMsg", { item }))) + '">' + esc(t("pay.receiptBtn")) + "</a></p>";
  const payButton = () => '<div class="pay-line"><a class="primary-button pay-btn" data-amount="' + PRICES.resident.price + '" href="' + esc(PAY_URL) + '" target="_blank" rel="noopener noreferrer">' + esc(t("pay.become")) + "</a>" + kaspiSum(PRICES.resident.price) + "</div>";
  document.addEventListener("click", e => {
    const vb = e.target.closest && e.target.closest("[data-viewas]");
    if (vb) { setViewAs(vb.dataset.viewas || null); return; }
    const payA = e.target.closest && e.target.closest("a.learn-pay, a.pay-btn, a[data-pw-go]");
    if (payA && mustVerify()) {
      e.preventDefault(); e.stopImmediatePropagation();
      needVerify("pay").then(ok => { if (ok) payA.click(); });
      return;
    }
    const lp = e.target.closest && e.target.closest("a.learn-pay");
    if (lp) { trackSend({ view: "pay-click-learn", hit: true }); atrack("click", "pay-learn"); payNote(t("price.note", { item: lp.dataset.item || "" }), "friends.payNoteLearn");
      if (lp.dataset.trackBuy && token()) api("/v1/learn/products/" + encodeURIComponent(lp.dataset.trackBuy) + "/orders", { method: "POST", body: JSON.stringify({}) }).catch(() => {});
      return; }
    if (e.target.closest && e.target.closest("a.consult-go")) { trackSend({ view: "consult-click", hit: true }); atrack("click", "consult"); return; }
    const pb = e.target.closest && e.target.closest("a.pay-btn, a[data-pw-go]");
    if (pb) { trackSend({ view: "pay-click", hit: true }); atrack("click", "pay"); payNote(pb && Number(pb.dataset.amount) === PRICES.focus.price ? t("pay.noteFocus") : undefined); }
  });
  // ---------- One price block for everything paid (old price, discount, pay button) ----------
  const LEARN_PAY_URL = "https://pay.kaspi.kz/pay/ua1nzukp";
  // Owner decision 06.12: first money from small checks (9 900–39 900 ₸), prices go up later. Old prices are the regular ones.
  // «Код талантов KZ» (owner, 06.12): full talent decoding 20 000 ₸, now 5 000 ₸ (−75%); the team confirms the payment by hand, as for any decoding.
  const PRICES = { decode: { old: 20000, price: 9900, pct: 50 }, talent: { old: 20000, price: 5000 }, course: { old: 49900, price: 19900 }, all: { old: 250000, price: 100000 }, resident: { price: 100000 }, focus: { price: 400000 } }; // owner, 25.12: 100 000 ₸ a year online, 400 000 ₸ focus group for 2 months; the 200 000 ₸ format with offline meetings is paused
  /** Regular (old) price of a learning product by slug; anything else falls back to oldFor(). */
  const PRODUCT_OLD = { "all-access": PRICES.all.old, restaurateur: PRICES.course.old };
  /** Regular price for a launch discount of pct% (40–70% by the owner's rules), rounded to 1 000 ₸. */
  const oldFor = (price, pct = 60) => Math.round(price / (1 - pct / 100) / 1000) * 1000;
  // ---------- Offer before payment (owner, 06.12): a required checkbox in front of every pay button ----------
  // Behind the server flag «offer_gate» (off until the owner approves the texts): while it is off nothing here touches the page.
  // With it on, every pay link (a.pay-btn: membership, a.learn-pay: learning, a[data-offer-pay]) gets a checkbox with a link
  // to its offer and stays locked until ticked; pressing it records the acceptance on the server (account or device).
  let offerCfg = { enabled: false };
  const PAY_SEL = "a.pay-btn, a.learn-pay, a[data-offer-pay]";
  function offerLock(a, locked) {
    if (locked) { a.setAttribute("aria-disabled", "true"); a.setAttribute("tabindex", "-1"); } else { a.removeAttribute("aria-disabled"); a.removeAttribute("tabindex"); }
  }
  function offerWrap(a) {
    if (a.closest(".offer-gate")) return;
    const kind = a.dataset.offerPay || (a.classList.contains("pay-btn") ? "rezident" : "obuchenie");
    const g = document.createElement("div");
    g.className = "offer-gate";
    g.dataset.offerKind = kind;
    g.dataset.offerProduct = (a.dataset.item || a.textContent || kind).trim().slice(0, 160);
    g.dataset.offerAmount = a.dataset.amount || "";
    g.innerHTML = '<label class="offer-check"><input type="checkbox" data-offer-ok> <span>' + esc(t("offerGate.label")) + ' <button type="button" class="offer-link" data-offer-open="' + kind + '">' + esc(t("offerGate.doc." + kind)) + "</button></span></label>";
    a.replaceWith(g);
    g.appendChild(a);
    offerLock(a, true);
  }
  const offerScan = root => { if (root.matches && root.matches(PAY_SEL)) offerWrap(root); if (root.querySelectorAll) root.querySelectorAll(PAY_SEL).forEach(offerWrap); };
  async function showOffer(kind) {
    let d;
    try { d = await api("/v1/offers/" + kind + "?lang=" + (I18N.getLocale() === "kk" ? "kk" : "ru")); } catch (x) { status(x.message, true); return; }
    const html = String(d.text || "").split(/\n{2,}/).map(b => b.startsWith("## ") ? "<h3>" + esc(b.slice(3)) + "</h3>" : b.startsWith("# ") ? "<h2>" + esc(b.slice(2)) + "</h2>" : "<p>" + esc(b).replace(/\n/g, "<br>") + "</p>").join("");
    const dlg = authDialog('<div class="offer-doc">' + html + '</div><div class="auth-actions"><button type="button" class="primary-button" data-offer-x>' + esc(t("common.close")) + "</button></div>");
    dlg.q("[data-offer-x]").addEventListener("click", dlg.close);
  }
  document.addEventListener("change", e => {
    const box = e.target.closest && e.target.closest("[data-offer-ok]");
    const a = box && box.closest(".offer-gate").querySelector("a");
    if (a) offerLock(a, !box.checked);
  });
  // Capture phase: a locked link never reaches the other click handlers (no payment, no «payment note»).
  document.addEventListener("click", e => {
    if (!offerCfg.enabled || !e.target.closest) return;
    const open = e.target.closest("[data-offer-open]");
    if (open) { e.preventDefault(); e.stopPropagation(); showOffer(open.dataset.offerOpen); return; }
    const a = e.target.closest(".offer-gate a");
    if (!a) return;
    if (a.getAttribute("aria-disabled") === "true") { e.preventDefault(); e.stopPropagation(); status(t("offerGate.required"), true); return; }
    const g = a.closest(".offer-gate"), kind = g.dataset.offerKind;
    const body = { kind, version: (offerCfg.versions || {})[kind], product: g.dataset.offerProduct || kind, locale: I18N.getLocale() };
    const amount = Number(g.dataset.offerAmount);
    if (amount > 0) body.amount_kzt = Math.round(amount);
    const dev = store.get("friends.dev");
    if (dev && /^[a-z0-9-]{8,40}$/.test(dev)) body.device = dev;
    const h = { "content-type": "application/json", "accept-language": I18N.getLocale() };
    if (token()) h.authorization = "Bearer " + token();
    fetch(apiBase + "/v1/offers/accept", { method: "POST", headers: h, body: JSON.stringify(body), keepalive: true }).catch(() => { /* the payment itself never waits for this */ });
  }, true);
  api("/v1/offers").then(d => {
    if (!d || !d.enabled) return;
    offerCfg = d;
    offerScan(document.body);
    new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) offerScan(n); }))).observe(document.body, { childList: true, subtree: true });
  }).catch(() => { /* flag unknown: the page stays as it was */ });
  function priceBox({ title = "", old = 0, price, badge = "", note = "", item = "", url = LEARN_PAY_URL, resident = false, buy = "", cta = "", extra = "", pct = 0, kind = "" }) {
    const off = pct || (old > price ? Math.round((1 - price / old) * 100) : 0);
    return '<div class="price-box">' + (badge ? '<p class="price-flag">' + esc(badge) + "</p>" : "") + (title ? '<p class="price-title">' + esc(title) + "</p>" : "") +
      (off ? '<p class="price-line"><s>' + esc(money(old)) + '</s> <span class="price-off">−' + off + "%</span></p>" : "") +
      '<p class="price-new">' + esc(money(price)) + "</p>" +
      (note ? '<p class="muted price-note">' + esc(note) + "</p>" : "") + extra + (url.includes("pay.kaspi.kz") ? kaspiSum(price) : "") +
      '<a class="primary-button ' + (kind || (resident ? "pay-btn" : "learn-pay")) + '"' + (buy ? ' data-buy="' + esc(buy) + '"' : "") + ' data-item="' + esc(item || title) + '" data-amount="' + esc(price) + '" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(cta || t("price.pay")) + "</a>" + (url.includes("pay.kaspi.kz") ? receiptLine(item || title) : "") + "</div>";
  }
  /** December offer for women inside the residency price (hidden after 31.12.2026 23:59 Almaty, same as the banner). */
  const promoBadge = () => !DEC_PROMO || Date.now() >= PROMO_END ? "" : '<div class="price-promo"><p class="price-promo-flag">' + esc(t("price.womenDec")) + '</p><a class="outline-button" href="https://wa.me/77010999592?text=' + encodeURIComponent(t("promo.dec.msg")) + '" target="_blank" rel="noopener noreferrer">' + esc(t("promo.dec.btn")) + "</a></div>";
  const residentBox = () => priceBox({ title: t("price.resident"), price: PRICES.resident.price, note: t("price.residentIncl"), url: PAY_URL, resident: true, cta: t("join.payYear"), extra: promoBadge() });
  const focusBox = () => priceBox({ title: t("price.focus"), price: PRICES.focus.price, note: t("price.focusIncl"), url: PAY_URL, resident: true, cta: t("join.payFocus") });
  // The yearly learning pass is offered only while it costs less than residency, which already includes the learning.
  const allYearBox = () => PRICES.all.price >= PRICES.resident.price ? "" : priceBox({ title: t("price.allYear"), old: PRICES.all.old, price: PRICES.all.price });
  /** One course or one profession on its own (the team opens it by the payment note). */
  const courseBox = name => priceBox({ title: name || t("price.course"), badge: name ? t("price.course") : "", old: PRICES.course.old, price: PRICES.course.price, item: t("price.course") + (name ? ": " + name : "") + " — " + money(PRICES.course.price) });
  /** Tells the team who is paying: one message in the person's support chat (once a day), so the payment can be matched and access opened. */
  async function payNote(text, key = "friends.payNote") {
    try {
      if (Number(localStorage.getItem(key) || 0) > Date.now()) return;
      const r = await api("/v1/chats/support", { method: "POST", body: "{}" });
      await api("/v1/chats/" + r.room_id + "/messages", { method: "POST", body: JSON.stringify({ body: text || t("pay.note") }) });
      localStorage.setItem(key, String(Date.now() + 86400000));
    } catch { /* the payment itself must never depend on this */ }
  }
  /** Learning tracks this account bought or was gifted (works without a membership). Cached like entitlements. */
  let tracksCache = null;
  async function ownTracks() {
    if (tracksCache && tracksCache.tk === token() && Date.now() - tracksCache.at < 60000) return tracksCache.v;
    let v = [];
    try { v = (await api("/v1/learn/access")).tracks || []; } catch { /* none known */ }
    tracksCache = { tk: token(), at: Date.now(), v };
    return v;
  }
  // After the free month (12.12 audit: 8 people saw this screen, 0 paid, only the 200 000 ₸ residency was offered):
  // the learning offers come first (prices from professions.json, unchanged), residency second; bought learning stays open.
  const EXPIRED_LEARN_VIEWS = ["learn", "books", "reads", "course", "lesson", "professions", "me", "certificate"];
  // Without the free month a new person has no membership yet: the free previews they came for (tests, first lessons, library) stay
  // open, and the community sections show the tariffs. What is paid stays locked by the server.
  const OPEN_VIEWS = EXPIRED_LEARN_VIEWS.concat(["tests", "test", "templates"]);
  async function renderExpired() {
    trackSend({ view: "expired", hit: true });
    if (!FREE_TRIAL) { renderJoin(); return; }
    const lang = ["kk", "en"].includes(I18N.getLocale()) ? I18N.getLocale() : "ru";
    const [mba, resto, owned] = await Promise.all([featProf("entrepreneur"), featProf("restaurateur"), ownTracks()]);
    const box = p => !p || !p.offer ? "" : priceBox({ title: (p.title && (p.title[lang] || p.title.ru)) || "", old: p.offer.old, price: p.offer.price, note: mbaNote(p.offer), url: p.offer.pay_url })
      .replace('class="primary-button learn-pay"', 'class="primary-button learn-pay"' + (p.track ? ' data-track-buy="' + esc(p.track) + '"' : ""));
    content.innerHTML = '<section class="expired"><h2>' + esc(t("pay.expiredTitle")) + "</h2>" +
      (owned.length ? '<button type="button" class="primary-button" data-exp-learn>' + esc(t("pay.expiredMyCourses")) + "</button>" : "") +
      "<h3>" + esc(t("pay.expiredLearnTitle")) + "</h3><p>" + esc(t("pay.expiredLearnText")) + "</p>" + box(mba) + box(resto) +
      "<h3>" + esc(t("pay.expiredOrResident")) + "</h3>" + promoBanner() + "<p>" + esc(t("pay.expiredText")) + "</p>" + residentBox() +
      '<button type="button" class="outline-button" data-support>' + esc(t("support.write")) + '</button><button type="button" class="text-button" id="exp-logout">' + esc(t("auth.logout")) + "</button></section>";
    bindSupport();
    document.querySelector("[data-exp-learn]")?.addEventListener("click", () => render("learn"));
    document.querySelector("#exp-logout")?.addEventListener("click", logout);
  }
  /** Three plain steps after the payment, the same on the guest screen and on the join screen. */
  const joinSteps = () => '<ol class="join-steps">' + [1, 2, 3].map(i => "<li><b>" + esc(t("join.s" + i)) + "</b><span>" + esc(t("join.s" + i + "t")) + "</span></li>").join("") + "</ol>";
  /** Signed in, no membership: both tariffs, the steps, and the free materials one tap away. */
  function renderJoin() {
    document.querySelector(".welcome")?.classList.add("is-compact");
    content.innerHTML = '<section class="expired join"><h2>' + esc(t("join.title")) + "</h2><p>" + esc(t("join.text")) + "</p>" + residentBox() + focusBox() + "<h3>" + esc(t("join.stepsTitle")) + "</h3>" + joinSteps() +
      '<h3>' + esc(t("join.freeTitle")) + "</h3><p>" + esc(t("join.freeText")) + '</p><div class="receipt-actions"><button type="button" class="outline-button" data-view="learn">' + esc(t("nav.learn")) + '</button><button type="button" class="outline-button" data-view="tests">' + esc(t("nav.tests")) + '</button></div>' +
      '<div class="receipt-actions"><button type="button" class="text-button" data-support>' + esc(t("support.write")) + '</button><button type="button" class="text-button" id="exp-logout">' + esc(t("auth.logout")) + "</button></div></section>";
    bindSupport();
    document.querySelector("#exp-logout")?.addEventListener("click", logout);
  }
  /** The locked-feature sheet: what is open for free, what the subscription adds, one button to see it. */
  function showPaywall() {
    if (document.querySelector(".paywall")) return;
    trackSend({ view: "paywall", hit: true }); // how often the locked feature is tapped; shown in the admin activity report
    const dlg = authDialog('<div class="paywall"><h3>' + esc(t("paywall.title")) + "</h3>" + promoBanner() + "<p>" + esc(t("paywall.text")) + "</p>" + residentBox() + '<div class="auth-actions auth-actions-col"><button type="button" class="text-button" data-pw-x>' + esc(t("paywall.later")) + "</button></div></div>");
    dlg.q("[data-pw-x]").addEventListener("click", dlg.close);
    dlg.q("a.pay-btn").addEventListener("click", () => dlg.close());
  }
  /** Course paywall after the free lessons: the yearly learning pass or Friends membership (learning included). */
  function paidSheet(name = "", track = "") {
    if (document.querySelector(".paywall")) return;
    trackSend({ view: "paywall-learn", hit: true });
    const dlg = authDialog('<div class="paywall"><h3>' + esc(t("learnPay.title")) + "</h3><p>" + esc(t(track === "ai-academy" ? "access.aiYear" : "learnPay.text")) + "</p>" + (track === "ai-academy" ? "" : courseBox(name)) + allYearBox().replace('class="primary-button learn-pay"', 'class="primary-button learn-pay" data-all') + residentBox() +
      '<div class="auth-actions auth-actions-col"><button type="button" class="text-button" data-lp-x>' + esc(t("paywall.later")) + "</button></div></div>");
    dlg.q("[data-lp-x]").addEventListener("click", dlg.close);
    dlg.q("a.pay-btn").addEventListener("click", () => dlg.close());
    // The yearly pass: the order is registered for the team at the same moment the person goes to Kaspi.
    dlg.q(".paywall").querySelectorAll("a.learn-pay").forEach(a => a.addEventListener("click", () => dlg.close()));
    dlg.q("a.learn-pay[data-all]")?.addEventListener("click", () => { api("/v1/learn/products/all-access/orders", { method: "POST", body: JSON.stringify({}) }).catch(() => {}); });
  }
  /** Stepped launch price: "first N participants, then X ₸". */
  const mbaNote = o => !o.first ? "" : o.next ? t("prof.offerFirstNext", { n: o.first, next: money(o.next) }) : t("prof.offerFirst", { n: o.first });
  /** Dosbol's consultation upsell of a profession (owner, 06.12): booked in WhatsApp, the team confirms by hand; with the course as a bundle for those who have not bought it. */
  function consultBlock(p, owned) { if (ROOM) return ""; // the personal review is not sold on the site any more
   
    const c = p.consult;
    if (!c || !RESTO_CONSULT) return "";
    const wa = msg => "https://wa.me/" + c.wa + "?text=" + encodeURIComponent(msg);
    return '<section class="consult-box"><h3>' + esc(t("consult.title")) + "</h3><p>" + esc(t("consult.text")) + "</p>" +
      priceBox({ title: t("consult.single"), old: c.old, price: c.price, url: wa(t("consult.msg")), cta: t("consult.cta"), kind: "consult-go" }) +
      (owned ? "" : priceBox({ title: t("consult.bundle"), old: c.bundle_old, price: c.bundle_price, url: wa(t("consult.msgBundle")), cta: t("consult.cta"), kind: "consult-go" })) +
      '<p class="muted price-note">' + esc(t("consult.note")) + "</p></section>";
  }
  /** Mini-MBA paid modules: the course price, or residency with everything included. */
  function mbaSheet(p) {
    if (document.querySelector(".paywall")) return;
    trackSend({ view: "paywall-mba", hit: true });
    const lang = ["kk", "en"].includes(I18N.getLocale()) ? I18N.getLocale() : "ru", o = p.offer;
    atrack("view", "price-wall");
    const dlg = authDialog('<div class="paywall"><h3>' + esc(t("prof.payTitle")) + "</h3><p>" + esc(t(p.track ? "prof.payTextTrack" : "prof.payText", { n: o.free_modules || 2 })) + "</p>" +
      priceBox({ title: (p.title && (p.title[lang] || p.title.ru)) || "", old: o.old, price: o.price, note: mbaNote(o), url: o.pay_url }).replace('class="primary-button learn-pay"', 'class="primary-button learn-pay"' + (p.track ? ' data-track-buy="' + esc(p.track) + '"' : "")) + residentBox() + consultBlock(p, false) +
      '<div class="auth-actions auth-actions-col"><button type="button" class="text-button" data-lp-x>' + esc(t("paywall.later")) + "</button></div></div>");
    dlg.q("[data-lp-x]").addEventListener("click", dlg.close);
    dlg.q(".paywall").querySelectorAll("a").forEach(a => a.addEventListener("click", () => dlg.close()));
  }
  // ---------- «Всё, что есть в Friends» (owner, 06.12): every section as a tile on the first screen, signed in or not ----------
  // Free sections open at once. Paid or resident-only ones show a lock and open the «Доступ» sheet: what is included,
  // the price «was → now» (prices from PRICES / professions.json, never changed here), the Kaspi button, the yearly learning
  // pass, residency, and «try free first» where a free part exists. No income or result promises in these texts.
  const FEATURES = [
    ["learn", [
      { k: "professions", ic: "briefcase", go: { view: "professions" } },
      { k: "restaurateur", ic: "store", go: { prof: "restaurateur" }, paid: "restaurateur", perks: 4 },
      { k: "minimba", ic: "business", go: { prof: "entrepreneur" }, paid: "entrepreneur", perks: 5 },
      { k: "courses", ic: "learn", go: { view: "learn" } },
      { k: "ai", ic: "spark", go: { view: "learn" }, paid: "ai", perks: 4 },
      { k: "books", ic: "book", go: { view: "reads" } },
      { k: "summary", ic: "file", go: { view: "books" } },
      { k: "audio", ic: "speaker", go: { view: "books" } },
      { k: "templates", ic: "receipt", go: { view: "templates" } }]],
    ["tests", [
      { k: "tests", ic: "test", go: { view: "tests" } },
      { k: "talent", ic: "star", go: { test: "strengths" }, paid: "talent", perks: 4 }]],
    ["community", [
      { k: "events", ic: "calendar", go: { view: "events" } },
      { k: "recordings", ic: "play", go: { view: "recordings" } },
      { k: "video", ic: "phone", go: { call: true }, resident: true, perks: 3 },
      { k: "messages", ic: "chat", go: { view: "messages" }, members: true },
      { k: "market", ic: "percent", go: { view: "discounts" }, members: true },
      { k: "members", ic: "users", go: { view: "members" }, members: true },
      { k: "brunch", ic: "coffee", go: { view: "events" }, resident: true, free: true, perks: 3, paused: true },
      { k: "blogger", ic: "megaphone", go: { view: "partner-apply" } }]]];
  const featByKey = k => FEATURES.flatMap(g => g[1]).find(f => f.k === k);
  let featAccess = null; // signed in: { resident, tracks, learn } from the server; null = guest (everything locked shows the lock)
  async function loadFeatAccess() {
    if (!token()) { featAccess = null; return null; }
    const [acc, resident] = await Promise.all([api("/v1/learn/access").catch(() => ({ access: false, tracks: [] })), canCall().catch(() => false)]);
    featAccess = { resident: resident || acc.resident === true, tracks: acc.tracks || [], learn: !!acc.access };
    return featAccess;
  }
  /** True when this person must see the lock (and the «Доступ» sheet) for the section. */
  function featLocked(f) {
    const a = featAccess;
    if (!f.paid && !f.resident) return false;
    if (!a) return true;
    if (a.resident) return false;
    if (f.resident) return true;
    const tr = a.tracks;
    if (f.paid === "talent") return !(a.learn || tr.length);
    if (tr.includes("all")) return false;
    if (f.paid === "entrepreneur") return !tr.includes("mini-mba");
    if (f.paid === "ai") return !tr.includes("ai-academy");
    return !tr.includes(f.paid);
  }
  function featTiles() {
    const tile = f => {
      const locked = featLocked(f);
      const sub = locked ? t(f.resident ? "feat.resident" : "feat.paid") : (f.paid || f.resident) ? t("feat.open") : t(f.members && !token() ? "feat.resident" : "feat.free");
      return '<button type="button" class="feat-tile' + (locked ? " locked" : "") + '" data-feat="' + f.k + '"><span class="feat-ic" aria-hidden="true">' + ic(f.ic) + "</span>" +
        (locked ? '<span class="feat-lock">' + ic("lock") + '<span class="sr-only">' + esc(t("feat.lockSr")) + "</span></span>" : "") +
        "<b>" + esc(t("feat." + f.k + ".name")) + "</b><small>" + esc(sub) + "</small></button>";
    };
    return '<section class="feat-all" aria-labelledby="feat-title"><h2 id="feat-title">' + esc(t("feat.title")) + '</h2><p class="muted">' + esc(t("feat.text")) + "</p>" +
      FEATURES.map(([g, list]) => "<h3>" + esc(t("feat.g." + g)) + '</h3><div class="feat-grid">' + list.map(tile).join("") + "</div>").join("") + "</section>";
  }
  function openGuestLib() { const d = document.querySelector("#guest-library"); if (d) d.open = true; (d || document.querySelector(".guest-lib"))?.scrollIntoView({ behavior: "smooth" }); }
  /** A guest taps a tile: a preview opens (test, profession route, the library on this screen) or the section's description; no number asked here. */
  function guestFeat(f) {
    const g = f.go;
    atrack("click", "feat-" + f.k);
    if (g.test) { testSlug = g.test; testResult = null; render("test"); return; }
    if (g.prof) { profPreview(g.prof); return; }
    if (f.paid) { accessSheet(f); return; }
    if (["learn", "books", "reads", "professions", "templates", "tests"].includes(g.view) && document.querySelector(".guest-lib")) { openGuestLib(); return; }
    accessSheet(f);
  }
  /** The menu items «Люди» and «Маркет» open their own window for a guest, not the list of all sections. */
  const GUEST_SHEET = { messages: "members", members: "members", discounts: "market", announcements: "market", deals: "market" };
  /** Opens a section for a signed-in person; for a guest it remembers the section and asks for the phone (as before). */
  function featGo(f) {
    const g = f.go;
    if (!token()) {
      if (g.prof) { profOpen = g.prof; pendingView = "professions"; }
      else if (g.test) pendingQuiz = g.test;
      else pendingView = g.call ? "overview" : g.view;
      atrack("click", "feat-" + f.k);
      login({ what: t("feat." + f.k + ".name") });
      return;
    }
    atrack("click", "feat-" + f.k);
    if (g.prof) { profOpen = g.prof; render("professions"); return; }
    if (g.test) { testSlug = g.test; testResult = null; render("test"); return; }
    if (g.call) {
      const go = () => document.querySelector(".call-card")?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (active === "overview" && document.querySelector(".call-card")) go(); else render("overview").then(go);
      return;
    }
    render(g.view);
  }
  let profCache = null;
  async function featProf(id) {
    if (!profCache) { try { profCache = await (await fetch("professions.json")).json(); } catch { profCache = []; } }
    return (Array.isArray(profCache) ? profCache : []).find(p => p.id === id) || null;
  }
  /** The «Доступ» sheet: what is included, the price was → now, Kaspi, the yearly pass, residency, try free first. */
  async function accessSheet(f) {
    if (document.querySelector(".paywall")) return;
    trackSend({ view: "access-" + f.k, hit: true });
    atrack("view", "access-" + f.k);
    const name = t("feat." + f.k + ".name");
    const perks = Array.from({ length: f.perks || 0 }, (_, i) => "<li>" + esc(t("feat." + f.k + ".p" + (i + 1))) + "</li>").join("");
    const was = (old, now) => t("access.wasNow", { old: money(old), now: money(now) });
    let main = "";
    if (f.paid === "restaurateur" || f.paid === "entrepreneur") {
      const p = await featProf(f.paid), o = (p && p.offer) || (f.paid === "restaurateur" ? { old: PRICES.course.old, price: PRICES.course.price } : null);
      if (o) main = priceBox({ title: name, old: o.old, price: o.price, note: [was(o.old, o.price), mbaNote(o)].filter(Boolean).join(". "), url: o.pay_url || LEARN_PAY_URL, item: name + ": " + money(o.price) })
        .replace('class="primary-button learn-pay"', 'class="primary-button learn-pay"' + (p && p.track ? ' data-track-buy="' + esc(p.track) + '"' : ""));
    } else if (f.paid === "talent") {
      main = priceBox({ title: t("talent.price"), old: PRICES.talent.old, price: PRICES.talent.price, note: was(PRICES.talent.old, PRICES.talent.price), item: t("talent.price") + ": " + money(PRICES.talent.price) });
    }
    const paid = !!main;
    const dlg = authDialog('<div class="paywall access-sheet"><p class="eyebrow">' + esc(t("access.eyebrow")) + "</p><h3>" + esc(name) + "</h3><p>" + esc(t("feat." + f.k + ".text")) + "</p>" +
      (f.resident ? '<p class="access-only">' + ic("lock", "ic-inline") + " " + esc(t("access.residentOnly")) + "</p>" : "") +
      (perks ? '<h4>' + esc(t(f.paused ? "access.later" : "access.incl")) + '</h4><ul class="access-list">' + perks + "</ul>" : "") +
      (paid ? main + '<p class="muted access-manual">' + esc(t("access.manual")) + "</p>" + (allYearBox() ? '<p class="access-alt">' + esc(t("access.allAlt")) + "</p>" : "") + allYearBox().replace('class="primary-button learn-pay"', 'class="primary-button learn-pay" data-all') + '<p class="access-alt">' + esc(t("access.residentAlt")) + "</p>" : "") +
      (f.paid === "ai" ? '<p class="access-alt">' + esc(t("access.aiYear")) + "</p>" : "") + (f.paused ? '<p class="access-alt">' + esc(t("access.onlineNow")) + "</p>" : "") + residentBox() +
      '<div class="auth-actions auth-actions-col">' + (!token() ? '<button type="button" class="' + (f.paid ? "outline-button" : "primary-button") + '" data-acc-try>' + esc(t(f.members || f.resident ? "guest.login" : f.paid ? "access.freePart" : "gift.cta")) + "</button>" : paid || f.free ? '<button type="button" class="outline-button" data-acc-try>' + esc(t("access.try")) + "</button>" : "") +
      '<button type="button" class="text-button" data-acc-x>' + esc(t("paywall.later")) + "</button></div></div>");
    dlg.q("[data-acc-x]").addEventListener("click", dlg.close);
    dlg.q("[data-acc-try]")?.addEventListener("click", () => { dlg.close(); featGo(f); });
    if (token()) dlg.q(".paywall").querySelectorAll("a").forEach(a => a.addEventListener("click", () => dlg.close())); // a guest comes back from Kaspi to the receipt link
    dlg.q("a.learn-pay[data-all]")?.addEventListener("click", () => { if (token()) api("/v1/learn/products/all-access/orders", { method: "POST", body: JSON.stringify({}) }).catch(() => {}); });
  }
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-feat]");
    if (!b) return;
    e.preventDefault();
    const f = featByKey(b.dataset.feat);
    if (!f) return;
    if (!token()) return guestFeat(f);
    if (featLocked(f)) accessSheet(f); else featGo(f);
  });
  const digitsOf = v => String(v).replace(/\D/g, "");
  function maskPhone(v) {
    let d = digitsOf(v);
    if (!d) return "";
    if (d[0] === "8") d = "7" + d.slice(1);
    if (d[0] !== "7") return "+" + d.slice(0, 15);
    d = d.slice(0, 11);
    const r = d.slice(1);
    let out = "+7";
    if (r.length) out += " " + r.slice(0, 3);
    if (r.length > 3) out += " " + r.slice(3, 6);
    if (r.length > 6) out += " " + r.slice(6, 8);
    if (r.length > 8) out += " " + r.slice(8, 10);
    return out;
  }
  const isKzPhone = v => /^\+7[67]\d{9}$/.test(v); // Kazakhstan: +7 6xx / +7 7xx; other +7 numbers are Russia
  const RESEND_S = 60;
  const phoneValue = v => { let d = digitsOf(v); if (d[0] === "8" && d.length === 11) d = "7" + d.slice(1); return "+" + d; };
  const phoneOk = v => /^\+[1-9]\d{7,14}$/.test(v) && !(v.startsWith("+7") && v.length !== 12);
  /** The +7 mask on a phone input. The prefix is only a default: erase the 7 to type another country code (for example +375). */
  function phoneInput(input, onInput) {
    input.addEventListener("input", () => {
      let raw = input.value; const k = raw.lastIndexOf("+");
      // a full number typed or pasted after the default prefix; digits typed in front of «+7» (caret at the start) are kept
      if (k > 0) raw = digitsOf(raw.slice(k)) === "7" && digitsOf(raw.slice(0, k)) ? "+7" + raw.slice(0, k) : raw.slice(k);
      const d = digitsOf(raw);
      if (d.length === 12 && d[0] === "7" && (d[1] === "7" || d[1] === "8")) raw = "+" + d.slice(1); // "+7 " + pasted 8701... / 7701...
      input.value = raw.trim() === "+" ? "+" : (maskPhone(raw) || "+7 ");
      if (onInput) onInput();
    });
  }
  function askPhone(ch, quick, what) {
    return new Promise(resolve => {
      const wa = !quick && !!(ch && ch.whatsapp);
      const dlg = authDialog('<h3>' + esc(t(quick ? "auth.quickTitle" : "auth.phoneTitle")) + '</h3>' + (quick && what ? '<p class="lead-opens">' + esc(t("lead.opens", { what })) + "</p>" : "") + '<p class="muted">' + esc(t(quick ? "auth.quickHint" : wa ? "auth.phoneHintWa" : "auth.phoneHint")) + '</p>' +
        '<input class="auth-input" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 700 000 00 00" value="+7 " aria-label="' + esc(t("auth.phoneTitle")) + '">' +
        '<p class="muted auth-other">' + esc(t("auth.phoneOther")) + '</p>' +
        (/iPhone|iPad/.test(navigator.userAgent || "") && !navigator.standalone && isIosSafari() ? '<p class="muted auth-other">' + esc(t("auth.iosFirst")) + '</p>' : "") +
        '<p class="auth-error" hidden></p>' + (quick ? '<p class="lead-consent">' + esc(t("lead.consent")) + "</p>" : "") + '<div class="auth-actions auth-actions-col">' +
        // SMS first: most members have Kazakhstan numbers. WhatsApp is the second option (and the default abroad).
        '<button type="button" class="primary-button" data-ok>' + esc(t(quick ? "auth.enter" : wa ? "auth.viaSms" : "auth.sendCode")) + '</button>' +
        (wa ? '<button type="button" class="outline-button" data-wa>' + esc(t("auth.viaWhatsapp")) + '</button>' : "") +
        '<button type="button" class="text-button" data-x>' + esc(t("auth.cancel")) + "</button></div>");
      const input = dlg.q("input"), err = dlg.q(".auth-error");
      phoneInput(input, () => { err.hidden = true; });
      const done = v => { dlg.close(); resolve(v); };
      dlg.q("[data-x]").addEventListener("click", () => done(null));
      const go = channel => { const v = phoneValue(input.value); if (!phoneOk(v)) { err.textContent = t("auth.phoneInvalid"); err.hidden = false; return; } done({ phone: v, channel: isKzPhone(v) ? "sms" : (wa ? "whatsapp" : channel) }); }; // Kazakhstan: SMS only (WhatsApp is not delivered there yet)
      dlg.q("[data-ok]").addEventListener("click", () => go("sms"));
      dlg.q("[data-wa]")?.addEventListener("click", () => go("whatsapp"));
      input.addEventListener("keydown", e => { if (e.key === "Enter") go("sms"); });
      setTimeout(() => { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }, 50);
    });
  }
  function askCode(phone, resend, channel, other) {
    return new Promise(resolve => {
      const dlg = authDialog('<h3>' + esc(t(channel === "whatsapp" ? "auth.codeTitleWa" : "auth.codeTitle")) + '</h3><p class="muted">' + esc(t(channel === "whatsapp" ? "auth.codeHintWa" : "auth.codeHint", { phone: maskPhone(phone) })) + '</p>' +
        '<input class="auth-input auth-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" aria-label="' + esc(t("auth.codeTitle")) + '">' +
        '<p class="auth-error" hidden></p><p class="muted auth-other">' + helpWaLink(phone) + '</p><div class="auth-actions"><button type="button" class="outline-button" data-x>' + esc(t("auth.cancel")) + '</button><button type="button" class="outline-button" data-again>' + esc(t("auth.resend")) + '</button>' + (other ? '<button type="button" class="outline-button" data-switch>' + esc(t(channel === "whatsapp" ? "auth.otherSms" : "auth.otherWa")) + '</button>' : "") + '</div>');
      const input = dlg.q("input"), err = dlg.q(".auth-error");
      const ctl = typeof AbortController === "function" ? new AbortController() : null;
      const done = v => { if (ctl) ctl.abort(); dlg.close(); resolve(v); };
      input.addEventListener("input", () => { input.value = digitsOf(input.value).slice(0, 6); err.hidden = true; if (input.value.length === 6) done({ code: input.value }); });
      dlg.q("[data-x]").addEventListener("click", () => done(null));
      // "Send again" waits 60 seconds; the same code is sent again, so any SMS that arrives works.
      const again = dlg.q("[data-again]");
      let left = 0, timer = null;
      const tick = () => { if (!dlg.q("[data-again]")) { clearInterval(timer); return; } if (left > 0) { again.disabled = true; again.textContent = t("auth.resendIn", { s: left }); left--; } else { clearInterval(timer); timer = null; again.disabled = false; again.textContent = t("auth.resend"); } };
      const countdown = s => { left = s; if (timer) clearInterval(timer); tick(); timer = setInterval(tick, 1000); };
      countdown(RESEND_S);
      again.addEventListener("click", async () => {
        if (again.disabled) return;
        try { const d = await resend(); err.textContent = t("auth.resentSame"); err.hidden = false; countdown((d && d.resend_after) || RESEND_S); }
        catch (e) { err.textContent = e.message; err.hidden = false; if (e.retryAfter) countdown(e.retryAfter); }
      });
      dlg.q("[data-switch]")?.addEventListener("click", async () => { try { await other(); done({ switchTo: channel === "whatsapp" ? "sms" : "whatsapp" }); } catch (e) { err.textContent = e.message; err.hidden = false; } });
      // Android Chrome: the code from the SMS is read automatically (WebOTP). iPhone: the code appears above the keyboard, one tap.
      if (channel !== "whatsapp" && ctl && "OTPCredential" in window && navigator.credentials) {
        navigator.credentials.get({ otp: { transport: ["sms"] }, signal: ctl.signal }).then(c => { if (c && c.code) { input.value = digitsOf(c.code).slice(0, 6); done({ code: input.value }); } }).catch(() => { /* typed by hand */ });
      }
      setTimeout(() => input.focus(), 50);
    });
  }
  /** Confirmation by one WhatsApp message: "ok" (signed in, number confirmed), "sms" (use the SMS code instead) or "cancel". */
  async function waLinkLogin(phone) {
    let st;
    try { st = await ownPost("/v1/auth/wa/start", { phone }); } catch (e) { atrack("signup", "wa-link-error"); return "sms"; }
    atrack("signup", "wa-link-shown");
    const url = "https://wa.me/" + st.number + "?text=" + encodeURIComponent(t("auth.waLinkMsg", { code: st.code }));
    return new Promise(resolve => {
      const dlg = authDialog("<h3>" + esc(t("auth.waLinkTitle")) + '</h3><p class="muted">' + esc(t("auth.waLinkText", { phone: maskPhone(phone) })) + "</p>" +
        '<div class="auth-actions auth-actions-col"><a class="primary-button" data-wa target="_blank" rel="noopener noreferrer" href="' + esc(url) + '">' + esc(t("auth.waLinkBtn")) + "</a>" +
        '<p class="muted auth-wait" hidden>' + esc(t("auth.waLinkWait")) + "</p>" +
        '<button type="button" class="outline-button" data-sms>' + esc(t("auth.waLinkSms")) + '</button><button type="button" class="text-button" data-x>' + esc(t("auth.cancel")) + "</button></div>");
      let over = false, timer = null;
      const end = v => { if (over) return; over = true; clearTimeout(timer); dlg.close(); resolve(v); };
      const poll = async () => {
        if (over) return;
        try {
          const r = await ownPost("/v1/auth/wa/status", { phone, nonce: st.nonce });
          if (r && r.access_token) { storeSession(r); end("ok"); return; }
        } catch (e) { if (e.status === 410) { end("sms"); return; } }
        timer = setTimeout(poll, document.hidden ? 4000 : 2000);
      };
      dlg.q("[data-wa]").addEventListener("click", () => { atrack("signup", "wa-link-open"); trackFlush(); dlg.q(".auth-wait").hidden = false; });
      dlg.q("[data-sms]").addEventListener("click", () => { atrack("signup", "wa-link-sms"); end("sms"); });
      dlg.q("[data-x]").addEventListener("click", () => end("cancel"));
      // back from WhatsApp: check at once
      document.addEventListener("visibilitychange", () => { if (!document.hidden && !over) { clearTimeout(timer); poll(); } });
      timer = setTimeout(poll, 2000);
    });
  }
  // Code did not arrive: a direct line to the Friends WhatsApp, so a member is never stuck at the door (T134).
  const HELP_WA = "77010999592";
  const helpWaUrl = phone => "https://wa.me/" + HELP_WA + "?text=" + encodeURIComponent(t("auth.helpMsg") + (phone || ""));
  const helpWaLink = phone => '<a class="auth-help-wa" target="_blank" rel="noopener noreferrer" href="' + esc(helpWaUrl(phone)) + '">' + esc(t("auth.helpHint")) + "</a>";
  /** SMS did not go (or the daily limit): a line to the Friends WhatsApp and a field for the code an administrator sends back.
   * "ok": signed in, "retry": ask for the number again, null: closed. The dialog stays open while the person is in WhatsApp. */
  function smsFailedDialog(phone, text) {
    return new Promise(resolve => {
      const dlg = authDialog("<h3>" + esc(t("auth.helpTitle")) + '</h3><p class="muted">' + esc(text || t("auth.helpFail")) + '</p>' +
        '<a class="primary-button" style="text-align:center" data-wa target="_blank" rel="noopener noreferrer" href="' + esc(helpWaUrl(phone)) + '">' + esc(t("auth.helpBtn")) + "</a>" +
        '<p class="muted">' + esc(t("auth.helpCode")) + '</p><input class="auth-input auth-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" aria-label="' + esc(t("auth.helpCode")) + '">' +
        '<p class="auth-error" hidden></p><div class="auth-actions auth-actions-col">' +
        '<button type="button" class="outline-button" data-retry>' + esc(t("auth.helpRetry")) + '</button><button type="button" class="text-button" data-x>' + esc(t("auth.cancel")) + "</button></div>");
      const input = dlg.q("input"), err = dlg.q(".auth-error");
      const done = v => { dlg.close(); resolve(v); };
      input.addEventListener("input", async () => {
        input.value = digitsOf(input.value).slice(0, 6); err.hidden = true;
        if (input.value.length !== 6 || input.disabled) return;
        input.disabled = true;
        try { storeSession(await ownPost("/v1/auth/sms/verify", { phone, code: input.value })); done("ok"); }
        catch (e) { err.textContent = e.message; err.hidden = false; input.value = ""; input.disabled = false; input.focus(); }
      });
      dlg.q("[data-wa]").addEventListener("click", () => { atrack("signup", "help-wa"); });
      dlg.q("[data-retry]").addEventListener("click", () => done("retry"));
      dlg.q("[data-x]").addEventListener("click", () => done(null));
    });
  }
  // Lazy registration (as 2GIS / Krisha / Duolingo): the phone goes into the base and the person is in at once.
  // The code comes later, only when they open residents, messages or deals (verify = true), or if the number
  // was already confirmed before (so nobody enters someone else's account by typing their number).
  // ---------- Confirmed number for the valuable steps (founder, 06.12): quick entry opens the first look; the next module,
  // the Mini-MBA, the AI academy, the free month, certificates and payments ask for the code once. If the code cannot be
  // sent (provider down, no key), the person goes on and the failure is logged: nobody is blocked by a provider error.
  const VERIFY_FAIL_KEY = "friends.verifyFail", VERIFY_SKIP_KEY = "friends.verifySkip";
  var justQuick = false, verifySendFailed = false;
  function tokenClaims() { try { const p = String(token() || "").split(".")[1]; return p ? JSON.parse(atob(p.replace(/-/g, "+").replace(/_/g, "/"))) : null; } catch { return null; } }
  const isUnverified = () => ownAuth && !!token() && APP !== "admin" && (tokenClaims() || {}).uv === true;
  const verifyBypassed = () => { const v = Number(store.get(VERIFY_FAIL_KEY) || 0); return !!v && Date.now() - v < 864e5; };
  const mustVerify = () => isUnverified() && !verifyBypassed();
  /** Sends the code to the number from sign-up and checks it. True: confirmed, or the code could not be sent (go on, logged). */
  async function runVerify(reason) {
    verifySendFailed = false;
    let ph = null;
    try { ph = await ownLogin(true, store.get("friends.phone") || null, null, true); } catch (e) { verifySendFailed = true; }
    if (ph) { atrack("signup", "verify-done"); trackFlush(); entCache = null; claimTrial().catch(() => undefined); return true; }
    if (verifySendFailed) {
      store.set(VERIFY_FAIL_KEY, String(Date.now()));
      atrack("signup", "verify-fail-open"); trackFlush();
      status(t("verify.failOpen"));
      claimTrial().catch(() => undefined);
      return true;
    }
    atrack("signup", "verify-cancel-" + reason);
    return false;
  }
  /** Before a valuable step: resolves true when it may go on. */
  async function needVerify(reason) {
    if (!mustVerify()) return true;
    atrack("signup", "verify-ask-" + reason);
    const go = await new Promise(resolve => {
      const dlg = authDialog("<h3>" + esc(t("verify.needTitle")) + '</h3><p class="muted">' + esc(t("verify.need")) + '</p><div class="auth-actions auth-actions-col"><button type="button" class="primary-button" data-ok>' + esc(t("verify.btn")) + '</button><button type="button" class="text-button" data-x>' + esc(t("auth.cancel")) + "</button></div>");
      dlg.q("[data-ok]").addEventListener("click", () => { dlg.close(); resolve(true); });
      dlg.q("[data-x]").addEventListener("click", () => { dlg.close(); resolve(false); });
    });
    return go ? runVerify(reason) : false;
  }
  /** Right after a quick sign-up: a gentle card (can be put off once); later a small banner on the home screen. */
  function verifyNudge(fresh) {
    if (!mustVerify() || APP !== "resident" || document.querySelector(".verify-card")) return;
    const skipped = store.get(VERIFY_SKIP_KEY) === "1";
    const go = async el => { if (await runVerify("nudge")) { el.remove(); render(active); } };
    if (!skipped || fresh) {
      // after the welcome card and any open dialog, never on top of them
      if (document.querySelector(".auth-overlay, .wl-wrap, .lead-sheet-wrap")) { if ((verifyNudge.tries = (verifyNudge.tries || 0) + 1) < 120) setTimeout(() => verifyNudge(fresh), 1500); return; }
      atrack("signup", "verify-nudge");
      const wrap = document.createElement("div");
      wrap.className = "lead-sheet-wrap verify-card";
      wrap.innerHTML = '<div class="lead-sheet" role="dialog" aria-modal="false" aria-labelledby="verify-card-title"><h3 id="verify-card-title">' + esc(t("verify.keepTitle")) + '</h3><p class="muted">' + esc(t("verify.keepText")) + '</p><button type="button" class="primary-button lead-go" data-ok>' + esc(t("verify.btn")) + "</button>" +
        (skipped ? "" : '<button type="button" class="text-button" data-x>' + esc(t("verify.later")) + "</button>") + "</div>";
      document.body.appendChild(wrap);
      wrap.querySelector("[data-ok]").addEventListener("click", () => go(wrap));
      wrap.querySelector("[data-x]")?.addEventListener("click", () => { store.set(VERIFY_SKIP_KEY, "1"); atrack("signup", "verify-later"); wrap.remove(); });
      return;
    }
    if (active !== "overview" || content.querySelector(".verify-banner")) return;
    const b = document.createElement("div");
    b.className = "card-cta verify-banner";
    b.innerHTML = "<div><strong>" + esc(t("verify.keepTitle")) + "</strong><p>" + esc(t("verify.keepText")) + '</p></div><button type="button" class="primary-button">' + esc(t("verify.btn")) + "</button>";
    content.prepend(b);
    b.querySelector("button").addEventListener("click", () => go(b));
  }
  let verifyOpen = false;
  async function askVerify() {
    if (verifyOpen || !ownAuth) return;
    verifyOpen = true;
    try {
      const go = await new Promise(resolve => {
        const dlg = authDialog("<h3>" + esc(t("auth.verifyTitle")) + '</h3><p class="muted">' + esc(t("auth.verifyText")) + '</p><div class="auth-actions auth-actions-col"><button type="button" class="primary-button" data-ok>' + esc(t("auth.verifyBtn")) + '</button><button type="button" class="text-button" data-x>' + esc(t("auth.cancel")) + "</button></div>");
        dlg.q("[data-ok]").addEventListener("click", () => { dlg.close(); resolve(true); });
        dlg.q("[data-x]").addEventListener("click", () => { dlg.close(); resolve(false); });
      });
      if (go && await ownLogin(true)) location.reload();
    } finally { verifyOpen = false; }
  }
  /** pre: a number already typed in the field on the first screen (no dialog for it); what: the name of what opens after it. */
  async function ownLogin(verify, pre, what, gate) {
    const ch = await ownChannels();
    let phone = null, channel = "sms", quick = !verify;
    for (;;) {
      // A known number being confirmed: the code goes to WhatsApp first where the server can send it there, SMS otherwise.
      const a = pre ? { phone: pre, channel: verify && ch.whatsapp ? "whatsapp" : "sms" } : (atrack("signup", "form-open"), await askPhone(ch, quick, what));
      pre = null;
      if (!a) { atrack("signup", "form-cancel"); return null; }
      atrack("signup", "form-submit");
      phone = a.phone; channel = a.channel;
      try { localStorage.setItem("friends.phone", phone); } catch { /* storage off */ }
      if (quick) {
        try {
          storeSession(await ownPost("/v1/auth/phone/quick", { phone }));
          atrack("signup", "done"); trackFlush(); justQuick = true;
          // Right after the first entry: show how to put Friends on the home screen (owner, 04.12: people must get the app).
          if (!isInstalled() && isIos()) setTimeout(showIosInstall, 1500);
          return phone;
        }
        catch (e) { if (e.code !== "verify_required") { atrack("signup", "form-error"); status(e.message, true); continue; } quick = false; }
      }
      // One-tap confirmation by a WhatsApp message to the Friends number (no SMS to wait for); SMS stays as the second way.
      if (ch.waLink) {
        const w = await waLinkLogin(phone);
        if (w === "ok") { atrack("signup", "wa-link-done"); atrack("signup", "done"); trackFlush(); return phone; }
        if (w === "cancel") { atrack("signup", "form-cancel"); return null; }
      }
      try { const d = await ownPost("/v1/auth/sms/request", { phone, channel }); if (d && d.channel) channel = d.channel; break; }
      catch (e) {
        // Confirmation of a valuable step: try the other channel once, then let the person go on (never locked out by a provider).
        if (gate && e.code !== "sms_retry_later") {
          const other = channel === "whatsapp" ? "sms" : ch.whatsapp ? "whatsapp" : null;
          if (other) { try { const d = await ownPost("/v1/auth/sms/request", { phone, channel: other }); channel = (d && d.channel) || other; break; } catch (_) { /* both failed */ } }
          verifySendFailed = true;
          return null;
        }
        if (channel === "whatsapp" && e.code === "wa_failed") { status(e.message, true); continue; }
        // a code was already sent less than a minute ago: go straight to entering it
        if (e.code === "sms_retry_later") { status(e.message); break; }
        const help = async text => { const r = await smsFailedDialog(phone, text); if (r === "ok") { atrack("signup", "done"); trackFlush(); } return r; };
        if (e.code === "sms_daily_limit") { const r = await help(t("auth.helpLimit")); if (r === "retry") continue; return r === "ok" ? phone : null; }
        // SMS gateway refused or another send error: offer the WhatsApp line instead of a dead end.
        if (e.code === "sms_failed" || e.status >= 500) {
          // SMS did not go: try the code in WhatsApp once, and only then offer to write to Friends in WhatsApp.
          if (ch.whatsapp && channel !== "whatsapp") {
            try { const d = await ownPost("/v1/auth/sms/request", { phone, channel: "whatsapp" }); channel = (d && d.channel) || "whatsapp"; break; } catch (_) {}
          }
          const r = await help(); if (r === "retry") continue; return r === "ok" ? phone : null;
        }
        throw e;
      }
    }
    for (;;) {
      const send = async ch2 => { const d = await ownPost("/v1/auth/sms/request", { phone, channel: ch2 }); if (d && d.channel && d.channel !== ch2) channel = d.channel; return d; };
      const r = await askCode(phone, () => send(channel), channel, ch.whatsapp && !isKzPhone(phone) ? () => send(channel === "whatsapp" ? "sms" : "whatsapp") : null);
      if (!r) return null;
      if (r.switchTo) { channel = r.switchTo; continue; }
      try { storeSession(await ownPost("/v1/auth/sms/verify", { phone, code: r.code })); atrack("signup", "done"); trackFlush(); return phone; }
      catch (e) { atrack("signup", "form-error"); if (e.code !== "invalid_code") throw e; status(e.message, true); }
    }
  }

  // Watermark with the account name and a masked phone: a deterrent against screenshots and a way to trace a leak.
  function applyWatermark() {
    document.querySelector("#wm")?.remove();
    return; // off by the owner's decision: no visible watermark
    if (APP === "admin" || !user) return;
    const nm = String((profile && profile.display_name) || "").split(" ")[0] || "";
    const txt = [nm, user.phone_masked || ""].filter(Boolean).join(" ").replace(/[<>&"']/g, "");
    if (!txt) return;
    const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='340' height='240'><text x='20' y='110' transform='rotate(-24 170 120)' font-family='sans-serif' font-size='13' fill='%23888' fill-opacity='0.09'>" + txt + "</text></svg>";
    const el = document.createElement("div");
    el.id = "wm"; el.setAttribute("aria-hidden", "true");
    el.style.cssText = "position:fixed;inset:0;z-index:50;pointer-events:none;background-image:url(\"data:image/svg+xml;utf8," + encodeURIComponent(svg).replace(/'/g, "%27") + "\")";
    document.body.appendChild(el);
  }

  // After every sign-in: claim the free month (blogger link), ask new people for their profile and city, then show the app.
  async function afterSignIn(onboard) {
    await claimTrial();
    await claimRefInvite();
    linkDevice(); // in the background: statistics never slow the start
    let needProfile = false;
    try { const pr = await api("/v1/me/profile"); needProfile = !pr.city_id || !pr.social_url || !pr.headline || String(pr.display_name || "").trim().split(/\s+/).length < 2; } catch (e) { if (e.status === 404) needProfile = true; }
    // Lazy registration (04.12): a new person goes straight to the library; the profile is asked later.
    // 06.12 (owner): the first screen shows every section as a tile, so a new person lands on the home screen.
    if (onboard && needProfile && APP !== "admin") active = "overview";
    if (pendingCourse && APP !== "admin") { learnCourse = pendingCourse; pendingCourse = null; active = "course"; }
    if (pendingQuiz && APP !== "admin") { testSlug = pendingQuiz; testResult = null; pendingQuiz = null; active = "test"; }
    if (pendingView && APP !== "admin") { active = pendingView; pendingView = null; }
    if (pendingAnswers && APP !== "admin") {
      testSlug = pendingAnswers.slug;
      try { testResult = await api("/v1/tests/" + encodeURIComponent(testSlug) + "/submit", { method: "POST", body: JSON.stringify({ answers: pendingAnswers.answers, locale: I18N.getLocale() }) }); } catch { testResult = null; }
      if (testResult) dropTestDraft(testSlug, pendingAnswers.answers.length); // the server has them; otherwise they stay for another try
      pendingAnswers = null; active = "test";
    }
    await render(active);
    applyWatermark();

    if (ROOM) { justQuick = false; return; }
    showTrialNotice();
    const fresh = justQuick; justQuick = false;
    setTimeout(() => verifyNudge(fresh), fresh ? 1200 : 600);
    await runClockLink();
  }

  /** o.phone: the number from the field on the first screen; o.what: what opens after the number (shown in the dialog). */
  async function login(o) {
    const opt = o && typeof o === "object" && !(o instanceof Event) ? o : {};
    try {
      let normalized = "";
      if (!ownAuth) {
        const phone = prompt(t("auth.phonePrompt"));
        if (!phone || !phone.trim()) return;
        normalized = phone.replace(/[\s()-]/g, "");
        if (!/^\+[1-9]\d{7,14}$/.test(normalized)) { status(t("auth.phoneInvalid"), true); return; }
      }
      if (ownAuth) {
        const ph = await ownLogin(false, opt.phone, opt.what);
        if (!ph) return;
        user = await api("/v1/auth/me");
      } else {
      const client = await authClient();
      const { error } = await client.auth.signInWithOtp({ phone: normalized, options: { shouldCreateUser: true } });
      if (error) throw error;
      const code = prompt(t("auth.smsCodePrompt"));
      if (!code || !code.trim()) return;
      const result = await client.auth.verifyOtp({ phone: normalized, token: code.trim(), type: "sms" });
      if (result.error) throw result.error;
      await callback();
      }
      await syncLocaleAfterSignIn();
      await afterSignIn(true);
      status(t("auth.signedIn"));
    } catch (e) {
      status(e.message || t("auth.smsFailed"), true);
    }
  }

  async function callback() {
    if (ownAuth) { if (!token() && getRefresh()) await refresh(); return; }
    if (!supabaseUrl || !supabaseKey) return;
    const client = await authClient();
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    if (data.session?.access_token) {
      sessionStorage.setItem(KEY, data.session.access_token);
      if (data.session.refresh_token) sessionStorage.setItem(REFRESH, data.session.refresh_token);
      user = data.session.user || null;
    } else {
      sessionStorage.removeItem(KEY);
      sessionStorage.removeItem(REFRESH);
    }
  }

  async function refresh() {
    if (ownAuth) {
      const rt = getRefresh();
      if (!rt) return false;
      try { storeSession(await ownPost("/v1/auth/refresh", { refresh_token: rt })); return true; }
      catch (e) { if (e.status === 401) clearTokens(); return false; }
    }
    try {
      const client = await authClient();
      const { data, error } = await client.auth.refreshSession();
      if (error || !data.session?.access_token) return false;
      sessionStorage.setItem(KEY, data.session.access_token);
      if (data.session.refresh_token) sessionStorage.setItem(REFRESH, data.session.refresh_token);
      return true;
    } catch {
      return false;
    }
  }

  async function api(path, options = {}, retry = true) {
    // A guest reads previews from the public endpoints (course page, its first lesson, test questions).
    if (!token() && (!options.method || options.method === "GET")) path = path.replace(/^\/v1\/learn\/(courses|lessons)\/([\w-]+)$/, "/v1/public/learn/$1/$2").replace(/^\/v1\/tests\/([a-z0-9-]+)$/, "/v1/public/tests/$1");
    const h = new Headers(options.headers || {});
    if (token()) h.set("authorization", "Bearer " + token());
    if (options.body && !(options.body instanceof FormData) && !h.has("content-type")) h.set("content-type", "application/json");
    h.set("accept-language", I18N.getLocale());
    let r;
    try {
      r = await fetch(apiBase + path, { ...options, headers: h });
    } catch {
      const e = Error(t("error.network"));
      e.status = 0;
      throw e;
    }
    if (r.status === 401 && retry && await refresh()) return api(path, options, false);
    const ct = r.headers.get("content-type") || "";
    const d = ct.includes("application/json") ? await r.json() : await r.text();
    if (!r.ok) {
      const c = d && d.error;
      if (c === "paid_required") showPaywall();
      if (c === "verify_required") askVerify();
      const e = Error(I18N.apiError(c, r.status));
      e.status = r.status;
      e.code = c;
      e.data = d;
      throw e;
    }
    return viewMask(path, d);
  }
  // ---------- «Вид участника» for staff (owner, 06.12): the app looks exactly like a client's, on this device only ----------
  // Server rights stay as they are; only the answers that decide what is shown are masked here. The staff device stays
  // out of the statistics (friends.staffDevice is not touched).
  const VIEW_KEY = "friends.viewAs";
  const viewAs = () => { if (APP !== "resident") return null; const v = store.get(VIEW_KEY); return v === "guest" || v === "resident" ? v : null; };
  let realRoles = null;
  function viewMask(path, d) {
    const v = viewAs();
    if (!v || !d || typeof d !== "object") return d;
    const p = String(path).split("?")[0];
    if (p === "/v1/me/roles") { realRoles = d.roles || []; return { ...d, roles: [] }; }
    if (p === "/v1/me/entitlements") return v === "guest" ? { ...d, paid: !d.free_tier_limits, expired: false } : { ...d, paid: true, expired: false };
    if (p === "/v1/learn/access") return v === "guest" ? { ...d, access: true, via: "trial", tracks: [], resident: false } : { ...d, access: true, resident: true };
    if (p === "/v1/me/membership") {
      const days = v === "guest" ? 7 : 365;
      return { membership: { plan_code: v === "guest" ? "trial" : "annual", status: "active", active: true, starts_at: new Date().toISOString(), ends_at: new Date(Date.now() + days * 864e5).toISOString(), days_left: days } };
    }
    if (p === "/v1/me/invoices") return v === "guest" ? { ...d, items: [] } : { ...d, items: [{ id: "view", status: "paid", amount_kzt: 100000, invoice_number: "—", created_at: new Date().toISOString() }] };
    return d;
  }
  window.__friendsViewMask = viewMask; // for the end-to-end test only
  async function realStaff() { await loadRoles(); return isStaff(viewAs() ? (realRoles || []) : (roles || [])); }
  function setViewAs(v) {
    if (v) store.set(VIEW_KEY, v); else { try { localStorage.removeItem(VIEW_KEY); } catch { /* storage off */ } }
    // The newcomer greeting shows again in the member view.
    if (v === "guest") ["friends.welcomeSeen", "friends.nbHidden"].forEach(k => { try { localStorage.removeItem(k); } catch { /* storage off */ } });
    location.reload();
  }
  function viewAsChip() {
    const v = viewAs();
    document.querySelector(".viewas-chip")?.remove();
    if (!v || !token()) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "viewas-chip";
    b.textContent = t(v === "guest" ? "viewas.chipGuest" : "viewas.chipResident");
    b.addEventListener("click", () => setViewAs(null));
    document.body.appendChild(b);
  }

  // Language: the local choice is applied immediately; signed-in members also
  // store it on the server so notifications arrive in the same language.
  async function saveLocaleToServer(locale) {
    if (!token()) return;
    try { await api("/v1/me/preferences", { method: "PUT", body: JSON.stringify({ locale }) }); } catch { /* non-blocking */ }
  }

  async function syncLocaleAfterSignIn() {
    if (!token()) return;
    if (I18N.hasSavedChoice()) { await saveLocaleToServer(I18N.getLocale()); return; }
    try {
      const prefs = await api("/v1/me/preferences");
      if (prefs && I18N.LOCALES.includes(prefs.locale)) I18N.setLocale(prefs.locale, { persist: false });
    } catch { /* keep the detected locale */ }
  }

  document.addEventListener("click", e => {
    const option = e.target.closest("[data-locale-option]");
    if (!option) return;
    e.preventDefault();
    const locale = option.getAttribute("data-locale-option");
    if (I18N.setLocale(locale)) saveLocaleToServer(locale);
  });

  let candidateToken = null;
  I18N.onChange(() => { if (candidateToken) candidateTest(candidateToken); else render(active); });

  function authBar() {
    const el = document.querySelector(".topbar-right");
    if (!el) return;
    const chatBtn = "";
    el.classList.toggle("signed-in", !!token());
    el.innerHTML = chatBtn + themeButton() + I18N.switcherHtml() + (token()
      ? '<span class="status-dot" aria-hidden="true"></span><span id="user-label">' + esc(user?.email || t("auth.signedInLabel")) + '</span><button class="outline-button" id="logout-button">' + esc(t("auth.logout")) + "</button>"
      : (ownAuth ? "" : '<span>' + esc(t("auth.required")) + '</span><button class="primary-button" id="login-button">' + esc(t("auth.login")) + "</button>"));
    document.querySelector("#login-button")?.addEventListener("click", login);
    document.querySelector("#logout-button")?.addEventListener("click", logout);
  }

  function wireCrmLink() {
    const a = document.querySelector("[data-crm-link]");
    if (a && !crmUrl) a.hidden = true; // no address in config.js: the button is not shown
    if (a && crmUrl) { a.setAttribute("href", safeUrl(crmUrl)); a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener noreferrer"); }
  }
  wireCrmLink();


  // Mobile bottom bar: four primary sections plus "Menu", which opens a sheet
  // with every other section (like Kaspi / Facebook). Desktop keeps the sidebar.
  const menuSheet = document.querySelector("#menu-sheet");
  function openMenu() {
    if (!menuSheet) return;
    const items = [...document.querySelectorAll(".sidebar nav .nav-item:not([data-primary]):not(.nav-more):not([hidden])")];
    menuSheet.innerHTML = '<div class="menu-sheet-head"><h2 id="menu-sheet-title">' + esc(t("nav.menuTitle")) + '</h2><button type="button" class="outline-button" data-close-menu>' + esc(t("common.close")) + "</button></div>";
    const list = document.createElement("div");
    list.className = "menu-sheet-list";
    items.forEach(it => {
      const c = it.cloneNode(true);
      c.removeAttribute("data-primary");
      c.classList.toggle("active", c.dataset.view === active);
      list.appendChild(c);
    });
    menuSheet.appendChild(list);
    const lang = document.createElement("div");
    lang.className = "menu-sheet-lang";
    lang.innerHTML = I18N.switcherHtml() + themeButton() + (token() ? ' <button type="button" class="outline-button" id="menu-logout">' + esc(t("auth.logout")) + "</button>" : "");
    menuSheet.appendChild(lang);
    lang.querySelector("#menu-logout")?.addEventListener("click", () => { closeMenu(); logout(); });
    if (APP === "pilot") { const mode = document.createElement("div"); mode.className = "menu-sheet-lang"; mode.innerHTML = pilotModeCard(); menuSheet.appendChild(mode); wirePilotMode(); }
    if (typeof menuSheet.showModal === "function") menuSheet.showModal(); else menuSheet.setAttribute("open", "");
    I18N.applyStatic(menuSheet);
  }
  function closeMenu() { if (menuSheet && menuSheet.open) { if (typeof menuSheet.close === "function") menuSheet.close(); else menuSheet.removeAttribute("open"); } }
  document.addEventListener("click", e => {
    if (e.target.closest(".nav-more")) { e.preventDefault(); openMenu(); return; }
    if (!menuSheet || !menuSheet.open) return;
    if (e.target === menuSheet || e.target.closest("[data-close-menu]") || e.target.closest("#menu-sheet [data-view], #menu-sheet [data-crm-link]")) closeMenu();
  });
  function syncMoreButton() {
    const primary = isPrimary(navBlock(active));
    document.querySelectorAll(".nav-more").forEach(more => {
      more.classList.toggle("active", !primary);
      if (!primary) more.setAttribute("aria-current", "page"); else more.removeAttribute("aria-current");
    });
  }
  // Which bottom-bar block a screen belongs to, and the sub-sections shown as tabs inside a block.
  const BLOCK_ICONS = { events: ic("calendar"), learn: ic("learn"), business: ic("business"), experts: ic("star"), discounts: ic("percent") };
  const BLOCK_OF = { events: "messages", journal: "messages", thanks: "messages", experts: "messages", members: "messages", member: "messages", announcements: "discounts", polls: "me",
    "my-card": "me", course: "learn", lesson: "learn", certificate: "learn", tests: "learn", test: "learn", deal: "discounts", deals: "discounts", partner: "discounts", card: "discounts",
    notifications: "messages", together: "messages", support: "messages", chat: "messages", "my-card": "account", host: "messages", blogger: "me", "partner-apply": "me", books: "learn", reads: "learn", professions: "learn", templates: "learn", recordings: "learn", profile: "account", settings: "me", trust: "account", membership: "account", team: "account", companies: "account", checkin: "me", services: "me" };
  const BLOCK_TABS = { learn: ["learn", "reads", "books", "professions", "tests", "templates", "recordings"], business: ["business"], account: ["my-card", "profile", "companies", "trust", "membership", "team"], discounts: ["discounts", "announcements", "deals", "partner", "card"], messages: ["messages", "members", "experts", "events", "journal", "together", "thanks", "notifications", "support"] };
  const isPrimary = v => !!document.querySelector('.sidebar nav [data-primary][data-view="' + v + '"]');
  // Bottom-bar button that lights up for a screen: its block, or "Сервисы" for everything else.
  const navBlock = v => { const b = BLOCK_OF[v] || v; return isPrimary(b) ? b : isPrimary("me") ? "me" : isPrimary("services") ? "services" : b; };
  /** Desktop menu: five sections, and only the open one shows what is inside (22 flat items before 25.12). */
  function openNavGroup(view) {
    document.querySelectorAll(".nav-group").forEach(g => {
      const main = g.querySelector("[data-primary]"), on = !!main && main.dataset.view === view;
      g.classList.toggle("open", on);
      if (main && g.querySelector(".nav-sub")) main.setAttribute("aria-expanded", on ? "true" : "false");
    });
  }
  // ---------- «Назад» как в Kaspi: всегда в одном месте — слева вверху, на всех внутренних экранах ----------
  const PARENT = { course: "learn", lesson: "course", certificate: "course", test: "tests", member: "members", deal: "deals", chat: "messages", host: "events", business: "me", "my-card": "me", profile: "me", companies: "me", trust: "me", membership: "me", team: "me" };
  const ROOT_ADMIN = "admin-stats";
  const isRoot = v => isPrimary(v) || v === ROOT_ADMIN || (APP === "admin" && v !== "chat");
  const parentOf = v => PARENT[v] || (BLOCK_OF[v] && BLOCK_OF[v] !== v ? BLOCK_OF[v] : (APP === "admin" || (APP === "pilot" && pilotMode() === "admin") ? ROOT_ADMIN : "overview"));
  let navStack = [];
  function goBack() {
    // An open item inside a screen (profession, template category) closes first.
    const inner = content && content.querySelector('#prof-back, #tpl-list [data-tpl-cat=""], [data-inner-back]');
    if (inner) { inner.click(); return; }
    if (navStack.length) { history.back(); return; }
    render(parentOf(active), { back: true });
  }
  window.addEventListener("popstate", () => { if (navStack.length) render(navStack.pop(), { back: true }); });
  function syncBackButton() {
    const bar = document.querySelector(".topbar");
    if (!bar) return;
    let btn = bar.querySelector(".topbar-back");
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button"; btn.className = "topbar-back";
      btn.addEventListener("click", goBack);
      bar.insertBefore(btn, bar.firstChild);
    }
    btn.innerHTML = ic("back") + "<span>" + esc(t("nav.back")) + "</span>";
    btn.setAttribute("aria-label", t("nav.back"));
    const show = !isRoot(active) && (!!token() || ["test", "tests", "professions", "books", "templates", "course", "lesson"].includes(active) || !!(content && content.querySelector("#prof-back")));
    btn.hidden = !show;
    bar.classList.toggle("has-back", show);
  }
  function blockTabs() {
    const block = BLOCK_OF[active] || active;
    const tabs = !ROOM ? BLOCK_TABS[block] : block === "learn" && roomCache && roomCache.full ? ROOM_TABS : null;
    if (!tabs || tabs.length < 2 || !content.firstChild) return;
    const row = document.createElement("div");
    if (block === "learn") {
      // 05.12: the Library sections are big tiles with icons again (owner: chips looked like small text).
      const icn = { learn: "grid", books: "book", reads: "learn", professions: "briefcase", tests: "test", templates: "file", recordings: "play" };
      const cnt = { professions: libCounts.professions, tests: libCounts.tests, templates: libCounts.templates, reads: libCounts.reads, books: libCounts.books };
      // One rule for every tile (owner, 06.12): a number only from 10 items up, big on top, the name below.
      Object.keys(cnt).forEach(k => { if (!(cnt[k] >= 10)) delete cnt[k]; });
      row.className = "lib-tiles block-tabs";
      row.setAttribute("role", "navigation");
      row.setAttribute("aria-label", t("nav." + block));
      row.innerHTML = tabs.map(v => '<button type="button" class="lib-tile' + (v === active ? " active" : "") + '" data-view="' + v + '"' + (v === active ? ' aria-current="page"' : "") + '><span class="lib-tile-ic">' + ic(icn[v] || "grid") + "</span>" + (cnt[v] ? "<b>" + cnt[v] + "</b>" : "") + "<small>" + esc((x => x === "chip." + v ? t("nav." + v) : x)(t("chip." + v))) + "</small></button>").join("");
      content.insertBefore(row, content.firstChild);
      return;
    }
    row.className = "chip-tabs block-tabs";
    row.setAttribute("role", "navigation");
    row.setAttribute("aria-label", t("nav." + block));
    row.innerHTML = tabs.map(v => '<button type="button" class="chip-tab' + (v === active ? " active" : "") + '" data-view="' + v + '"' + (v === active ? ' aria-current="page"' : "") + ">" + esc((x => x === "chip." + v ? t("nav." + v) : x)(t("chip." + v))) + "</button>").join("");
    content.insertBefore(row, content.firstChild);
    if (active === "notifications" || active === "together") mountStories(row);
  }

  // The phone stays signed in after the first SMS code (session kept on the device and refreshed automatically).
  // «Выйти на всех устройствах» ends every session of this account, e.g. after a lost phone.
  async function logout(everywhere) {
    if (ownAuth) { try { await ownPost("/v1/auth/logout", { refresh_token: getRefresh() || "", everywhere: everywhere === true }); } catch { /* best effort */ } }
    else try { const client = await authClient(); await client.auth.signOut(everywhere === true ? { scope: "global" } : undefined); } catch { /* sign-out is best effort */ }
    clearTokens();
    user = null;
    profile = null;
    roles = null;
    render();
  }

  function setHeading(view) {
    const key = VIEW_KEYS[view] || "overview";
    title.textContent = t("view." + key + ".title");
    subtitle.textContent = t("view." + key + ".subtitle");
    // Messages start straight with the stories strip: the big title card stays for screen readers only.
    document.querySelector(".welcome")?.classList.toggle("is-compact", ["messages", "together", "notifications", "support"].includes(view));
  }

  // Install as an app from the website (PWA): shown only in a regular browser tab.
  let deferredInstall = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredInstall = e; document.querySelectorAll("[data-install-now]").forEach(b => { b.hidden = false; }); });
  window.addEventListener("appinstalled", () => { atrack("click", "app-install"); deferredInstall = null; document.querySelectorAll(".install-card").forEach(el => el.remove()); });
  function isInstalled() {
    try { return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true; } catch { return false; }
  }
  function installDismissed() { try { return localStorage.getItem("friends.install.dismissed") === "1"; } catch { return false; } }
  const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent || "");
  const isIosSafari = () => /safari/i.test(navigator.userAgent || "") && !/(crios|fxios|edgios|opios|instagram|fban|fbav|line\/|gsa\/|twitter|telegram|whatsapp)/i.test(navigator.userAgent || "");
  // Link «Скачать приложение»: /live/?install=1 (with ?ref= for tracking) opens the install steps at once.
  if (/[?&]install=1/.test(location.search) && !isInstalled()) setTimeout(() => { if (isIos()) showIosInstall(); else document.querySelector(".install-card")?.scrollIntoView({ block: "center" }); }, 1800);
  function installCard() {
    if (isInstalled() || installDismissed()) return "";
    const ios = isIos();
    return '<aside class="install-card" aria-labelledby="install-title"><div><h3 id="install-title">' + esc(t("install.title")) + "</h3><p>" + esc(t(ios ? "install.iosShort" : "install.androidApk")) + '</p></div><div class="install-actions">' + (ios ? '<button type="button" class="primary-button" data-install-ios>' + esc(t("install.button")) + "</button>" : '<a class="primary-button" href="/android/friends.apk" download="Friends.apk">' + esc(t("install.apk")) + "</a>") + '<button type="button" class="text-button" data-install-dismiss>' + esc(t("install.dismiss")) + "</button></div></aside>";
  }
  // iPhone cannot install with one tap: show two clear steps with a picture and an arrow to the Safari bar.
  function showIosInstall() {
    document.querySelector("#ios-install")?.remove();
    const safari = isIosSafari();
    const bar = '<svg class="ios-bar" viewBox="0 0 320 64" role="img" aria-label="' + esc(t("install.barAlt")) + '"><rect x="6" y="10" width="308" height="46" rx="23" fill="#f2f2f7" stroke="#d1d1d6"/><rect x="40" y="22" width="190" height="22" rx="11" fill="#e5e5ea"/><circle cx="262" cy="33" r="17" fill="#2457d6"/><g fill="#fff"><circle cx="254" cy="33" r="2.2"/><circle cx="262" cy="33" r="2.2"/><circle cx="270" cy="33" r="2.2"/></g><path d="M20 33l8-7v14z" fill="#8e8e93"/></svg>';
    const html = safari
      ? '<h3>' + esc(t("install.sheetTitle")) + '</h3><ol class="ios-steps"><li><b>1</b><div><p>' + esc(t("install.step1")) + "</p>" + bar + '<div class="ios-arrow" aria-hidden="true">&#8595;</div></div></li><li><b>2</b><div><p>' + esc(t("install.step2")) + '</p><div class="ios-row" aria-hidden="true"><span class="ios-ico">&#9633;&#8593;</span><span>' + esc(t("install.homeScreen")) + "</span><span class=\"ios-plus\">+</span></div></div></li></ol>"
      : '<h3>' + esc(t("install.openSafari")) + "</h3><p>" + esc(t("install.openSafariText")) + '</p><button type="button" class="primary-button" data-ios-copy>' + esc(t("install.copyLink")) + "</button>";
    const el = document.createElement("div");
    el.id = "ios-install"; el.className = "ios-install"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    el.innerHTML = '<div class="ios-sheet">' + html + '<button type="button" class="outline-button" data-ios-close>' + esc(t("install.gotIt")) + "</button></div>";
    document.body.appendChild(el);
  }
  document.addEventListener("click", async e => {
    if (e.target.closest("[data-install-dismiss]")) {
      try { localStorage.setItem("friends.install.dismissed", "1"); } catch { /* storage may be blocked */ }
      e.target.closest(".install-card")?.remove();
    } else if (e.target.closest("[data-install-ios]")) {
      showIosInstall();
    } else if (e.target.closest("[data-ios-close]")) {
      document.querySelector("#ios-install")?.remove();
    } else if (e.target.closest("[data-ios-copy]")) {
      try { await navigator.clipboard.writeText(location.href.split("#")[0]); status(t("tests.copied")); } catch { /* copy by hand */ }
    } else if (e.target.closest("[data-install-now]") && deferredInstall) {
      deferredInstall.prompt();
      try { await deferredInstall.userChoice; } catch { /* ignore */ }
      deferredInstall = null;
    }
  });

  async function expertInviteBanner() {
    let tok = null;
    try { tok = sessionStorage.getItem("friends.expertInvite"); } catch { /* none */ }
    if (!tok) return;
    let d;
    try { d = await api("/v1/public/expert-invites/" + encodeURIComponent(tok)); } catch (x) { status(x.message, true); return; }
    const box = document.createElement("div");
    box.className = "card-cta partner-cta";
    box.innerHTML = "<div><strong>" + esc(t("partners.inviteTitle", { cat: t("expertCategory." + d.category) })) + "</strong><p>" + esc(t("partners.inviteText", { months: d.free_months })) + "</p></div>";
    content.prepend(box);
  }
  // ---------- Blogger links: ?ref=CODE&utm_* → free trial month after sign-in (first touch wins) ----------
  const INVITE_KEY = "friends.invite", TRIAL_KEY = "friends.trialClaimed";
  const SITE_URL = "https://friendscommunity.kz";
  // One working WhatsApp number for the whole team: a first message from the member opens a free 24-hour conversation window.
  const WA_URL = "https://wa.me/77010999592?text=" + encodeURIComponent("Здравствуйте! Я зарегистрировался(ась) в Friends.");
  function readInvite() { try { return JSON.parse(store.get(INVITE_KEY) || "null"); } catch { return null; } }
  const REFINV_KEY = "friends.refInv";
  function captureRefInvite() {
    const code = (new URLSearchParams(location.search).get("inv") || "").trim().toLowerCase();
    if (/^[a-z0-9]{4,20}$/.test(code) && !store.get(REFINV_KEY)) store.set(REFINV_KEY, code);
  }
  async function claimRefInvite() {
    const code = store.get(REFINV_KEY);
    if (!code) return;
    try { await api("/v1/me/invite/claim", { method: "POST", body: JSON.stringify({ code }) }); } catch { /* try again next time unless invalid */ }
    store.set(REFINV_KEY, "");
  }
  function captureInvite() {
    captureRefInvite();
    const q = new URLSearchParams(location.search);
    const ref = (q.get("ref") || q.get("b") || "").trim().toLowerCase() || null;
    const inv = { ref, utm_source: q.get("utm_source"), utm_medium: q.get("utm_medium"), utm_campaign: q.get("utm_campaign") };
    if (!inv.ref && !inv.utm_source) return;
    // A link with only utm tags keeps an earlier blogger code (and its free-month banner); the utm tags are updated.
    if (!inv.ref) { const old = readInvite(); if (old && old.ref) inv.ref = old.ref; }
    // an explicit newer link replaces an older stored one (the person opened this blogger's link last)
    store.set(INVITE_KEY, JSON.stringify(inv));
    if (ref) countRefVisit(ref);
  }
  // T309: /live/?ref=CODE links count a visit like the short link page does. The same per-day key as the landing
  // (fr_v_<code>_<YYYY-MM-DD>, same origin) so a person who came through the short link is not counted twice.
  function countRefVisit(raw) {
    const code = String(raw || "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (!code || APP === "admin") return;
    const key = "fr_v_" + code + "_" + new Date().toISOString().slice(0, 10);
    if (store.get(key)) return;
    store.set(key, "1");
    try { fetch(apiBase + "/v1/public/partners/" + encodeURIComponent(code) + "/visit", { method: "POST", keepalive: true }).catch(() => undefined); } catch { /* never blocks the app */ }
  }
  async function inviteBanner() {
    const inv = readInvite();
    if (!inv || !inv.ref || APP === "admin") return;
    let d;
    try { d = await api("/v1/public/partners/" + encodeURIComponent(inv.ref)); } catch { return; }
    if (document.querySelector(".trial-cta")) return;
    const box = document.createElement("div");
    box.className = "card-cta partner-cta trial-cta";
    box.innerHTML = "<div><strong>" + ic("gift", "ic-inline") + " " + esc(d.name && !/^\u0418\u0441\u0442\u043e\u0447\u043d\u0438\u043a/i.test(d.name) ? t("trial.invitedTitle", { name: d.name }) : t(FREE_TRIAL ? "trial.freeTitle" : "join.invitedTitle")) + "</strong><p>" + esc(FREE_TRIAL ? t("trial.invitedText", { days: d.trial_days }) : t("join.invitedText")) + "</p></div>";
    content.prepend(box);
  }
  let trialNotice = null;
  function showTrialNotice() {
    if (!trialNotice || document.querySelector(".trial-cta")) return;
    const box = document.createElement("div");
    box.className = "card-cta partner-cta trial-cta";
    box.innerHTML = "<div><strong>" + ic("gift", "ic-inline") + " " + esc(trialNotice.invited_by && !/^\u0418\u0441\u0442\u043e\u0447\u043d\u0438\u043a/i.test(trialNotice.invited_by) ? t("trial.invitedTitle", { name: trialNotice.invited_by }) : t("trial.freeTitle")) + "</strong><p>" + esc(t("trial.started", { date: day(trialNotice.trial_until) })) + "</p></div>";
    content.prepend(box);
  }
  async function claimTrial() {
    if (!FREE_TRIAL || APP === "admin" || store.get(TRIAL_KEY)) return;
    // Founder + analyst, 07.12: the free month opens right at quick entry (before, an unconfirmed number got no trial and hit the
    // «Доступ закончился» pay wall at once: 9 sign-ups in 7 days, 0 confirmations). The code is still asked before messages,
    // deals, contacts and payment (server hook on uv tokens + needVerify).
    const inv = readInvite() || {};
    try {
      const r = await api("/v1/me/trial", { method: "POST", body: JSON.stringify({ ref: inv.ref || null, utm_source: inv.utm_source || null, utm_medium: inv.utm_medium || null, utm_campaign: inv.utm_campaign || null }) });
      store.set(TRIAL_KEY, "1"); store.set(INVITE_KEY, ""); entCache = null;
      if (r.trial_until) { status(t("trial.started", { date: day(r.trial_until) })); trialNotice = r; }
    } catch (x) { if (x.status === 409) { store.set(TRIAL_KEY, "1"); store.set(INVITE_KEY, ""); } }
  }

  // ---------- 26.12 (owner): the platform left the site ----------
  // friendscommunity.kz is a presentation site now. /live/ stays only for people who already paid for a course or the year:
  // they sign in and see their courses. Chat, catalogue, ads, experts and tests are not shown. The full platform is kept in
  // the branch archive/platform-2026-12-26; the server, the accounts and the admin app are untouched.
  var ROOM = APP === "resident"; // var: used by code above and below during start-up
  const ROOM_VIEWS = ["learn", "books", "reads", "course", "lesson", "professions", "templates", "certificate", "profile", "settings"];
  const ROOM_TABS = ["learn", "books", "reads", "professions", "templates"];
  var roomCache = null; // { tk, has, full, tracks }
  async function roomAccess() {
    if (roomCache && roomCache.tk === token()) return roomCache;
    const a = await api("/v1/learn/access");
    roomCache = { tk: token(), full: !!a.access, tracks: a.tracks || [], has: !!(a.access || (a.tracks || []).length) };
    return roomCache;
  }
  /** The closed door: for guests (with the way in for buyers) and for a signed-in number with nothing bought. */
  function roomClosed(signedIn) {
    authBar();
    document.body.classList.add("room-closed");
    document.querySelector(".welcome")?.classList.add("is-compact");
    title.textContent = t("room.title");
    content.innerHTML = '<div class="empty-panel room-panel"><h2>' + esc(t("room.title")) + "</h2><p>" + esc(t("room.text")) + '</p><a class="primary-button" href="' + esc(SITE_URL + (I18N.getLocale() === "kk" ? "/kk/" : "/")) + '">' + esc(t("room.site")) + "</a></div>" +
      '<div class="empty-panel room-panel"><h2>' + esc(t(signedIn ? "room.noneTitle" : "room.buyersTitle")) + "</h2><p>" + esc(t(signedIn ? "room.noneText" : "room.buyersText")) + '</p><div class="receipt-actions">' +
      (signedIn ? '<a class="outline-button" target="_blank" rel="noopener noreferrer" href="' + esc("https://wa.me/" + HELP_WA + "?text=" + encodeURIComponent(t("room.waMsg"))) + '">' + esc(t("room.wa")) + '</a><button type="button" class="text-button" data-view="settings">' + esc(t("nav.settings")) + "</button>"
        : '<button type="button" class="outline-button" id="room-login">' + esc(t("room.login")) + "</button>") + "</div></div>";
    document.querySelector("#room-login")?.addEventListener("click", () => { atrack("click", "room-login"); login({ what: t("room.loginWhat") }); });
  }
  /** «Мои курсы»: only what this person paid for, no offers. */
  async function roomHome() {
    const a = await roomAccess(), has = k => a.full || a.tracks.includes("all") || a.tracks.includes(k);
    const d = await api("/v1/learn/courses");
    await loadCovers();
    const items = scoped(d.items).filter(c => a.full || !c.locked);
    const routes = catalogScope === "books" ? "" : [["mini-mba", "entrepreneur"], ["restaurateur", "restaurateur"]].filter(x => has(x[0])).map(x =>
      '<div class="card-cta"><div><strong>' + esc(t("feat." + (x[1] === "entrepreneur" ? "minimba" : x[1]) + ".name")) + '</strong></div><button type="button" class="primary-button" data-room-prof="' + x[1] + '">' + esc(t("room.open")) + "</button></div>").join("");
    const draw = () => {
      const cards = items.filter(catalogMatch).map(c => '<article class="invoice-card course-card">' + courseCover(c) + "<h3>" + esc(c.title) + "</h3><small>" + esc(t("learn.meta", { lessons: c.lesson_count, minutes: c.duration_min })) + "</small>" + progressBar(c.completed_count, c.lesson_count) +
        '<div class="receipt-actions"><button class="primary-button" data-course="' + esc(c.slug) + '">' + esc(t(c.completed_count ? (c.completed_count >= c.lesson_count ? "learn.review" : "learn.continue") : "learn.start")) + "</button></div></article>").join("");
      content.innerHTML = routes + catalogTools(items) + '<div class="course-grid">' + (cards || '<p class="muted">' + esc(t("learn.nothingFound")) + "</p>") + "</div>";
      content.querySelectorAll("[data-course]").forEach(b => b.addEventListener("click", () => { learnCourse = b.dataset.course; render("course"); }));
      content.querySelectorAll("[data-room-prof]").forEach(b => b.addEventListener("click", () => { profOpen = b.dataset.roomProf; render("professions"); }));
      wireCatalog(draw);
    };
    draw();
  }

  /** The admin app for someone who is not signed in: only the way in, no showcase and no prices. */
  function adminDoor() {
    authBar();
    document.body.classList.add("room-closed");
    title.textContent = t("login.sms");
    content.innerHTML = '<div class="empty-panel room-panel"><h2>Friends Admin</h2><div class="receipt-actions"><button type="button" class="primary-button" id="room-login">' + esc(t("login.sms")) + "</button></div></div>";
    document.querySelector("#room-login")?.addEventListener("click", () => login());
  }

  function signedOut() {
    roomCache = null;
    if (ROOM) return roomClosed(false);
    return adminDoor();
    authBar();
    setHeading("overview"); document.querySelector(".welcome")?.classList.add("is-compact"); // the guest page opens with its own headline
    setTimeout(() => { expertInviteBanner(); inviteBanner(); }, 0);
    // Owner, 25.12: a calm first screen. What it is, how people talk here, two tariffs, one way in. Everything else (sections,
    // tests, courses, books) is one tap below and nothing was removed.
    const more = (id, title, note, body) => '<details class="guest-more" id="' + id + '"><summary><b>' + esc(title) + "</b><small>" + esc(note) + "</small></summary>" + body + "</details>";
    content.innerHTML = (featAccess = null, guestHero()) + exampleChat() + '<section class="guest-block" id="guest-tariffs"><h3>' + esc(t("join.stepsTitle")) + "</h3>" + joinSteps() + "</section>" +
      more("guest-sections", t("feat.title"), t("guest.moreSections"), featTiles()) +
      more("guest-library", t("guestLib.title"), t("guest.moreLibrary"), '<div id="guest-lib-slot"></div>') +
      '<div class="empty-panel login-panel"><h2>' + esc(t("login.title")) + "</h2><p>" + esc(t("login.text")) + '</p><div class="login-actions"><button class="outline-button" id="login-main">' + esc(t("login.sms")) + "</button></div>" +
      (ownAuth ? "" : '<div class="demo-note">' + esc(t("login.note")) + "</div>") + "</div>" + installCard();
    const enter = () => { atrack("click", "reg-open"); login(); };
    document.querySelector("#login-main").addEventListener("click", enter);
    content.querySelector("#guest-login")?.addEventListener("click", enter);
    content.querySelectorAll("[data-join]").forEach(x => x.addEventListener("click", () => { atrack("click", "join-" + x.dataset.join); trackFlush(); }));
    content.querySelector(".guest-wa")?.addEventListener("click", () => { atrack("click", "hero-wa"); trackFlush(); });
    content.querySelectorAll(".guest-more").forEach(d => d.addEventListener("toggle", () => { if (d.open) { leadEngaged = true; atrack("click", d.id); } }));
    atrack("view", "guest");
    showcase();
    return libraryPreview();
  }
  /** Tariffs lead to the payment form on the home page: the person leaves a name and a number, then pays in Kaspi. */
  const joinUrl = plan => SITE_URL + (I18N.getLocale() === "kk" ? "/kk/" : "/") + "?t=" + plan + "#pay";
  function guestHero() {
    const plan = (id, price, per, text, cls) => '<a class="guest-plan ' + cls + '" data-join="' + id + '" href="' + esc(joinUrl(id)) + '"><span class="guest-plan-name">' + esc(t("join.plan." + id)) + "</span><b>" + esc(money(price)) + "</b><small>" + esc(per) + "</small><span>" + esc(text) + '</span><em>' + esc(t("join.choose")) + "</em></a>";
    return '<section class="guest-hero" aria-labelledby="guest-title"><p class="eyebrow">' + esc(t("guest.eyebrow")) + '</p><h2 id="guest-title">' + esc(t("guest.title")) + "</h2><p>" + esc(t("guest.text")) + '</p><p class="login-counts" hidden></p><div class="guest-plans">' +
      plan("online", PRICES.resident.price, t("join.perYear"), t("join.onlineShort"), "is-first") + plan("fokus", PRICES.focus.price, t("join.perTwo"), t("join.fokusShort"), "") + "</div>" +
      '<div class="guest-links"><button type="button" class="text-button" id="guest-login">' + esc(t("guest.login")) + '</button><a class="text-button guest-wa" target="_blank" rel="noopener noreferrer" href="' + esc("https://wa.me/" + HELP_WA + "?text=" + encodeURIComponent(t("guest.waMsg"))) + '">' + esc(t("guest.wa")) + "</a></div></section>";
  }
  /** An invented dialogue that shows how residents help each other. Labelled as an example: no real people, chats or messages. */
  function exampleChat() {
    const msg = (who, n, mine) => '<li class="ex-msg' + (mine ? " mine" : "") + '"><small>' + esc(t("ex.who" + who)) + "</small><p>" + esc(t("ex.m" + n)) + "</p></li>";
    return '<section class="guest-block ex-chat" aria-labelledby="ex-title"><h3 id="ex-title">' + esc(t("ex.title")) + '</h3><p class="ex-label">' + esc(t("ex.label")) + '</p><ul>' + msg(1, 1, false) + msg(2, 2, true) + msg(3, 3, true) + msg(1, 4, false) + '</ul><p class="muted">' + esc(t("ex.note")) + "</p></section>";
  }
  // ---------- The number on the first screen (owner, 06.12: of 18 devices only 5 registered, most left the first screen) ----------
  // One field with the +7 mask and the free offer as the reason. The number goes through the same quick sign-up as the
  // dialog (no SMS), so the link source (s / utm_source / ref) is recorded as before. A small bottom sheet asks once per
  // device after ~25 s on the first screen or when the person leaves the tab.
  const LEAD_SHEET_KEY = "friends.leadSheet", LEAD_SHEET_MS = 25000;
  const leadWaUrl = () => "https://wa.me/" + HELP_WA + "?text=" + encodeURIComponent(t("lead.waMsg"));
  function leadFormHtml(src) {
    const id = "lead-phone-" + src;
    return '<form class="lead-form" novalidate data-lead="' + src + '"><label class="lead-label" for="' + id + '">' + esc(t("lead.label")) + "</label>" +
      '<input class="auth-input lead-input" id="' + id + '" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 700 000 00 00" value="+7 ">' +
      '<p class="auth-error" hidden></p><button type="submit" class="primary-button lead-go">' + esc(t("lead.btn")) + "</button>" +
      '<p class="lead-consent">' + esc(t("lead.consent")) + "</p></form>";
  }
  // Only real Kazakhstan mobile numbers on these fields: operator codes, no 7777777777 / 1234567 (coordinator, 06.12).
  const KZ_MOBILE = ["700", "701", "702", "705", "706", "707", "708", "747", "771", "775", "776", "777", "778"];
  function leadPhoneOk(v) {
    const m = /^\+7(\d{10})$/.exec(v);
    if (!m || !KZ_MOBILE.includes(m[1].slice(0, 3))) return false;
    const d = m[1];
    if (/^(\d)\1+$/.test(d) || /^(\d)\1+$/.test(d.slice(3))) return false;
    // seven or more digits in a row going up or down by one (1234567, 9876543)
    let up = 1, down = 1;
    for (let i = 1; i < d.length; i++) {
      up = +d[i] === +d[i - 1] + 1 ? up + 1 : 1;
      down = +d[i] === +d[i - 1] - 1 ? down + 1 : 1;
      if (up >= 7 || down >= 7) return false;
    }
    return true;
  }
  function leadHero() {
    return '<section class="lead-hero" id="lead-hero" aria-labelledby="lead-title"><p class="eyebrow">' + esc(t("lead.eyebrow")) + '</p><h2 id="lead-title">' + esc(t("lead.title")) + "</h2>" + leadFormHtml("hero") +
      '<div class="lead-more"><button type="button" class="outline-button lead-mba">' + esc(t("lead.heroMba")) + '</button><a class="outline-button lead-wa lead-hero-wa" target="_blank" rel="noopener noreferrer" href="' + esc(leadWaUrl()) + '">' + esc(t("lead.heroWa")) + "</a></div></section>";
  }
  /** A small sticky bar at the bottom of the first screen: never covers the content, one tap goes to the number field. */
  const leadBar = () => '<div class="lead-bar"><span>' + esc(t("lead.barText")) + '</span><button type="button" class="primary-button lead-bar-go">' + esc(t("lead.barBtn")) + "</button></div>";
  /** Wires the mask and the submit of one lead form; before() runs once the number is valid (the sheet closes itself). */
  function bindLeadForm(root, src, before, what) {
    const form = root && root.querySelector(".lead-form");
    if (!form) return;
    const input = form.querySelector("input"), err = form.querySelector(".auth-error");
    phoneInput(input, () => { err.hidden = true; });
    let opened = false;
    input.addEventListener("focus", () => {
      if (!opened) { opened = true; atrack("signup", "form-open"); }
      // the caret goes after «+7 », so the digits are typed after the prefix
      const end = () => { try { const n = input.value.length; input.setSelectionRange(n, n); } catch { /* not a text field */ } };
      end(); setTimeout(end, 0);
    });
    form.addEventListener("submit", e => {
      e.preventDefault();
      const v = phoneValue(input.value);
      if (!leadPhoneOk(v)) { err.textContent = t("lead.phoneCheck"); err.hidden = false; atrack("signup", "lead-invalid"); input.focus(); return; }
      atrack("signup", src + "-submit");
      leadSheetDone();
      if (before) before();
      login({ phone: v, what: what || t("lead.whatAll") });
    });
  }
  let leadTimer = null;
  const leadSheetSeen = () => { try { return localStorage.getItem(LEAD_SHEET_KEY) === "1"; } catch { return true; } };
  function leadSheetDone() { clearTimeout(leadTimer); try { localStorage.setItem(LEAD_SHEET_KEY, "1"); } catch { /* storage off */ } }
  /** The sheet may show only to a guest on the first screen, with no other dialog open and not while typing the number. */
  function leadSheetCan() {
    return APP === "resident" && !token() && !leadSheetSeen() && !!document.querySelector(".lead-hero") && !document.querySelector(".auth-overlay, .lead-sheet") &&
      !document.body.classList.contains("candidate-mode") && !(document.activeElement && document.activeElement.classList && document.activeElement.classList.contains("lead-input"));
  }
  function leadSheetArm() {
    clearTimeout(leadTimer);
    if (APP !== "resident" || leadSheetSeen()) return;
    // Owner 08.12: the sheet popped up before people had looked at anything (24 of 82 visits) and they left. Now it never
    // shows on its own: only after the guest has opened something (a test, a course, a book), and not on leaving.
    const forced = Number(window.FRIENDS_LEAD_SHEET_MS) || 0;
    leadTimer = setTimeout(() => { if (forced || leadEngaged) leadSheet("timer"); }, forced || LEAD_SHEET_MS);
  }
  function leadSheet(why) {
    if (!leadSheetCan()) return;
    leadSheetDone();
    atrack("signup", "sheet-shown");
    if (why === "leave") trackFlush();
    const wrap = document.createElement("div");
    wrap.className = "lead-sheet-wrap";
    wrap.innerHTML = '<div class="lead-sheet" role="dialog" aria-modal="false" aria-labelledby="lead-sheet-title"><button type="button" class="lead-x" aria-label="' + esc(t("lead.close")) + '">' + ic("lead-x") + "</button>" +
      '<h3 id="lead-sheet-title">' + esc(t("lead.sheetTitle")) + "</h3>" + leadFormHtml("sheet") +
      '<a class="outline-button lead-wa" target="_blank" rel="noopener noreferrer" href="' + esc(leadWaUrl()) + '">' + esc(t("lead.waBtn")) + "</a></div>";
    document.body.appendChild(wrap);
    const close = () => wrap.remove();
    wrap.querySelector(".lead-x").addEventListener("click", () => { atrack("signup", "sheet-close"); close(); });
    wrap.addEventListener("click", e => { if (e.target === wrap) { atrack("signup", "sheet-close"); close(); } });
    wrap.querySelector(".lead-wa").addEventListener("click", () => { atrack("click", "sheet-wa"); trackFlush(); });
    bindLeadForm(wrap, "sheet", close);
  }
  // ---------- Guest preview (owner, 06.12): everything is visible without a number; the gift offer comes at the end of a preview ----------
  /** «Register and get for free: <what>» with the phone field. pending() remembers what to open right after the number. */
  function giftOffer(what, pending) {
    if (document.querySelector(".gift-card")) return;
    atrack("signup", "gift-shown");
    const dlg = authDialog('<div class="gift-card"><p class="eyebrow">' + esc(t("gift.eyebrow")) + "</p><h3>" + esc(t("gift.title", { what })) + "</h3>" + leadFormHtml("gift") +
      '<button type="button" class="text-button" data-x>' + esc(t("gift.later")) + "</button></div>");
    dlg.q("[data-x]").addEventListener("click", () => { atrack("signup", "gift-close"); dlg.close(); });
    bindLeadForm(dlg.root, "gift", () => { if (pending) pending(); dlg.close(); }, what);
    setTimeout(() => dlg.q(".lead-input")?.focus(), 60);
  }
  /** A guest preview screen: course, lesson or test, read from the public endpoints. */
  async function guestPreview(view) {
    authBar();
    setHeading(view === "lesson" ? "course" : view);
    status("");
    clearTimeout(leadTimer);
    document.querySelector(".lead-sheet-wrap")?.remove();
    content.innerHTML = '<div class="loading-panel">' + esc(t("common.loading")) + "</div>";
    atrack("view", "preview-" + view);
    try {
      await RENDERERS[view]();
      content.insertAdjacentHTML("afterbegin", '<button type="button" class="text-button guest-back">' + esc(t("gift.back")) + "</button>");
      content.querySelector(".guest-back").addEventListener("click", () => { learnCourse = null; learnLesson = null; testSlug = null; guestProf = null; render("overview"); });
      window.scrollTo(0, 0);
    } catch (e) {
      if (e.code === "signup_required") { giftFor(); return; }
      await signedOut();
      status(e.message, true);
    }
  }
  const isGuestPreview = view => false && !token() && APP === "resident" && ((view === "course" && !!learnCourse) || (view === "lesson" && !!learnLesson) || (view === "test" && !!testSlug));
  const courseGift = title => /^mini-mba/.test(String(learnCourse || "")) ? t("gift.mba") : t(/^book-/.test(String(learnCourse || "")) ? "gift.book" : "gift.course", { title });
  /** The gift at the end of a course preview: after the number the same course opens. */
  var guestProf = null; // { id, what }: the guest came to this course from a profession route (Mini-MBA and others)
  function giftFor(title) {
    const slug = learnCourse, gp = guestProf;
    if (gp) { giftOffer(gp.what, () => { profOpen = gp.id; pendingView = "professions"; }); return; }
    giftOffer(courseGift(title || t("lead.whatCourse")), () => { pendingCourse = slug; });
  }
  /** Profession route (Mini-MBA and others) for a guest, from professions.json: modules are visible, the first one opens as a preview. */
  async function profPreview(id) {
    const p = await featProf(id);
    if (!p) { login({ what: t("lead.whatProf") }); return; }
    const L = x => (x && (x[I18N.getLocale()] || x.ru)) || "";
    const mods = Array.isArray(p.modules) ? p.modules : [];
    const free = (p.offer && p.offer.free_modules) || 1;
    const what = id === "entrepreneur" ? t("gift.mba") : t("gift.prof", { title: L(p.title) });
    const sells = p.offer && p.offer.price && p.offer.pay_url;
    authBar(); setHeading("professions"); status(""); clearTimeout(leadTimer);
    atrack("view", "preview-prof");
    if (p.offer && p.offer.price) atrack("view", "price-prof");
    content.innerHTML = '<button type="button" class="text-button guest-back">' + esc(t("gift.back")) + "</button>" +
      panel(L(p.title), L(p.desc), (sells ? '<button type="button" class="primary-button" data-pv-pay>' + esc(t("prof.buyFor", { sum: money(p.offer.price) })) + "</button>" : "") + '<h3>' + esc(t("prof.steps")) + '</h3><ol class="lesson-list">' + mods.map((m, mi) => {
        const slug = (m.courses || [])[0], open = mi === 0 && slug;
        return '<li class="lesson-row' + (open ? "" : " locked") + '"><button type="button" class="lesson-link" ' + (open ? 'data-pv-course="' + esc(slug) + '"' : sells && mi >= free ? "data-pv-pay" : "data-pv-gift") + '><span class="lesson-num" aria-hidden="true">' + (open ? mi + 1 : ic("lock")) + "</span><span><strong>" + esc(L(m.title) || t("prof.modTest", { n: mi + 1 })) + "</strong><small>" + esc(open ? t("gift.previewFree") : mi < free ? t("gift.afterNumber") : t("prof.payLocked") + (p.offer && p.offer.price ? " · " + money(p.offer.price) : "")) + "</small></span></button></li>";
      }).join("") + "</ol>" +
      (sells ? priceBox({ title: L(p.title), old: p.offer.old, price: p.offer.price, badge: t("prof.offerFree"), note: mbaNote(p.offer), url: p.offer.pay_url, item: L(p.title) + ": " + money(p.offer.price) }).replace('class="price-box"', 'class="price-box" id="prof-pay"') + '<p class="muted access-manual">' + esc(t("access.manual")) + "</p>" : "") +
      '<div class="card-cta gift-cta"><div><strong>' + esc(t("gift.title", { what })) + '</strong></div><button type="button" class="' + (sells ? "outline-button" : "primary-button") + '" data-pv-gift>' + esc(t("gift.cta")) + "</button></div>");
    const toPay = () => document.querySelector("#prof-pay")?.scrollIntoView({ behavior: "smooth", block: "center" });
    content.querySelectorAll("[data-pv-pay]").forEach(x => x.addEventListener("click", () => { atrack("click", "prof-pay"); toPay(); }));
    content.querySelector(".guest-back").addEventListener("click", () => { guestProf = null; render("overview"); });
    content.querySelectorAll("[data-pv-course]").forEach(b => b.addEventListener("click", () => { guestProf = { id, what }; learnCourse = b.dataset.pvCourse; learnLesson = null; render("course"); }));
    content.querySelectorAll("[data-pv-gift]").forEach(b => b.addEventListener("click", () => giftOffer(what, () => { profOpen = id; pendingView = "professions"; })));
    window.scrollTo(0, 0);
    if (sells && new URLSearchParams(location.search).get("p") === "pay") setTimeout(toPay, 300); // «Оплатить» on an ad page
  }
  var pendingAnswers = null; // a guest's test answers: the result is computed right after the number
  // Guests see the library before signing in (owner, 05.12): covers are tappable, a tap asks for the phone and opens that book right after.
  var pendingQuiz = null; // var: set in boot() before this line runs
  var pendingCourse = null; // var: afterSignIn may run before this line during start-up
  const GUEST_QUIZZES = ["strengths", "entrepreneur-potential", "money-mindset", "leadership-style", "stress-burnout", "emotional-intelligence", "decision-style", "logic-iq"];
  var pendingView = null; // var: afterSignIn may run before this line during start-up
  // Chat statuses imported as "niche" are often greetings or emoji; show them only when they read like a business line.
  const cleanNiche = v => { const x = String(v || "").trim(); return x && x.length <= 70 && !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(x) ? x : ""; };
  async function libraryPreview() {
    const get = async u => { try { return await (await fetch(u)).json(); } catch { return {}; } };
    const [books, courses, profs] = await Promise.all([get("covers/manifest.json"), get("covers-course/manifest.json"), get("professions.json"), loadFreeBooks()]);
    const panel = document.querySelector(".login-panel");
    if (!panel || token() || document.querySelector(".guest-lib")) return; // the guest screen can be drawn twice in a row (a wrong link)
    const b = Object.entries(books), c = Object.entries(courses), pr = Array.isArray(profs) ? profs : [];
    if (!b.length && !c.length) return;
    const lang = ["kk", "en"].includes(I18N.getLocale()) ? I18N.getLocale() : "ru";
    const L = o => (o && (o[lang] || o.ru)) || "";
    const pick = (arr, n) => arr.slice().sort(() => Math.random() - 0.5).slice(0, n);
    const card = ([slug, src]) => '<button type="button" class="guest-lib-card" aria-label="' + esc(t("guestLib.open")) + '" data-guest-course="' + esc(slug) + '"><img src="' + esc(src) + '" alt="" loading="lazy" decoding="async"></button>';
    const prof = p => '<button type="button" class="guest-lib-card" aria-label="' + esc(L(p.title)) + '" data-guest-prof="' + esc(p.id) + '"><img src="covers-prof/' + esc(p.id) + '.jpg" alt="" loading="lazy" decoding="async"></button>';
    const quiz = q => '<button type="button" class="guest-quiz" data-guest-quiz="' + esc(q) + '">' + esc(t("guestLib.quiz." + q)) + "</button>";
    const box = document.createElement("section");
    box.className = "guest-lib";
    box.innerHTML = "<h3>" + esc(t("guestLib.title")) + '</h3><p class="muted">' + esc(t("guestLib.text", { books: b.length, courses: c.length, profs: pr.length })) + "</p>" +
      (freeBooks && freeBooks.length ? "<h4>" + esc(t("fbooks.shelfGuest", { n: freeBooks.length })) + '</h4><div class="guest-lib-row fb-guest">' + fbSorted().map(fbCard).join("") + "</div>" : "") +
      (pr.length ? "<h4>" + esc(t("guestLib.profs")) + '</h4><div class="guest-lib-row">' + pick(pr, 10).map(prof).join("") + "</div>" : "") +
      "<h4>" + esc(t("guestLib.quizzes")) + '</h4><div class="guest-quiz-row">' + GUEST_QUIZZES.map(quiz).join("") + "</div>" +
      "<h4>" + esc(t("guestLib.courses")) + '</h4><div class="guest-lib-row">' + pick(c, 10).map(card).join("") + "</div>" +
      "<h4>" + esc(t("guestLib.books")) + '</h4><div class="guest-lib-row">' + pick(b, 12).map(card).join("") + "</div>" +
      COLLECTIONS.slice(0, 5).map(col => { const list = col.books.map(x => ["book-" + x, books["book-" + x]]).filter(x => x[1]); return list.length >= 3 ? "<h4>" + esc(t("lib.col." + col.key)) + '</h4><div class="guest-lib-row">' + list.map(card).join("") + "</div>" : ""; }).join("") +
      '<button type="button" class="primary-button" id="guest-lib-open">' + esc(t("guestLib.cta")) + "</button>";
    const slot = document.querySelector("#guest-lib-slot");
    if (slot) slot.replaceWith(box); else panel.after(box);
    box.querySelectorAll("[data-guest-course]").forEach(x => x.addEventListener("click", () => { const slug = x.dataset.guestCourse; atrack("click", /^book-/.test(slug) ? "lib-book" : "lib-course"); guestProf = null; learnCourse = slug; learnLesson = null; render("course"); }));
    box.querySelectorAll("[data-guest-quiz]").forEach(x => x.addEventListener("click", () => { atrack("click", "lib-quiz"); testSlug = x.dataset.guestQuiz; testResult = null; render("test"); }));
    box.querySelectorAll("[data-guest-prof]").forEach(x => x.addEventListener("click", () => { atrack("click", "lib-prof"); profPreview(x.dataset.guestProf); }));
    box.querySelector("#guest-lib-open").addEventListener("click", () => { pendingCourse = null; atrack("click", "lib-open"); login({ what: t("lead.whatLib") }); });
  }
  // «Лица Friends»: members who agreed to be shown, visible to guests before sign-in.
  function socialHref(v) {
    const s = String(v || "").trim();
    if (/^@?[A-Za-z0-9._]{2,30}$/.test(s)) return "https://instagram.com/" + s.replace(/^@/, "");
    return /^https:\/\//i.test(s) ? s : "";
  }
  async function showcase() {
    let items = [], counts = null;
    try { const r = await fetch(apiBase + "/v1/public/showcase"); if (r.ok) { const j = await r.json(); items = j.items || []; counts = j.counts || null; } } catch { return; }
    const panel = document.querySelector(".login-panel");
    if (!panel || token()) return;
    const c = document.querySelector(".guest-hero .login-counts");
    if (c && counts && counts.residents > 1) { c.textContent = t("showcase.counts", { n: counts.residents, ads: counts.ads }); c.hidden = false; }
    if (!items.length || document.querySelector(".showcase")) return; // the guest screen can be drawn twice in a row (a wrong link)
    const box = document.createElement("section");
    box.className = "showcase";
    box.innerHTML = "<h3>" + esc(t("showcase.title")) + '</h3><p class="muted">' + esc(t("showcase.text")) + '</p><div class="showcase-grid">' +
      items.map((m) => {
        const href = socialHref(m.social_url);
        const ava = m.avatar_url && /^https:\/\//.test(m.avatar_url) ? '<img src="' + esc(m.avatar_url) + '" alt="" loading="lazy">' : '<span class="showcase-ini" aria-hidden="true">' + esc(String(m.name || "?").charAt(0)) + "</span>";
        const inner = ava + "<b>" + esc(m.name || "") + "</b>" + (m.headline ? "<small>" + esc(m.headline) + "</small>" : "");
        return href ? '<a class="showcase-card" href="' + esc(href) + '" target="_blank" rel="noopener">' + inner + "</a>" : '<div class="showcase-card">' + inner + "</div>";
      }).join("") + "</div>";
    panel.before(box);
  }

  const field = (label, name, value = "", type = "text", attrs = "") =>
    '<label class="field"><span>' + esc(label) + '</span><input name="' + esc(name) + '" type="' + type + '" value="' + esc(value) + '" ' + attrs + "></label>";
  const area = (label, name, value = "") =>
    '<label class="field"><span>' + esc(label) + '</span><textarea name="' + name + '" rows="4">' + esc(value) + "</textarea></label>";
  const option = (value, labelText, selected) => '<option value="' + esc(value) + '"' + (selected ? " selected" : "") + ">" + esc(labelText) + "</option>";
  function panel(h, desc, body) {
    return '<div class="section-heading"><div><h2>' + esc(h) + '</h2><p class="muted">' + esc(desc || "") + '</p></div></div><div class="empty-panel">' + body + "</div>";
  }

  const NEED_TOPICS = ["clients", "partners", "money", "team", "knowledge", "contacts", "promotion", "community"];
  // «Атмосфера»: real event videos on the Friends tab — big top video, shelves by format, 3 cards per screen, scroll for all.
  const ATMOS = { hero: "a11", shelves: [["masterminds", ["a06", "a07", "a17", "a02", "a09"]], ["tours", []], ["speakers", ["a01", "a05", "a08", "a10", "a18", "a13", "a16", "c13", "d04", "d05", "d06", "d07", "e04", "e05", "e06", "e07", "e08"]], ["sport", ["c01", "c02", "c03", "c04", "c05", "c06", "c07", "c08", "c09", "c10", "e09"]], ["reviews", ["f01", "d01", "f02", "b01", "f03", "d02", "f04", "b02", "f05", "d03", "f06", "a12", "f07", "c11", "f08", "c12", "f09", "e01", "f10", "e02", "f11", "e03", "f12", "f13", "f14", "f15", "f16", "f17", "f18", "f19", "f20", "f21", "f22", "f23", "f24", "f25"]]] };
  // 05.12: each shelf is an endless strip; rows alternate direction (1st to the right, 2nd to the left, ...). Tap opens the viewer; touch pauses.
  function atmosHtml() {
    const base = "atmos/";
    const card = id => '<button type="button" class="atm-card" data-atm="' + id + '" style="background-image:url(' + base + id + '.jpg)" aria-label="' + esc(t("atm.play")) + '"><span class="atm-play" aria-hidden="true"></span></button>';
    const strip = ids => ids.concat(ids).map(card).join("");
    return '<section class="atm" aria-labelledby="atm-title"><video class="atm-hero" controls playsinline preload="none" poster="' + base + ATMOS.hero + '.jpg" src="' + base + ATMOS.hero + '.mp4"></video>' +
      '<h2 id="atm-title">' + esc(t("atm.title")) + '</h2><p class="atm-sub">' + esc(t("atm.sub")) + "</p>" +
      ATMOS.shelves.filter(sh => sh[1].length).map((sh, k) => '<h3>' + esc(t("atm." + sh[0])) + '</h3><div class="atm-row atm-marq' + (k % 2 === 0 ? " rev" : "") + '"><div class="atm-move" style="animation-duration:' + (sh[1].length * 4 + 14) + 's">' + strip(sh[1]) + "</div></div>").join("") + "</section>";
  }
  // 06.12: on iPhone the CSS marquee (.atm-move) stood still; the strips are now moved from JS through scrollLeft (finger scroll stays).
  // Content is doubled, so at half the width we jump back seamlessly; touch pauses, resumes 2 s after release; off-screen rows stop.
  const atmRows = new Set();
  let atmRaf = 0;
  const atmIO = "IntersectionObserver" in window ? new IntersectionObserver(es => { es.forEach(e => { if (e.target._atm) e.target._atm.vis = e.isIntersecting; }); atmKick(); }) : null;
  function atmKick() { if (!atmRaf) atmRaf = requestAnimationFrame(atmTick); }
  function atmTick() {
    atmRaf = 0;
    const now = performance.now();
    let live = false;
    atmRows.forEach(r => {
      if (!r.isConnected) { atmRows.delete(r); atmIO && atmIO.unobserve(r); return; }
      const s = r._atm;
      if (!s.vis) return;
      live = true;
      if (s.hold || now < s.until) return;
      const mv = r.firstElementChild;
      const period = mv ? (mv.scrollWidth + 8) / 2 : 0;
      if (period <= r.clientWidth / 2) return;
      if (s.sync || s.pos == null) { s.pos = s.sync ? r.scrollLeft : (s.dir < 0 ? period : 0); s.sync = false; }
      s.pos += s.dir * 0.4;
      if (s.pos >= period) s.pos -= period;
      if (s.pos <= 0) s.pos += period;
      r.scrollLeft = s.pos;
    });
    if (live) atmKick();
  }
  function atmMarqInit() {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelectorAll(".atm-marq:not(.atm-js)").forEach(r => {
      r.classList.add("atm-js");
      const mv = r.firstElementChild;
      if (mv) { mv.style.animation = "none"; mv.style.webkitAnimation = "none"; mv.style.transform = "none"; }
      r.style.overflowX = "auto";
      r._atm = { dir: r.classList.contains("rev") ? -1 : 1, pos: null, vis: !atmIO, hold: false, until: 0, sync: false };
      const hold = () => { r._atm.hold = true; };
      const free = () => { r._atm.hold = false; r._atm.until = performance.now() + 2000; r._atm.sync = true; atmKick(); };
      r.addEventListener("touchstart", hold, { passive: true });
      r.addEventListener("pointerdown", hold);
      ["touchend", "touchcancel", "pointerup", "pointercancel"].forEach(ev => r.addEventListener(ev, free, { passive: true }));
      atmRows.add(r);
      atmIO && atmIO.observe(r);
    });
    atmKick();
  }
  let atmMoQueued = false;
  new MutationObserver(() => { if (atmMoQueued) return; atmMoQueued = true; requestAnimationFrame(() => { atmMoQueued = false; if (document.querySelector(".atm-marq:not(.atm-js)")) atmMarqInit(); }); }).observe(document.body, { childList: true, subtree: true });
  // Tapping a card opens a clean fullscreen viewer (9:16, sound on, close, prev/next, swipe); the shelf cards never resize.
  function atmViewer(ids, i) {
    document.querySelector(".atm-view")?.remove();
    const box = document.createElement("div");
    box.className = "atm-view"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", t("atm.title"));
    box.innerHTML = '<video class="atm-view-v" controls playsinline webkit-playsinline preload="auto"></video>' +
      '<button type="button" class="atm-x" aria-label="' + esc(t("stories.close")) + '">\u00d7</button>' +
      '<button type="button" class="atm-nav atm-prev" aria-label="\u2039">\u2039</button><button type="button" class="atm-nav atm-next" aria-label="\u203a">\u203a</button>';
    const v = box.querySelector("video");
    const show = k => { i = (k + ids.length) % ids.length; v.poster = "atmos/" + ids[i] + ".jpg"; v.src = "atmos/" + ids[i] + ".mp4"; v.muted = false; v.play().catch(() => {}); box.querySelector(".atm-prev").hidden = box.querySelector(".atm-next").hidden = ids.length < 2; };
    const close = () => { v.pause(); box.remove(); document.removeEventListener("keydown", key); document.body.style.overflow = ""; };
    const key = e => { if (e.key === "Escape") close(); else if (e.key === "ArrowRight") show(i + 1); else if (e.key === "ArrowLeft") show(i - 1); };
    box.querySelector(".atm-x").addEventListener("click", close);
    box.querySelector(".atm-prev").addEventListener("click", () => show(i - 1));
    box.querySelector(".atm-next").addEventListener("click", () => show(i + 1));
    v.addEventListener("ended", () => { if (ids.length > 1) show(i + 1); });
    let sx = null;
    box.addEventListener("touchstart", e => { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1)); });
    document.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    document.body.appendChild(box);
    show(i);
    box.querySelector(".atm-x").focus();
  }
  document.addEventListener("click", e => {
    const c = e.target.closest && e.target.closest(".atm-card");
    if (!c) return;
    const row = c.closest(".atm-row");
    const ids = row ? [...new Set([...row.querySelectorAll(".atm-card")].map(x => x.dataset.atm))] : [c.dataset.atm];
    atmViewer(ids, Math.max(0, ids.indexOf(c.dataset.atm)));
  });
  async function overview() {
    let p = null, n = { items: [], unread_count: 0 }, inv = { items: [] };
    try { p = await api("/v1/me/profile"); } catch (e) { if (e.status !== 404) throw e; }
    profile = p;
    try { n = await api("/v1/me/notifications?limit=5"); } catch { /* optional widget */ }
    try { inv = await api("/v1/me/invoices?limit=5"); } catch { /* optional widget */ }
    let bdays = [], news = [];
    try { bdays = (await api("/v1/birthdays?days=7")).items || []; } catch { /* optional widget */ }
    try { news = (await api("/v1/announcements?kind=news&limit=3")).items || []; } catch { /* optional widget */ }
    let biz = [];
    try { biz = (await api("/v1/news?limit=8")).items || []; } catch { /* optional widget */ }
    let fbPending = [];
    try { fbPending = (await api("/v1/me/feedback-pending")).items || []; } catch { /* optional widget */ }
    const ctaHidden = k => { try { return !!localStorage.getItem("friends.ctaHide." + k); } catch { return false; } };
    const ctaX = k => '<button type="button" class="cta-close" data-cta-hide="' + esc(k) + '" aria-label="' + esc(t("common.close")) + '">&times;</button>';
    let pulseHtml = "";
    try {
      const [ck, pl] = await Promise.all([api("/v1/me/checkin"), api("/v1/polls")]);
      if (ck.eligible && !ck.current && !ctaHidden("checkin." + ck.period)) pulseHtml += '<div class="card-cta">' + ctaX("checkin." + ck.period) + '<div><strong>' + esc(t("checkin.ctaTitle", { month: monthName(ck.period) })) + "</strong><p>" + esc(t("checkin.ctaText")) + '</p></div><button type="button" class="primary-button" data-view="checkin">' + esc(t("checkin.open")) + "</button></div>";
      const open = (pl.items || []).filter(x => !x.answered && !ctaHidden("poll." + x.id));
      if (open.length) pulseHtml += '<div class="card-cta">' + ctaX("poll." + open[0].id) + '<div><strong>' + esc(t("polls.ctaTitle")) + "</strong><p>" + esc(open[0].question) + '</p></div><button type="button" class="primary-button" data-view="polls">' + esc(t("polls.answer")) + "</button></div>";
    } catch { /* optional widget */ }
    const fbHtml = pulseHtml + fbPending.filter(ev => !ctaHidden("fb." + ev.id)).map(ev => '<div class="card-cta">' + ctaX("fb." + ev.id) + '<div><strong>' + esc(t("feedback.askTitle", { title: ev.title })) + "</strong><p>" + esc(t("feedback.askText")) + '</p></div><button type="button" class="primary-button" data-feedback-event="' + esc(ev.id) + '" data-title="' + esc(ev.title) + '">' + esc(t("feedback.rate")) + "</button></div>").join("");
    const bdayHtml = bdays.length ? '<section class="empty-panel birthday-panel" aria-labelledby="bday-title"><h2 id="bday-title">' + esc(t("birthdays.title")) + "</h2>" +
      bdays.map(b => '<div class="list-row"><div class="member-avatar" aria-hidden="true">' + (b.is_today ? ic("cake") : esc((b.display_name || "?").slice(0, 1))) + "</div><div><strong>" + esc(b.is_today ? t("birthdays.today", { name: b.display_name }) : b.display_name) + "</strong><p>" +
        esc(b.is_today ? t("birthdays.wish") : t("birthdays.inDays", { date: pad2(b.day) + "." + pad2(b.month), days: b.in_days })) + "</p></div></div>").join("") + "</section>" : "";
    const newsHtml = news.length ? '<div class="section-heading"><div><h2>' + esc(t("announcements.newsTitle")) + '</h2></div><button class="text-button" data-view="announcements">' + esc(t("announcements.all")) + '</button></div><div class="empty-panel">' +
      news.map(a => '<div class="list-row"><div><strong>' + (a.pinned ? ic("pin", "ic-inline") + " " : "") + esc(a.title) + "</strong><p>" + esc(a.body) + "</p><small>" + esc(date(a.created_at)) + "</small></div></div>").join("") + "</div>" : "";
    const bizHtml = biz.length ? '<div class="section-heading"><div><h2>' + esc(t("news.bizTitle")) + '</h2></div></div><div class="empty-panel biz-news">' +
      biz.map(a => '<a class="list-row" target="_blank" rel="noopener noreferrer" href="' + esc(a.url) + '"><div><strong>' + esc(a.title) + "</strong><small>" + (a.region ? '<span class="news-reg">' + esc(t(a.region === "kz" ? "news.kz" : "news.world")) + "</span> " : "") + esc(a.source) + (a.published_at ? " · " + esc(date(a.published_at)) : "") + "</small></div></a>").join("") + "</div>" : "";
    const due = (inv.items || []).find(i => i.status !== "paid");
    const recent = (n.items || []).map(x => '<div class="list-row"><div><strong>' + esc(x.title) + "</strong><p>" + esc(x.body) + "</p><small>" + esc(date(x.created_at)) + '</small></div><span class="pill">' + esc(x.read_at ? t("status.read") : t("status.new")) + "</span></div>").join("")
      || '<p class="muted">' + esc(t("notifications.empty")) + "</p>";
    let needs = null; try { needs = await api("/v1/me/needs"); } catch { /* optional */ }
    let needsSkipped = false; try { needsSkipped = Number(localStorage.getItem("friends.needsSkip") || 0) > Date.now(); } catch { /* storage may be unavailable */ }
    const needsCard = needs && !needs.answered && !needsSkipped ? '<section class="needs-card"><h3>' + esc(t("needs.title")) + '</h3><p class="muted">' + esc(t("needs.text")) + '</p><form id="needs-form"><div class="needs-chips">' +
      NEED_TOPICS.map(k => '<label class="needs-chip"><input type="checkbox" name="topic" value="' + k + '"><span>' + esc(t("needs.topic." + k)) + "</span></label>").join("") + '</div><input name="note" maxlength="300" placeholder="' + esc(t("needs.note")) + '"><div class="receipt-actions"><button class="primary-button">' + esc(t("needs.save")) + '</button><button type="button" class="text-button" id="needs-skip">' + esc(t("needs.later")) + "</button></div></form></section>" : "";
    let sum = null; try { sum = await api("/v1/members/summary"); } catch { /* optional */ }
    const cityCard = sum && sum.my_city && sum.in_my_city > 0 && sum.total >= 50 ? '<button type="button" class="city-card" id="city-card"><b>' + esc(t("members.inCity", { n: sum.in_my_city, city: sum.my_city })) + "</b><small>" + esc(t("members.inCityHint", { total: sum.total })) + "</small></button>" : "";
    let pv = null; try { pv = await api("/v1/me/profile-views"); } catch { /* optional */ }
    const viewsCard = pv && pv.week > 0 ? '<button type="button" class="city-card views-card" data-view="my-card"><b>' + esc(t("views.week", { n: pv.week })) + "</b><small>" + esc(t("views.hint")) + "</small></button>" : "";
    const entO = await entitlements();
    const freeBanner = entO.free_tier_limits && !entO.paid ? '<section class="free-banner"><div><b>' + esc(t("pay.freeTitle")) + "</b><p>" + esc(t("pay.freeText")) + "</p></div>" + payButton() + "</section>" + promoBanner() : (entO.paid ? "" : promoBanner());
    let live = []; try { live = (await api("/v1/events/live")).items || []; } catch { /* optional */ }
    await loadFeatAccess();
    content.innerHTML = liveBanner(live) + freeBanner + featTiles() + viewsCard + cityCard + needsCard + videoCallCard() +
      '<div class="block-tiles">' + ["discounts"].map(v => '<button type="button" class="block-tile" data-view="' + v + '"><span class="block-ic" aria-hidden="true">' + BLOCK_ICONS[v] + "</span><strong>" + esc(t("blocks." + v + ".title")) + "</strong><small>" + esc(t("blocks." + v + ".text")) + "</small></button>").join("") + "</div>" + atmosHtml() +
      (due ? '<div class="stats-grid"><article class="stat-card"><span class="stat-icon green" aria-hidden="true">◇</span><p>' + esc(t("overview.invoicesDue")) + "</p><strong>" + esc(money(due.amount_kzt)) + "</strong><small>" + esc(due.invoice_number) + "</small></article></div>" : "") +
      fbHtml + bdayHtml + newsHtml + bizHtml + installCard() +
      '<div class="section-heading"><div><h2>' + esc(t("overview.hello", { name: p?.display_name || user?.email || t("overview.participant") })) + '</h2><p class="muted">' + esc(t("overview.helloText")) + '</p></div></div>' +
      ((n.items || []).length ? '<div class="section-heading"><div><h2>' + esc(t("overview.recent")) + '</h2></div></div><div class="empty-panel">' + recent + "</div>" : "");
    document.querySelector("#city-card")?.addEventListener("click", () => { memberCity = sum.my_city_id || ""; render("members"); });
    wireVideoCallCard(content);
    document.querySelectorAll("[data-cta-hide]").forEach(b => b.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem("friends.ctaHide." + b.dataset.ctaHide, "1"); } catch { /* ignore */ } b.closest(".card-cta")?.remove(); }));
    document.querySelector("#needs-skip")?.addEventListener("click", () => { try { localStorage.setItem("friends.needsSkip", String(Date.now() + 7 * 86400000)); } catch { /* ignore */ } document.querySelector(".needs-card")?.remove(); });
    document.querySelector("#needs-form")?.addEventListener("submit", async e => { e.preventDefault(); const f = new FormData(e.currentTarget);
      try { await api("/v1/me/needs", { method: "PUT", body: JSON.stringify({ topics: f.getAll("topic"), note: String(f.get("note") || "") }) }); document.querySelector(".needs-card")?.remove(); status(t("needs.thanks")); } catch (x) { status(x.message, true); } });
  }

  // Two-step confirmation, then server-side deletion and local sign-out.
  async function deleteAccount() {
    if (!confirm(t("account.confirm"))) return;
    const word = t("account.confirmWord");
    const typed = prompt(t("account.confirmWordPrompt", { word }));
    if (typed === null) return;
    if (typed.trim().toUpperCase() !== word.toUpperCase()) { status(t("account.wrongWord"), true); return; }
    try {
      await api("/v1/me/account", { method: "DELETE" });
    } catch (e) {
      status(e.message, true);
      return;
    }
    if (!ownAuth) try { const client = await authClient(); await client.auth.signOut(); } catch { /* auth user may already be gone */ }
    clearTokens();
    user = null;
    profile = null;
    signedOut();
    status(t("account.deleted"));
  }

  // Free video room (Jitsi Meet): the link is created in one tap, opens in the browser/app, no account needed.
  const newVideoRoom = () => { const a = new Uint8Array(8); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => { a[i] = Math.floor(Math.random() * 256); }); return "https://meet.jit.si/Friends-" + Array.from(a, b => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join(""); };
  function wireVideoRoom(scope) {
    scope.querySelectorAll("[data-video-room]").forEach(b => b.addEventListener("click", () => {
      const f = b.closest("form"); const i = f && f.querySelector('input[name="online_url"]');
      if (i) { i.value = newVideoRoom(); i.dispatchEvent(new Event("input", { bubbles: true })); status(t("video.created")); }
    }));
  }

  // ---------- «Сейчас в эфире» and «Видеосозвон» on the home screen (owner, 06.12: people could not find the video) ----------
  const liveBanner = list => list.filter(e => safeUrl(e.online_url).startsWith("https://")).map(e => '<section class="live-banner" role="region" aria-label="' + esc(t("live.now", { title: e.title })) + '"><span class="live-dot" aria-hidden="true"></span><div><b>' + esc(t("live.now", { title: e.title })) + "</b><small>" + esc(t("live.hint")) + '</small></div><a class="primary-button" href="' + esc(safeUrl(e.online_url)) + '" target="_blank" rel="noopener noreferrer">' + esc(t("live.watch")) + "</a></section>").join("");
  const videoCallCard = () => '<section class="call-card" aria-labelledby="vc-title"><div class="call-ic" aria-hidden="true">' + ic("play") + '</div><div class="call-body"><h3 id="vc-title">' + esc(t("vc.title")) + "</h3><p>" + esc(t("vc.text")) + '</p><button type="button" class="primary-button" id="vc-create">' + esc(t("vc.create")) + '</button><div id="vc-out" class="vc-out" hidden><input id="vc-link" readonly aria-label="' + esc(t("vc.title")) + '"><div class="receipt-actions"><a class="primary-button" id="vc-open" target="_blank" rel="noopener noreferrer">' + esc(t("vc.open")) + '</a><button type="button" class="outline-button" id="vc-share">' + esc(t("vc.share")) + "</button></div></div></div></section>";
  async function shareLink(url, text) {
    try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(url); status(t("vc.copied")); } catch { status(url); }
  }
  function wireVideoCallCard(root) {
    root.querySelector("#vc-create")?.addEventListener("click", () => {
      const url = newVideoRoom();
      root.querySelector("#vc-link").value = url;
      root.querySelector("#vc-open").href = url;
      root.querySelector("#vc-out").hidden = false;
      atrack("click", "video-room");
    });
    root.querySelector("#vc-share")?.addEventListener("click", () => { const url = root.querySelector("#vc-link").value; shareLink(url, t("vc.shareText", { url })); });
  }
  // ---------- Calls between residents (owner, 06.12): video or audio room, the link goes to the other person in the app chat ----------
  const audioRoom = () => newVideoRoom() + "#config.startWithVideoMuted=true&config.startAudioOnly=true";
  let myMembership = null;
  async function canCall() {
    if (isStaff(await loadRoles())) return true;
    if (!myMembership) myMembership = await api("/v1/me/membership").catch(() => ({ membership: null }));
    const m = myMembership.membership;
    return !!(m && m.status === "active" && m.active !== false && m.plan_code !== "trial");
  }
  async function callButtons(kind) {
    if (!(await canCall())) return '<div class="call-locked"><p>' + ic("lock", "ic-inline") + " " + esc(t("call.locked")) + "</p>" + payButton() + "</div>";
    if (kind === "group") return '<div class="call-row"><button type="button" class="outline-button" data-call="group">' + ic("play", "ic-inline") + " " + esc(t("call.group")) + "</button></div>";
    return '<div class="call-row"><button type="button" class="outline-button" data-call="video">' + ic("play", "ic-inline") + " " + esc(t("call.video")) + '</button><button type="button" class="outline-button" data-call="audio">' + ic("chat", "ic-inline") + " " + esc(t("call.audio")) + "</button></div>";
  }
  async function myName() {
    if (!profile) { try { profile = await api("/v1/me/profile"); } catch { /* no profile yet */ } }
    return profile?.display_name || t("overview.participant");
  }
  /** Opens the room for the caller at once (inside the tap, so the browser does not block it) and posts the link to the chat. */
  function wireCalls(root, getRoom) {
    root.querySelectorAll("[data-call]").forEach(b => b.addEventListener("click", async () => {
      const kind = b.dataset.call;
      const url = kind === "audio" ? audioRoom() : newVideoRoom();
      window.open(url, "_blank", "noopener");
      try {
        const roomId = await getRoom();
        const name = await myName();
        await api("/v1/chats/" + encodeURIComponent(roomId) + "/messages", { method: "POST", body: JSON.stringify({ body: t(kind === "group" ? "call.groupMsg" : "call.msg", { name, url }) }) });
        status(t("call.started"));
        if (active === "chat") await pollChat();
      } catch (x) { status(x.message, true); }
    }));
  }

  // The contract is shown in full; "Agree" turns on only after the text is scrolled to the end.
  async function readOffer() {
    let html = "";
    try { const r = await fetch("/offer.html", { cache: "no-store" }); if (r.ok) { const d = new DOMParser().parseFromString(await r.text(), "text/html"); const m = d.querySelector("#offer-text"); html = m ? m.innerHTML : ""; } } catch { /* offline */ }
    return new Promise(resolve => {
      const dlg = authDialog('<h3>' + esc(t("offer.title")) + '</h3><div class="offer-scroll" tabindex="0">' + (html || '<p>' + esc(t("offer.loadFailed")) + ' <a href="https://friendscommunity.kz/offer" target="_blank" rel="noopener noreferrer">friendscommunity.kz/offer</a></p>') + '</div><p class="muted offer-hint">' + esc(t("offer.scrollHint")) + '</p><div class="auth-actions"><button type="button" class="outline-button" data-x>' + esc(t("auth.cancel")) + '</button><button type="button" class="primary-button" data-ok disabled>' + esc(t("offer.agree")) + "</button></div>");
      dlg.root.querySelector(".auth-card").classList.add("offer-card");
      const sc = dlg.q(".offer-scroll"), ok = dlg.q("[data-ok]");
      const check = () => { if (html && sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 12) { ok.disabled = false; dlg.q(".offer-hint").hidden = true; } };
      sc.addEventListener("scroll", check); setTimeout(check, 100);
      dlg.q("[data-x]").addEventListener("click", () => { dlg.close(); resolve(false); });
      ok.addEventListener("click", () => { dlg.close(); resolve(true); });
    });
  }

  async function profileView() {
    let p = profile, pre = null;
    try { if (!p || !p.headline) { p = await api("/v1/me/profile"); pre = p.prefill || null; } } catch (e) { if (e.status !== 404) throw e; pre = (e.data && e.data.prefill) || null; }
    p = p || { display_name: user?.email?.split("@")[0] || "", headline: "", bio: "", avatar_url: "", visibility: "members", city_id: null };
    // T-1312v: a resident known by phone gets the name and business the team already has; the person checks and saves.
    let prefilled = false;
    if (pre) {
      if (pre.display_name && String(p.display_name || "").trim().split(/\s+/).length < 2) { p = { ...p, display_name: pre.display_name }; prefilled = true; }
      if (pre.headline && !p.headline) { p = { ...p, headline: pre.headline }; prefilled = true; }
    }
    const needsConsent = !p.consent_accepted_at;
    const needsOffer = p.offer_acceptance_required !== false;
    let offerAgreed = !needsOffer;
    const cities = (await api("/v1/cities").catch(() => ({ items: [] }))).items;
    const cityName = c => (I18N.getLocale() === "kk" && c.name_kk) || (I18N.getLocale() === "en" && c.name_en) || c.name;
    content.innerHTML = panel(t("profile.section"), t("profile.sectionText"),
      (prefilled ? '<p class="notice prefill-note" role="status">' + esc(t("profile.prefilled")) + "</p>" : "") +
      '<form id="profile-form" class="app-form">' +
      field(t("profile.firstName"), "first_name", String(p.display_name || "").trim().split(/\s+/)[0] || "", "text", 'required maxlength="60" autocomplete="given-name"') +
      field(t("profile.lastName"), "last_name", String(p.display_name || "").trim().split(/\s+/).slice(1).join(" "), "text", 'required maxlength="60" autocomplete="family-name"') +
      field(t("profile.headline"), "headline", p.headline || "", "text", 'required maxlength="180"') +
      field(t("profile.social"), "social_url", p.social_url || "", "text", 'required maxlength="300" placeholder="@instagram"') +
      '<label class="consent-field"><input type="checkbox" name="showcase_ok" value="yes"' + (p.showcase_ok ? " checked" : "") + "> <span>" + esc(t("profile.showcase")) + "</span></label>" +
      area(t("profile.bio"), "bio", p.bio || "") +
      field(t("profile.avatar"), "avatar_url", p.avatar_url || "", "url") +
      '<label class="field"><span>' + esc(t("profile.visibility")) + '</span><select name="visibility">' +
      ["members", "public", "private"].map(v => option(v, t("visibility." + v), p.visibility === v)).join("") +
      '</select></label>' +
      '<fieldset class="field kinds"><legend>' + esc(t("profile.kinds")) + "</legend>" + ["entrepreneur", "expert", "starter"].map(k => '<label class="consent-field"><input type="checkbox" name="kind" value="' + k + '"' + ((p.member_kinds || []).includes(k) ? " checked" : "") + "> <span>" + esc(t("kind." + k)) + "</span></label>").join("") + "<small>" + esc(t("profile.kindsHint")) + "</small></fieldset>" +
      '<label class="field"><span>' + esc(t("profile.gender")) + '</span><select name="gender">' + option("", t("gender.none"), !p.gender) + option("male", t("gender.male"), p.gender === "male") + option("female", t("gender.female"), p.gender === "female") + "</select></label>" +
      '<label class="field"><span>' + esc(t("profile.city")) + '</span><select name="city_id"' + (cities.length ? " required" : "") + '><option value="">' + esc(t("profile.cityPick")) + "</option>" + cities.map(c => option(c.id, cityName(c), p.city_id === c.id)).join("") + "</select></label>" +
      field(t("profile.birthDate"), "birth_date", p.birth_date || "", "date", 'max="2019-12-31"') +
      '<label class="consent-field"><input type="checkbox" name="birthday_visible" value="yes"' + (p.birthday_visible ? " checked" : "") + "> <span>" + esc(t("profile.birthdayVisible")) + "</span></label>" +
      (needsConsent
        ? '<label class="consent-field"><input type="checkbox" name="consent_accepted" value="yes" required> <span>' + esc(t("consent.label")) + " " +
          (privacyPolicyUrl ? '<a href="' + esc(safeUrl(privacyPolicyUrl)) + '" target="_blank" rel="noopener noreferrer">' + esc(t("consent.link")) + "</a>" : esc(t("consent.link"))) + "</span></label>"
        : "") +
      (needsOffer
        ? '<div class="consent-field offer-box"><button type="button" class="outline-button" id="offer-open">' + esc(t(p.offer_accepted_at ? "offer.openUpdated" : "offer.open")) + '</button><span id="offer-state" class="muted">' + esc(t("offer.notAccepted")) + "</span></div>"
        : "") +
      '<button class="primary-button">' + esc(t("profile.save")) + "</button></form>") +
      '<div id="wa-box"></div><div id="nudge-box"></div><section class="danger-zone" aria-labelledby="delete-account-title"><h2 id="delete-account-title">' + esc(t("account.section")) + '</h2><p class="muted">' + esc(t("account.sectionText")) +
      '</p><button type="button" class="danger-button" id="delete-account">' + esc(t("account.delete")) + "</button></section>";
    document.querySelector("#delete-account").addEventListener("click", deleteAccount);
    const offerBtn = document.querySelector("#offer-open");
    if (offerBtn) offerBtn.addEventListener("click", async () => { if (await readOffer()) { offerAgreed = true; document.querySelector("#offer-state").textContent = t("offer.accepted"); offerBtn.hidden = true; } });
    // WhatsApp number is not asked in the profile: members talk inside the app (owner decision 27.11)
    nudgeBox().catch(() => { /* optional section */ });
    document.querySelector("#profile-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      if (needsConsent && f.get("consent_accepted") !== "yes") { status(t("consent.required"), true); return; }
      if (needsOffer && !offerAgreed) { status(t("offer.required"), true); return; }
      try {
        profile = await api("/v1/me/profile", {
          method: "PUT",
          body: JSON.stringify({
            display_name: (String(f.get("first_name") || "").trim() + " " + String(f.get("last_name") || "").trim()).trim(),
            social_url: String(f.get("social_url") || "").trim() || null,
            showcase_ok: f.get("showcase_ok") === "yes",
            headline: String(f.get("headline") || "").trim() || null,
            bio: String(f.get("bio") || "").trim() || null,
            avatar_url: String(f.get("avatar_url") || "").trim() || null,
            city_id: String(f.get("city_id") || "") || p.city_id || null,
            visibility: String(f.get("visibility")),
            gender: String(f.get("gender") || "") || null,
            member_kinds: f.getAll("kind").map(String),
            birth_date: String(f.get("birth_date") || "") || null,
            birthday_visible: f.get("birthday_visible") === "yes" && !!f.get("birth_date"),
            ...(needsConsent ? { consent_accepted: true } : {}),
            ...(needsOffer ? { offer_accepted: true } : {})
          })
        });
        if (needsConsent || needsOffer) await profileView();
        status(t("profile.saved"));
      } catch (x) {
        status(x.message, true);
      }
    });
  }

  let memberCity = "";
  async function members() {
    let cityList = []; try { cityList = (await api("/v1/members/summary")).cities || []; } catch { /* optional */ }
    content.innerHTML = panel(t("members.section"), t("members.sectionText"),
      (cityList.length ? '<label class="field"><span>' + esc(t("members.city")) + '</span><select id="city-filter"><option value="">' + esc(t("members.allCities")) + "</option>" + cityList.map(c => '<option value="' + esc(c.id) + '"' + (c.id === memberCity ? " selected" : "") + ">" + esc(c.name) + " (" + c.n + ")</option>").join("") + "</select></label>" : "") +
      '<form id="search-form" class="search-form" role="search"><input name="q" maxlength="100" placeholder="' + esc(t("members.placeholder")) + '" aria-label="' + esc(t("members.searchLabel")) + '"><button class="primary-button">' + esc(t("members.search")) +
      '</button></form><div id="results" class="data-list" aria-live="polite">' + esc(t("common.loadingShort")) + "</div>");
    const load = async q => {
      const target = document.querySelector("#results");
      target.textContent = t("common.loadingShort");
      try {
        const d = await api("/v1/members?limit=50" + (q ? "&q=" + encodeURIComponent(q) : "") + (memberCity ? "&city_id=" + encodeURIComponent(memberCity) : ""));
        target.innerHTML = d.items.length
          ? d.items.map(m => '<button type="button" class="member-result member-open" data-member="' + esc(m.user_id) + '">' + (m.photo_url ? '<img class="member-avatar member-photo" alt="" loading="lazy" data-fb="' + esc(String(m.display_name || "?").slice(0, 1)) + '" src="' + esc(apiBase + m.photo_url) + '">' : '<div class="member-avatar" aria-hidden="true">' + esc((m.display_name || "?").slice(0, 1)) + '</div>') + '<div class="member-copy"><strong>' + esc(m.display_name) + "</strong><span>" + esc(m.headline || t("members.defaultHeadline")) + (m.city_name ? " · " + esc(m.city_name) : "") + "</span>" +
              ((m.reviews_count || (m.badges || []).length) ? '<span class="member-trust">' + (m.reviews_count ? stars(m.rating) + " (" + m.reviews_count + ")" : "") + (m.badges || []).map(b => ' <span class="mini-badge" title="' + esc(t("trust.badge." + b)) + '">' + ({ tax_clear: ic("receipt", "ic-inline"), credit_history: ic("bank", "ic-inline"), company: ic("building", "ic-inline") }[b] || "✓") + '<span class="sr-only">' + esc(t("trust.badge." + b)) + "</span></span>").join("") + "</span>" : "") + "</div></button>").join("")
          : '<p class="muted">' + esc(t("members.empty")) + "</p>";
        target.querySelectorAll("[data-member]").forEach(b => b.addEventListener("click", () => { memberId = b.dataset.member; render("member"); }));
        // People from the community chat who have not joined the app yet.
        const dr = await api("/v1/resident-drafts?limit=60" + (q ? "&q=" + encodeURIComponent(q) : "")).catch(() => null);
        if (dr && dr.items.length && !memberCity) {
          const box = document.createElement("section");
          box.className = "drafts";
          box.innerHTML = "<h3>" + esc(t("drafts.title", { n: dr.total })) + '</h3><p class="muted">' + esc(t("drafts.text")) + "</p>" +
            dr.items.map(m => '<div class="member-result draft-row"><div class="member-avatar" aria-hidden="true">' + esc(String(m.name || "?").slice(0, 1)) + '</div><div class="member-copy"><strong>' + esc(m.name) + "</strong><span>" + esc(cleanNiche(m.niche) || t("drafts.noNiche")) + "</span></div></div>").join("");
          target.appendChild(box);
          box.querySelectorAll("[data-invite]").forEach(b => b.addEventListener("click", async () => {
            const text = t("drafts.inviteText", { name: b.dataset.invite.split(" ")[0] }) + " https://friendscommunity.kz/live";
            try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); status(t("drafts.copied")); } } catch { /* cancelled */ }
          }));
        }
      } catch (e) {
        target.textContent = e.message;
      }
    };
    document.querySelector("#search-form").addEventListener("submit", e => { e.preventDefault(); load(String(new FormData(e.currentTarget).get("q") || "").trim()); });
    document.querySelector("#city-filter")?.addEventListener("change", e => { memberCity = e.target.value; load(String(document.querySelector("#search-form [name=q]").value || "").trim()); });
    await load("");
  }

  async function companies() {
    content.innerHTML = panel(t("companies.section"), t("companies.sectionText"),
      '<form id="company-form" class="app-form">' + field(t("companies.name"), "name", "", "text", 'required maxlength="160" autocomplete="organization"') + area(t("companies.description"), "description", "") + field(t("companies.website"), "website_url", "", "url") +
      '<button class="primary-button">' + esc(t("companies.add")) + '</button></form><div id="company-list" class="data-list">' + esc(t("common.loadingShort")) + "</div>");
    const load = async () => {
      const d = await api("/v1/companies");
      document.querySelector("#company-list").innerHTML = d.items.length
        ? d.items.map(c => '<div class="list-row"><div><strong>' + esc(c.name) + "</strong><p>" + esc(c.description || t("companies.noDescription")) + "</p>" + (c.website_url ? '<a href="' + esc(safeUrl(c.website_url)) + '" target="_blank" rel="noopener noreferrer">' + esc(t("companies.site")) + "</a>" : "") + '</div><span class="pill">' + esc(I18N.label("companyRole", c.role)) + "</span></div>").join("")
        : '<p class="muted">' + esc(t("companies.empty")) + "</p>";
    };
    document.querySelector("#company-form").addEventListener("submit", async e => {
      e.preventDefault();
      const form = e.currentTarget;
      const f = new FormData(form);
      try {
        await api("/v1/companies", { method: "POST", body: JSON.stringify({ name: String(f.get("name")).trim(), description: String(f.get("description") || "").trim() || null, website_url: String(f.get("website_url") || "").trim() || null, city_id: null }) });
        form.reset();
        await load();
        status(t("companies.added"));
      } catch (x) {
        status(x.message, true);
      }
    });
    try { await load(); } catch (e) { document.querySelector("#company-list").textContent = e.message; }
  }

  let focusEvent = null;
  async function events() {
    const [d, fbp] = await Promise.all([api("/v1/events?limit=50"), APP === "admin" ? Promise.resolve({ items: [] }) : api("/v1/me/feedback-pending").catch(() => ({ items: [] }))]);
    // Past meetings (06.12): «Запись» and «Оставить отзыв» right on the card instead of a small link at the bottom.
    const fbIds = new Set((fbp.items || []).map(x => x.id));
    const pastRow = (id, title, canRate) => '<div class="receipt-actions"><button type="button" class="outline-button" data-view="recordings">' + ic("play", "ic-inline") + " " + esc(t("events.recording")) + "</button>" +
      (canRate && APP !== "admin" ? '<button type="button" class="primary-button" data-feedback-event="' + esc(id) + '" data-title="' + esc(title) + '">' + esc(t("events.feedback")) + "</button>" : "") + "</div>";
    const cards = (d.items || []).map(x => {
      const registered = x.registration_status === "registered";
      const past = (Date.parse(x.ends_at) || Date.parse(x.starts_at) + 3 * 3600e3) < Date.now(); // no end time: counted as over 3 hours after the start
      const count = Number(x.registered_count || 0);
      return '<article class="invoice-card"><div class="invoice-top"><div><span class="pill">' + esc(I18N.label("eventType", x.event_type, "events.defaultType")) + "</span><h3>" + esc(x.title) + "</h3><small>" + esc(date(x.starts_at)) + '</small></div><span class="pill">' + esc(I18N.label("registration", x.registration_status, "events.notRegistered")) + "</span></div>" +
        (x.topic ? '<p><strong>' + esc(t("meeting.topic")) + ":</strong> " + esc(x.topic) + "</p>" : "") +
        (x.speaker_name ? '<p><strong>' + esc(t("meeting.speaker")) + ":</strong> " + esc(x.speaker_name) + (x.speaker_bio ? " · " + esc(x.speaker_bio) : "") + "</p>" : "") +
        "<p>" + esc(x.description || "") + '</p><p class="muted">' + esc(x.location_name || "") + (x.address ? " · " + esc(x.address) : "") + "</p>" +
        '<p class="muted">' + esc(x.capacity ? t("events.registeredCountCapacity", { count, capacity: Number(x.capacity) }) : t("events.registeredCount", { count })) + "</p>" +
        '<div class="receipt-actions">' + (x.online_url ? '<a class="primary-button" href="' + esc(safeUrl(x.online_url)) + '" target="_blank" rel="noopener noreferrer">' + esc(t(x.address || (x.location_name && !/^(\u043e\u043d\u043b\u0430\u0439\u043d|online)$/i.test(x.location_name)) ? "meeting.watch" : "meeting.join")) + "</a>" : "") +
        (APP === "admin" ? "" : '<button type="button" class="outline-button" data-event-chat="' + esc(x.id) + '">' + esc(t("meeting.chat")) + "</button>") +
        '<button type="button" class="outline-button" data-event-share="' + esc(x.id) + '">' + esc(t("meeting.share")) + "</button></div>" +
        (past ? '<p class="muted"><span class="pill">' + esc(t("events.ended")) + "</span></p>" + pastRow(x.id, x.title, fbIds.has(x.id) || registered || x.registration_status === "attended") :
        '<div class="receipt-actions">' + (registered ? '<button class="outline-button" data-cancel-event="' + esc(x.id) + '">' + esc(t("events.cancel")) + "</button>" : '<button class="primary-button" data-register-event="' + esc(x.id) + '">' + esc(t("events.register")) + "</button>" +
          (x.registration_status === "declined" ? "" : '<button class="outline-button" data-decline-event="' + esc(x.id) + '">' + esc(t("events.decline")) + "</button>")) + "</div>") +
        "</article>";
    }).join("");
    const hostCta = APP === "admin" ? "" : '<div class="card-cta"><div><strong>' + esc(t("host.ctaTitle")) + "</strong><p>" + esc(t("host.ctaText")) + '</p></div><button type="button" class="primary-button" data-view="host">' + esc(t("host.ctaBtn")) + '</button></div><p class="center-link"><button type="button" class="text-button" data-view="recordings">' + esc(t("recordings.link")) + "</button></p>";
    const week = '<section class="week-card"><h3>' + esc(t("week.title")) + '</h3><ul class="week-list">' + ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map(k => '<li><strong>' + esc(t("week.d." + k)) + '</strong><span>' + esc(t("week.t." + k)) + "</span></li>").join("") + "</ul></section>";
    const shown = new Set((d.items || []).map(x => x.id));
    const pastList = (fbp.items || []).filter(x => !shown.has(x.id));
    const pastHtml = pastList.length ? '<div class="past-events">' + panel(t("events.past"), t("events.pastText"), pastList.map(x => '<article class="invoice-card"><div class="invoice-top"><div><span class="pill">' + esc(I18N.label("eventType", x.event_type, "events.defaultType")) + "</span><h3>" + esc(x.title) + "</h3><small>" + esc(date(x.starts_at)) + '</small></div><span class="pill">' + esc(t("events.ended")) + "</span></div>" + pastRow(x.id, x.title, true) + "</article>").join("")) + "</div>" : "";
    content.innerHTML = week + hostCta + panel(t("events.section"), t("events.sectionText"), cards || '<p class="muted">' + esc(t("events.empty")) + "</p>") + pastHtml;
    content.querySelectorAll("[data-event-chat]").forEach(b => b.addEventListener("click", async () => {
      try { const r = await api("/v1/events/" + encodeURIComponent(b.dataset.eventChat) + "/chat", { method: "POST", body: "{}" }); chatRoom = r.room_id; render("chat"); } catch (e) { status(e.message, true); }
    }));
    content.querySelectorAll("[data-event-share]").forEach(b => b.addEventListener("click", async () => {
      const url = SITE_URL + "/live/?event=" + encodeURIComponent(b.dataset.eventShare);
      try { if (navigator.share) await navigator.share({ url, title: t("meeting.shareTitle") }); else { await navigator.clipboard.writeText(url); status(t("tests.copied")); } } catch { /* cancelled */ }
    }));
    if (focusEvent) { const el = content.querySelector('[data-event-share="' + focusEvent + '"]'); if (el) el.closest("article").scrollIntoView({ block: "start" }); focusEvent = null; }
    content.querySelectorAll("[data-register-event]").forEach(b => b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        await api("/v1/events/" + encodeURIComponent(b.dataset.registerEvent) + "/register", { method: "POST", body: JSON.stringify({}) });
        await events();
        status(t("events.registeredOk"));
      } catch (e) {
        status(e.message, true);
        b.disabled = false;
      }
    }));
    content.querySelectorAll("[data-decline-event]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/events/" + encodeURIComponent(b.dataset.declineEvent) + "/decline", { method: "POST", body: JSON.stringify({}) }); await events(); status(t("events.declinedOk")); } catch (e) { status(e.message, true); }
    }));
    content.querySelectorAll("[data-cancel-event]").forEach(b => b.addEventListener("click", async () => {
      if (!confirm(t("events.cancelConfirm"))) return;
      try {
        await api("/v1/events/" + encodeURIComponent(b.dataset.cancelEvent) + "/cancel-registration", { method: "POST", body: JSON.stringify({}) });
        await events();
        status(t("events.cancelled"));
      } catch (e) {
        status(e.message, true);
      }
    }));
  }

  // ---------- Residents host events: calendar of free dates, request, my events, recordings ----------
  const pad2h = n => String(n).padStart(2, "0");
  const HOST_DURATIONS = [30, 45, 60, 90, 120, 180, 240];
  const localKey = d => d.getFullYear() + "-" + pad2h(d.getMonth() + 1) + "-" + pad2h(d.getDate());
  const hhmm = d => pad2h(d.getHours()) + ":" + pad2h(d.getMinutes());
  let hostMonth = null, hostPick = null, hostKind = "masterclass";
  const WEEKDAY_KEY = { 1: "mon", 2: "tue", 3: "wed", 4: "thu", 5: "fri", 6: "sat", 7: "sun" };
  async function host() {
    let slots, mine;
    try { [slots, mine] = await Promise.all([api("/v1/me/event-slots"), api("/v1/me/event-proposals")]); } catch (e) {
      if (e.status === 403) { content.innerHTML = panel(t("host.title"), t("host.needMembership"), ""); return; }
      throw e;
    }
    const rules = slots.rules, loc = I18N.getLocale() === "en" ? "en-GB" : I18N.getLocale() === "kk" ? "kk-KZ" : "ru-RU";
    const busy = {};
    slots.items.forEach(x => { const k = localKey(new Date(x.starts_at)); (busy[k] = busy[k] || []).push(x); });
    const now = Date.now(), minAt = now + rules.min_lead_hours * 3600e3, maxAt = now + rules.max_ahead_days * 86400e3;
    if (!hostMonth) hostMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const monthName = () => hostMonth.toLocaleDateString(loc, { month: "long", year: "numeric" });
    const dow = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(loc, { weekday: "short" }));
    const kinds = slots.kinds || [];
    const kindInfo = () => kinds.find(k => k.kind === hostKind) || null;
    const kindDow = () => { const k = kindInfo(); return k ? (k.weekday % 7) : null; };
    const dayOff = d => d.getTime() + 86399e3 < minAt || d.getTime() > maxAt || (kindDow() != null && d.getDay() !== kindDow());
    const kindFormats = () => { const k = kindInfo(); return k && k.formats ? k.formats : ["online", "offline"]; };
    const syncFormat = () => {
      const f = content.querySelector("#host-form"); if (!f) return;
      const allowed = kindFormats();
      f.querySelectorAll('[name="format"]').forEach(r => { r.disabled = !allowed.includes(r.value); r.closest("label").hidden = !allowed.includes(r.value); });
      if (!allowed.includes(f.format.value)) { const r = f.querySelector('[name="format"][value="' + allowed[0] + '"]'); r.checked = true; }
      content.querySelector("#host-offline").hidden = f.format.value !== "offline";
    };
    const kindBar = () => kinds.length ? '<fieldset class="kind-pick"><legend>' + esc(t("host.kindTitle")) + '</legend><div class="chip-row" role="group">' + kinds.map(k => '<button type="button" class="chip' + (k.kind === hostKind ? " active" : "") + '" aria-pressed="' + (k.kind === hostKind) + '" data-kind="' + esc(k.kind) + '">' + esc(t("host.kind." + k.kind)) + "</button>").join("") + '</div><p class="muted">' + esc(t("host.kindHint", { day: t("week.d." + WEEKDAY_KEY[(kindInfo() || { weekday: 3 }).weekday]) })) + "</p></fieldset>" : "";
    function calendar() {
      const first = new Date(hostMonth), lead = (first.getDay() + 6) % 7, cells = [];
      for (let i = 0; i < lead; i++) cells.push('<span class="cal-cell empty"></span>');
      const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      for (let n = 1; n <= days; n++) {
        const d = new Date(first.getFullYear(), first.getMonth(), n), k = localKey(d), b = busy[k] || [], off = dayOff(d);
        cells.push('<button type="button" class="cal-cell ' + (off ? "off" : b.length ? "busy" : "free") + (k === hostPick ? " sel" : "") + '" data-day="' + k + '"' + (off ? " disabled" : "") + ' aria-label="' + esc(d.toLocaleDateString(loc, { day: "numeric", month: "long" }) + (b.length ? ", " + t("host.busyCount", { n: b.length }) : "")) + '"><span>' + n + "</span>" + (b.length ? "<i>" + b.length + "</i>" : "") + "</button>");
      }
      return kindBar() + '<div class="cal-head"><button type="button" class="outline-button" data-cal="-1" aria-label="' + esc(t("host.prevMonth")) + '">&lsaquo;</button><strong>' + esc(monthName()) + '</strong><button type="button" class="outline-button" data-cal="1" aria-label="' + esc(t("host.nextMonth")) + '">&rsaquo;</button></div>' +
        '<div class="cal-grid">' + dow.map(x => '<span class="cal-dow">' + esc(x) + "</span>").join("") + cells.join("") + "</div>";
    }
    function dayInfo() {
      if (!hostPick) return '<p class="muted">' + esc(t("host.pickDay")) + "</p>";
      const b = busy[hostPick] || [];
      return "<strong>" + esc(new Date(hostPick + "T12:00").toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long" })) + "</strong>" + (b.length ? '<ul class="plain-list">' + b.map(x => "<li>" + esc(hhmm(new Date(x.starts_at)) + "–" + hhmm(new Date(x.ends_at))) + " · " + esc(x.title || t("host.busyAnon")) + (x.mine ? ' <span class="pill">' + esc(t("host.mine")) + "</span>" : "") + "</li>").join("") + "</ul>" : '<p class="muted">' + esc(t("host.dayFree")) + "</p>");
    }
    const statusPill = x => '<span class="pill' + (x.status === "rejected" || x.status === "cancelled" ? " warn-pill" : "") + '">' + esc(t("host.status." + x.status)) + "</span>";
    const mineCard = x => {
      const ended = new Date(x.ends_at) < new Date(), live = (x.status === "pending" || x.status === "approved") && !ended;
      return '<article class="invoice-card"><div class="invoice-top"><div><span class="pill">' + esc(t("host.format." + x.format)) + "</span><h3>" + esc(x.title) + "</h3><small>" + esc(date(x.starts_at)) + " · " + esc(x.is_free ? t("host.free") : money(x.price_kzt)) + "</small></div>" + statusPill(x) + "</div>" +
        (x.review_note ? '<p class="muted">' + esc(x.review_note) + "</p>" : "") +
        (live && x.format === "online" ? '<form class="search-form" data-link-form="' + esc(x.id) + '"><input name="online_url" type="url" inputmode="url" value="' + esc(x.online_url || "") + '" placeholder="https://" aria-label="' + esc(t("host.link")) + '"><button type="button" class="outline-button" data-video-room>' + esc(t("video.create")) + '</button><button class="outline-button">' + esc(t("host.linkSave")) + "</button></form>" : "") +
        (live ? '<div class="receipt-actions"><button type="button" class="outline-button" data-prop-cancel="' + esc(x.id) + '">' + esc(t("host.cancel")) + "</button></div>" : "") +
        (x.status === "approved" && ended ? '<form class="app-form" data-rec-form="' + esc(x.id) + '"><h4>' + esc(t("host.recTitle")) + '</h4><label class="field"><span>' + esc(t("host.recUrl")) + '</span><input name="recording_url" type="url" inputmode="url" required placeholder="https://" value="' + esc(x.recording_url || "") + '"></label>' +
          '<label class="field"><span>' + esc(t("host.recWhere")) + '</span><select name="publish_to">' + ["none", "portfolio", "library"].map(v => option(v, t("host.rec." + v), v === x.publish_to)).join("") + "</select></label>" +
          (x.library_status !== "none" ? '<p class="muted">' + esc(t("host.lib." + x.library_status)) + "</p>" : "") + '<button class="primary-button">' + esc(t("host.recSave")) + "</button></form>" : "") + "</article>";
    };
    const form = '<form id="host-form" class="app-form">' + field(t("host.fTitle"), "title", "", "text", 'required minlength="3" maxlength="180"') + field(t("host.fTopic"), "topic", "", "text", 'maxlength="120"') + area(t("host.fDesc"), "description", "") +
      '<fieldset class="rating-pick"><legend>' + esc(t("host.fFormat")) + '</legend><label><input type="radio" name="format" value="online" checked> <span>' + esc(t("host.format.online")) + '</span></label><label><input type="radio" name="format" value="offline"> <span>' + esc(t("host.format.offline")) + "</span></label></fieldset>" +
      '<div id="host-offline" hidden>' + field(t("host.fLocation"), "location_name", "", "text", 'maxlength="200"') + field(t("host.fAddress"), "address", "", "text", 'maxlength="300"') + "</div>" +
      '<div class="form-grid">' + field(t("host.fDate"), "date", hostPick || "", "date", "required") + field(t("host.fTime"), "time", "10:00", "time", "required") +
      '<label class="field"><span>' + esc(t("host.fDuration")) + '</span><select name="duration_min">' + HOST_DURATIONS.map(v => option(v, t("host.minutes", { n: v }), v === 90)).join("") + "</select></label>" + field(t("host.fCapacity"), "capacity", "", "number", 'min="2" max="1000"') + "</div>" +
      '<fieldset class="rating-pick"><legend>' + esc(t("host.fPrice")) + '</legend><label><input type="radio" name="paid" value="0" checked> <span>' + esc(t("host.free")) + '</span></label><label><input type="radio" name="paid" value="1"> <span>' + esc(t("host.paid")) + "</span></label></fieldset>" +
      '<div id="host-price" hidden>' + field(t("host.fPriceKzt"), "price_kzt", "", "number", 'min="1" step="500"') + "</div>" +
      field(t("host.fSpeaker"), "speaker_name", "", "text", 'maxlength="160"') + field(t("host.fSpeakerBio"), "speaker_bio", "", "text", 'maxlength="600"') +
      '<p class="muted">' + esc(t("host.rules", { days: Math.round(rules.min_lead_hours / 24), max: rules.max_active })) + '</p><button class="primary-button">' + esc(t("host.submit")) + "</button></form>";
    content.innerHTML = panel(t("host.title"), t("host.text"), '<div id="host-cal"></div><div id="host-day" class="day-info"></div>') + panel(t("host.formTitle"), t("host.formText"), form) +
      panel(t("host.myTitle"), t("host.myText"), mine.items.length ? mine.items.map(mineCard).join("") : '<p class="muted">' + esc(t("host.myEmpty")) + "</p>");
    const draw = () => { content.querySelector("#host-cal").innerHTML = calendar(); content.querySelector("#host-day").innerHTML = dayInfo(); syncFormat(); };
    draw();
    content.querySelector("#host-cal").addEventListener("click", e => {
      const nav = e.target.closest("[data-cal]"), dayBtn = e.target.closest("[data-day]"), kindBtn = e.target.closest("[data-kind]");
      if (kindBtn) { hostKind = kindBtn.dataset.kind; if (hostPick && new Date(hostPick + "T12:00").getDay() !== kindDow()) { hostPick = null; content.querySelector('#host-form [name="date"]').value = ""; } draw(); }
      if (nav) { hostMonth = new Date(hostMonth.getFullYear(), hostMonth.getMonth() + Number(nav.dataset.cal), 1); draw(); }
      if (dayBtn) { hostPick = dayBtn.dataset.day; content.querySelector('#host-form [name="date"]').value = hostPick; draw(); }
    });
    const f = content.querySelector("#host-form");
    f.date.addEventListener("change", () => { hostPick = f.date.value || null; draw(); });
    f.querySelectorAll('[name="format"]').forEach(r => r.addEventListener("change", () => { content.querySelector("#host-offline").hidden = f.format.value !== "offline"; }));
    f.querySelectorAll('[name="paid"]').forEach(r => r.addEventListener("change", () => { content.querySelector("#host-price").hidden = f.paid.value !== "1"; }));
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const v = new FormData(f), starts = new Date(String(v.get("date")) + "T" + String(v.get("time"))), mins = Number(v.get("duration_min")), ends = new Date(starts.getTime() + mins * 60000);
      if ((busy[localKey(starts)] || []).some(x => starts < new Date(x.ends_at) && new Date(x.starts_at) < ends)) { status(I18N.apiError("slot_taken", 409), true); return; }
      const paid = v.get("paid") === "1", num = k => (v.get(k) ? Number(v.get(k)) : null), str = k => String(v.get(k) || "").trim() || null;
      try {
        await api("/v1/me/event-proposals", { method: "POST", body: JSON.stringify({ title: String(v.get("title")).trim(), topic: str("topic"), description: str("description"), format: String(v.get("format")), location_name: str("location_name"), address: str("address"),
          starts_at: starts.toISOString(), duration_min: mins, is_free: !paid, price_kzt: paid ? num("price_kzt") : null, capacity: num("capacity"), speaker_name: str("speaker_name"), speaker_bio: str("speaker_bio"), kind: kinds.length ? hostKind : null }) });
        hostPick = null; status(t("host.sent")); await host();
      } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-prop-cancel]").forEach(b => b.addEventListener("click", async () => {
      if (!confirm(t("host.cancelConfirm"))) return;
      try { await api("/v1/me/event-proposals/" + encodeURIComponent(b.dataset.propCancel) + "/cancel", { method: "POST", body: "{}" }); status(t("host.cancelled")); await host(); } catch (x) { status(x.message, true); }
    }));
    wireVideoRoom(content);
    content.querySelectorAll("[data-link-form]").forEach(fm => fm.addEventListener("submit", async e => {
      e.preventDefault();
      try { await api("/v1/me/event-proposals/" + encodeURIComponent(fm.dataset.linkForm) + "/link", { method: "POST", body: JSON.stringify({ online_url: fm.online_url.value.trim() }) }); status(t("host.linkSaved")); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("[data-rec-form]").forEach(fm => fm.addEventListener("submit", async e => {
      e.preventDefault();
      try { await api("/v1/me/event-proposals/" + encodeURIComponent(fm.dataset.recForm) + "/recording", { method: "POST", body: JSON.stringify({ recording_url: fm.recording_url.value.trim(), publish_to: fm.publish_to.value }) }); status(t("host.recSaved")); await host(); } catch (x) { status(x.message, true); }
    }));
  }

  async function recordings() {
    const d = await api("/v1/library/recordings");
    const card = x => '<article class="invoice-card"><div class="invoice-top"><div><span class="pill">' + esc(x.topic || t("recordings.defaultTopic")) + "</span><h3>" + esc(x.title) + "</h3><small>" + esc(t("recordings.by", { name: x.host_name })) + " · " + esc(day(x.starts_at)) + "</small></div></div>" +
      (x.description ? '<p class="muted">' + esc(x.description) + "</p>" : "") + '<div class="receipt-actions"><a class="primary-button" href="' + esc(safeUrl(x.recording_url)) + '" target="_blank" rel="noopener noreferrer">' + esc(t("recordings.watch")) + "</a></div></article>";
    content.innerHTML = '<div class="card-cta"><div><strong>' + esc(t("host.ctaTitle")) + "</strong><p>" + esc(t("host.ctaText")) + '</p></div><button type="button" class="primary-button" data-view="host">' + esc(t("host.ctaBtn")) + "</button></div>" +
      panel(t("recordings.title"), t("recordings.text"), d.items.length ? d.items.map(card).join("") : '<p class="muted">' + esc(t("recordings.empty")) + "</p>");
  }

  async function adminProposals() {
    let d;
    try { d = await api("/v1/admin/event-proposals"); } catch (e) { if (e.status === 403) { content.innerHTML = panel(t("adminProp.title"), t("adminProp.noAccess"), ""); return; } throw e; }
    const nowMs = Date.now(), pending = d.items.filter(x => x.status === "pending"), libs = d.items.filter(x => x.library_status === "requested"), upcoming = d.items.filter(x => x.status === "approved" && new Date(x.ends_at).getTime() > nowMs);
    const head = x => '<div class="invoice-top"><div><span class="pill">' + esc(t("host.format." + x.format)) + "</span><h3>" + esc(x.title) + "</h3><small>" + esc(x.host_name) + " · " + esc(date(x.starts_at)) + " · " + esc(x.is_free ? t("host.free") : money(x.price_kzt)) + "</small></div></div>";
    const pendCard = x => '<article class="invoice-card">' + head(x) + (x.topic ? "<p><strong>" + esc(x.topic) + "</strong></p>" : "") + (x.description ? "<p>" + esc(x.description) + "</p>" : "") +
      (x.speaker_name ? '<p class="muted">' + esc(t("adminProp.speaker", { name: x.speaker_name })) + "</p>" : "") + (x.format === "offline" ? '<p class="muted">' + esc((x.location_name || "") + (x.address ? ", " + x.address : "")) + "</p>" : "") +
      '<div class="receipt-actions"><button type="button" class="primary-button" data-prop-approve="' + esc(x.id) + '">' + esc(t("adminProp.approve")) + '</button><button type="button" class="outline-button" data-prop-reject="' + esc(x.id) + '">' + esc(t("adminProp.reject")) + "</button></div></article>";
    const libCard = x => '<article class="invoice-card">' + head(x) + '<p><a href="' + esc(safeUrl(x.recording_url)) + '" target="_blank" rel="noopener noreferrer">' + esc(t("recordings.watch")) + '</a></p><div class="receipt-actions"><button type="button" class="primary-button" data-lib="' + esc(x.id) + '" data-ok="1">' + esc(t("adminProp.libApprove")) + '</button><button type="button" class="outline-button" data-lib="' + esc(x.id) + '" data-ok="0">' + esc(t("adminProp.libReject")) + "</button></div></article>";
    const upCard = x => '<div class="list-row"><div><strong>' + esc(x.title) + "</strong><p>" + esc(x.host_name) + " · " + esc(date(x.starts_at)) + "</p></div></div>";
    content.innerHTML = panel(t("adminProp.title"), t("adminProp.text"), pending.length ? pending.map(pendCard).join("") : '<p class="muted">' + esc(t("adminProp.noPending")) + "</p>") +
      panel(t("adminProp.libTitle"), t("adminProp.libText"), libs.length ? libs.map(libCard).join("") : '<p class="muted">' + esc(t("adminProp.noLib")) + "</p>") +
      panel(t("adminProp.upTitle"), t("adminProp.upText"), upcoming.length ? upcoming.map(upCard).join("") : '<p class="muted">' + esc(t("adminProp.noUp")) + "</p>");
    content.querySelectorAll("[data-prop-approve]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/admin/event-proposals/" + encodeURIComponent(b.dataset.propApprove) + "/approve", { method: "POST", body: "{}" }); status(t("adminProp.approved")); await adminProposals(); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("[data-prop-reject]").forEach(b => b.addEventListener("click", async () => {
      const note = prompt(t("adminProp.rejectPrompt"));
      if (!note || !note.trim()) return;
      try { await api("/v1/admin/event-proposals/" + encodeURIComponent(b.dataset.propReject) + "/reject", { method: "POST", body: JSON.stringify({ note: note.trim() }) }); status(t("adminProp.rejected")); await adminProposals(); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("[data-lib]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/admin/event-proposals/" + encodeURIComponent(b.dataset.lib) + "/library", { method: "POST", body: JSON.stringify({ approved: b.dataset.ok === "1" }) }); status(t("adminProp.libDone")); await adminProposals(); } catch (x) { status(x.message, true); }
    }));
  }

  async function eventsAdmin() {
    const types = ["breakfast", "masterclass", "business_tour", "mastermind", "networking", "sports", "trip", "workshop", "charity", "other"];
    const body = '<form id="event-form" class="app-form">' +
      field(t("eventsAdmin.title"), "title", "", "text", 'required maxlength="180"') +
      field(t("meeting.topic"), "topic", "", "text", 'maxlength="200"') +
      field(t("meeting.speaker"), "speaker_name", "", "text", 'maxlength="160"') +
      area(t("eventsAdmin.description"), "description", "") +
      '<label class="field"><span>' + esc(t("eventsAdmin.type")) + '</span><select name="event_type">' + types.map(v => option(v, t("eventType." + v), false)).join("") + "</select></label>" +
      field(t("eventsAdmin.startsAt"), "starts_at", "", "datetime-local", "required") +
      field(t("eventsAdmin.endsAt"), "ends_at", "", "datetime-local") +
      field(t("eventsAdmin.location"), "location_name") +
      field(t("eventsAdmin.address"), "address") +
      '<div class="stream-box"><button type="button" class="primary-button" data-video-room>' + ic("play", "ic-inline") + " " + esc(t("video.createStream")) + '</button><p class="muted">' + esc(t("video.streamHint")) + "</p></div>" +
      field(t("eventsAdmin.online"), "online_url", "", "url") +
      field(t("eventsAdmin.capacity"), "capacity", "", "number", 'min="1" step="1"') +
      '<label class="field"><span>' + esc(t("eventsAdmin.access")) + '</span><select name="visibility">' + option("members", t("eventsAdmin.accessMembers"), true) + option("public", t("eventsAdmin.accessPublic"), false) + "</select></label>" +
      '<label class="field"><span>' + esc(t("eventsAdmin.statusOnCreate")) + '</span><select name="status">' + option("draft", t("eventStatus.draft"), true) + option("published", t("eventsAdmin.publishNow"), false) + "</select></label>" +
      '<button class="primary-button">' + esc(t("eventsAdmin.create")) + '</button></form><div id="admin-event-list" class="data-list">' + esc(t("eventsAdmin.loading")) + "</div>";
    content.innerHTML = panel(t("eventsAdmin.section"), t("eventsAdmin.sectionText"), body);
    const load = async () => {
      const d = await api("/v1/admin/events");
      const target = document.querySelector("#admin-event-list");
      target.innerHTML = d.items.length
        ? d.items.map(x => '<article class="invoice-card"><div class="invoice-top"><div><h3>' + esc(x.title) + "</h3><small>" + esc(date(x.starts_at)) + '</small></div><span class="pill">' + esc(I18N.label("eventStatus", x.status)) + '</span></div><p class="muted">' + esc(t("eventsAdmin.registrations", { count: Number(x.registered_count || 0) })) + '</p><div class="receipt-actions">' +
          (x.status === "published" && Math.abs(new Date(x.starts_at) - Date.now()) < 86400000 ? '<button class="primary-button" data-checkin-event="' + esc(x.id) + '">' + esc(t("checkinQr.open")) + "</button>" : "") +
          (x.status === "published" && new Date(x.starts_at) > new Date() ? '<button class="primary-button" data-invite-event="' + esc(x.id) + '">' + esc(t("invite.send")) + '</button><button class="outline-button" data-rsvp-event="' + esc(x.id) + '">' + esc(t("invite.rsvp")) + "</button>" : "") +
          (x.status !== "published" ? '<button class="primary-button" data-publish="' + esc(x.id) + '">' + esc(t("eventsAdmin.publish")) + "</button>" : '<button class="outline-button" data-cancel-publish="' + esc(x.id) + '">' + esc(t("eventsAdmin.unpublish")) + "</button>") +
          (x.online_url ? '<a class="outline-button" href="' + esc(safeUrl(x.online_url)) + '" target="_blank" rel="noopener noreferrer">' + esc(t("meeting.watch")) + "</a>" : '<button class="outline-button" data-stream-event="' + esc(x.id) + '">' + esc(t("video.createStream")) + "</button>") + "</div></article>").join("")
        : '<p class="muted">' + esc(t("eventsAdmin.empty")) + "</p>";
      target.querySelectorAll("[data-publish]").forEach(b => b.addEventListener("click", () => setEventStatus(b.dataset.publish, "published")));
      target.querySelectorAll("[data-invite-event]").forEach(b => b.addEventListener("click", async () => {
        try { const r = await api("/v1/admin/events/" + encodeURIComponent(b.dataset.inviteEvent) + "/invite", { method: "POST", body: JSON.stringify({}) }); status(t("invite.sent", { n: r.sent, wa: r.whatsapp })); } catch (e) { status(e.message, true); }
      }));
      target.querySelectorAll("[data-checkin-event]").forEach(b => b.addEventListener("click", () => eventCheckinForm(b.closest("article"), b.dataset.checkinEvent)));
      target.querySelectorAll("[data-rsvp-event]").forEach(b => b.addEventListener("click", async () => {
        try {
          const r = await api("/v1/admin/events/" + encodeURIComponent(b.dataset.rsvpEvent) + "/rsvp");
          const box = document.createElement("div");
          box.className = "demo-note";
          box.innerHTML = "<strong>" + esc(t("invite.summary", { invited: r.invited, going: r.going, declined: r.declined })) + "</strong>" +
            (r.going_names.length ? "<p>" + esc(t("invite.goingList")) + ": " + esc(r.going_names.join(", ")) + "</p>" : "") + (r.declined_names.length ? "<p>" + esc(t("invite.declinedList")) + ": " + esc(r.declined_names.join(", ")) + "</p>" : "");
          b.closest("article").querySelector(".demo-note")?.remove();
          b.closest("article").appendChild(box);
        } catch (e) { status(e.message, true); }
      }));
      target.querySelectorAll("[data-cancel-publish]").forEach(b => b.addEventListener("click", () => setEventStatus(b.dataset.cancelPublish, "cancelled")));
      // An event that already exists gets its stream link in one tap (owner, 06.12).
      target.querySelectorAll("[data-stream-event]").forEach(b => b.addEventListener("click", async () => {
        try { await api("/v1/admin/events/" + encodeURIComponent(b.dataset.streamEvent) + "/online-url", { method: "PATCH", body: JSON.stringify({ online_url: newVideoRoom() }) }); status(t("video.created")); await load(); } catch (e) { status(e.message, true); }
      }));
    };
    async function setEventStatus(id, statusValue) {
      try {
        await api("/v1/admin/events/" + encodeURIComponent(id) + "/status", { method: "PATCH", body: JSON.stringify({ status: statusValue }) });
        status(t("eventsAdmin.statusUpdated"));
        await load();
      } catch (e) {
        status(e.message, true);
      }
    }
    wireVideoRoom(content);
    document.querySelector("#event-form").addEventListener("submit", async e => {
      e.preventDefault();
      const form = e.currentTarget;
      const f = new FormData(form), starts = String(f.get("starts_at") || ""), ends = String(f.get("ends_at") || "");
      const cap = String(f.get("capacity") || "").trim();
      if (!starts) { status(t("eventsAdmin.startsRequired"), true); return; }
      try {
        await api("/v1/admin/events", {
          method: "POST",
          body: JSON.stringify({
            title: String(f.get("title")).trim(),
            description: String(f.get("description") || "").trim() || null,
            event_type: String(f.get("event_type")),
            starts_at: new Date(starts).toISOString(),
            ends_at: ends ? new Date(ends).toISOString() : null,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Almaty",
            location_name: String(f.get("location_name") || "").trim() || null,
            address: String(f.get("address") || "").trim() || null,
            online_url: String(f.get("online_url") || "").trim() || null,
            topic: String(f.get("topic") || "").trim() || null,
            speaker_name: String(f.get("speaker_name") || "").trim() || null,
            capacity: cap ? Number(cap) : null,
            visibility: String(f.get("visibility")),
            status: String(f.get("status"))
          })
        });
        form.reset();
        status(t("eventsAdmin.created"));
        await load();
      } catch (x) {
        status(x.message, true);
      }
    });
    try { await load(); } catch (e) { content.innerHTML = panel(t("view.eventsAdmin.title"), t("eventsAdmin.noAccess"), '<p class="muted">' + esc(e.message) + "</p>"); }
  }

  async function notifications() {
    const d = await api("/v1/me/notifications?limit=100");
    content.innerHTML = panel(t("notifications.section"), t("notifications.sectionText"), d.items.length
      ? d.items.map(n => '<div class="list-row"><div><strong>' + esc(n.title) + "</strong><p>" + esc(n.body) + "</p><small>" + esc(date(n.created_at)) + "</small>" + (n.action_url ? (IN_APP_LINKS[n.action_url] ? '<p><button type="button" class="text-button" data-view="' + IN_APP_LINKS[n.action_url] + '">' + esc(t("notifications.open")) + "</button></p>" : '<p><a href="' + esc(safeUrl(n.action_url)) + '">' + esc(t("notifications.open")) + "</a></p>") : "") + "</div>" +
        (!n.read_at ? '<button class="outline-button" data-read="' + esc(n.id) + '">' + esc(t("notifications.markRead")) + "</button>" : '<span class="pill">' + esc(t("status.read")) + "</span>") + "</div>").join("")
      : '<p class="muted">' + esc(t("notifications.empty")) + "</p>");
    content.querySelectorAll("[data-read]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/me/notifications/" + encodeURIComponent(b.dataset.read) + "/read", { method: "PATCH" }); await notifications(); } catch (e) { status(e.message, true); }
    }));
  }

  function referralProgress(d) {
    if (!d || !d.rule) return "";
    const need = d.rule.per_bonus, have = d.towards_next || 0;
    const dots = Array.from({ length: need }, (_, i) => '<span class="ref-dot' + (i < have ? " done" : "") + '" aria-hidden="true">' + (i < have ? "✓" : i + 1) + "</span>").join("");
    return '<section class="ref-progress" aria-label="' + esc(t("referral.progressLabel", { have, need })) + '"><div><strong>' + esc(t("referral.promo", { need, months: d.rule.months })) + "</strong><p>" + esc(t("referral.progress", { have, need })) + '</p></div><div class="ref-dots">' + dots + "</div></section>" +
      (d.bonuses || []).map(b => '<p class="demo-note">' + ic("gift", "ic-inline") + ' ' + esc(b.status === "applied" ? t("referral.bonusApplied", { months: b.months, date: day(b.membership_until) }) : t("referral.bonusEarned", { months: b.months })) + "</p>").join("") +
      ((d.items || []).length ? '<ul class="ref-list">' + d.items.map(i => "<li><span>" + esc(i.name) + '</span><span class="pill">' + esc(I18N.label("referralStatus", i.status)) + "</span></li>").join("") + "</ul>" : "");
  }
  async function membershipWithInvite() {
    await membership();
    const [mine, inv] = await Promise.all([api("/v1/me/referrals").catch(() => null), api("/v1/me/invite").catch(() => null)]);
    const box = document.createElement("div");
    const link = inv ? inv.link : "";
    box.innerHTML = panel(t("referral.title"), t("referral.textOnline"), referralProgress(mine) + (link
      ? '<div class="copy-row"><input readonly value="' + esc(link) + '" aria-label="' + esc(t("referral.myLink")) + '"><button type="button" class="outline-button" id="ref-copy">' + esc(t("adminPartners.copy")) + '</button></div><div class="receipt-actions"><button type="button" class="primary-button" id="ref-share">' + esc(t("referral.share")) + "</button></div>" : ""));
    content.appendChild(box);
    const copy = box.querySelector("#ref-copy"), share = box.querySelector("#ref-share");
    if (copy) copy.addEventListener("click", async () => { try { await navigator.clipboard.writeText(link); status(t("tests.copied")); } catch { /* manual copy */ } });
    if (share) share.addEventListener("click", async () => {
      try { if (navigator.share) await navigator.share({ url: link, title: "Friends", text: t("referral.shareText") }); else { await navigator.clipboard.writeText(link); status(t("tests.copied")); } } catch { /* cancelled */ }
    });
  }

  async function membership() {
    const d = await api("/v1/me/invoices?limit=100");
    const rows = d.items.map(i => '<article class="invoice-card"><div class="invoice-top"><div><span class="pill">' + esc(I18N.label("invoiceStatus", i.status)) + "</span><h3>" + esc(i.invoice_number || t("membership.invoice")) + "</h3><small>" + esc(I18N.label("invoicePurpose", i.purpose, "membership.purposeDefault")) + "</small></div><strong>" + esc(money(i.amount_kzt)) + "</strong></div>" +
      '<p class="muted">' + esc(t("membership.dates", { created: date(i.created_at), due: date(i.due_at) })) + "</p>" +
      ((i.receipt_submissions || []).map(r => '<p class="muted">' + esc(t("membership.receipt", { status: I18N.label("receiptStatus", r.status) })) + (r.review_note ? " — " + esc(r.review_note) : "") + "</p>").join("")) +
      (i.status !== "paid" ? '<div class="receipt-actions">' + (i.payment_url ? '<a class="outline-button" data-offer-pay="rezident" data-item="' + esc(i.invoice_number || "invoice") + '" data-amount="' + esc(i.amount_kzt) + '" href="' + esc(safeUrl(i.payment_url)) + '" target="_blank" rel="noopener noreferrer">' + esc(t("membership.payKaspi")) + "</a>" : "") +
        '<form class="receipt-form" data-invoice="' + esc(i.id) + '"><label class="field"><span>' + esc(t("membership.amount")) + '</span><input name="amount" type="number" min="1" step="1" value="' + esc(i.amount_kzt) + '" required></label><label class="field"><span>' + esc(t("membership.receiptFile")) +
        '</span><input name="receipt" type="file" accept="image/jpeg,image/png,application/pdf" required></label><button class="primary-button">' + esc(t("membership.sendReceipt")) + "</button></form></div>" : "") + "</article>").join("");
    content.innerHTML = promoBanner() + (d.items.some(i => i.status === "paid") ? "" : residentBox()) + panel(t("membership.section"), t("membership.sectionText"), rows || '<p class="muted">' + esc(t("membership.empty")) + "</p>");
    content.querySelectorAll(".receipt-form").forEach(form => form.addEventListener("submit", async e => {
      e.preventDefault();
      const f = form.elements.receipt.files[0], amount = Number(form.elements.amount.value);
      if (!f || f.size > 10485760 || !["image/jpeg", "image/png", "application/pdf"].includes(f.type)) { status(t("membership.fileInvalid"), true); return; }
      const b = form.querySelector("button");
      b.disabled = true;
      try {
        const intent = await api("/v1/me/invoices/" + encodeURIComponent(form.dataset.invoice) + "/receipt-upload-url", { method: "POST", body: JSON.stringify({ content_type: f.type }) });
        const up = await fetch(intent.upload_url, { method: "PUT", headers: { "content-type": f.type, "x-upsert": "false" }, body: f });
        if (!up.ok) throw Error(t("membership.uploadFailed"));
        await api("/v1/me/invoices/" + encodeURIComponent(form.dataset.invoice) + "/receipts", { method: "POST", body: JSON.stringify({ intent_id: intent.intent_id, claimed_amount_kzt: amount }) });
        await membership();
        status(t("membership.sent"));
      } catch (x) {
        status(x.message, true);
        b.disabled = false;
      }
    }));
  }

  async function admin() {
    const d = await api("/v1/admin/payment-receipts?status=pending&limit=100");
    const rows = d.items.map(r => '<article class="invoice-card"><div class="invoice-top"><div><span class="pill">' + esc(t("admin.pending")) + "</span><h3>" + esc(r.invoice_number) + "</h3><small>" + esc(r.member_email || t("admin.member")) + "</small></div><strong>" + esc(money(r.claimed_amount_kzt)) + "</strong></div>" +
      '<p class="muted">' + esc(t("admin.invoiceAmount", { amount: money(r.invoice_amount_kzt) })) + " · " + esc(date(r.created_at)) + "</p>" +
      '<div class="receipt-actions"><button class="primary-button" data-approve="' + esc(r.id) + '">' + esc(t("admin.approve")) + '</button><button class="outline-button" data-reject="' + esc(r.id) + '">' + esc(t("admin.reject")) + '</button><button class="outline-button" data-view-receipt="' + esc(r.id) + '">' + esc(t("admin.open")) + "</button></div></article>").join("");
    content.innerHTML = panel(t("admin.section"), t("admin.sectionText"), rows || '<p class="muted">' + esc(t("admin.empty")) + "</p>") + '<div class="demo-note">' + esc(t("admin.note")) + "</div>";
    content.querySelectorAll("[data-approve]").forEach(b => b.addEventListener("click", async () => {
      if (!confirm(t("admin.approveConfirm"))) return;
      try { await api("/v1/admin/payment-receipts/" + encodeURIComponent(b.dataset.approve) + "/approve", { method: "POST", body: JSON.stringify({}) }); await admin(); status(t("admin.approved")); } catch (e) { status(e.message, true); }
    }));
    content.querySelectorAll("[data-reject]").forEach(b => b.addEventListener("click", async () => {
      const note = prompt(t("admin.rejectPrompt"));
      if (!note?.trim()) return;
      try { await api("/v1/admin/payment-receipts/" + encodeURIComponent(b.dataset.reject) + "/reject", { method: "POST", body: JSON.stringify({ review_note: note.trim() }) }); await admin(); status(t("admin.rejected")); } catch (e) { status(e.message, true); }
    }));
    content.querySelectorAll("[data-view-receipt]").forEach(b => b.addEventListener("click", async () => {
      const tab = window.open("about:blank", "_blank");
      if (!tab) { status(t("admin.popups"), true); return; }
      tab.opener = null;
      try { const r = await api("/v1/admin/payment-receipts/" + encodeURIComponent(b.dataset.viewReceipt) + "/download-url"); tab.location.href = r.download_url; } catch (e) { tab.close(); status(e.message, true); }
    }));
  }


  const EXPERT_CATEGORIES = ["law", "accounting", "finance", "marketing", "smm", "sales", "it", "ai", "hr", "design", "production", "construction", "realestate", "logistics", "horeca", "retail", "education", "coaching", "photo_video", "events", "other"];

  function expertCard(x, adminMode) {
    const rows = [
      x.services ? '<p><strong>' + esc(t("experts.services")) + ":</strong> " + esc(x.services) + "</p>" : "",
      x.description ? "<p>" + esc(x.description) + "</p>" : "",
      x.price_info ? '<p class="muted">' + esc(t("experts.price")) + ": " + esc(x.price_info) + "</p>" : "",
      x.resident_offer ? '<p class="expert-offer">' + esc(t("experts.offer")) + ": " + esc(x.resident_offer) + "</p>" : "",
      x.contact ? '<p class="muted">' + esc(t("experts.contact")) + ": " + esc(x.contact) + "</p>" : ""
    ].join("");
    return '<article class="invoice-card expert-card"><div class="invoice-top"><div><span class="pill">' + esc(I18N.label("expertCategory", x.category)) + "</span><h3>" + esc(x.title) + "</h3><small>" + esc(x.display_name || t("admin.member")) +
      (adminMode && x.member_email ? " · " + esc(x.member_email) : "") + "</small></div></div>" + rows +
      (adminMode ? '<div class="receipt-actions"><button class="primary-button" data-expert-approve="' + esc(x.id) + '">' + esc(t("adminExperts.approve")) + '</button><button class="outline-button" data-expert-reject="' + esc(x.id) + '">' + esc(t("adminExperts.reject")) + "</button></div>" : "") +
      "</article>";
  }

  const partnerBadge = x => x && x.partner ? '<span class="trust-badge partner-badge"><span aria-hidden="true">★</span> ' + esc(t("partners.badge")) + "</span>" : "";

  async function experts() {
    const catOptions = '<option value="">' + esc(t("experts.allCategories")) + "</option>" + EXPERT_CATEGORIES.map(c => option(c, t("expertCategory." + c), false)).join("");
    content.innerHTML = panel(t("experts.section"), t("experts.sectionText"),
      '<form id="expert-search" class="search-form" role="search"><input name="q" maxlength="100" placeholder="' + esc(t("experts.placeholder")) + '" aria-label="' + esc(t("experts.searchLabel")) + '"><select name="category" aria-label="' + esc(t("experts.categoryLabel")) + '">' + catOptions +
      '</select><button class="primary-button">' + esc(t("members.search")) + '</button></form><div id="expert-results" class="data-list" aria-live="polite">' + esc(t("common.loadingShort")) + "</div>") +
      '<div id="my-expert"></div>';
    const load = async () => {
      const f = new FormData(document.querySelector("#expert-search"));
      const params = new URLSearchParams({ limit: "50" });
      const q = String(f.get("q") || "").trim(), cat = String(f.get("category") || "");
      if (q) params.set("q", q);
      if (cat) params.set("category", cat);
      const target = document.querySelector("#expert-results");
      target.textContent = t("common.loadingShort");
      try {
        const d = await api("/v1/experts?" + params.toString());
        target.innerHTML = d.items.length ? d.items.map(x => expertCard(x, false).replace("</h3>", "</h3>" + partnerBadge(x))).join("") : '<p class="muted">' + esc(t("experts.empty")) + "</p>";
      } catch (e) { target.textContent = e.message; }
    };
    document.querySelector("#expert-search").addEventListener("submit", e => { e.preventDefault(); load(); });
    await load();
    await myExpertForm();
  }

  async function myExpertForm() {
    const host = document.querySelector("#my-expert");
    if (!host) return;
    let own = null;
    try { own = await api("/v1/me/expert"); } catch (e) { if (e.status !== 404) { host.innerHTML = '<p class="muted">' + esc(e.message) + "</p>"; return; } }
    const v = own || { category: "other", title: "", description: "", services: "", price_info: "", contact: "", resident_offer: "" };
    const statusLine = own ? '<p class="expert-status ' + esc(own.status) + '">' + esc(t("expertStatus." + own.status)) + (own.review_note ? " — " + esc(own.review_note) : "") + "</p>" : "";
    host.innerHTML = panel(t(own ? "experts.myCard" : "experts.become"), t("experts.becomeText"),
      statusLine + '<form id="expert-form" class="app-form">' +
      '<label class="field"><span>' + esc(t("experts.category")) + '</span><select name="category">' + EXPERT_CATEGORIES.map(c => option(c, t("expertCategory." + c), v.category === c)).join("") + "</select></label>" +
      field(t("experts.title"), "title", v.title, "text", 'required minlength="2" maxlength="160"') +
      area(t("experts.servicesField"), "services", v.services || "") +
      area(t("experts.description"), "description", v.description || "") +
      field(t("experts.priceField"), "price_info", v.price_info || "", "text", 'maxlength="300"') +
      field(t("experts.offerField"), "resident_offer", v.resident_offer || "", "text", 'maxlength="500"') +
      field(t("experts.contactField"), "contact", v.contact || "", "text", 'maxlength="300"') +
      '<p class="muted">' + esc(t("experts.moderationNote")) + '</p><button class="primary-button">' + esc(t(own ? "experts.update" : "experts.submit")) + "</button></form>");
    document.querySelector("#expert-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const val = k => String(f.get(k) || "").trim() || null;
      try {
        await api("/v1/me/expert", { method: "PUT", body: JSON.stringify({ category: String(f.get("category")), title: String(f.get("title") || "").trim(), services: val("services"), description: val("description"), price_info: val("price_info"), resident_offer: val("resident_offer"), contact: val("contact") }) });
        await myExpertForm();
        status(t("experts.saved"));
      } catch (x) { status(x.message, true); }
    });
  }

  async function adminExperts() {
    const [d, inv] = await Promise.all([api("/v1/admin/experts?status=pending&limit=100"), api("/v1/admin/expert-invites").catch(() => null)]);
    content.innerHTML = (inv ? panel(t("partners.title"), t("partners.text", { slots: inv.slots, partners: inv.partners }),
        '<form id="partner-form" class="app-form"><label class="field"><span>' + esc(t("experts.category")) + '</span><select name="category">' + EXPERT_CATEGORIES.map(c2 => option(c2, t("expertCategory." + c2), false)).join("") + "</select></label>" +
        field(t("partners.note"), "note", "", "text", 'maxlength="200"') + field(t("partners.months"), "free_months", "6", "number", 'min="1" max="24" required') +
        '<button class="primary-button">' + esc(t("partners.create")) + '</button><div id="partner-link"></div></form>' +
        (inv.items.length ? '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("experts.category")) + "</th><th>" + esc(t("partners.note")) + "</th><th>" + esc(t("partners.state")) + "</th><th></th></tr></thead><tbody>" +
          inv.items.map(i => "<tr><td>" + esc(t("expertCategory." + i.category)) + "</td><td>" + esc(i.note || "") + "</td><td>" + esc(i.used_at ? t("partners.used", { name: i.used_by_name || "—" }) + (i.card_status ? " · " + t("expertStatus." + i.card_status) : "") : new Date(i.expires_at) < new Date() ? t("partners.expired") : t("partners.waiting")) + "</td><td>" +
            (i.used_at ? "" : '<button type="button" class="text-button" data-partner-del="' + esc(i.id) + '">' + esc(t("tests.deleteInvite")) + "</button>") + "</td></tr>").join("") + "</tbody></table></div>" : "")) : "") +
      panel(t("adminExperts.section"), t("adminExperts.sectionText"), d.items.length ? d.items.map(x => expertCard(x, true)).join("") : '<p class="muted">' + esc(t("adminExperts.empty")) + "</p>");
    document.querySelector("#partner-form")?.addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      try {
        const r = await api("/v1/admin/expert-invites", { method: "POST", body: JSON.stringify({ category: String(f.get("category")), note: String(f.get("note") || "").trim() || undefined, free_months: Number(f.get("free_months")) || 6 }) });
        const base = location.origin + location.pathname.replace(/admin(\.html)?$/, "");
        const url = base + "?expert=" + encodeURIComponent(r.token);
        const msg = t("partners.message", { cat: t("expertCategory." + f.get("category")), months: f.get("free_months"), url });
        document.querySelector("#partner-link").innerHTML = '<label class="field"><span>' + esc(t("tests.linkReady")) + '</span><input readonly id="partner-url" value="' + esc(url) + '"></label><div class="receipt-actions"><a class="primary-button" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=' + encodeURIComponent(msg) + '">WhatsApp</a></div>';
      } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-partner-del]").forEach(b => b.addEventListener("click", async () => { try { await api("/v1/admin/expert-invites/" + b.dataset.partnerDel, { method: "DELETE" }); await adminExperts(); } catch (x) { status(x.message, true); } }));
    content.querySelectorAll("[data-expert-approve]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/admin/experts/" + encodeURIComponent(b.dataset.expertApprove) + "/approve", { method: "POST", body: JSON.stringify({}) }); await adminExperts(); status(t("adminExperts.approved")); } catch (e) { status(e.message, true); }
    }));
    content.querySelectorAll("[data-expert-reject]").forEach(b => b.addEventListener("click", async () => {
      const note = prompt(t("adminExperts.rejectPrompt"));
      if (!note?.trim()) return;
      try { await api("/v1/admin/experts/" + encodeURIComponent(b.dataset.expertReject) + "/reject", { method: "POST", body: JSON.stringify({ review_note: note.trim() }) }); await adminExperts(); status(t("adminExperts.rejected")); } catch (e) { status(e.message, true); }
    }));
  }

  function noAdminAccess() {
    setHeading("overview");
    content.innerHTML = '<div class="empty-panel"><h2>' + esc(t("adminApp.noAccessTitle")) + "</h2><p>" + esc(t("adminApp.noAccessText")) + '</p><a class="primary-button" href="./">' + esc(t("adminApp.toResident")) + "</a></div>";
  }

  async function loadRoles() {
    if (roles) return roles;
    try { roles = (await api("/v1/me/roles")).roles || []; } catch { roles = []; }
    return roles;
  }
  const isStaff = r => r.some(x => ["admin", "moderator", "billing_admin", "sales", "marketing", "accountant"].includes(x));


  // ---------- Learning ----------
  let learnCourse = null, learnLesson = null;
  const freeCourses = new Set(); // courses of the first module of a profession route (not the Mini-MBA): open with quick entry

  // Minimal, safe Markdown: escape first, then ## headings, -/1. lists, **bold**.
  function md(text) {
    const lines = String(text || "").split(/\r?\n/);
    let html = "", list = null;
    const inline = s => esc(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    const close = () => { if (list) { html += "</" + list + ">"; list = null; } };
    let para = [];
    const flush = () => { if (para.length) { html += "<p>" + inline(para.join(" ")) + "</p>"; para = []; } };
    let table = null;
    const closeTable = () => {
      if (!table) return;
      const [head, ...rows] = table;
      html += '<div class="table-scroll"><table class="data-table lesson-table"><thead><tr>' + head.map(h => "<th>" + inline(h) + "</th>").join("") + "</tr></thead><tbody>" +
        rows.map(r => "<tr>" + head.map((_, k) => "<td>" + inline(r[k] || "") + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>";
      table = null;
    };
    for (const raw of lines) {
      const line = raw.trim();
      if (/^\|.*\|$/.test(line)) {
        flush(); close();
        if (/^\|[\s:|-]+\|$/.test(line)) continue;
        (table = table || []).push(line.slice(1, -1).split("|").map(x => x.trim()));
        continue;
      }
      closeTable();
      if (!line) { flush(); close(); continue; }
      let m;
      if ((m = line.match(/^##\s+(.*)$/))) { flush(); close(); html += "<h3>" + inline(m[1]) + "</h3>"; }
      else if ((m = line.match(/^[-•]\s+(.*)$/))) { flush(); if (list !== "ul") { close(); html += "<ul>"; list = "ul"; } html += "<li>" + inline(m[1]) + "</li>"; }
      else if ((m = line.match(/^\d+[.)]\s+(.*)$/))) { flush(); if (list !== "ol") { close(); html += "<ol>"; list = "ol"; } html += "<li>" + inline(m[1]) + "</li>"; }
      else { close(); para.push(line); }
    }
    flush(); close(); closeTable();
    return html;
  }

  function progressBar(done, total) {
    const pct = total ? Math.round(done / total * 100) : 0;
    return '<div class="learn-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + esc(t("learn.progress", { done, total })) + '"><span style="width:' + pct + '%"></span></div><small>' + esc(t("learn.progress", { done, total })) + "</small>";
  }

  function joinForm() {
    return '<form id="join-form" class="search-form"><input name="code" required minlength="6" maxlength="32" autocomplete="one-time-code" placeholder="' + esc(t("learn.codePlaceholder")) + '" aria-label="' + esc(t("learn.codeLabel")) + '"><button class="primary-button">' + esc(t("learn.join")) + "</button></form>";
  }
  function wireJoin(after) {
    const f = document.querySelector("#join-form");
    if (!f) return;
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const code = String(new FormData(f).get("code") || "").trim();
      const send = async accept => {
        const r = await api("/v1/team/join", { method: "POST", body: JSON.stringify(accept ? { code, accept_terms: true } : { code }) });
        status(t("learn.joined", { name: r.employer_name || t("admin.member") }));
        await after();
      };
      try { await send(false); }
      catch (x) {
        if (x.code !== "terms_acknowledgment_required" || !x.data?.terms) { status(x.message, true); return; }
        const tm = x.data.terms;
        const box = document.createElement("div");
        box.className = "demo-note terms-box";
        box.innerHTML = "<h3>" + esc(t("learn.termsTitle")) + "</h3><p>" + esc(t("learn.termsText", { name: tm.employer_name || t("admin.member"), value: tm.training_value_kzt ? money(tm.training_value_kzt) : "—", months: tm.retention_months || "—" })) +
          '</p><label class="consent-field"><input type="checkbox" id="terms-ack"> <span>' + esc(t("learn.termsAck")) + '</span></label><button type="button" class="primary-button" id="terms-accept">' + esc(t("learn.join")) + "</button>";
        f.after(box);
        box.querySelector("#terms-accept").addEventListener("click", async () => {
          if (!box.querySelector("#terms-ack").checked) { status(t("learn.termsRequired"), true); return; }
          try { await send(true); } catch (y) { status(y.message, true); }
        });
      }
    });
  }

  // Course cover illustration: category colour, emoji and a pattern seeded by the slug (no image files needed).
  const COVER = { sales: ["#1468d8", "#4fa3ff", "briefcase"], marketing: ["#c2306b", "#ff7aa8", "megaphone"], finance: ["#127a4a", "#3fd08a", "bank"], management: ["#6b3fd1", "#a98bff", "users"],
    growth: ["#b45a00", "#ffb04f", "trend"], ai: ["#0b6c8a", "#3cd2f0", "spark"], legal: ["#41506b", "#9fb0cf", "scale"], books: ["#3d2f8f", "#8c7ae6", "book"], other: ["#7a4b14", "#e3a35b", "store"] };
  // ---------- Professions: learning paths made of courses, books and templates ----------
  let profOpen = null;
  async function professions() {
    let list = [], tpl = [];
    try { list = await (await fetch("professions.json", { cache: "no-cache" })).json(); } catch { list = []; }
    try { tpl = await (await fetch("templates/manifest.json", { cache: "no-cache" })).json(); } catch { tpl = []; }
    const access = await api("/v1/learn/access");
    const d = await api("/v1/learn/courses");
    const bySlug = Object.fromEntries(d.items.map(c => [c.slug, c]));
    const lang = ["kk", "en"].includes(I18N.getLocale()) ? I18N.getLocale() : "ru";
    const L = o => (o && (o[lang] || o.ru)) || "";
    const stats = p => {
      const cs = p.courses.map(slug => bySlug[slug]).filter(Boolean);
      const total = cs.reduce((a, c) => a + c.lesson_count, 0), done = cs.reduce((a, c) => a + c.completed_count, 0);
      return { cs, total, done, pct: total ? Math.round(done / total * 100) : 0, finished: cs.length > 0 && cs.every(c => c.lesson_count && c.completed_count >= c.lesson_count) };
    };
    if (profOpen) {
      const p = list.find(x => x.id === profOpen);
      if (p) {
        const st = stats(p);
        // Module tests (Mini-MBA): module N+1 opens only after the module N test is passed; progress comes from the server.
        let exams = [];
        if (p.moduleExams) { try { exams = (await api("/v1/learn/courses/" + encodeURIComponent(p.moduleExams))).lessons || []; } catch { exams = []; } }
        // Paid route (Mini-MBA): the first free_modules modules are open to every registered person, the rest need payment; residents get everything.
        // Residents (paid membership, staff, employer seat) or a bought pass get the whole route; a trial does not (access.resident from the API).
        const fullAccess = access.resident === true || (access.tracks || []).some(x => x === "all" || x === "mini-mba" || (p.track && x === p.track));
        const payLock = mi => p.offer && !fullAccess && mi >= (p.offer.free_modules || 2);
        if (p.id !== "entrepreneur" && p.track !== "mini-mba" && Array.isArray(p.modules) && p.modules[0]) (p.modules[0].courses || []).forEach(x => freeCourses.add(x));
        const modLock = mi => payLock(mi) ? "pay" : mi > 0 && exams[mi - 1] && !exams[mi - 1].completed ? mi : 0;
        const lockText = n => n === "pay" ? t("prof.payLocked") : t("prof.modLocked", { n });
        const stepRow = (c, i, lockN) => '<li class="lesson-row' + (lockN ? " locked" : "") + '"><button type="button" class="lesson-link" data-prof-course="' + esc(c.slug) + '"' + (lockN ? ' data-prof-lock="' + lockN + '"' : "") + '><span class="lesson-num' + (c.lesson_count && c.completed_count >= c.lesson_count ? " done" : "") + '" aria-hidden="true">' + (c.lesson_count && c.completed_count >= c.lesson_count ? "✓" : lockN ? ic("lock") : i + 1) + "</span><span><strong>" + esc(c.title) + "</strong><small>" + (lockN ? esc(lockText(lockN)) : esc(t("learn.meta", { lessons: c.lesson_count, minutes: c.duration_min })) + (c.locked ? " · " + esc(t("prof.locked")) : "")) + "</small></span></button></li>";
        const examRow = (x, n, lockN) => '<li class="lesson-row prof-exam' + (lockN ? " locked" : "") + '"><button type="button" class="lesson-link" data-prof-exam="' + esc(x.id) + '"' + (lockN ? ' data-prof-lock="' + lockN + '"' : "") + '><span class="lesson-num' + (x.completed ? " done" : "") + '" aria-hidden="true">' + (x.completed ? "✓" : ic(lockN ? "lock" : "test")) + "</span><span><strong>" + esc(t("prof.modTest", { n })) + "</strong><small>" + esc(x.completed ? t("prof.modTestPassed") : lockN ? lockText(lockN) : t("prof.modTestMeta")) + "</small></span></button></li>";
        const doneC = c => !!(c.lesson_count && c.completed_count >= c.lesson_count);
        let modDone = 0, num = 0;
        const o0 = p.offer || {};
        const steps = Array.isArray(p.modules) && p.modules.length ? p.modules.map((m, mi) => {
          const cs = (m.courses || []).map(slug => bySlug[slug]).filter(Boolean);
          if (!cs.length) return "";
          const ex = exams[mi], lockN = modLock(mi);
          if (ex ? ex.completed : cs.every(doneC)) modDone++;
          const cases = (m.cases || []).map(k => '<details class="prof-case"><summary><small>' + esc(t(k.type === "company" ? "prof.caseCompany" : "prof.caseOwner")) + "</small><strong>" + esc(L(k.title)) + "</strong></summary><p>" + esc(L(k.text)) + "</p>" +
            (k.source ? '<p class="muted">' + esc(t("prof.caseSource")) + ': <a href="' + esc(safeUrl(k.source.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(k.source.title) + "</a></p>" : "") + "</details>").join("");
          const upsell = p.consult && mi === (o0.free_modules || 2) - 1 ? '<li class="prof-upsell">' + consultBlock(p, fullAccess) + "</li>" : "";
          return '<li class="prof-mod' + (lockN ? " locked" : "") + '"><h4>' + (lockN ? ic("lock", "ic-inline") + " " : "") + esc(t("prof.module", { n: m.n })) + ". " + esc(typeof m.title === "object" ? L(m.title) : m.title) + "</h4>" + cases + "</li>" + cs.map(c => stepRow(c, num++, lockN)).join("") + (ex ? examRow(ex, m.n, lockN) : "") + upsell;
        }).join("") : st.cs.map((c, i) => stepRow(c, i, 0)).join("");
        const o = p.offer;
        const offerBox = (o ? (fullAccess ? '<p class="demo-note">' + esc(t("prof.offerIncluded")) + "</p>" : priceBox({ title: L(p.title), old: o.old, price: o.price, badge: t("prof.offerFree"), note: [mbaNote(o), t("prof.offerFreeMods", { n: o.free_modules || 2 })].filter(Boolean).join(". "), url: o.pay_url }).replace('class="primary-button learn-pay"', 'class="primary-button learn-pay"' + (p.track ? ' data-track-buy="' + esc(p.track) + '"' : ""))) : fullAccess ? "" : courseBox(L(p.title)) + allYearBox()) + consultBlock(p, fullAccess);
        // Industry chapters of a route (Mini-MBA → «Ресторанный бизнес»): each opens its own profession.
        const chapters = (p.chapters || []).map(ch => { const q = list.find(x => x.id === ch.prof); return q ? '<li class="lesson-row"><button type="button" class="lesson-link" data-prof-chapter="' + esc(q.id) + '"><span class="lesson-num" aria-hidden="true">' + ic("star") + "</span><span><strong>" + esc(L(ch.title)) + ": " + esc(L(q.card || q.title)) + "</strong><small>" + esc(t("prof.chapterHint", { n: (q.modules || []).length || q.courses.length })) + "</small></span></button></li>" : ""; }).join("");
        const modLine = Array.isArray(p.modules) && p.modules.length ? '<p class="prof-modline">' + esc(t("prof.modProgress", { done: modDone, total: p.modules.length })) + "</p>" : "";
        const books = p.books.map(b => bySlug[b]).filter(Boolean).map(c => '<button type="button" class="chip-tab" data-prof-course="' + esc(c.slug) + '">' + esc(c.title.split(" — ")[0]) + "</button>").join("");
        const tpls = p.templates.map(f => tpl.find(x => x.file === "templates/" + f + ".xlsx" || x.file === "templates/" + f + ".docx")).filter(Boolean).map(x => '<a class="chip-tab" href="' + esc(x.file) + '" download>' + esc(x.title) + "</a>").join("");
        content.innerHTML = '<button type="button" class="text-button" id="prof-back">← ' + esc(t("prof.all")) + "</button>" +
          panel(L(p.title), L(p.desc), offerBox + progressBar(st.done, st.total) + modLine + (st.finished ? '<p class="demo-note">' + esc(t("prof.finished")) + "</p>" : "") + '<h3>' + esc(t("prof.steps")) + '</h3><ol class="lesson-list">' + steps + "</ol>" +
            (p.consult ? consultBlock(p, fullAccess) : "") + (chapters ? "<h3>" + esc(t("prof.chapters")) + '</h3><ol class="lesson-list">' + chapters + "</ol>" : "") +
            (books ? "<h3>" + esc(t("prof.books")) + '</h3><div class="chip-tabs">' + books + "</div>" : "") + (tpls ? "<h3>" + esc(t("prof.templates")) + '</h3><div class="chip-tabs">' + tpls + "</div>" : ""));
        content.querySelector("#prof-back").addEventListener("click", () => { profOpen = null; render("professions"); });
        content.querySelectorAll("[data-prof-chapter]").forEach(b => b.addEventListener("click", () => { profOpen = b.dataset.profChapter; render("professions"); window.scrollTo(0, 0); }));
        content.querySelectorAll("[data-prof-course],[data-prof-exam]").forEach(b => b.addEventListener("click", async () => {
          if (b.dataset.profLock === "pay") return mbaSheet(p);
          if (b.dataset.profLock) return status(t("prof.modLocked", { n: b.dataset.profLock }), true);
          if (mustVerify() && !(b.dataset.profCourse && freeCourses.has(b.dataset.profCourse)) && !(await needVerify("prof"))) return;
          if (b.dataset.profExam) { learnLesson = b.dataset.profExam; render("lesson"); window.scrollTo(0, 0); return; }
          learnCourse = b.dataset.profCourse; render("course");
        }));
        return;
      }
    }
    const PROF_ORDER = ["entrepreneur", "restaurateur", "ai", "ai-operator", "ai-content-maker", "ai-assistant-exec", "marketer", "sales-manager", "head-of-sales", "finance", "manager", "cfo", "ops-director", "hr", "owner-restaurant", "owner-beauty", "owner-dentistry", "owner-retail", "seller-kaspi", "owner-construction", "owner-education", "owner-manufacturing", "importer-china", "owner-franchise", "b2b-tenders", "smm", "targetologist"];
    const rank = id => { const i = PROF_ORDER.indexOf(id); return i < 0 ? 900 : i; };
    list = list.slice().sort((a, b) => rank(a.id) - rank(b.id));
    const cards = list.map(p => { const st = stats(p); return '<button type="button" class="pcard' + (st.done ? " started" : "") + '" data-prof="' + esc(p.id) + '"><b>' + esc(L(p.card || p.title)) + "</b><small>" + esc(t("prof.cert", { courses: st.cs.length || p.courses.length })) + "</small>" + (st.done ? '<i class="pbar"><i style="width:' + st.pct + '%"></i></i>' : "") + "<em>" + esc(t(st.done ? (st.finished ? "learn.review" : "learn.continue") : "learn.start")) + "</em></button>"; }).join("");
    content.innerHTML = '<section class="pdark"><h2>' + esc(t("prof.title")) + "</h2><p>" + esc(t("prof.text")) + '</p><div class="pgrid">' + (cards || '<p class="muted">' + esc(t("learn.empty")) + "</p>") + "</div></section>";
    content.querySelectorAll("[data-prof]").forEach(b => b.addEventListener("click", () => { profOpen = b.dataset.prof; render("professions"); }));
  }

  // Real book covers (small copies kept next to the app); books without one keep the drawn cover.
  let coverManifest = null, libCounts = {};
  async function loadCovers() {
    if (!coverManifest) {
      const get = async u => { try { return await (await fetch(u, { cache: "no-cache" })).json(); } catch { return {}; } };
      const [books, courses] = await Promise.all([get("covers/manifest.json"), get("covers-course/manifest.json")]);
      coverManifest = Object.assign({}, courses, books);
    }
    if (!libCounts.tests) {
      const get = async u => { try { return await (await fetch(u, { cache: "no-cache" })).json(); } catch { return {}; } };
      // Counts for the library tiles (owner, 04.12: everything visible on the first screen, no scrolling).
      try {
        const [prof, tpl, tst, fb, crs] = await Promise.all([get("professions.json"), get("templates/manifest.json"), api("/v1/tests").catch(() => ({ items: [] })), loadFreeBooks(), api("/v1/learn/courses").catch(() => ({ items: [] }))]);
        // Same data the lists are built from: «Книги» = books/manifest.json, «Summary» = courses of the books category.
        libCounts = { professions: Array.isArray(prof) ? prof.length : 0, templates: Array.isArray(tpl) ? tpl.length : 0, tests: (tst.items || []).length,
          reads: (fb || []).length, books: (crs.items || []).filter(c => c.category === "books" && coverManifest && coverManifest[c.slug]).length };
      } catch { /* tiles show without numbers */ }
    }
    return coverManifest;
  }
  // Library home modelled on Litres / Blinkist / Skillbox: topic chips, «Моё обучение» (goal, in progress with %, saved),
  // a personal row after a 2-question survey, «Книга дня», topic rows and fanned collections. Per-viewer state lives in localStorage.
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage off */ } };
  const COLLECTIONS = [
    { key: "sales", books: ["100m-offers-hormozi", "challenger-sale", "fanatical-prospecting", "little-red-book-selling", "exactly-what-to-say", "influence-cialdini", "never-split-difference-voss", "getting-to-yes-fisher-ury"] },
    { key: "team", books: ["five-dysfunctions", "first-break-all-rules", "culture-code", "no-rules-rules", "leaders-eat-last", "multipliers-wiseman", "extreme-ownership", "new-one-minute-manager"] },
    { key: "money", books: ["financial-intelligence-entrepreneurs", "millionaire-next-door-stanley", "intelligent-investor-graham", "black-swan-taleb", "antifragile-taleb"] },
    { key: "start", books: ["lean-startup", "mom-test-fitzpatrick", "business-model-generation", "e-myth-revisited", "crossing-the-chasm-moore", "hooked-eyal"] },
    { key: "marketing", books: ["22-laws-marketing-ries-trout", "contagious-berger", "made-to-stick-heath", "blue-ocean-strategy", "hooked-eyal"] },
    { key: "focus", books: ["atomic-habits", "deep-work", "getting-things-done", "essentialism-mckeown", "eat-that-frog-tracy", "jedi-techniques-dorofeev", "make-time-knapp", "7-habits"] },
    { key: "founders", books: ["everything-store-stone", "grinding-it-out-kroc", "made-in-america-walton", "delivering-happiness", "hard-thing-about-hard-things"] }
  ];
  const ROLE_CATS = { owner: ["finance", "management", "growth"], sales: ["sales", "marketing"], marketing: ["marketing", "ai"], manager: ["management", "sales"], start: ["growth", "finance", "marketing"] };
  const listenPct = slug => { const p = lsGet("friends.listen", {})["audio/" + slug + ".mp3"]; return p ? Math.round(p * 100) : 0; };
  // ---------- «Книги»: full texts in the public domain (author and translator died 70+ years ago), free for everyone, even without signing in ----------
  let freeBooks = null, freeBooksLoading = null;
  const loadFreeBooks = () => freeBooks ? Promise.resolve(freeBooks) : (freeBooksLoading = freeBooksLoading || fetch("books/manifest.json").then(r => r.ok ? r.json() : { books: [] }).then(j => (freeBooks = j.books || [])).catch(() => (freeBooks = [])));
  const fbL = o => { const l = I18N.getLocale(); return (o && (o[l] || o.ru || o.en)) || ""; };
  const fbSorted = () => { const kk = I18N.getLocale() === "kk"; return (freeBooks || []).slice().sort((a, b) => (kk ? (b.lang === "kk") - (a.lang === "kk") : (a.lang === "kk") - (b.lang === "kk"))); };
  const fbCover = b => '<span class="fb-cover" style="--fb:' + esc(/^#[0-9a-f]{6}$/i.test(b.color) ? b.color : "#2d4a7a") + '" aria-hidden="true"><small>' + esc(fbL(b.author)) + "</small><b>" + esc(fbL(b.title).replace(/^[^.]{2,20}\.\s+(?=\S)/, "")) + "</b><i>friends." + " \u00b7 " + t(b.lang === "kk" ? "fbooks.tagKk" : "fbooks.tagEn") + "</i></span>";
  const fbState = () => lsGet("friends.fbook", {});
  const fbPct = b => { const s = fbState()[b.id]; return s ? Math.round(100 * (s.ch + 1) / b.chapters.length) : 0; };
  const fbCard = b => { const p = fbPct(b); return '<button type="button" class="row-card is-book fb-card" data-fbook="' + esc(b.id) + '" aria-label="' + esc(fbL(b.title) + ", " + fbL(b.author)) + '">' + fbCover(b) + (p ? '<i class="row-prog" style="width:' + p + '%"></i>' : "") + "<small>" + esc(fbL(b.title)) + "</small></button>"; };
  function freeBooksRow(opts = {}) {
    if (!freeBooks || !freeBooks.length) return "";
    return '<section class="lib-row lib-books fb-row"><h3>' + esc(t("fbooks.shelf")) + ' <span class="lib-count">' + freeBooks.length + "</span>" + (opts.more ? ' <button type="button" class="text-button fb-more" data-view="reads">' + esc(t("fbooks.all")) + "</button>" : "") + '</h3><p class="muted fb-note">' + esc(t("fbooks.note")) + '</p><div class="lib-track">' + fbSorted().map(fbCard).join("") + "</div></section>";
  }
  async function reads() {
    await loadFreeBooks();
    const groups = [["kk", t("fbooks.kk")], ["money", t("fbooks.t.money")], ["mindset", t("fbooks.t.mindset")], ["biography", t("fbooks.t.biography")], ["management", t("fbooks.t.management")], ["sales", t("fbooks.t.sales")], ["strategy", t("fbooks.t.strategy")], ["economics", t("fbooks.t.economics")]];
    const going = (freeBooks || []).filter(b => fbState()[b.id]);
    const row = (title, list) => list.length ? '<section class="lib-row lib-books"><h3>' + esc(title) + ' <span class="lib-count">' + list.length + '</span></h3><div class="lib-track">' + list.map(fbCard).join("") + "</div></section>" : "";
    content.innerHTML = '<div class="lib-home fb-home"><div class="fb-hero"><b>' + esc(t("fbooks.heroTitle", { n: (freeBooks || []).length })) + "</b><p>" + esc(t("fbooks.note")) + "</p></div>" +
      row(t("fbooks.continue"), going) + groups.map(([k, title]) => row(title, (freeBooks || []).filter(b => k === "kk" ? b.lang === "kk" : b.lang !== "kk" && b.topic === k))).join("") +
      '<p class="muted fb-legal">' + esc(t("fbooks.legal")) + "</p></div>";
  }
  async function openFreeBook(id, chapter) {
    if (!chapter) atrack("click", "lib-book");
    await loadFreeBooks();
    const b = (freeBooks || []).find(x => x.id === id);
    if (!b) return;
    document.querySelector(".fb-reader")?.remove();
    const st = fbState(), saved = st[id] || { ch: 0, y: 0 };
    let ch = Number.isInteger(chapter) ? chapter : Math.min(saved.ch || 0, b.chapters.length - 1);
    let size = lsGet("friends.fbookSize", 18);
    const box = document.createElement("div");
    box.className = "fb-reader";
    box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", fbL(b.title));
    box.innerHTML = '<div class="fb-bar"><button type="button" class="icon-button fb-close" aria-label="' + esc(t("fbooks.close")) + '">' + ic("back") + '</button><div class="fb-bar-t"><b>' + esc(fbL(b.title)) + "</b><small>" + esc(fbL(b.author)) + '</small></div><button type="button" class="icon-button fb-size" aria-label="' + esc(t("fbooks.size")) + '">Aa</button><button type="button" class="icon-button fb-toc-btn" aria-label="' + esc(t("fbooks.toc")) + '">☰</button></div>' +
      '<div class="fb-scroll"><article class="fb-text" lang="' + esc(b.lang) + '"></article></div><div class="fb-foot"><button type="button" class="ghost-button fb-prev">‹ ' + esc(t("fbooks.prev")) + '</button><span class="fb-pos"></span><button type="button" class="primary-button fb-next">' + esc(t("fbooks.next")) + " ›</button></div>" +
      '<div class="fb-toc" hidden><div class="fb-toc-head"><b>' + esc(t("fbooks.toc")) + '</b><button type="button" class="icon-button fb-toc-close" aria-label="' + esc(t("fbooks.close")) + '">×</button></div><ol>' + b.chapters.map((c, i) => '<li><button type="button" data-fb-ch="' + i + '">' + esc(c || t("fbooks.part", { n: i + 1 })) + "</button></li>").join("") + '</ol><p class="muted fb-rights">' + esc(t("fbooks.rights", { people: b.rights.people.map(p => p.name + " (†" + p.died + ")").join(", "), source: b.rights.source })) + "</p></div>";
    document.body.appendChild(box);
    document.body.classList.add("fb-open");
    const scroller = box.querySelector(".fb-scroll"), text = box.querySelector(".fb-text");
    const save = () => { const s = fbState(); s[id] = { ch, y: scroller.scrollTop, at: Date.now() }; lsSet("friends.fbook", s); };
    const para = p => p.startsWith("## ") ? "<h3>" + esc(p.slice(3)) + "</h3>" : "<p>" + esc(p) + "</p>";
    async function show(n, y) {
      ch = Math.max(0, Math.min(n, b.chapters.length - 1));
      text.innerHTML = '<p class="muted">' + esc(t("common.loading")) + "</p>";
      let c = null;
      try { const r = await fetch("books/" + encodeURIComponent(b.id) + "/" + ch + ".json"); if (r.ok) c = await r.json(); } catch { /* offline */ }
      if (!c) { text.innerHTML = '<p class="muted">' + esc(t("fbooks.error")) + "</p>"; return; }
      const last = ch === b.chapters.length - 1;
      text.style.fontSize = size + "px";
      text.innerHTML = "<h2>" + esc(c.t || t("fbooks.part", { n: ch + 1 })) + "</h2>" + c.p.map(para).join("") +
        (last ? '<div class="fb-end"><b>' + esc(t("fbooks.endTitle")) + "</b><p>" + esc(t(token() ? "fbooks.endText" : "fbooks.endGuest")) + "</p>" + (token() ? '<button type="button" class="primary-button fb-close-end">' + esc(t("fbooks.endBtn")) + "</button>" : '<button type="button" class="primary-button fb-join">' + esc(t("fbooks.join")) + "</button>") + "</div>" : "");
      box.querySelector(".fb-pos").textContent = (ch + 1) + " / " + b.chapters.length;
      box.querySelector(".fb-prev").disabled = ch === 0;
      box.querySelector(".fb-next").hidden = last;
      scroller.scrollTop = y || 0;
      save();
      trackView("fbook:" + b.id);
    }
    const close = () => { save(); box.remove(); document.body.classList.remove("fb-open"); document.removeEventListener("keydown", onKey); if (active === "reads" && token()) reads(); };
    const onKey = e => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    let tick = 0;
    scroller.addEventListener("scroll", () => { clearTimeout(tick); tick = setTimeout(save, 400); }, { passive: true });
    box.addEventListener("click", e => {
      const x = e.target;
      if (x.closest(".fb-close") || x.closest(".fb-close-end")) return close();
      if (x.closest(".fb-join")) { close(); return login(); }
      if (x.closest(".fb-prev")) return show(ch - 1);
      if (x.closest(".fb-next")) return show(ch + 1);
      if (x.closest(".fb-toc-btn")) { box.querySelector(".fb-toc").hidden = false; return; }
      if (x.closest(".fb-toc-close")) { box.querySelector(".fb-toc").hidden = true; return; }
      const j = x.closest("[data-fb-ch]");
      if (j) { box.querySelector(".fb-toc").hidden = true; return show(Number(j.dataset.fbCh)); }
      if (x.closest(".fb-size")) { size = size >= 24 ? 15 : size + 3; lsSet("friends.fbookSize", size); text.style.fontSize = size + "px"; }
    });
    box.querySelector(".fb-close").focus();
    await show(ch, Number.isInteger(chapter) ? 0 : saved.y);
  }
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-fbook]"); if (!b) return; e.preventDefault(); e.stopPropagation(); openFreeBook(b.dataset.fbook); }, true);
  function libraryHome(all, opts = {}) {
    if (learnQuery.trim()) return "";
    const covers = coverManifest || {}, audio = audioManifest || {}, saved = lsGet("friends.saved", []), prefs = lsGet("friends.prefs", null);
    const pct = c => c.category === "books" ? listenPct(c.slug) : (c.lesson_count ? Math.round(100 * (c.completed_count || 0) / c.lesson_count) : 0);
    const card = (c, showPct) => { const p = pct(c); return '<button type="button" class="row-card' + (c.category === "books" ? " is-book" : "") + '" data-course="' + esc(c.slug) + '">' +
      (covers[c.slug] ? '<img src="' + esc(covers[c.slug]) + '" alt="" loading="lazy" decoding="async">' : '<span class="row-ph">' + ic((COVER[c.category] || COVER.other)[2]) + "</span>") +
      (audio[c.slug] ? '<span class="row-badge">' + esc(t("lib.badgeAudio")) + "</span>" : "") +
      '<span class="row-save' + (saved.includes(c.slug) ? " on" : "") + '" data-save="' + esc(c.slug) + '" role="button" aria-label="' + esc(t("lib.save")) + '">' + ic("heart") + "</span>" +
      (showPct && p ? '<i class="row-prog" style="width:' + p + '%"></i><em class="row-pct">' + p + "%</em>" : "") + "<small>" + esc(c.title) + "</small></button>"; };
    const row = (title, list, opts = {}) => list.length ? '<section class="lib-row' + (opts.cls ? " " + opts.cls : "") + '"><h3>' + esc(title) + (opts.count ? ' <span class="lib-count">' + list.length + "</span>" : "") + '</h3><div class="lib-track">' + list.map(c => card(c, opts.pct)).join("") + "</div></section>" : "";
    const uni = all.filter(c => UNI_COURSES.includes(c.slug));
    const courses = all.filter(c => c.category !== "books" && !UNI_COURSES.includes(c.slug)), books = all.filter(c => c.category === "books" && covers[c.slug]);
    const bySlug = Object.fromEntries(all.map(c => [c.slug, c]));
    const cats = ["sales", "marketing", "finance", "ai", "management", "growth", "legal"].filter(k => courses.some(c => c.category === k));
    const chips = '<div class="chip-row lib-chips" role="group" aria-label="' + esc(t("learn.categories")) + '">' + ["all", ...cats, "books"].map(k => '<button type="button" class="chip' + (k === learnFilter ? " active" : "") + '" data-learn-cat="' + k + '">' + esc(k === "all" ? t("lib.all") : k === "books" ? t("books.section") : I18N.label("courseCategory", k)) + "</button>").join("") + "</div>";
    if (learnFilter !== "all") {
      const list = learnFilter === "books" ? books : courses.filter(c => c.category === learnFilter);
      return '<div class="lib-home">' + chips + row(learnFilter === "books" ? t("books.section") : I18N.label("courseCategory", learnFilter), list, { count: true, cls: learnFilter === "books" ? "lib-books" : "" }) + "</div>";
    }
    const going = [...courses.filter(c => c.completed_count > 0 && c.completed_count < c.lesson_count), ...books.filter(c => listenPct(c.slug) > 0 && listenPct(c.slug) < 98)];
    const goal = lsGet("friends.goal", 0), today = lsGet("friends.today", {}), todayKey = new Date().toISOString().slice(0, 10), done = today.day === todayKey ? today.min || 0 : 0;
    const goalCard = '<button type="button" class="lib-goal" data-lib="goal"><span class="lib-goal-ic">' + ic("flag") + "</span><span><b>" + esc(t("lib.goal")) + "</b><small>" + esc(goal ? t("lib.goalProgress", { done: Math.min(done, goal), goal }) : t("lib.goalSet")) + "</small></span>" + (goal ? '<i class="lib-goal-bar"><i style="width:' + Math.min(100, Math.round(100 * done / goal)) + '%"></i></i>' : '<span class="me-go">›</span>') + "</button>";
    const rem = lsGet("friends.remind", {}), nowMs = Date.now();
    const stopItem = going.find(c => !(rem[c.slug] && (rem[c.slug].no || rem[c.slug].at > nowMs)));
    const dueItem = going.find(c => rem[c.slug] && !rem[c.slug].no && rem[c.slug].at <= nowMs);
    const askItem = dueItem || stopItem;
    const stopCard = askItem ? '<div class="lib-stop"><small>' + esc(t(dueItem ? "lib.remindDue" : "lib.stopEyebrow")) + "</small><b>" + esc(askItem.title) + " · " + pct(askItem) + "%</b><span>" + esc(t("lib.stopQ")) + '</span><div class="lib-stop-act"><button type="button" class="primary-button" data-course="' + esc(askItem.slug) + '">' + esc(t("learn.continue")) + '</button><button type="button" class="ghost-button" data-remind="' + esc(askItem.slug) + '">' + esc(t("lib.remindTomorrow")) + '</button><button type="button" class="text-button" data-remind-no="' + esc(askItem.slug) + '">' + esc(t("lib.remindNo")) + "</button></div></div>" : "";
    const forYou = prefs ? courses.filter(c => (prefs.cats || []).concat(ROLE_CATS[prefs.role] || []).includes(c.category)).slice(0, 20) : [];
    const survey = prefs ? "" : '<button type="button" class="lib-survey" data-lib="survey"><b>' + esc(t("lib.surveyTitle")) + "</b><span>" + esc(t("lib.surveyBtn")) + "</span></button>";
    const day = books.length ? books[Math.floor(Date.now() / 864e5) % books.length] : null;
    const dayCard = day ? '<button type="button" class="book-day" data-course="' + esc(day.slug) + '"><img src="' + esc(covers[day.slug]) + '" alt="" decoding="async"><span><small>' + esc(t("lib.bookDay")) + "</small><b>" + esc(day.title) + "</b><em>" + esc(t("lib.bookDayHint")) + "</em></span></button>" : "";
    const fans = COLLECTIONS.map(col => ({ col, list: col.books.map(s => bySlug["book-" + s]).filter(c => c && covers[c.slug]) })).filter(x => x.list.length >= 3);
    const fanRow = fans.length ? '<section class="lib-row"><h3>' + esc(t("lib.collections")) + '</h3><div class="lib-track">' + fans.map(({ col, list }) => '<button type="button" class="fan-card" data-collection="' + col.key + '"><span class="fan">' + list.slice(0, 3).map((c, i) => '<img class="f' + i + '" src="' + esc(covers[c.slug]) + '" alt="" loading="lazy">').join("") + "</span><b>" + esc(t("lib.col." + col.key)) + "</b><small>" + esc(t("lib.books", { n: list.length })) + "</small></button>").join("") + "</div></section>" : "";
    const READ = ["atomic-habits", "7-habits", "deep-work", "lean-startup", "blue-ocean-strategy", "hard-thing-about-hard-things", "everything-store-stone", "getting-things-done", "made-to-stick-heath", "essentialism-mckeown"];
    const readers = READ.map(s => bySlug["book-" + s]).filter(c => c && covers[c.slug]);
    const TOP_TESTS = ["strengths", "stress-burnout", "money-mindset", "entrepreneur-potential", "depressiya", "big-five", "leadership-style", "emotional-intelligence"];
    const coverCard = (attrs, src, label) => '<' + (attrs.startsWith("href") ? "a" : "button type=\"button\"") + ' class="row-card is-book" ' + attrs + '><img src="' + esc(src) + '" alt="" loading="lazy" decoding="async"><small>' + esc(label) + "</small></" + (attrs.startsWith("href") ? "a" : "button") + ">";
    const shelf = (title, cards, cls) => '<section class="lib-row ' + (cls || "lib-books") + '"><h3>' + esc(title) + '</h3><div class="lib-track">' + cards.join("") + "</div></section>";
    const testsRow = shelf(t("lib.topTests"), TOP_TESTS.map(s => coverCard('data-view="tests"', "covers-test/" + s + (s === "strengths" ? ".jpg?v=2" : ".jpg"), t("testShort." + s)).replace('class="row-card is-book"', 'class="row-card is-book cov-test"').replace("<small>", '<i class="cov-tint" aria-hidden="true"></i><small>')));
    // «Переезд в Казахстан»: free relocant shelf (courses, readiness test, lease template); shown when the courses are seeded.
    const relocCards = [bySlug["relocation-first-steps"] && coverCard('data-course="relocation-first-steps"', "covers-doc/reloc-first-steps.jpg", t("lib.relocSteps")),
      bySlug["business-in-kazakhstan"] && coverCard('data-course="business-in-kazakhstan"', "covers-doc/reloc-business.jpg", t("lib.relocCourse")),
      coverCard('data-lib-test="kz-business-readiness"', "covers-doc/reloc-test.jpg", t("lib.relocTest")),
      coverCard('href="templates/dogovor-arendy-kvartiry.docx" download', "covers-doc/dogovor-arendy-kvartiry.jpg", t("lib.relocLease"))].filter(Boolean);
    const relocRow = relocCards.length > 2 ? shelf(t("lib.reloc"), relocCards) : "";
    const TOP_PROF = ["restaurateur", "entrepreneur", "ai-operator", "ai", "ai-content-maker", "marketer", "sales-manager", "ai-assistant-exec"];
    const profRow = shelf(t("lib.topProf"), TOP_PROF.map(p => '<button type="button" class="row-card" data-prof-go="' + p + '"><img src="covers-prof/' + p + '.jpg" alt="" loading="lazy" decoding="async"><small>' + esc(t("lib.prof." + p)) + "</small></button>"), "lib-profs");
    const DOCS = [["trudovoy-dogovor", "docx", "lib.doc1"], ["dds", "xlsx", "lib.doc2"], ["dogovor-arendy", "docx", "lib.doc3"], ["kommercheskoe-predlozhenie", "docx", "lib.doc4"], ["akt-vypolnennyh-rabot", "docx", "lib.doc5"], ["prikaz-o-prieme", "docx", "lib.doc6"]];
    const docsRow = shelf(t("lib.topDocs"), DOCS.map(([f, ext, k]) => coverCard('href="templates/' + f + "." + ext + '" download', "covers-doc/" + f + ".jpg", t(k))));
    const tiles = "";
    return '<div class="lib-home">' + (opts.noTalent ? "" : topTiles(uni, covers)) + installCard() + stopCard + (opts.noTalent ? "" : restoFeature()) + goalCard + row(t("lib.continue"), going, { pct: true, count: true, cls: "lib-continue" }) + row(t("lib.uniShelf"), uni, { cls: "lib-uni" }) + freeBooksRow({ more: true }) + row(t("lib.readers"), readers, { cls: "lib-books" }) + testsRow + relocRow + profRow + docsRow + dayCard + row(t("lib.saved"), saved.map(s => bySlug[s]).filter(Boolean), { count: true }) +
      (forYou.length ? row(t("lib.forYou"), forYou) : survey) + fanRow + chips +
      cats.map(k => row(I18N.label("courseCategory", k), courses.filter(c => c.category === k))).join("") +
      row(t("lib.bestsellers"), books.slice(0, 100), { cls: "lib-books", count: true }) + "</div>";
  }
  /** «Ресторатор: опыт 20+ ресторанов Досбола» as a large card on the first screen of the library (owner, 06.12). */
  const restoFeature = () => '<button type="button" class="resto-feature" data-prof-go="restaurateur"><img src="covers-prof/restaurateur.jpg" alt="" decoding="async"><span><small>' + esc(t("resto.eyebrow")) + "</small><b>" + esc(t("lib.prof.restaurateur")) + "</b><em>" + esc(t("resto.tagline")) + '</em><i class="resto-go">' + esc(t("resto.cta")) + " ›</i></span></button>";
  // University courses live on their own shelf, not in the general category rows (owner 09.12, T-0912a).
  const UNI_COURSES = ["stanford-cs329z-ai-agents"];
  /** First screen of the library: Mini-MBA, university courses, Gallup Pro (owner 09.12, T-0912a/b). */
  function topTiles(uni, covers) {
    const tile = (attrs, img, title, sub, note, cls) => '<button type="button" class="top-tile ' + cls + '" ' + attrs + ">" + (img ? '<img src="' + esc(img) + '" alt="" decoding="async">' : "") + "<span><b>" + esc(title) + "</b><em>" + esc(sub) + "</em>" + (note ? "<small>" + esc(note) + "</small>" : "") + "</span></button>";
    const u = uni[0];
    return '<section class="lib-top3" aria-label="' + esc(t("lib.top.title")) + '">' +
      tile('data-prof-go="entrepreneur"', "covers-course/mini-mba-friends.jpg", t("lib.top.mba"), t("lib.top.mbaSub"), "", "tt-mba") +
      (u ? tile('data-course="' + esc(u.slug) + '"', covers[u.slug] || "", t("lib.top.uni"), t("lib.top.uniSub"), "", "tt-uni") : "") +
      tile('data-lib-test="strengths"', "covers-test/strengths.jpg?v=2", t("testShort.strengths"), t("talent.tagline"), t("gallup.disclaimer"), "tt-gallup") + "</section>";
  }
  // Clicks inside the library home that are not «open this course»: save heart, goal, survey, collection.
  let libCtx = null, libWired = false;
  function wireLibraryHome(rerender, all) {
    libCtx = { rerender, all };
    if (libWired) return;
    libWired = true;
    content.addEventListener("click", e => {
      if (!libCtx || !content.querySelector(".lib-home")) return;
      const { rerender, all } = libCtx;
      const sv = e.target.closest("[data-save]");
      if (sv) { e.stopPropagation(); e.preventDefault(); const list = lsGet("friends.saved", []); const s = sv.dataset.save; lsSet("friends.saved", list.includes(s) ? list.filter(x => x !== s) : [s, ...list]); rerender(); return; }
      const lt = e.target.closest("[data-lib-test]");
      if (lt) { e.stopPropagation(); e.preventDefault(); testSlug = lt.dataset.libTest; testResult = null; render("test"); return; }
      const pg = e.target.closest("[data-prof-go]");
      if (pg) { e.stopPropagation(); e.preventDefault(); profOpen = pg.dataset.profGo; render("professions"); return; }
      const rm = e.target.closest("[data-remind],[data-remind-no]");
      if (rm) { e.stopPropagation(); e.preventDefault(); const r = lsGet("friends.remind", {}); const no = rm.hasAttribute("data-remind-no"); const s = no ? rm.dataset.remindNo : rm.dataset.remind;
        r[s] = no ? { no: true } : { at: Date.now() + 20 * 3600e3 }; lsSet("friends.remind", r);
        if (!no && "Notification" in window && Notification.permission === "default") { try { Notification.requestPermission(); } catch (_) {} }
        rerender(); return; }
      const lib = e.target.closest("[data-lib]");
      if (lib && lib.dataset.lib === "goal") { e.stopPropagation(); return libSheet(t("lib.goal"), [5, 15, 30, 60].map(m => ({ label: t("lib.goalMin", { n: m }), act: () => { lsSet("friends.goal", m); rerender(); } }))); }
      if (lib && lib.dataset.lib === "survey") { e.stopPropagation(); return librarySurvey(rerender); }
      const col = e.target.closest("[data-collection]");
      if (col) { e.stopPropagation(); const c = COLLECTIONS.find(x => x.key === col.dataset.collection); const covers = coverManifest || {}; const list = c.books.map(s => all.find(i => i.slug === "book-" + s)).filter(i => i && covers[i.slug]);
        return libSheet(t("lib.col." + c.key), list.map(i => ({ label: i.title, img: covers[i.slug], act: () => { learnCourse = i.slug; render("course"); } }))); }
    }, true);
  }
  function libSheet(title, items) {
    const d = document.createElement("dialog"); d.className = "menu-sheet lib-sheet";
    d.innerHTML = "<h3>" + esc(title) + '</h3><div class="lib-sheet-list">' + items.map((x, i) => '<button type="button" class="lib-sheet-item" data-i="' + i + '">' + (x.img ? '<img src="' + esc(x.img) + '" alt="">' : "") + "<span>" + esc(x.label) + "</span></button>").join("") + '</div><button type="button" class="outline-button" data-close>' + esc(t("common.close")) + "</button>";
    document.body.appendChild(d); d.showModal();
    d.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) { d.close(); items[Number(b.dataset.i)].act(); } else if (e.target.closest("[data-close]") || e.target === d) d.close(); });
    d.addEventListener("close", () => d.remove());
  }
  function librarySurvey(rerender) {
    const roles = ["owner", "manager", "sales", "marketing", "start"], cats = ["sales", "marketing", "finance", "ai", "management", "growth", "legal"];
    const d = document.createElement("dialog"); d.className = "menu-sheet lib-sheet";
    d.innerHTML = "<h3>" + esc(t("lib.surveyTitle")) + "</h3><p><b>" + esc(t("lib.q1")) + '</b></p><div class="chip-row">' + roles.map(r => '<button type="button" class="chip" data-role="' + r + '">' + esc(t("lib.role." + r)) + "</button>").join("") +
      "</div><p><b>" + esc(t("lib.q2")) + '</b></p><div class="chip-row">' + cats.map(k => '<button type="button" class="chip" data-cat="' + k + '">' + esc(I18N.label("courseCategory", k)) + "</button>").join("") + '</div><button type="button" class="primary-button" data-done>' + esc(t("lib.surveyDone")) + "</button>";
    document.body.appendChild(d); d.showModal();
    let role = "", picked = [];
    d.addEventListener("click", e => {
      const r = e.target.closest("[data-role]"), c = e.target.closest("[data-cat]");
      if (r) { role = r.dataset.role; d.querySelectorAll("[data-role]").forEach(b => b.classList.toggle("active", b === r)); }
      if (c) { const k = c.dataset.cat; picked = picked.includes(k) ? picked.filter(x => x !== k) : [...picked, k]; c.classList.toggle("active"); }
      if (e.target.closest("[data-done]")) { lsSet("friends.prefs", { role, cats: picked }); d.close(); rerender(); }
      if (e.target === d) d.close();
    });
    d.addEventListener("close", () => d.remove());
  }
  // Book shelf: a horizontal strip of real covers on top of Саммари, voiced books first; it drifts slowly and stops when touched.
  function bookShelf(items) {
    const m = audioManifest || {};
    const all = items.filter(c => c.category === "books" && coverManifest && coverManifest[c.slug]);
    if (!all.length) return "";
    const audioFirst = all.slice().sort((x, y) => (m[y.slug] ? 1 : 0) - (m[x.slug] ? 1 : 0));
    const pctOf = c => listenPct(c.slug);
    const doneN = all.filter(c => pctOf(c) >= 98).length, going = all.filter(c => pctOf(c) > 0 && pctOf(c) < 98);
    const audioN = all.filter(c => m[c.slug]).length;
    const cur = going[0];
    const head = '<div class="bs-head"><b>' + all.length + '</b><span>' + esc(t("books.countLine", { audio: audioN })) + "</span></div>";
    const stats = '<div class="bs-stats"><div><b>' + doneN + "</b><span>" + esc(t("books.statDone")) + "</span></div><div><b>" + going.length + "</b><span>" + esc(t("books.statGoing")) + "</span></div><div><b>" + Math.max(0, all.length - doneN - going.length) + "</b><span>" + esc(t("books.statAhead")) + "</span></div></div>";
    const curCard = cur ? '<button type="button" class="bs-cur" data-course="' + esc(cur.slug) + '"><img src="' + esc(coverManifest[cur.slug]) + '" alt=""><span><small>' + esc(t("books.nowReading")) + "</small><b>" + esc(cur.title) + '</b><i class="bs-bar"><i style="width:' + pctOf(cur) + '%"></i></i><em>' + pctOf(cur) + "% · " + esc(t("learn.continue")) + "</em></span></button>" : "";
    const book = c => '<button type="button" class="shelf-book" data-course="' + esc(c.slug) + '"><img src="' + esc(coverManifest[c.slug]) + '" alt="" loading="lazy" decoding="async">' + (m[c.slug] ? '<span class="shelf-audio">' + ic("speaker", "ic-inline") + "</span>" : "") + "</button>";
    const third = Math.ceil(audioFirst.length / 3);
    const rows = [0, 1, 2].map(i => audioFirst.slice(i * third, (i + 1) * third)).filter(r => r.length).map((r, i) => '<div class="bs-row' + (i % 2 ? " rev" : "") + '"><div class="bs-move" style="animation-duration:' + (r.length * 3.2) + 's">' + r.map(book).join("") + r.map(book).join("") + "</div></div>").join("");
    return '<section class="book-shelf" aria-label="' + esc(t("books.section")) + '">' + head + curCard + stats + '<div class="bs-rows">' + rows + "</div></section>";
  }
  function driftShelf() {
    const track = content.querySelector(".book-shelf-track");
    if (!track || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let paused = false, last = 0;
    const stop = () => { paused = true; };
    ["pointerdown", "touchstart", "wheel"].forEach(e => track.addEventListener(e, stop, { passive: true }));
    const step = ts => {
      if (!track.isConnected || paused) return;
      if (ts - last > 30) { last = ts; track.scrollLeft = track.scrollLeft + 1 >= track.scrollWidth - track.clientWidth ? 0 : track.scrollLeft + 1; }
      requestAnimationFrame(step);
    };
    setTimeout(() => requestAnimationFrame(step), 1500);
  }
  // Page banners in the same 4 cover styles Dosbol picked (art/hero-*.jpg).
  const HERO = { books: "art/hero-books.jpg", professions: "art/hero-professions.jpg" };
  const artBanner = (name, cls) => cls === "hero" && HERO[name] ? '<div class="course-cover art hero" aria-hidden="true"><img src="' + HERO[name] + '" alt="" decoding="async"></div>' : "";
  const coverImg = src => '<div class="course-cover art" aria-hidden="true"><img src="' + esc(src) + '" alt="" loading="lazy" decoding="async"></div>';
  function courseCover(c) {
    if (c.category === "books" && coverManifest && coverManifest[c.slug]) return '<div class="book-cover" aria-hidden="true"><img src="' + esc(coverManifest[c.slug]) + '" alt="" loading="lazy" decoding="async"></div>';
    if (coverManifest && coverManifest[c.slug]) return coverImg(coverManifest[c.slug]);
    const icon = (COVER[c.category] || COVER.other)[2];
    return '<div class="course-cover brand-cover" aria-hidden="true"><span class="brand-cover-mark">f.</span><span class="brand-cover-icon">' + ic(icon) + "</span></div>";
  }
  let learnFilter = "all", learnQuery = "", catalogScope = "courses";
  // Mini-MBA module tests live inside the Mini-MBA route, not in the catalogue.
  const scoped = items => items.filter(c => c.slug !== "mini-mba-module-exams" && c.slug !== "resto-module-exams" && (catalogScope === "books" ? c.category === "books" : c.category !== "books"));
  const switchCatalog = scope => { if (catalogScope !== scope) { catalogScope = scope; learnFilter = "all"; learnQuery = ""; } };
  const testsTeaser = () => typeof RENDERERS !== "undefined" && RENDERERS.tests ? '<div class="card-cta tests-cta"><div><strong>' + esc(t("tests.teaserTitle")) + "</strong><p>" + esc(t("tests.teaserText")) + '</p></div><button type="button" class="primary-button" data-view="tests">' + esc(t("tests.open")) + "</button></div>" : "";
  const quickQueries = () => t(catalogScope === "books" ? "lib.qBooks" : "lib.qCourses").split("|");
  const quickRow = () => '<div class="lib-q"><small>' + esc(t("lib.searchedToday")) + "</small>" + quickQueries().map(q => '<button type="button" class="chip" data-learn-q="' + esc(q) + '">' + esc(q) + "</button>").join("") + "</div>";
  function catalogTools(items) {
    const cats = ["all", ...Object.keys(COVER).filter(k => items.some(c => c.category === k))];
    const ph = t(catalogScope === "books" ? "books.search" : "learn.search");
    if (catalogScope === "books") return '<div class="learn-tools"><input type="search" id="learn-search" placeholder="' + esc(ph) + '" aria-label="' + esc(ph) + '" value="' + esc(learnQuery) + '">' + quickRow() + '</div>';
    return '<div class="learn-tools"><input type="search" id="learn-search" placeholder="' + esc(ph) + '" aria-label="' + esc(ph) + '" value="' + esc(learnQuery) + '">' + quickRow() + '<div class="chip-row" role="group" aria-label="' + esc(t("learn.categories")) + '">' +
      cats.map(k => '<button type="button" class="chip' + (k === learnFilter ? " active" : "") + '" aria-pressed="' + (k === learnFilter) + '" data-learn-cat="' + k + '">' + esc(k === "all" ? t("learn.all", { n: items.length }) : I18N.label("courseCategory", k) + " · " + items.filter(c => c.category === k).length) + "</button>").join("") + "</div></div>";
  }
  function wireCatalog(rerender) {
    content.querySelectorAll("[data-learn-cat]").forEach(b => b.addEventListener("click", () => { learnFilter = b.dataset.learnCat; rerender(); }));
    content.querySelectorAll("[data-learn-q]").forEach(b => b.addEventListener("click", () => { learnQuery = learnQuery === b.dataset.learnQ ? "" : b.dataset.learnQ; rerender(); }));
    const s = document.querySelector("#learn-search");
    if (s) s.addEventListener("input", () => { learnQuery = s.value; const pos = s.selectionStart; rerender(); const n = document.querySelector("#learn-search"); n.focus(); n.setSelectionRange(pos, pos); });
  }
  const catalogMatch = c => (learnFilter === "all" || c.category === learnFilter) && (!learnQuery.trim() || (c.title + " " + (c.description || "")).toLowerCase().includes(learnQuery.trim().toLowerCase()));

  async function learn() {
    const access = await api("/v1/learn/access");
    if (!access.access) return learnGuest(access);
    const d = await api("/v1/learn/courses");
    await Promise.all([loadCovers(), loadFreeBooks()]);
    const allItems = d.items.slice();
    d.items = await sortVoicedFirst(scoped(d.items));
    const via = access.via === "employer" ? '<p class="demo-note">' + esc(t("learn.viaEmployer", { name: access.employer_name || t("admin.member") })) + "</p>" : "";
    const draw = () => {
    const list = d.items.filter(catalogMatch);
    const cards = list.map(c => '<article class="invoice-card course-card">' + courseCover(c) + '<div class="invoice-top"><div><span class="pill">' + esc(I18N.label("courseCategory", c.category)) + "</span>" + (I18N.getLocale() === "kk" && !c.translated ? ' <span class="pill muted-pill">' + esc(t("learn.ruOnly")) + "</span>" : "") + "<h3>" + esc(c.title) + '</h3><small>' +
      esc(t("learn.meta", { lessons: c.lesson_count, minutes: c.duration_min })) + "</small></div></div><p>" + esc(c.description || "") + "</p>" + progressBar(c.completed_count, c.lesson_count) +
      '<div class="receipt-actions"><button class="primary-button" data-course="' + esc(c.slug) + '">' + esc(t(c.completed_count ? (c.completed_count >= c.lesson_count ? "learn.review" : "learn.continue") : "learn.start")) + "</button></div></article>").join("");
    content.innerHTML = via + (catalogScope === "books" ? bookShelf(d.items) : libraryHome(allItems) + testsTeaser()) + panel(t(catalogScope === "books" ? "books.section" : "learn.section"), t(catalogScope === "books" ? "books.sectionText" : "learn.sectionText"), catalogTools(d.items) + '<div class="course-grid">' + (cards || '<p class="muted">' + esc(t(d.items.length ? "learn.nothingFound" : "learn.empty")) + "</p>") + "</div>");
    content.querySelectorAll("[data-course]").forEach(b => b.addEventListener("click", () => { learnCourse = b.dataset.course; render("course"); }));
    if (catalogScope === "books") driftShelf(); else wireLibraryHome(draw, allItems);
    wireCatalog(draw);
    };
    draw();
  }

  async function course() {
    if (!learnCourse) { active = "learn"; setHeading("learn"); return learn(); }
    const c = await api("/v1/learn/courses/" + encodeURIComponent(learnCourse));
    if (token() && c.category === "ai" && mustVerify() && !(await needVerify("ai"))) { learnCourse = null; active = "learn"; setHeading("learn"); return learn(); }
    const items = c.lessons.map((l, i) => '<li class="lesson-row' + (l.locked ? " locked" : "") + '"><button type="button" class="lesson-link" data-lesson="' + esc(l.id) + '"' + (l.locked ? ' data-locked="' + esc(l.locked) + '"' : "") + '><span class="lesson-num' + (l.completed ? " done" : "") + '" aria-hidden="true">' + (l.completed ? "✓" : l.locked ? ic("lock") : i + 1) + '</span><span><strong>' + esc(l.title) + "</strong><small>" +
      esc(t("learn.minutes", { minutes: l.duration_min })) + (l.completed ? " · " + esc(t("learn.done")) : "") + (l.locked ? " · " + esc(t("learn.locked." + l.locked)) : "") + "</small></span></button></li>").join("");
    content.innerHTML =
      panel(c.title, c.description || "", progressBar(c.completed_count, c.lesson_count) + '<ol class="lesson-list">' + items + "</ol>");
    if (c.lesson_count && c.completed_count >= c.lesson_count) {
      const box = document.createElement("div");
      box.innerHTML = '<div class="card-cta"><div><strong>' + esc(t("cert.ctaTitle")) + "</strong><p>" + esc(t("cert.ctaText")) + '</p></div><button type="button" class="primary-button" data-view="certificate">' + esc(t("cert.open")) + "</button></div>";
      content.insertBefore(box.firstChild, content.children[1] || null);
    }
    if (c.preview) content.insertAdjacentHTML("afterbegin", '<p class="app-status dev-note" role="note">' + esc(t("learn.previewBanner", { n: c.free_lessons || 2 })) + (c.bonus_lesson ? " " + esc(t("learn.bonusLesson")) : "") + "</p>");
    content.querySelectorAll("[data-lesson]").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.locked === "exam") return status(t("learn.locked.examHint"), true);
      if (b.dataset.locked === "paid") return paidSheet(c.title, c.track || "");
      if (b.dataset.locked === "signup") return giftFor(c.title);
      atrack("click", "course-start");
      learnLesson = b.dataset.lesson; render("lesson");
    }));
    if (/^book-/.test(String(c.slug))) { await loadCovers(); const cv = coverManifest[c.slug]; if (cv) { const box = document.createElement("div"); box.className = "book-cover big"; box.innerHTML = '<img src="' + esc(cv) + '" alt="' + esc(c.title) + '">'; content.insertBefore(box, content.firstChild); } }
    addBookAudio(c);
    if (!token()) {
      content.insertAdjacentHTML("beforeend", '<div class="card-cta gift-cta"><div><strong>' + esc(t("gift.title", { what: courseGift(c.title) })) + '</strong></div><button type="button" class="primary-button" data-gift-go>' + esc(t("gift.cta")) + "</button></div>");
      content.querySelector("[data-gift-go]").addEventListener("click", () => giftFor(c.title));
    }
  }

  // ---------- Templates: ready-made tables and contract samples for residents ----------
  async function templates() {
    let list = [];
    try { list = await (await fetch("templates/manifest.json", { cache: "no-cache" })).json(); } catch { list = []; }
    const kinds = ["legal", "hr", "accounting", "finance", "sales", "ops", "corporate"].filter(k => list.some(x => x.cat === k));
    const size = b => b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
    let cat = "", q = "";
    const row = x => '<a class="tpl-row" href="' + esc(x.file) + '" download><span class="tpl-ic ' + (x.type === "xlsx" ? "xl" : "wd") + '">' + (x.type === "xlsx" ? "XLS" : "DOC") + '</span><span class="tpl-txt"><b>' + esc(x.title) + "</b><small>" + esc(x.desc) + "</small></span><em>" + esc(size(x.bytes || 0)) + "</em></a>";
    const TPL_IC = {
      legal: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
      hr: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
      accounting: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 10h2M14 10h2M8 14h2M14 14h2M8 18h2M14 18h2"/>',
      finance: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',
      sales: '<path d="M3 11l18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
      ops: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
      corporate: '<path d="M3 21h18M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6M9 10h.01M15 10h.01"/>'
    };
    const POPULAR = ["templates/trudovoy-dogovor.docx", "templates/dds.xlsx", "templates/dogovor-arendy.docx", "templates/kommercheskoe-predlozhenie.docx", "templates/akt-vypolnennyh-rabot.docx"];
    const draw = () => {
      const ql = q.trim().toLowerCase();
      const home = !cat && !ql;
      const items = list.filter(x => (!cat || x.cat === cat) && (!ql || (x.title + " " + x.desc).toLowerCase().includes(ql)));
      let body;
      if (home) {
        const tiles = kinds.map(k => '<button type="button" class="tpl-tile" data-tpl-cat="' + k + '"><span class="tpl-tic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + TPL_IC[k] + '</svg></span><b>' + list.filter(x => x.cat === k).length + "</b><span>" + esc(t("tpl.cat." + k)) + "</span></button>").join("");
        const pop = POPULAR.map(f => list.find(x => x.file === f)).filter(Boolean);
        body = '<div class="tpl-tiles">' + tiles + "</div>" + (pop.length ? "<h3>" + esc(t("tpl.popular")) + "</h3>" + pop.map(row).join("") : "");
      } else {
        body = '<button type="button" class="text-button" data-tpl-cat="">\u2190 ' + esc(t("tpl.all")) + "</button>" + (cat ? "<h3>" + esc(t("tpl.cat." + cat)) + "</h3>" : "") + items.map(row).join("");
      }
      content.querySelector("#tpl-list").innerHTML = body || '<p class="muted">' + esc(t("tpl.none")) + "</p>";
      content.querySelector("#tpl-count").textContent = home ? "" : t("tpl.count", { n: items.length });
      content.querySelectorAll("#tpl-list [data-tpl-cat]").forEach(c => c.addEventListener("click", () => { cat = c.dataset.tplCat; q = ""; content.querySelector("#tpl-q").value = ""; draw(); }));
    };
    content.innerHTML = panel(t("tpl.title"), t("tpl.text"), '<input type="search" id="tpl-q" class="tpl-search" placeholder="' + esc(t("tpl.search")) + '"><p class="muted" id="tpl-count"></p><div id="tpl-list" class="tpl-list"></div><p class="demo-note">' + esc(t("tpl.legal")) + "</p>");
    content.querySelector("#tpl-q").addEventListener("input", e => { q = e.target.value; draw(); });
    draw();
    // Who downloads what: one count per click, shown to staff as "dl-<file>" in the activity report.
    content.querySelector("#tpl-list").addEventListener("click", e => {
      const a = e.target.closest("a[download]"); if (!a) return;
      const slug = "dl-" + String(a.getAttribute("href") || "").replace(/^.*\//, "").replace(/\.[a-z]+$/, "").replace(/[^a-z0-9-]/g, "-").slice(0, 36);
      trackSend({ view: slug, hit: true });
    });
  }

  // ---------- Mini player docked above the tab bar (like audiobook apps): keeps playing while you browse ----------
  let miniAudio = null, miniBar = null;
  const mmss = sec => { sec = Math.max(0, Math.round(sec || 0)); return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); };
  function ensureMiniPlayer() {
    if (miniBar) return;
    miniAudio = new Audio(); miniAudio.preload = "metadata";
    miniBar = document.createElement("div");
    miniBar.className = "mini-player"; miniBar.hidden = true; miniBar.setAttribute("role", "region"); miniBar.setAttribute("aria-label", t("player.label"));
    miniBar.innerHTML = '<img class="mp-cover" alt="" hidden><div class="mp-main"><div class="mp-title"></div><div class="mp-row"><input type="range" class="mp-seek" min="0" max="1000" value="0" aria-label="' + esc(t("player.seek")) + '"><span class="mp-time">0:00</span></div></div>' +
      '<button type="button" class="mp-btn" data-mp="back" aria-label="' + esc(t("player.back15")) + '">−15</button><button type="button" class="mp-btn mp-play" data-mp="play" aria-label="' + esc(t("player.play")) + '"></button><button type="button" class="mp-btn" data-mp="fwd" aria-label="' + esc(t("player.fwd15")) + '">+15</button><button type="button" class="mp-btn mp-close" data-mp="close" aria-label="' + esc(t("player.close")) + '">×</button>';
    document.body.appendChild(miniBar);
    const playBtn = miniBar.querySelector('[data-mp="play"]'), seek = miniBar.querySelector(".mp-seek"), time = miniBar.querySelector(".mp-time");
    const paint = () => { playBtn.innerHTML = ic(miniAudio.paused ? "play" : "pause"); playBtn.setAttribute("aria-label", t(miniAudio.paused ? "player.play" : "player.pause")); };
    miniAudio.addEventListener("play", paint); miniAudio.addEventListener("pause", paint); miniAudio.addEventListener("ended", paint);
    let lastTick = 0;
    miniAudio.addEventListener("timeupdate", () => {
      if (miniAudio.duration) { seek.value = String(Math.round(miniAudio.currentTime / miniAudio.duration * 1000)); time.textContent = "−" + mmss(miniAudio.duration - miniAudio.currentTime); }
      // Remember how far each book is listened (shown as % in «Продолжить») and count minutes toward the daily goal.
      const now = Date.now();
      if (miniAudio.duration && now - lastTick > 15000) {
        const key = miniAudio.getAttribute("data-file") || ""; const prog = lsGet("friends.listen", {}); prog[key] = miniAudio.currentTime / miniAudio.duration; lsSet("friends.listen", prog);
        if (lastTick && !miniAudio.paused) { const day = new Date().toISOString().slice(0, 10), td = lsGet("friends.today", {}); const sec = (td.day === day ? td.sec || 0 : 0) + (now - lastTick) / 1000; lsSet("friends.today", { day, sec, min: Math.floor(sec / 60) }); }
        lastTick = now;
      }
    });
    miniBar.querySelector(".mp-cover").addEventListener("click", openFullPlayer);
    miniBar.querySelector(".mp-title").addEventListener("click", openFullPlayer);
    seek.addEventListener("input", () => { if (miniAudio.duration) miniAudio.currentTime = Number(seek.value) / 1000 * miniAudio.duration; });
    miniBar.addEventListener("click", e => {
      const b = e.target.closest("[data-mp]"); if (!b) return;
      if (b.dataset.mp === "play") { miniAudio.paused ? miniAudio.play().catch(() => undefined) : miniAudio.pause(); }
      else if (b.dataset.mp === "back") miniAudio.currentTime = Math.max(0, miniAudio.currentTime - 15);
      else if (b.dataset.mp === "fwd") miniAudio.currentTime = Math.min(miniAudio.duration || 1e9, miniAudio.currentTime + 15);
      else if (b.dataset.mp === "close") { miniAudio.pause(); miniBar.hidden = true; document.body.classList.remove("has-player"); }
    });
    paint();
  }
  // Full-screen player like Litres: big cover, −15 / +30, speed, sleep timer.
  let sleepTimer = null;
  function openFullPlayer() {
    if (!miniAudio) return;
    const cover = miniBar.querySelector(".mp-cover"), title = miniBar.querySelector(".mp-title").textContent;
    const d = document.createElement("dialog"); d.className = "full-player";
    const speeds = [1, 1.2, 1.5, 0.8];
    d.innerHTML = '<button type="button" class="fp-close" data-fp="close" aria-label="' + esc(t("common.close")) + '">⌄</button>' + (cover.hidden ? "" : '<img class="fp-cover" src="' + esc(cover.src) + '" alt="">') + "<h3>" + esc(title) + '</h3><input type="range" class="fp-seek" min="0" max="1000" value="0" aria-label="' + esc(t("player.seek")) + '"><div class="fp-times"><span class="fp-cur">0:00</span><span class="fp-dur">0:00</span></div>' +
      '<div class="fp-ctrl"><button type="button" data-fp="back">−15</button><button type="button" class="fp-play" data-fp="play"></button><button type="button" data-fp="fwd">+30</button></div>' +
      '<div class="fp-extra"><button type="button" data-fp="sleep">' + esc(t("player.sleep")) + '</button><button type="button" data-fp="speed">' + String(miniAudio.playbackRate || 1).replace(".", ",") + "×</button></div>";
    document.body.appendChild(d); d.showModal();
    const seek = d.querySelector(".fp-seek"), play = d.querySelector(".fp-play");
    const paint = () => { play.innerHTML = ic(miniAudio.paused ? "play" : "pause"); if (miniAudio.duration) { seek.value = String(Math.round(miniAudio.currentTime / miniAudio.duration * 1000)); d.querySelector(".fp-cur").textContent = mmss(miniAudio.currentTime); d.querySelector(".fp-dur").textContent = mmss(miniAudio.duration); } };
    const timer = setInterval(paint, 500); paint();
    seek.addEventListener("input", () => { if (miniAudio.duration) miniAudio.currentTime = Number(seek.value) / 1000 * miniAudio.duration; });
    d.addEventListener("click", e => {
      const b = e.target.closest("[data-fp]"); if (!b) return;
      const a = b.dataset.fp;
      if (a === "close") d.close();
      else if (a === "play") miniAudio.paused ? miniAudio.play().catch(() => undefined) : miniAudio.pause();
      else if (a === "back") miniAudio.currentTime = Math.max(0, miniAudio.currentTime - 15);
      else if (a === "fwd") miniAudio.currentTime = Math.min(miniAudio.duration || 1e9, miniAudio.currentTime + 30);
      else if (a === "speed") { const r = speeds[(speeds.indexOf(miniAudio.playbackRate) + 1) % speeds.length] || 1; miniAudio.playbackRate = r; b.textContent = String(r).replace(".", ",") + "×"; }
      else if (a === "sleep") { const opts = [0, 15, 30, 60]; const cur = Number(b.dataset.min || 0); const next = opts[(opts.indexOf(cur) + 1) % opts.length]; b.dataset.min = String(next); clearTimeout(sleepTimer); if (next) sleepTimer = setTimeout(() => miniAudio.pause(), next * 60000); b.textContent = next ? t("player.sleepIn", { n: next }) : t("player.sleep"); }
      paint();
    });
    d.addEventListener("close", () => { clearInterval(timer); d.remove(); });
  }
  function playBook({ file, title, cover }) {
    ensureMiniPlayer();
    if (!miniAudio.src.endsWith(file)) {
      miniAudio.src = file; miniAudio.setAttribute("data-file", file);
      const p = lsGet("friends.listen", {})[file];
      if (p && p < 0.98) miniAudio.addEventListener("loadedmetadata", () => { miniAudio.currentTime = p * miniAudio.duration; }, { once: true });
    }
    miniBar.querySelector(".mp-title").textContent = title;
    const img = miniBar.querySelector(".mp-cover");
    if (cover) { img.src = cover; img.hidden = false; } else img.hidden = true;
    miniBar.hidden = false; document.body.classList.add("has-player");
    miniAudio.play().catch(() => undefined);
    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title, artist: "Friends", artwork: cover ? [{ src: cover, sizes: "240x360", type: "image/jpeg" }] : [] });
        navigator.mediaSession.setActionHandler("play", () => miniAudio.play());
        navigator.mediaSession.setActionHandler("pause", () => miniAudio.pause());
        navigator.mediaSession.setActionHandler("seekbackward", () => { miniAudio.currentTime = Math.max(0, miniAudio.currentTime - 15); });
        navigator.mediaSession.setActionHandler("seekforward", () => { miniAudio.currentTime += 15; });
      } catch { /* optional */ }
    }
  }

  // Short voiced version of a book ("main idea in two minutes"): mp3 files live next to the app, listed in audio/manifest.json.
  let audioManifest = null;
  async function loadAudioManifest() {
    if (!audioManifest) { try { audioManifest = await (await fetch("audio/manifest.json", { cache: "no-cache" })).json(); } catch { audioManifest = {}; } }
    return audioManifest;
  }
  /** Voiced books first, the rest keep their order. */
  async function sortVoicedFirst(items) {
    if (catalogScope !== "books") return items;
    await loadCovers();
    const m = await loadAudioManifest();
    const rank = c => (m[c.slug] ? 0 : 1);
    return items.map((c, i) => [c, i]).sort((x, y) => rank(x[0]) - rank(y[0]) || x[1] - y[1]).map(x => x[0]);
  }
  async function addBookAudio(c) {
    const slug = c.slug || learnCourse;
    if (!/^book-/.test(String(slug))) return;
    const a = (await loadAudioManifest())[slug];
    let r = {};
    try { r = await api("/v1/learn/courses/" + encodeURIComponent(c.id) + "/rating"); } catch { /* rating is optional */ }
    if (a) {
      const box = document.createElement("div");
      box.className = "card-cta book-audio";
      box.innerHTML = "<div><strong>" + esc(t("bookAudio.title")) + "</strong><p>" + esc(t("bookAudio.text", { min: Math.max(1, Math.round((a.seconds || 70) / 60)) })) + '</p><button type="button" class="primary-button" id="book-listen">' + ic("speaker", "ic-inline") + " " + esc(t("player.listen")) + "</button></div>";
      content.insertBefore(box, content.children[1] || null);
      box.querySelector("#book-listen").addEventListener("click", () => playBook({ file: a.file, title: c.title, cover: coverManifest && coverManifest[slug] }));
    }
    // The rating folds down at the bottom of the page: tap the heading to open it.
    const row = (key, mine) => '<div class="chip-tabs book-rate" data-row="' + key + '">' + Array.from({ length: 10 }, (_, i) => '<button type="button" class="chip-tab' + (mine === i + 1 ? " active" : "") + '" data-' + key + '="' + (i + 1) + '" aria-pressed="' + (mine === i + 1) + '">' + (i + 1) + "</button>").join("") + "</div>";
    const rate = document.createElement("details");
    rate.className = "book-rating panel";
    rate.open = !!sessionStorage.getItem("friends.rateOpen");
    rate.innerHTML = "<summary><strong>" + esc(t("bookRate.title")) + "</strong> <span class=\"muted\">" + esc(r.count ? t("bookRate.avg", { avg: r.avg, n: r.count }) : t("bookRate.none")) + "</span></summary>" +
      row("score", r.mine) +
      (a ? "<p><strong>" + esc(t("bookRate.voiceTitle")) + '</strong> <span class="muted">' + esc(r.voice_count ? t("bookRate.avg", { avg: r.voice_avg, n: r.voice_count }) : t("bookRate.none")) + "</span></p>" + row("voice", r.mine_voice) : "");
    content.appendChild(rate);
    const send = async body => { try { await api("/v1/learn/courses/" + encodeURIComponent(c.id) + "/rating", { method: "PUT", body: JSON.stringify(body) }); try { sessionStorage.setItem("friends.rateOpen", "1"); } catch { /* none */ } status(t("bookRate.thanks")); rate.remove(); content.querySelector(".book-audio")?.remove(); await addBookAudio(c); } catch (x) { status(x.message, true); } };
    rate.querySelectorAll("[data-score]").forEach(b => b.addEventListener("click", () => send({ score: Number(b.dataset.score) })));
    rate.querySelectorAll("[data-voice]").forEach(b => b.addEventListener("click", () => send({ voice_score: Number(b.dataset.voice) })));
  }

  // ---------- «Слушать»: reads the lesson aloud with the phone's built-in voice ----------
  const canSpeak = () => "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function";
  const stopSpeaking = () => { if (canSpeak()) speechSynthesis.cancel(); };
  const plain = text => String(text || "").split(/\r?\n/).filter(l => !/^\|[\s:|-]+\|$/.test(l.trim())).map(l => l.replace(/^#+\s*/, "").replace(/^[-•]\s+/, "").replace(/\*\*/g, "").replace(/\|/g, ", ").trim()).filter(Boolean).join(". ").replace(/\.\s*\./g, ".");
  function speak(text, lang, rate, onEnd) {
    stopSpeaking();
    const voices = speechSynthesis.getVoices();
    const saved = store.get("friends.voice");
    const voice = voices.find(v => v.voiceURI === saved && v.lang && v.lang.toLowerCase().startsWith(lang)) || bestVoice(voices, lang);
    const parts = (text.match(/[^.!?…]+[.!?…]*/g) || [text]).reduce((acc, s) => { const last = acc[acc.length - 1]; if (last && (last + s).length < 220) acc[acc.length - 1] = last + s; else acc.push(s); return acc; }, []);
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p.trim());
      u.lang = voice ? voice.lang : lang === "kk" ? "kk-KZ" : lang === "en" ? "en-US" : "ru-RU";
      if (voice) u.voice = voice;
      u.rate = rate;
      if (i === parts.length - 1) u.onend = onEnd;
      speechSynthesis.speak(u);
    });
  }
  // Device voices: known names tell male from female; better-quality voices first.
  const MALE = /yuri|pavel|dmitr|maxim|aidar|daulet|daniel|alex\b|fred|tom\b|aaron|arthur|google uk english male|\bmale\b|\u043c\u0443\u0436\u0441\u043a/i;
  const FEMALE = /milena|irina|svetlana|dariya|katya|alena|anna|elena|aigul|samantha|karen|moira|tessa|ava|allison|susan|zira|google \u0440\u0443\u0441\u0441\u043a\u0438\u0439|\bfemale\b|\u0436\u0435\u043d\u0441\u043a/i;
  const voiceGender = v => MALE.test(v.name) ? "male" : FEMALE.test(v.name) ? "female" : "";
  const voiceScore = v => (/premium|enhanced|natural|neural|online|\u0443\u043b\u0443\u0447\u0448/i.test(v.name) ? 2 : 0) + (v.localService === false ? 1 : 0);
  const bestVoice = (voices, lang) => voices.filter(v => v.lang && v.lang.toLowerCase().startsWith(lang)).sort((a, b) => voiceScore(b) - voiceScore(a))[0] || null;
  const loadVoices = () => new Promise(res => { const v = canSpeak() ? speechSynthesis.getVoices() : []; if (v.length || !canSpeak()) return res(v); const done = () => res(speechSynthesis.getVoices()); speechSynthesis.addEventListener("voiceschanged", done, { once: true }); setTimeout(done, 1500); });
  function listenBar(getText, lang, hasFile) {
    if (!canSpeak() && !hasFile) return "";
    return '<div class="listen-bar" role="group" aria-label="' + esc(t("listen.label")) + '"><button type="button" class="outline-button" id="listen-play" data-lang="' + lang + '">' + ic("speaker", "ic-inline") + ' ' + esc(t("listen.play")) + '</button><button type="button" class="chip" id="listen-rate" aria-label="' + esc(t("listen.rate")) + '">1×</button><button type="button" class="text-button" data-view="settings">' + esc(t("voice.change")) + "</button></div>";
  }
  function wireListen(getText, file, title) {
    const play = document.querySelector("#listen-play"), rateBtn = document.querySelector("#listen-rate");
    if (!play) return;
    // A recorded mp3 plays through the audio player: it works on iPhone even in silent mode and in the background.
    if (file) { rateBtn.hidden = true; play.nextElementSibling?.nextElementSibling?.setAttribute("hidden", ""); play.addEventListener("click", () => playBook({ file, title })); return; }
    let playing = false, rate = Number(store.get("friends.voiceRate")) || 1;
    rateBtn.textContent = String(rate).replace(".", ",") + "\u00d7";
    const label = () => { play.innerHTML = ic(playing ? "stop" : "speaker", "ic-inline") + " " + esc(t(playing ? "listen.stop" : "listen.play")); play.setAttribute("aria-pressed", String(playing)); };
    play.addEventListener("click", () => {
      if (playing) { stopSpeaking(); playing = false; label(); return; }
      playing = true; label();
      speak(getText(), play.dataset.lang, rate, () => { playing = false; label(); });
    });
    rateBtn.addEventListener("click", () => {
      rate = rate >= 1.5 ? 1 : Math.round((rate + 0.25) * 100) / 100;
      rateBtn.textContent = String(rate).replace(".", ",") + "×";
      store.set("friends.voiceRate", String(rate));
      if (playing) { stopSpeaking(); speak(getText(), play.dataset.lang, rate, () => { playing = false; label(); }); }
    });
  }

  async function lesson() {
    if (!learnLesson) { active = "learn"; setHeading("learn"); return learn(); }
    let l;
    try { l = await api("/v1/learn/lessons/" + encodeURIComponent(learnLesson)); }
    catch (x) {
      if (x.code === "lesson_locked_exam") { status(t("learn.locked.examHint"), true); return course(); }
      if (x.code === "learning_access_required") { paidSheet(); return course(); }
      if (x.code === "signup_required") { giftFor(); return course(); }
      throw x;
    }
    // Beyond the first lesson of a course (books and the first module of a profession route stay open with quick entry).
    if (token() && l.prev_lesson_id && !/^book-/.test(String(l.course_slug)) && !freeCourses.has(l.course_slug) && mustVerify() && !(await needVerify("lesson"))) { learnLesson = null; return course(); }
    const la = (await loadAudioManifest())[l.course_slug + "/" + l.slug];
    const lessonFile = la ? la.file : null;
    learnCourse = l.course_slug;
    const takeaways = (l.takeaways || []).length ? '<section class="lesson-box"><h3>' + esc(t("learn.takeaways")) + "</h3><ul>" + l.takeaways.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul></section>" : "";
    const task = l.assignment ? '<section class="lesson-box task-box"><h3>' + esc(t("learn.assignment")) + "</h3><p>" + esc(l.assignment) + "</p></section>" : "";
    const yt = l.video_url && String(l.video_url).match(/^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/);
    const video = yt ? '<figure class="lesson-video"><div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/' + yt[1] + "?rel=0&amp;playsinline=1&amp;cc_load_policy=1&amp;cc_lang_pref=" + (I18N.getLocale() === "en" ? "en" : I18N.getLocale() === "kk" ? "kk" : "ru") + "&amp;hl=" + (I18N.getLocale() === "en" ? "en" : "ru") + '" title="' + esc(t("learn.video") + ": " + l.title) + '" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><figcaption class="muted">' + esc(t("learn.videoNote")) + "</figcaption></figure>"
      : l.video_url ? '<p><a href="' + esc(safeUrl(l.video_url)) + '" target="_blank" rel="noopener noreferrer">' + esc(t("learn.video")) + "</a></p>" : "";
    content.innerHTML =
      '<article class="empty-panel lesson-article"><p class="eyebrow">' + esc(l.course_title) + "</p><h2>" + esc(l.title) + '</h2><p class="muted">' + esc(t("learn.minutes", { minutes: l.duration_min })) + "</p>" +
      video + listenBar(null, "ru", !!lessonFile) + '<div class="lesson-body">' + md(l.body) + '</div><div id="lesson-figure"></div>' + takeaways + task + '<div id="lesson-quiz"></div>' +
      '<div class="lesson-nav">' + (l.prev_lesson_id ? '<button type="button" class="outline-button" data-go-lesson="' + esc(l.prev_lesson_id) + '">' + esc(t("learn.prev")) + "</button>" : "<span></span>") +
      (l.completed ? '<span class="pill">' + esc(t("learn.done")) + "</span>" : '<button type="button" class="primary-button" id="complete-lesson" data-complete-slot>' + esc(t("learn.complete")) + "</button>") +
      (l.next_lesson_id ? '<button type="button" class="outline-button" data-go-lesson="' + esc(l.next_lesson_id) + '">' + esc(t("learn.next")) + "</button>" : "<span></span>") + "</div></article>";
    wireListen(() => l.title + ". " + plain(l.body) + ". " + (l.takeaways || []).join(". "), lessonFile, l.title);
    if (!token()) {
      // Guest: the first lesson is the preview; «complete» and «next» lead to the gift with the number field.
      content.querySelector(".lesson-nav").innerHTML = '<span></span><button type="button" class="primary-button" data-gift-go>' + esc(t("gift.continue")) + "</button>";
      content.querySelector("[data-gift-go]").addEventListener("click", () => giftFor(l.course_title));
      return;
    }
    content.querySelectorAll("[data-go-lesson]").forEach(b => b.addEventListener("click", () => { learnLesson = b.dataset.goLesson; render("lesson"); window.scrollTo(0, 0); }));
    let extras = { figure: null, quiz: null };
    try { extras = await api("/v1/learn/lessons/" + encodeURIComponent(l.id) + "/extras"); } catch { /* lesson still readable */ }
    if (extras.figure) document.querySelector("#lesson-figure").innerHTML = renderFigure(extras.figure);
    if ((extras.sources || []).length) document.querySelector("#lesson-figure").insertAdjacentHTML("beforeend", '<section class="lesson-box sources-box"><h3>' + esc(t("learn.sources")) + "</h3><ul>" +
      extras.sources.map(x => '<li><a href="' + esc(safeUrl(x.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(x.title) + "</a></li>").join("") + '</ul><p class="muted">' + esc(t("learn.sourcesNote")) + "</p></section>");
    if (extras.quiz) {
      const slot = document.querySelector("[data-complete-slot]");
      if (slot) slot.outerHTML = '<a class="primary-button" href="#lesson-quiz">' + esc(t("quiz.goTo")) + "</a>";
      lessonQuizView(l, extras);
      return;
    }
    const done = document.querySelector("#complete-lesson");
    if (done) done.addEventListener("click", async () => {
      try {
        await api("/v1/learn/lessons/" + encodeURIComponent(l.id) + "/complete", { method: "POST", body: JSON.stringify({}) });
        if (l.next_lesson_id) { learnLesson = l.next_lesson_id; await render("lesson"); window.scrollTo(0, 0); } else { await render("course"); }
        status(t("learn.completed"));
      } catch (x) { status(x.message, true); }
    });
  }

  async function team() {
    let d;
    try { d = await api("/v1/me/team"); }
    catch (e) { if (e.code === "active_membership_required") { content.innerHTML = panel(t("team.section"), t("team.needMembership"), ""); return; } throw e; }
    const used = d.items.length;
    const rows = d.items.map(s => '<div class="list-row"><div><strong>' + esc(s.employee_name) + "</strong><p>" + esc(s.employee_contact || "") + "</p>" +
      (s.status === "active" && s.total_lessons ? progressBar(s.completed_lessons || 0, s.total_lessons) + (s.last_completed_at ? '<small class="muted"> · ' + esc(t("team.lastActivity", { date: date(s.last_completed_at) })) + "</small>" : "") + (s.quiz_avg_pct != null ? '<small class="muted"> · ' + esc(t("team.quizAvg", { pct: s.quiz_avg_pct })) + "</small>" : "") : "") +
      (s.training_value_kzt || s.retention_months ? '<p class="muted">' + esc(t("team.termsLine", { value: s.training_value_kzt ? money(s.training_value_kzt) : "—", months: s.retention_months || "—" })) + (s.terms_ack_at ? " · " + esc(t("team.termsAcked")) : "") + "</p>" : "") +
      '<small>' + esc(t("seatStatus." + s.status)) + (s.accepted_at ? " · " + esc(date(s.accepted_at)) : "") +
      '</small></div><div class="receipt-actions">' + (s.status === "invited" ? '<button class="outline-button" data-seat-code="' + esc(s.id) + '">' + esc(t("team.newCode")) + "</button>" : "") +
      '<button class="outline-button" data-seat-revoke="' + esc(s.id) + '">' + esc(t("team.revoke")) + "</button></div></div>").join("");
    content.innerHTML = panel(t("team.section"), t("team.sectionText", { limit: d.limit }),
      '<p class="seat-count"><strong>' + esc(t("team.used", { used, limit: d.limit })) + "</strong></p>" +
      (used < d.limit ? '<form id="seat-form" class="app-form">' + field(t("team.name"), "employee_name", "", "text", 'required maxlength="120"') + field(t("team.contact"), "employee_contact", "", "text", 'maxlength="160"') +
        '<fieldset class="terms-fieldset"><legend>' + esc(t("team.termsTitle")) + '</legend><p class="muted">' + esc(t("team.termsHint")) + "</p>" +
        field(t("team.value"), "training_value_kzt", "", "number", 'min="0" step="1000"') + field(t("team.months"), "retention_months", "", "number", 'min="0" max="60"') + "</fieldset>" +
        '<button class="primary-button">' + esc(t("team.invite")) + "</button></form>" : '<p class="muted">' + esc(t("team.full")) + "</p>") +
      '<div id="seat-code"></div><div class="data-list">' + (rows || '<p class="muted">' + esc(t("team.empty")) + "</p>") + "</div>");
    function showCode(name, code) {
      const text = t("team.shareText", { name, code });
      document.querySelector("#seat-code").innerHTML = '<div class="demo-note invite-box"><p>' + esc(t("team.codeOnce")) + '</p><p class="invite-code">' + esc(code) + '</p><p class="muted">' + esc(text) + '</p><button type="button" class="primary-button" id="copy-invite">' + esc(t("team.copy")) + "</button></div>";
      document.querySelector("#copy-invite").addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(text); status(t("team.copied")); } catch { status(t("team.copyFailed"), true); }
      });
    }
    const form = document.querySelector("#seat-form");
    if (form) form.addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(form);
      const name = String(f.get("employee_name") || "").trim();
      try {
        const num = k => { const v = String(f.get(k) || "").trim(); return v ? Number(v) : null; };
        const r = await api("/v1/me/team", { method: "POST", body: JSON.stringify({ employee_name: name, employee_contact: String(f.get("employee_contact") || "").trim() || null, training_value_kzt: num("training_value_kzt"), retention_months: num("retention_months") }) });
        await team();
        showCode(name, r.invite_code);
        status(t("team.invited"));
      } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-seat-code]").forEach(b => b.addEventListener("click", async () => {
      try { const r = await api("/v1/me/team/" + encodeURIComponent(b.dataset.seatCode) + "/regenerate", { method: "POST", body: JSON.stringify({}) }); const name = b.closest(".list-row").querySelector("strong").textContent; showCode(name, r.invite_code); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("[data-seat-revoke]").forEach(b => b.addEventListener("click", async () => {
      if (!confirm(t("team.revokeConfirm"))) return;
      try { await api("/v1/me/team/" + encodeURIComponent(b.dataset.seatRevoke), { method: "DELETE" }); await team(); status(t("team.revoked")); } catch (x) { status(x.message, true); }
    }));
  }

  async function adminLearn() {
    const d = await api("/v1/admin/courses");
    const cats = ["sales", "marketing", "finance", "management", "growth", "ai", "legal", "other"];
    const rows = d.items.map(c => '<article class="invoice-card"><div class="invoice-top"><div><span class="pill">' + esc(I18N.label("courseCategory", c.category)) + "</span>" + (I18N.getLocale() === "kk" && !c.translated ? ' <span class="pill muted-pill">' + esc(t("learn.ruOnly")) + "</span>" : "") + "<h3>" + esc(c.title) + "</h3><small>" + esc(t("learn.meta", { lessons: c.lesson_count, minutes: c.duration_min })) + " · " + esc(I18N.label("courseStatus", c.status)) +
      '</small></div></div><div class="receipt-actions">' + (c.status === "published" ? '<button class="outline-button" data-course-status="' + esc(c.id) + '" data-to="draft">' + esc(t("adminLearn.unpublish")) + "</button>" : '<button class="primary-button" data-course-status="' + esc(c.id) + '" data-to="published">' + esc(t("adminLearn.publish")) + "</button>") +
      '<button class="outline-button" data-add-lesson="' + esc(c.id) + '" data-title="' + esc(c.title) + '">' + esc(t("adminLearn.addLesson")) + "</button></div></article>").join("");
    content.innerHTML = panel(t("adminLearn.section"), t("adminLearn.sectionText"),
      '<form id="course-form" class="app-form">' + field(t("adminLearn.title"), "title", "", "text", 'required minlength="2" maxlength="200"') + field(t("adminLearn.slug"), "slug", "", "text", 'required pattern="[a-z0-9-]{2,80}"') +
      '<label class="field"><span>' + esc(t("adminLearn.category")) + '</span><select name="category">' + cats.map(c => option(c, t("courseCategory." + c), false)).join("") + "</select></label>" +
      area(t("adminLearn.description"), "description", "") + '<button class="primary-button">' + esc(t("adminLearn.create")) + '</button></form><div id="lesson-editor"></div><div class="data-list">' + (rows || '<p class="muted">' + esc(t("learn.empty")) + "</p>") + "</div>");
    document.querySelector("#course-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      try { await api("/v1/admin/courses", { method: "POST", body: JSON.stringify({ title: String(f.get("title")).trim(), slug: String(f.get("slug")).trim(), category: String(f.get("category")), description: String(f.get("description") || "").trim() || null }) }); await adminLearn(); status(t("adminLearn.created")); } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-course-status]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/admin/courses/" + encodeURIComponent(b.dataset.courseStatus) + "/status", { method: "PATCH", body: JSON.stringify({ status: b.dataset.to }) }); await adminLearn(); status(t("adminLearn.statusSaved")); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("[data-add-lesson]").forEach(b => b.addEventListener("click", () => {
      const host = document.querySelector("#lesson-editor");
      host.innerHTML = '<form id="lesson-form" class="app-form lesson-editor"><h3>' + esc(t("adminLearn.newLessonFor", { course: b.dataset.title })) + "</h3>" +
        field(t("adminLearn.title"), "title", "", "text", 'required minlength="2" maxlength="200"') + field(t("adminLearn.slug"), "slug", "", "text", 'required pattern="[a-z0-9-]{2,80}"') +
        field(t("adminLearn.minutes"), "duration_min", "7", "number", 'min="1" max="300"') + field(t("adminLearn.video"), "video_url", "", "url") +
        area(t("adminLearn.body"), "body", "") + area(t("adminLearn.assignment"), "assignment", "") + '<p class="muted">' + esc(t("adminLearn.bodyHint")) + '</p><button class="primary-button">' + esc(t("adminLearn.saveLesson")) + "</button></form>";
      host.querySelector("textarea[name=body]").setAttribute("rows", "12");
      host.scrollIntoView({ behavior: "smooth" });
      document.querySelector("#lesson-form").addEventListener("submit", async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        try {
          await api("/v1/admin/courses/" + encodeURIComponent(b.dataset.addLesson) + "/lessons", { method: "POST", body: JSON.stringify({ title: String(f.get("title")).trim(), slug: String(f.get("slug")).trim(), duration_min: Number(f.get("duration_min")) || 5, video_url: String(f.get("video_url") || "").trim() || null, body: String(f.get("body") || ""), assignment: String(f.get("assignment") || "").trim() || null }) });
          await adminLearn(); status(t("adminLearn.lessonSaved"));
        } catch (x) { status(x.message, true); }
      });
    }));
  }


  const pad2 = n => String(n).padStart(2, "0");

  // ---------- Announcements ----------
  let annKind = "";
  const ANN_CATS = ["services", "goods", "partnership", "jobs", "realty", "events", "other"];
  function annCard(a, mode) {
    const kindLabel = I18N.label("annKind", a.kind);
    return '<article class="invoice-card ann-card' + (a.pinned ? " pinned" : "") + '"><div class="invoice-top"><div><span class="pill">' + esc(kindLabel) + '</span> <span class="pill">' + esc(I18N.label("annCategory", a.category)) + "</span><h3>" + (a.pinned ? ic("pin", "ic-inline") + " " : "") + esc(a.title) +
      "</h3><small>" + esc(a.author_name || t("announcements.community")) + (a.source === "whatsapp" ? " · " + esc(t("announcements.fromChat")) : "") + (mode === "admin" && a.author_email ? " · " + esc(a.author_email) : "") + " · " + esc(date(a.created_at)) + "</small></div></div><p class=\"ann-body\">" + esc(a.body) + "</p>" +
      (a.price_info ? '<p class="muted">' + esc(t("announcements.price")) + ": " + esc(a.price_info) + "</p>" : "") + (a.contact ? '<p class="muted">' + esc(t("announcements.contact")) + ": " + esc(a.contact) + "</p>" : "") +
      (mode === "mine" ? '<p class="expert-status ' + esc(a.status) + '">' + esc(I18N.label("annStatus", a.status)) + (a.review_note ? " — " + esc(a.review_note) : "") + '</p><div class="receipt-actions"><button class="outline-button" data-ann-archive="' + esc(a.id) + '">' + esc(t("announcements.remove")) + "</button></div>" : "") +
      (mode === "admin" ? '<div class="receipt-actions">' + (a.status === "pending" ? '<button class="primary-button" data-ann-act="approve" data-id="' + esc(a.id) + '">' + esc(t("adminExperts.approve")) + '</button><button class="outline-button" data-ann-act="reject" data-id="' + esc(a.id) + '">' + esc(t("adminExperts.reject")) + "</button>" :
        '<button class="outline-button" data-ann-act="' + (a.pinned ? "unpin" : "pin") + '" data-id="' + esc(a.id) + '">' + esc(t(a.pinned ? "announcements.unpin" : "announcements.pin")) + '</button><button class="outline-button" data-ann-act="archive" data-id="' + esc(a.id) + '">' + esc(t("announcements.remove")) + "</button>") + "</div>" : "") +
      "</article>";
  }

  let annQ = "", annLimit = 50;
  async function announcements() {
    const qs = "?limit=" + annLimit + (annKind ? "&kind=" + annKind : "") + (annQ ? "&q=" + encodeURIComponent(annQ) : "");
    const [feed, mine] = await Promise.all([api("/v1/announcements" + qs), api("/v1/me/announcements").catch(() => ({ items: [] }))]);
    const tabs = ["", "news", "offer", "request"].map(k => '<button type="button" class="chip-tab' + (annKind === k ? " active" : "") + '" data-ann-kind="' + k + '" aria-pressed="' + (annKind === k) + '">' + esc(k ? I18N.label("annKind", k) : t("announcements.allTab")) + "</button>").join("");
    content.innerHTML = panel(t("announcements.section"), t("announcements.sectionText"),
      '<form id="ann-search" class="search-form" role="search"><input name="q" maxlength="100" value="' + esc(annQ) + '" placeholder="' + esc(t("announcements.searchPh")) + '" aria-label="' + esc(t("announcements.searchPh")) + '"><button class="primary-button">' + esc(t("members.search")) + "</button></form>" +
      '<div class="chip-tabs" role="group" aria-label="' + esc(t("announcements.filter")) + '">' + tabs + '</div><div class="data-list">' + (feed.items.length ? feed.items.map(a => annCard(a, "feed")).join("") : '<p class="muted">' + esc(t("announcements.empty")) + "</p>") + "</div>" +
      (feed.items.length >= annLimit && annLimit < 100 ? '<button type="button" class="outline-button" id="ann-more">' + esc(t("announcements.more")) + "</button>" : "")) +
      panel(t("announcements.create"), t("announcements.createText"),
        '<form id="ann-form" class="app-form"><label class="field"><span>' + esc(t("announcements.kind")) + '</span><select name="kind">' + option("offer", I18N.label("annKind", "offer"), true) + option("request", I18N.label("annKind", "request"), false) + "</select></label>" +
        '<label class="field"><span>' + esc(t("announcements.category")) + '</span><select name="category">' + ANN_CATS.map(c => option(c, I18N.label("annCategory", c), c === "services")).join("") + "</select></label>" +
        field(t("announcements.title"), "title", "", "text", 'required minlength="3" maxlength="160"') + area(t("announcements.body"), "body", "") +
        field(t("announcements.priceField"), "price_info", "", "text", 'maxlength="200"') + field(t("announcements.contactField"), "contact", "", "text", 'maxlength="200"') +
        '<p class="muted">' + esc(t("announcements.moderationNote")) + '</p><button class="primary-button">' + esc(t("announcements.submit")) + "</button></form>") +
      (mine.items.length ? panel(t("announcements.mine"), "", mine.items.map(a => annCard(a, "mine")).join("")) : "");
    content.querySelectorAll("[data-ann-kind]").forEach(b => b.addEventListener("click", () => { annKind = b.dataset.annKind; announcements(); }));
    document.querySelector("#ann-search").addEventListener("submit", e => { e.preventDefault(); annQ = String(new FormData(e.currentTarget).get("q") || "").trim(); annLimit = 50; announcements(); });
    document.querySelector("#ann-more")?.addEventListener("click", () => { annLimit = 100; announcements(); });
    document.querySelector("#ann-form textarea[name=body]").required = true;
    document.querySelector("#ann-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const v = k => String(f.get(k) || "").trim();
      try {
        await api("/v1/announcements", { method: "POST", body: JSON.stringify({ kind: v("kind"), category: v("category"), title: v("title"), body: v("body"), price_info: v("price_info") || null, contact: v("contact") || null }) });
        await announcements();
        status(t("announcements.sent"));
      } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-ann-archive]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/me/announcements/" + encodeURIComponent(b.dataset.annArchive), { method: "DELETE" }); await announcements(); status(t("announcements.removed")); } catch (x) { status(x.message, true); }
    }));
  }

  async function adminAnnouncements() {
    const [pending, published] = await Promise.all([api("/v1/admin/announcements?status=pending"), api("/v1/admin/announcements?status=published")]);
    content.innerHTML = panel(t("adminAnn.newsTitle"), t("adminAnn.newsText"),
        '<form id="news-form" class="app-form">' + field(t("announcements.title"), "title", "", "text", 'required minlength="3" maxlength="160"') + area(t("announcements.body"), "body", "") +
        '<label class="consent-field"><input type="checkbox" name="pinned" value="yes"> <span>' + esc(t("adminAnn.pinField")) + '</span></label><button class="primary-button">' + esc(t("adminAnn.publish")) + "</button></form>") +
      panel(t("adminAnn.pendingTitle"), t("adminAnn.pendingText"), pending.items.length ? pending.items.map(a => annCard(a, "admin")).join("") : '<p class="muted">' + esc(t("adminAnn.empty")) + "</p>") +
      panel(t("adminAnn.publishedTitle"), "", published.items.length ? published.items.map(a => annCard(a, "admin")).join("") : '<p class="muted">' + esc(t("announcements.empty")) + "</p>");
    document.querySelector("#news-form textarea[name=body]").required = true;
    document.querySelector("#news-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      try { await api("/v1/admin/announcements", { method: "POST", body: JSON.stringify({ title: String(f.get("title")).trim(), body: String(f.get("body")).trim(), pinned: f.get("pinned") === "yes" }) }); await adminAnnouncements(); status(t("adminAnn.published")); } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-ann-act]").forEach(b => b.addEventListener("click", async () => {
      let body = {};
      if (b.dataset.annAct === "reject") { const note = prompt(t("adminExperts.rejectPrompt")); if (!note?.trim()) return; body = { review_note: note.trim() }; }
      try { await api("/v1/admin/announcements/" + encodeURIComponent(b.dataset.id) + "/" + b.dataset.annAct, { method: "POST", body: JSON.stringify(body) }); await adminAnnouncements(); status(t("adminAnn.saved")); } catch (x) { status(x.message, true); }
    }));
  }


  // ---------- Member discounts ----------
  const OFFER_CATS = ["food", "beauty", "health", "auto", "services", "retail", "education", "realty", "travel", "other"];
  let discountCat = "";
  const pct = v => (Math.round(Number(v) * 100) / 100).toString().replace(".", ",") + "%";
  const mapLink = o => o.address ? "https://2gis.kz/search/" + encodeURIComponent([o.city, o.address].filter(Boolean).join(", ")) : "";

  function offerCard(o, mode) {
    const link = mapLink(o);
    return '<article class="invoice-card offer-card"><div class="invoice-top"><div><span class="pill">' + esc(I18N.label("offerCategory", o.category)) + "</span><h3>" + esc(o.business_name) + "</h3><small>" + esc(o.title) +
      '</small></div><strong class="offer-pct">−' + esc(pct(o.discount_percent)) + "</strong></div>" + (o.description ? "<p>" + esc(o.description) + "</p>" : "") +
      (o.address ? '<p class="muted">' + esc([o.city, o.address].filter(Boolean).join(", ")) + (link ? ' · <a href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' + esc(t("discounts.onMap")) + "</a>" : "") + "</p>" : "") +
      (o.contact ? '<p class="muted">' + esc(t("announcements.contact")) + ": " + esc(o.contact) + "</p>" : "") +
      (mode === "mine" ? '<p class="expert-status ' + esc(o.status) + '">' + esc(I18N.label("offerStatus", o.status)) + (o.review_note ? " — " + esc(o.review_note) : "") + "</p>" +
        (o.status === "published" ? '<div class="receipt-actions"><button class="primary-button" data-redeem="' + esc(o.id) + '" data-name="' + esc(o.title) + '">' + esc(t("partner.accept")) + '</button><button class="outline-button" data-offer-hide="' + esc(o.id) + '">' + esc(t("announcements.remove")) + "</button></div>" : "") : "") +
      (mode === "admin" ? '<p class="muted">' + esc(o.owner_email || "") + '</p><div class="receipt-actions"><button class="primary-button" data-offer-act="approve" data-id="' + esc(o.id) + '">' + esc(t("adminExperts.approve")) + '</button><button class="outline-button" data-offer-act="reject" data-id="' + esc(o.id) + '">' + esc(t("adminExperts.reject")) + "</button></div>" : "") +
      "</article>";
  }

  async function discounts() {
    const qs = discountCat ? "?category=" + discountCat : "";
    const d = await api("/v1/discounts" + qs);
    const tabs = [""].concat(OFFER_CATS).map(c => '<button type="button" class="chip-tab' + (discountCat === c ? " active" : "") + '" data-disc-cat="' + c + '" aria-pressed="' + (discountCat === c) + '">' + esc(c ? I18N.label("offerCategory", c) : t("announcements.allTab")) + "</button>").join("");
    content.innerHTML = '<div class="card-cta"><div><strong>' + esc(t("card.ctaTitle")) + "</strong><p>" + esc(t("card.ctaText")) + '</p></div><button type="button" class="primary-button" data-view="card">' + esc(t("card.open")) + "</button></div>" +
      panel(t("discounts.section"), t("discounts.sectionText"), '<div class="chip-tabs" role="group" aria-label="' + esc(t("discounts.filter")) + '">' + tabs + '</div><div class="data-list">' +
        (d.items.length ? d.items.map(o => offerCard(o, "feed")).join("") : '<p class="muted">' + esc(t("discounts.empty")) + "</p>") + "</div>") +
      '<div class="section-heading"><div><h2>' + esc(t("partner.ctaTitle")) + '</h2><p class="muted">' + esc(t("partner.ctaText")) + '</p></div><button class="text-button" data-view="partner">' + esc(t("partner.open")) + "</button></div>";
    content.querySelectorAll("[data-disc-cat]").forEach(b => b.addEventListener("click", () => { discountCat = b.dataset.discCat; discounts(); }));
  }

  let cardTimer = null;
  async function card() {
    clearInterval(cardTimer);
    let c;
    try { c = await api("/v1/me/card-code", { method: "POST", body: JSON.stringify({}) }); }
    catch (e) { if (e.code === "active_membership_required") { content.innerHTML = panel(t("card.title"), t("card.needMembership"), ""); return; } throw e; }
    let svg = "";
    try { const q = window.qrcode(0, "M"); q.addData("FRIENDS:" + c.code); q.make(); svg = q.createSvgTag({ cellSize: 7, margin: 2, scalable: true }); } catch { svg = ""; }
    const hist = await api("/v1/me/discount-history").catch(() => ({ items: [] }));
    content.innerHTML = '<div class="empty-panel member-card"><p class="eyebrow">FRIENDS</p><h2>' + esc(t("card.title")) + '</h2><p class="muted">' + esc(t("card.text")) + '</p><div class="qr-box" role="img" aria-label="' + esc(t("card.qrLabel", { code: c.code })) + '">' + svg +
      '</div><p class="card-code" aria-live="polite">' + esc(c.code.slice(0, 3) + " " + c.code.slice(3)) + '</p><p class="muted" id="card-ttl"></p><button type="button" class="outline-button" id="card-refresh">' + esc(t("card.refresh")) + "</button></div>" +
      (hist.items.length ? panel(t("card.history"), "", hist.items.map(h => '<div class="list-row"><div><strong>' + esc(h.business_name) + "</strong><p>" + esc(money(h.amount_kzt)) + " · −" + esc(pct(h.discount_percent)) + "</p><small>" + esc(date(h.created_at)) + "</small></div></div>").join("")) : "");
    const until = new Date(c.expires_at).getTime();
    const tick = () => {
      const left = Math.max(0, Math.round((until - Date.now()) / 1000));
      const el = document.querySelector("#card-ttl");
      if (!el) { clearInterval(cardTimer); return; }
      el.textContent = left ? t("card.ttl", { time: Math.floor(left / 60) + ":" + pad2(left % 60) }) : t("card.expired");
      if (!left) clearInterval(cardTimer);
    };
    tick(); cardTimer = setInterval(tick, 1000);
    document.querySelector("#card-refresh").addEventListener("click", () => card());
  }

  async function partner() {
    const d = await api("/v1/me/discounts");
    const months = (d.months || []).map(m => '<tr><td>' + esc(m.month) + '</td><td class="num">' + m.count + '</td><td class="num">' + esc(money(m.amount)) + '</td><td class="num">' + esc(money(m.commission)) + "</td></tr>").join("");
    content.innerHTML = panel(t("partner.section"), t("partner.sectionText", { rate: pct((d.commission_rate || 0.02) * 100) }),
        '<div id="redeem-box"></div><div class="data-list">' + (d.items.length ? d.items.map(o => offerCard(o, "mine")).join("") : '<p class="muted">' + esc(t("partner.empty")) + "</p>") + "</div>") +
      (months ? panel(t("partner.stats"), t("partner.statsText"), '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("partner.month")) + '</th><th class="num">' + esc(t("partner.count")) + '</th><th class="num">' + esc(t("partner.amount")) + '</th><th class="num">' + esc(t("partner.commission")) + "</th></tr></thead><tbody>" + months + "</tbody></table></div>") : "") +
      panel(t("partner.newTitle"), t("partner.newText"),
        '<form id="offer-form" class="app-form">' + field(t("partner.business"), "business_name", "", "text", 'required minlength="2" maxlength="160"') + field(t("partner.title"), "title", "", "text", 'required minlength="3" maxlength="160"') +
        field(t("partner.percent"), "discount_percent", "", "number", 'required min="1" max="90" step="0.5"') +
        '<label class="field"><span>' + esc(t("announcements.category")) + '</span><select name="category">' + OFFER_CATS.map(c => option(c, I18N.label("offerCategory", c), c === "food")).join("") + "</select></label>" +
        field(t("partner.city"), "city", t("partner.cityDefault"), "text", 'maxlength="80"') + field(t("partner.address"), "address", "", "text", 'maxlength="300"') + area(t("partner.description"), "description", "") +
        field(t("announcements.contactField"), "contact", "", "text", 'maxlength="200"') + '<p class="muted">' + esc(t("partner.terms", { rate: pct((d.commission_rate || 0.02) * 100) })) + '</p><button class="primary-button">' + esc(t("announcements.submit")) + "</button></form>");
    document.querySelector("#offer-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const v = k => String(f.get(k) || "").trim();
      try {
        await api("/v1/me/discounts", { method: "POST", body: JSON.stringify({ business_name: v("business_name"), title: v("title"), discount_percent: Number(v("discount_percent").replace(",", ".")), category: v("category"), city: v("city") || null, address: v("address") || null, description: v("description") || null, contact: v("contact") || null }) });
        await partner(); status(t("partner.sent"));
      } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-offer-hide]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/me/discounts/" + encodeURIComponent(b.dataset.offerHide), { method: "DELETE" }); await partner(); status(t("announcements.removed")); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("[data-redeem]").forEach(b => b.addEventListener("click", () => redeemForm(b.dataset.redeem, b.dataset.name)));
  }

  // Scans a Friends card QR («FRIENDS:CODE») with the camera; resolves to the code or null.
  async function scanFriendsQr(video) {
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      video.srcObject = stream; video.hidden = false; await video.play();
      const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
      const started = Date.now();
      while (Date.now() - started < 30000 && document.body.contains(video)) {
        const codes = await detector.detect(video).catch(() => []);
        const raw = codes.map(x => x.rawValue).find(v => /^FRIENDS:/.test(v || ""));
        if (raw) return raw.slice(8);
        await new Promise(r => setTimeout(r, 250));
      }
      return null;
    } finally { if (stream) stream.getTracks().forEach(tr => tr.stop()); video.hidden = true; }
  }

  // QR check-in at an event: the resident shows «Моя карта Friends», staff scan it here.
  function eventCheckinForm(article, eventId) {
    article.querySelector(".checkin-qr")?.remove();
    const canScan = "BarcodeDetector" in window && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
    const box = document.createElement("form");
    box.className = "app-form checkin-qr";
    box.innerHTML = '<p class="muted">' + esc(t("checkinQr.text")) + "</p>" + field(t("partner.code"), "code", "", "text", 'required minlength="6" maxlength="16" autocomplete="off" autocapitalize="characters"') +
      (canScan ? '<button type="button" class="outline-button" data-scan>' + esc(t("partner.scan")) + '</button><video playsinline muted hidden></video>' : "") +
      '<button class="primary-button">' + esc(t("checkinQr.mark")) + '</button><div class="checkin-result" aria-live="polite"></div>';
    article.appendChild(box);
    const submit = async code => {
      try {
        const r = await api("/v1/admin/events/" + encodeURIComponent(eventId) + "/checkin", { method: "POST", body: JSON.stringify({ code: String(code).replace(/^FRIENDS:/i, "").trim() }) });
        box.querySelector(".checkin-result").innerHTML = '<p class="demo-note">' + esc(t(r.already ? "checkinQr.already" : r.registered ? "checkinQr.done" : "checkinQr.doneWalkIn", { name: r.name || t("admin.member"), n: r.attended })) + "</p>";
        box.elements.code.value = "";
      } catch (x) { status(x.code === "card_code_invalid" ? t("checkinQr.badCode") : x.code === "event_not_today" ? t("checkinQr.notToday") : x.message, true); }
    };
    if (canScan) box.querySelector("[data-scan]").addEventListener("click", async () => {
      try { const code = await scanFriendsQr(box.querySelector("video")); if (code) await submit(code); } catch { status(t("partner.scanFailed"), true); }
    });
    box.addEventListener("submit", e => { e.preventDefault(); submit(box.elements.code.value); });
  }

  function redeemForm(offerId, title) {
    const box = document.querySelector("#redeem-box");
    const canScan = "BarcodeDetector" in window && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
    box.innerHTML = '<form id="redeem-form" class="app-form redeem-form"><h3>' + esc(t("partner.acceptTitle", { title })) + "</h3>" +
      field(t("partner.code"), "code", "", "text", 'required minlength="6" maxlength="16" autocomplete="off" autocapitalize="characters"') +
      (canScan ? '<button type="button" class="outline-button" id="scan-qr">' + esc(t("partner.scan")) + '</button><video id="scan-video" playsinline muted hidden></video>' : "") +
      field(t("partner.purchase"), "amount_kzt", "", "number", 'required min="1" step="1"') + '<button class="primary-button">' + esc(t("partner.record")) + '</button><div id="redeem-result" aria-live="polite"></div></form>';
    box.scrollIntoView({ behavior: "smooth" });
    const form = document.querySelector("#redeem-form");
    if (canScan) document.querySelector("#scan-qr").addEventListener("click", async () => {
      const video = document.querySelector("#scan-video");
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        video.srcObject = stream; video.hidden = false; await video.play();
        const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        const started = Date.now();
        while (Date.now() - started < 30000 && document.body.contains(video)) {
          const codes = await detector.detect(video).catch(() => []);
          const raw = codes.map(x => x.rawValue).find(v => /^FRIENDS:/.test(v || ""));
          if (raw) { form.elements.code.value = raw.slice(8); break; }
          await new Promise(r => setTimeout(r, 250));
        }
      } catch { status(t("partner.scanFailed"), true); }
      finally { if (stream) stream.getTracks().forEach(tr => tr.stop()); video.hidden = true; }
    });
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const code = String(form.elements.code.value || "").replace(/^FRIENDS:/i, "").trim();
      const amount = Number(form.elements.amount_kzt.value);
      try {
        const r = await api("/v1/me/discounts/" + encodeURIComponent(offerId) + "/redeem", { method: "POST", body: JSON.stringify({ code, amount_kzt: amount }) });
        document.querySelector("#redeem-result").innerHTML = '<p class="demo-note">' + esc(t("partner.recorded", { name: r.customer_name || t("admin.member"), amount: money(r.amount_kzt), pct: pct(r.discount_percent), commission: money(r.commission_kzt) })) + "</p>";
        form.elements.code.value = ""; form.elements.amount_kzt.value = "";
        status(t("partner.recordedShort"));
      } catch (x) { status(x.message, true); }
    });
  }

  async function adminDiscounts() {
    const [pending, report] = await Promise.all([api("/v1/admin/discounts?status=pending"), api("/v1/admin/discount-commissions")]);
    const rows = report.items.map(r => "<tr><td>" + esc(r.partner_name || "") + '<br><small class="muted">' + esc(r.partner_email || "") + '</small></td><td class="num">' + r.count + '</td><td class="num">' + esc(money(r.amount)) + '</td><td class="num"><strong>' + esc(money(r.commission)) + "</strong></td></tr>").join("");
    content.innerHTML = panel(t("adminDisc.reportTitle"), t("adminDisc.reportText", { rate: pct((report.commission_rate || 0.02) * 100) }),
        '<p class="seat-count"><strong>' + esc(t("adminDisc.total", { commission: money(report.total.commission), amount: money(report.total.amount), count: report.total.count })) + "</strong></p>" +
        (rows ? '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("adminDisc.partner")) + '</th><th class="num">' + esc(t("partner.count")) + '</th><th class="num">' + esc(t("partner.amount")) + '</th><th class="num">' + esc(t("partner.commission")) + "</th></tr></thead><tbody>" + rows + "</tbody></table></div>" : '<p class="muted">' + esc(t("adminDisc.noSales")) + "</p>")) +
      panel(t("adminDisc.pendingTitle"), t("adminDisc.pendingText"), pending.items.length ? pending.items.map(o => offerCard(o, "admin")).join("") : '<p class="muted">' + esc(t("adminDisc.empty")) + "</p>");
    content.querySelectorAll("[data-offer-act]").forEach(b => b.addEventListener("click", async () => {
      let body = {};
      if (b.dataset.offerAct === "reject") { const note = prompt(t("adminExperts.rejectPrompt")); if (!note?.trim()) return; body = { review_note: note.trim() }; }
      try { await api("/v1/admin/discounts/" + encodeURIComponent(b.dataset.id) + "/" + b.dataset.offerAct, { method: "POST", body: JSON.stringify(body) }); await adminDiscounts(); status(t("adminAnn.saved")); } catch (x) { status(x.message, true); }
    }));
  }

  // ---------- WhatsApp, feedback, referrals ----------
  async function nudgeBox() {
    const box = document.querySelector("#nudge-box");
    if (!box) return;
    const r = await api("/v1/me/nudge/settings");
    box.innerHTML = panel(t("nudge.settingsTitle"), t("nudge.settingsText"), '<label class="consent-field"><input type="checkbox" id="nudge-enabled"' + (r.enabled ? " checked" : "") + "> <span>" + esc(t("nudge.settingsLabel")) + "</span></label>");
    box.querySelector("#nudge-enabled").addEventListener("change", async e => {
      try { await api("/v1/me/nudge/settings", { method: "PUT", body: JSON.stringify({ enabled: e.target.checked }) }); status(t("biz.saved")); } catch (x) { status(x.message, true); }
    });
  }

  async function whatsappBox() {
    const w = await api("/v1/me/whatsapp");
    const box = document.querySelector("#wa-box");
    if (!box) return;
    box.innerHTML = panel(t("whatsapp.title"), t("whatsapp.text"),
      '<form id="wa-form" class="app-form">' + field(t("whatsapp.phone"), "phone", w.phone || "", "tel", 'inputmode="tel" autocomplete="tel" placeholder="+7 701 123 45 67" maxlength="20"') +
      '<label class="consent-field"><input type="checkbox" name="opted_in" value="yes"' + (w.opted_in ? " checked" : "") + "> <span>" + esc(t("whatsapp.consent")) + " " +
      (privacyPolicyUrl ? '<a href="' + esc(safeUrl(privacyPolicyUrl)) + '" target="_blank" rel="noopener noreferrer">' + esc(t("consent.link")) + "</a>" : "") + "</span></label>" +
      '<p class="muted">' + esc(w.opted_in ? t("whatsapp.on") : t("whatsapp.off")) + '</p><button class="primary-button">' + esc(t("whatsapp.save")) + "</button></form>");
    document.querySelector("#wa-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const phone = String(f.get("phone") || "").trim();
      const on = f.get("opted_in") === "yes";
      try {
        await api("/v1/me/whatsapp", { method: "PUT", body: JSON.stringify({ phone: phone || null, opted_in: on, consent_version: on ? w.consent_current_version : null }) });
        await whatsappBox();
        status(on ? t("whatsapp.savedOn") : t("whatsapp.savedOff"));
      } catch (x) { status(x.message, true); }
    });
  }

  const referralFields = prefix =>
    field(t("referral.name"), "ref_name", "", "text", 'maxlength="120" ' + (prefix ? "" : "required")) +
    field(t("referral.phone"), "ref_phone", "", "tel", 'inputmode="tel" placeholder="+7 701 123 45 67" maxlength="20" ' + (prefix ? "" : "required")) +
    field(t("referral.note"), "ref_note", "", "text", 'maxlength="500"') +
    '<label class="consent-field"><input type="checkbox" name="ref_consent" value="yes"> <span>' + esc(t("referral.consent")) + "</span></label>";
  // Returns null when no friend was entered, false when the form is incomplete.
  function readReferral(f) {
    const name = String(f.get("ref_name") || "").trim(), phone = String(f.get("ref_phone") || "").trim();
    if (!name && !phone) return null;
    if (!name || !phone) { status(t("referral.incomplete"), true); return false; }
    if (f.get("ref_consent") !== "yes") { status(t("referral.consentRequired"), true); return false; }
    return { name, phone, note: String(f.get("ref_note") || "").trim() || null, consent: true };
  }

  let feedbackEvent = null;
  async function feedback() {
    if (!feedbackEvent) { const p = (await api("/v1/me/feedback-pending")).items || []; feedbackEvent = p[0] || null; }
    if (!feedbackEvent) { content.innerHTML = panel(t("feedback.doneTitle"), t("feedback.none"), ""); return; }
    const ev = feedbackEvent;
    const stars = [1, 2, 3, 4, 5].map(n => '<label class="rate-option"><input type="radio" name="rating" value="' + n + '" required><span aria-hidden="true">★</span><span class="sr-only">' + esc(t("feedback.stars", { n })) + "</span></label>").join("");
    const renew = ["yes", "maybe", "no"].map(v => '<label class="consent-field"><input type="radio" name="renew_intent" value="' + v + '" required> <span>' + esc(t("feedback.renew." + v)) + "</span></label>").join("");
    content.innerHTML = panel(t("feedback.formTitle", { title: ev.title }), t("feedback.formText"),
      '<form id="fb-form" class="app-form"><fieldset class="rate-group"><legend>' + esc(t("feedback.rating")) + "</legend>" + stars + "</fieldset>" +
      area(t("feedback.liked"), "liked", "") + area(t("feedback.disliked"), "disliked", "") +
      '<fieldset class="plain-fieldset"><legend>' + esc(t("feedback.renewQuestion")) + "</legend>" + renew + "</fieldset>" +
      '<fieldset class="plain-fieldset"><legend>' + esc(t("feedback.referQuestion")) + '</legend><p class="muted">' + esc(t("feedback.referText")) + "</p>" + referralFields("fb") + "</fieldset>" +
      '<button class="primary-button">' + esc(t("feedback.send")) + "</button></form>");
    document.querySelector("#fb-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const referral = readReferral(f);
      if (referral === false) return;
      try {
        await api("/v1/events/" + encodeURIComponent(ev.id) + "/feedback", { method: "POST", body: JSON.stringify({
          rating: Number(f.get("rating")), liked: String(f.get("liked") || "").trim() || null, disliked: String(f.get("disliked") || "").trim() || null,
          renew_intent: String(f.get("renew_intent")), referral }) });
        feedbackEvent = null;
        content.innerHTML = panel(t("feedback.doneTitle"), t("feedback.doneText"), '<button type="button" class="primary-button" data-view="overview">' + esc(t("feedback.back")) + "</button>");
        status(t("feedback.sent"));
      } catch (x) { status(x.message, true); }
    });
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-feedback-event]");
    if (!b) return;
    feedbackEvent = { id: b.dataset.feedbackEvent, title: b.dataset.title };
    render("feedback");
  });

  // ---------- Friends staff: statistics, feedback, referrals, team ----------
  const statTile = (label, value, hint) => '<article class="kpi-card"><p>' + esc(label) + "</p><strong>" + esc(String(value)) + "</strong>" + (hint ? "<small>" + esc(hint) + "</small>" : "") + "</article>";
  // ---------- Sales channels: one vertical funnel per channel (reach or sent -> views -> visits -> sign-ups -> wrote -> paid), numbers only ----------
  // Channel tags live in channels.js (easy to extend); outside numbers (Metricool, WhatsApp log) in channel-metrics.json, published with the web.
  // Owner, 06.12: only Russian words on screen (no tags, codes or ISO dates), every step in a fixed order, tappable numbers look like buttons.
  let chPeriod = "d7", chCache = {}, chMetrics = null;
  const CH_PERIODS = { today: [0, 0], d7: [0, 6], d30: [0, 29] };
  const CH_STEPS = ["top", "views", "clicks", "signups", "replies", "paid"];
  const chDayOf = ts => new Date(new Date(ts).getTime() + 5 * 3600000).toISOString().slice(0, 10);
  const chShift = n => new Date(Date.now() + 5 * 3600000 - n * 86400000).toISOString().slice(0, 10);
  async function chLib() {
    if (window.FriendsChannels) return window.FriendsChannels;
    await new Promise(res => { const s = document.createElement("script"); s.src = "channels.js"; s.onload = res; s.onerror = res; document.head.appendChild(s); });
    return window.FriendsChannels || { CHANNELS: ["nosource", "other"], channelOf: v => v ? "other" : "nosource" };
  }
  /** Channel name for a raw link tag; a partner's own name (not a code) is kept after the channel name. */
  const chSourceName = (lib, src) => {
    const ch = lib.channelOf(src), raw = String(src || "").trim();
    return t("ch.name." + ch) + (ch === "partners" && /[^\x00-\x7f]/.test(raw) ? " · " + raw : "");
  };
  /** Human name of a screen or button code from the visit log (view keys, feature tiles, event codes); unknown codes read "Other". */
  function scrName(code) {
    const c = String(code || "").trim().toLowerCase();
    if (!c) return "";
    const tr = k => { const v = t(k); return v === k ? "" : v; };
    if (tr("scr." + c)) return tr("scr." + c);
    if (VIEW_KEYS[c] && tr("nav." + VIEW_KEYS[c])) return tr("nav." + VIEW_KEYS[c]);
    if (tr("feat." + c + ".name")) return tr("feat." + c + ".name");
    const m = /^(feat|access)-(.+)$/.exec(c);
    if (m) return scrName(m[2]);
    const pre = /^([a-z]+)-/.exec(c);
    if (pre && tr("scr." + pre[1])) return tr("scr." + pre[1]);
    return t("ch.name.other");
  }
  /** "a, b" or "a -> b" lists of codes as names; repeats next to each other are merged. */
  const scrList = (v, sep) => String(v || "").split(sep === "," ? /\s*,\s*/ : /\s*→\s*/).map(scrName).filter((x, i, a) => x && x !== a[i - 1]).join(sep === "," ? ", " : " → ");
  /** Conversion in percent: whole numbers from 1%, one decimal below (0,4%), "<0,1%" for tiny shares, never a misleading 0%. */
  const chPctStr = p => { const dec = I18N.getLocale() === "en" ? "." : ","; if (p === 0) return "0%"; if (p >= 1) return Math.round(p) + "%"; if (p < 0.1) return "<0" + dec + "1%"; return p.toFixed(1).replace(".", dec) + "%"; };
  const chFmt = v => Number(v).toLocaleString(I18N.getLocale() === "en" ? "en-US" : "ru-RU");
  async function chReport(days) {
    const hit = chCache[days];
    if (hit && Date.now() - hit.at < 60000) return hit.data;
    const data = await api("/v1/admin/report?days=" + days);
    chCache[days] = { at: Date.now(), data };
    return data;
  }
  async function chLoadMetrics() {
    try { const r = await fetch("channel-metrics.json", { cache: "no-cache" }); chMetrics = r.ok ? await r.json() : { days: {} }; } catch { chMetrics = { days: {} }; }
    return chMetrics;
  }
  // Windows: [from, to] as days back from today (Asia/Almaty); the previous window has the same length right before it.
  function chWindows(p) {
    const [a, b] = CH_PERIODS[p], len = b - a + 1;
    const days = (x, y) => { const out = []; for (let i = y; i >= x; i--) out.push(chShift(i)); return out; };
    return { cur: days(a, b), prev: days(b + 1, b + len), need: b + len + 1 };
  }
  const chNum = v => v == null ? null : Number(v) || 0;
  const chSum = (xs) => xs.some(x => x != null) ? xs.reduce((s, x) => s + (x || 0), 0) : null;
  const chDelta = (cur, prev) => {
    if (cur == null || prev == null || !prev) return "";
    const d = Math.round((cur - prev) * 100 / prev);
    return '<small class="ch-delta ' + (d > 0 ? "up" : d < 0 ? "down" : "") + '">' + (d > 0 ? "+" : "") + d + "%</small>";
  };

  // People lists by window, mapped to channels (registrations by sign-up day; active by days in the app; paid by payment day).
  function chPeople(r, lib) {
    const signups = (r.signups || []).map(x => ({ ...x, at: x.created_at, d: chDayOf(x.created_at), ch: lib.channelOf(x.source), srcName: chSourceName(lib, x.source) }));
    const visitors = (r.visitors || []).map(x => ({ ...x, at: x.last_seen, ch: lib.channelOf(x.source), srcName: chSourceName(lib, x.source), days: x.active_days ? String(x.active_days).split(",") : [chDayOf(x.last_seen)] }));
    const paid = Array.isArray(r.paid) ? r.paid.map(x => ({ ...x, at: x.paid_at, d: chDayOf(x.paid_at), ch: lib.channelOf(x.source), srcName: chSourceName(lib, x.source) })) : null;
    return { signups, visitors, paid };
  }
  function chPick(pp, kind, days, ch) {
    const inDays = d => days.includes(d);
    const byCh = x => !ch || x.ch === ch;
    if (kind === "signups") return pp.signups.filter(x => inDays(x.d) && byCh(x));
    if (kind === "active") return pp.visitors.filter(x => x.days.some(inDays) && byCh(x));
    if (kind === "paid") return pp.paid ? pp.paid.filter(x => inDays(x.d) && byCh(x)) : null;
    return [];
  }
  function chMetricSum(days, ch, field) {
    const m = (chMetrics && chMetrics.days) || {};
    return chSum(days.map(d => { const c = m[d] && (ch ? m[d][ch] : null); if (ch) return c ? chNum(c[field]) : null; const all = m[d] ? Object.values(m[d]).map(x => chNum(x[field])) : []; return chSum(all); }));
  }

  /**
   * One funnel: big step boxes in a fixed order with an arrow and the conversion between neighbours.
   * The bar is proportional to the biggest number of this funnel; a step without data stays in place, greyed.
   * Steps with people behind them (sign-ups, paid) are buttons with a chevron.
   */
  function chFunnel(f, opts) {
    const vals = CH_STEPS.map(k => f.c[k]);
    const max = Math.max(1, ...vals.filter(v => v != null));
    let last = null, html = "";
    CH_STEPS.forEach((k, i) => {
      const v = f.c[k];
      if (i) {
        const pct = last != null && last > 0 && v != null && v <= last ? chPctStr(v * 100 / last) : "";
        html += '<li class="ch-farrow" aria-hidden="true"><span>↓</span>' + (pct ? "<b>" + pct + "</b>" : "") + "</li>";
      }
      const label = k === "top" ? t(opts.topLabel) : t("ch." + k);
      const w = v == null ? 0 : v > 0 ? Math.max(4, Math.round(v * 100 / max)) : 0;
      const num = v == null ? '<span class="ch-fnum ch-nd">' + esc(t("ch.noData")) + "</span>" :
        '<span class="ch-fnum"><span class="ch-n">' + esc(chFmt(v)) + "</span>" + (k === "paid" && f.c.sum ? ' <small class="ch-fsum">' + esc(money(f.c.sum)) + "</small>" : "") + chDelta(v, f.p[k]) + "</span>";
      const inner = '<span class="ch-flabel">' + esc(label) + "</span>" + num + '<span class="ch-bar"><i style="width:' + w + '%"></i></span>';
      const tap = (k === "signups" || k === "paid") && v > 0;
      html += '<li class="ch-fstep' + (v == null ? " ch-nodata" : "") + '" data-step="' + k + '">' + (tap
        ? '<button type="button" class="ch-fbox ch-tap" data-ch-kind="' + k + '" data-ch-ch="' + esc(opts.ch || "") + '" data-ch-day="' + esc(opts.day || "") + '">' + inner + '<span class="ch-chev" aria-hidden="true">›</span></button>'
        : '<div class="ch-fbox">' + inner + "</div>") + "</li>";
      if (v != null) last = v;
    });
    return '<ol class="ch-funnel">' + html + "</ol>";
  }

  const chBlock = (id, h, n, body) => '<section class="ch-block" id="' + id + '"><h3 class="ch-h">' + esc(h) + (n != null ? ' <span class="pill">' + esc(chFmt(n)) + "</span>" : "") + "</h3>" + body + "</section>";
  /** Members, sales, marketing, accounting from /v1/admin/stats (each role sees its own): tiles only, no explanations. */
  function statsBlocks(s) {
    const block = chBlock;
    let more = "";
    if (s.members) more += block("ch-members", t("stats.members"), null, '<div class="kpi-grid">' + statTile(t("stats.active"), s.members.active) + statTile(t("stats.newMonth"), s.members.new_this_month) + statTile(t("stats.expiring"), s.members.expiring_30d) + statTile(t("stats.whatsappOn"), s.members.whatsapp_opted_in) + "</div>");
    if (s.sales) {
      const ri = s.sales.renew_intent || {}, rf = s.sales.referrals || {};
      const rows = (s.sales.expiring || []).map(x => "<tr><td>" + esc(x.name || "") + "</td><td>" + esc(date(x.ends_at)) + "</td><td>" + esc(x.renew_intent ? t("feedback.renewShort." + x.renew_intent) : "—") + "</td><td>" + (x.whatsapp ? '<a href="https://wa.me/' + esc(x.whatsapp.replace(/\D/g, "")) + '" target="_blank" rel="noopener noreferrer">' + esc(x.whatsapp) + "</a>" : "—") + "</td></tr>").join("");
      more += block("ch-sales", t("stats.sales"), null, '<div class="kpi-grid">' + statTile(t("stats.renewYes"), ri.yes || 0) + statTile(t("stats.renewMaybe"), ri.maybe || 0) + statTile(t("stats.renewNo"), ri.no || 0) + statTile(t("stats.referralsNew"), rf.new || 0) + "</div>" +
        (rows ? "<h4>" + esc(t("stats.expiringList")) + '</h4><div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("stats.member")) + "</th><th>" + esc(t("stats.until")) + "</th><th>" + esc(t("stats.intent")) + "</th><th>" + esc(t("stats.waCol")) + "</th></tr></thead><tbody>" + rows + "</tbody></table></div>" : ""));
    }
    if (s.marketing) {
      const m = s.marketing;
      more += block("ch-marketing", t("stats.marketing"), null, '<div class="kpi-grid">' + statTile(t("stats.events90"), m.events) + statTile(t("stats.registrations"), m.registrations) + statTile(t("stats.avgRating"), m.avg_rating == null ? "—" : String(m.avg_rating).replace(".", ",")) +
        statTile(t("stats.announcements30"), m.announcements_30d) + statTile(t("stats.discounts"), m.discounts_published) + statTile(t("stats.experts"), m.experts_published) + statTile(t("stats.learners30"), m.learners_30d) + "</div>");
    }
    if (s.accounting) {
      const a = s.accounting;
      more += block("ch-accounting", t("stats.accounting"), null, '<div class="kpi-grid">' + statTile(t("stats.paidMonth"), money(a.paid_this_month)) + statTile(t("stats.outstanding"), money(a.outstanding)) +
        statTile(t("stats.receipts"), a.pending_receipts) + statTile(t("stats.commissionMonth"), money(a.discount_commission_this_month)) + "</div>");
    }
    if (s.whatsapp) more += '<p class="muted ch-upd">' + esc(s.whatsapp.configured ? t("stats.waConfigured", { pending: s.whatsapp.pending, sent: s.whatsapp.sent_30d }) : t("stats.waNotConfigured", { pending: s.whatsapp.pending })) + "</p>";
    return more;
  }

  // One screen «Статистика» (owner, 06.12): period → all channels → each channel → where people leave, what they watch, who signed up, came in, paid.
  // Numbers only, Russian words only; one period switch drives everything.
  async function adminStats() {
    const lib = await chLib();
    const w = chWindows(chPeriod), curLen = w.cur.length;
    const [rep2, s] = await Promise.all([Promise.all([chReport(Math.min(90, w.need)), chReport(curLen), chLoadMetrics()]).catch(() => null), api("/v1/admin/stats").catch(() => ({}))]);
    const more = statsBlocks(s);
    if (!rep2) { content.innerHTML = '<section class="ch-view" id="ch-view">' + more + "</section>"; return; } // roles without the visit report (accounting) see their own numbers only
    const [rAll, rCur] = rep2;
    const pp = chPeople(rAll, lib);
    // Visits (devices) by tag: the current window from the short report, the previous one = long report minus current (rounded at 0).
    const devBy = (r) => { const o = {}; ((r && r.funnel && r.funnel.sources) || []).forEach(x => { const c = lib.channelOf(x.source); o[c] = (o[c] || 0) + (x.devices || 0); }); return o; };
    const dCur = devBy(rCur), dAll = devBy(rAll);
    const visitsCur = {}, visitsPrev = {};
    lib.CHANNELS.forEach(c => { visitsCur[c] = dCur[c] || 0; visitsPrev[c] = Math.max(0, (dAll[c] || 0) - (dCur[c] || 0)); });
    const paidKnown = !!pp.paid;
    const kpiPaid = (r) => r ? { n: r.kpi.paid_count || 0, s: r.kpi.paid_sum || 0 } : { n: 0, s: 0 };
    const pAll = kpiPaid(rAll), paidCur = kpiPaid(rCur), paidPrev = { n: Math.max(0, pAll.n - paidCur.n), s: Math.max(0, pAll.s - paidCur.s) };

    const row = (ch, days) => {
      const reach = chMetricSum(days, ch, "reach"), sent = chMetricSum(days, ch, "sent");
      const paidList = paidKnown ? chPick(pp, "paid", days, ch) : null;
      return { top: reach != null ? reach : sent, isSent: reach == null && sent != null, views: chMetricSum(days, ch, "views"), clicks: chMetricSum(days, ch, "clicks"), replies: chMetricSum(days, ch, "replies"),
        signups: chPick(pp, "signups", days, ch).length, paid: paidList ? paidList.length : null, sum: paidList ? paidList.reduce((s2, x) => s2 + (Number(x.amount) || 0), 0) : 0 };
    };
    const rows = lib.CHANNELS.map(ch => {
      const c = row(ch, w.cur), p = row(ch, w.prev);
      if (c.clicks == null) c.clicks = visitsCur[ch] || null;
      if (p.clicks == null) p.clicks = visitsPrev[ch] || null;
      return { ch, c, p };
    });
    const tot = (f, which) => chSum(rows.map(r => r[which][f]));
    const sCur = w.cur.length === 1 ? w.cur[0] : "";
    const all = { c: {}, p: {} };
    ["top", "views", "clicks", "replies"].forEach(k => { all.c[k] = tot(k, "c"); all.p[k] = tot(k, "p"); });
    all.c.signups = chPick(pp, "signups", w.cur).length; all.p.signups = chPick(pp, "signups", w.prev).length;
    all.c.paid = paidKnown ? chPick(pp, "paid", w.cur).length : paidCur.n; all.p.paid = paidKnown ? chPick(pp, "paid", w.prev).length : paidPrev.n;
    all.c.sum = paidCur.s;
    const chips = '<div class="chip-row tpl-chips" id="ch-periods">' + Object.keys(CH_PERIODS).map(k => '<button type="button" class="chip' + (k === chPeriod ? " active" : "") + '" data-ch-period="' + k + '">' + esc(t("ch." + k)) + "</button>").join("") + "</div>";
    // Compact (07.12): all channels in one table instead of a tall card per channel.
    const hasData = r => r.c.top != null || r.c.views != null || r.c.clicks || r.c.signups || r.c.replies != null || r.c.paid || r.p.signups || r.p.top != null || r.p.views != null;
    const shown = rows.filter(hasData).sort((a, b) => b.c.signups - a.c.signups || (b.c.paid || 0) - (a.c.paid || 0) || (b.c.clicks || 0) - (a.c.clicks || 0) || (b.c.views || 0) - (a.c.views || 0));
    const cell = (r, k, ch, lab) => {
      const v = r.c[k], sr = lab ? '<span class="ch-sr">' + esc(k === "top" ? t("ch.reachOnly") : t("ch." + k)) + " </span>" : "";
      const open = '<td class="ch-fstep" data-step="' + k + '">' + sr;
      if (v == null) return open.replace('class="ch-fstep"', 'class="ch-fstep ch-nodata"') + '<span class="ch-nd">·</span></td>';
      const n = '<span class="ch-n">' + esc(chFmt(v)) + "</span>" + (k === "paid" && r.c.sum ? " <small>" + esc(money(r.c.sum)) + "</small>" : "");
      return open + ((k === "signups" || k === "paid") && v > 0
        ? '<button type="button" class="ch-tcell ch-tap" data-ch-kind="' + k + '" data-ch-ch="' + esc(ch) + '" data-ch-day="' + esc(sCur) + '">' + n + "</button>"
        : n) + "</td>";
    };
    const trow = (name, r, ch, total) => "<tr" + (total ? ' class="ch-trow-all"' : ' class="ch-card" data-ch-row="' + esc(ch) + '"') + '><th scope="row">' + esc(name) + "</th>" + CH_STEPS.map(k => cell(r, k, ch, total)).join("") + "</tr>";
    const hrow = "<tr><th>" + esc(t("ch.channel")) + "</th>" + CH_STEPS.map(k => "<th>" + esc(k === "top" ? t("ch.reachOnly") : t("ch." + k)) + "</th>").join("") + "</tr>";
    const summary = "";
    const cards = '<div class="table-scroll ch-tablewrap"><table class="data-table ch-table"><thead id="ch-summary">' + hrow + trow(t("ch.all"), all, "", true) + '</thead><tbody id="ch-table">' +
      shown.map(r => trow(t("ch.name." + r.ch), r, r.ch, false)).join("") + "</tbody></table></div>";

    // The rest of the report for the same period.
    const k = rCur.kpi || {};
    const tiles = '<div class="kpi-grid ch-kpi">' + statTile(t("ch.active"), k.active || 0) + statTile(t("ch.minutes"), k.minutes || 0) + statTile(t("ch.logins"), k.logins || 0) + statTile(t("ch.accounts"), k.total_accounts || 0) + statTile(t("ch.returning"), k.returning || 0) + statTile(t("ch.appDevices"), k.app_devices || 0) + "</div>";
    const block = chBlock;
    const line = (name, val) => '<div class="list-row ch-line"><div><strong>' + esc(name) + "</strong></div><span class=\"ch-lv\">" + esc(val) + "</span></div>";
    const fu = rCur.funnel || {};
    // Main path by steps (07.12): how many reached each step and the share from the previous one.
    const stepsArr = Array.isArray(rCur.steps) ? rCur.steps : [];
    const stepsBlock = stepsArr.length ? block("ch-steps", t("ch.steps"), null, '<div class="ch-steps-row">' + stepsArr.map((x, i) => {
      const prev = i > 0 ? stepsArr[i - 1].value : 0;
      const pct = i > 0 && prev ? Math.round(x.value / prev * 100) + "%" : "";
      const extra = [pct, x.sum ? money(x.sum) : "", x.pending ? t("ch.stepPending", { n: chFmt(x.pending) }) : ""].filter(Boolean).join(" · ");
      return '<div class="ch-step"><small>' + esc(t("ch.step." + x.key)) + "</small><strong>" + esc(chFmt(x.value)) + "</strong>" + (extra ? "<small>" + esc(extra) + "</small>" : "") + "</div>";
    }).join("") + "</div>") : "";
    const exits = (fu.exits || []).length ? block("ch-exits", t("ch.exits"), null, fu.exits.slice(0, 8).map(x => line(scrName(x.screen), chFmt(x.sessions) + " " + t("ch.sessions"))).join("")) : "";
    const LEAD_STEPS = ["hero-submit", "gift-shown", "gift-submit", "sheet-shown", "sheet-submit", "sheet-wa", "sheet-close", "lead-invalid", "verify-done", "verify-fail-open"];
    const leadRows = LEAD_STEPS.map(n => [n, ((fu.lead || []).find(x => x.name === n) || {}).devices || 0]).filter(x => x[1] > 0);
    const leadBlock = leadRows.length ? block("ch-lead", t("ch.lead"), null, leadRows.map(([n, v]) => line(scrName(n), chFmt(v) + " " + t("ch.people"))).join("")) : "";
    const views = (rCur.views || []).length ? block("ch-sections", t("ch.sections"), null, rCur.views.slice(0, 8).map(x => line(scrName(x.view), chFmt(x.people) + " " + t("ch.people") + " · " + chFmt(x.minutes) + " " + t("ch.minShort"))).join("")) : "";
    const LIMIT = 15;
    const list = (id, kind, h) => {
      const xs = chPick(pp, kind, w.cur) || [];
      if (!xs.length) return "";
      const more = xs.length > LIMIT ? '<button type="button" class="outline-button ch-more" data-ch-kind="' + kind + '" data-ch-ch="" data-ch-day="">' + esc(t("ch.allN", { n: xs.length })) + " ›</button>" : "";
      return '<details class="ch-fold" id="' + id + '"' + (kind === "signups" ? " open" : "") + "><summary>" + esc(h) + ' <span class="pill">' + esc(chFmt(xs.length)) + '</span></summary><div class="ch-minis">' + xs.slice(0, LIMIT).map(x => chMini(x, kind)).join("") + "</div>" + more + "</details>";
    };
    const people = list("ch-new", "signups", t("ch.newPeople")) + list("ch-visitors", "active", t("ch.visitors")) + (paidKnown ? list("ch-paid", "paid", t("ch.paidList")) : "");

    const upd = chMetrics && chMetrics.updated_at ? '<p class="muted ch-upd">' + esc(t("ch.updated")) + ": " + esc(date(chMetrics.updated_at)) + "</p>" : "";
    content.innerHTML = '<section class="ch-view ch-compact" id="ch-view">' + chips + stepsBlock + summary + cards + tiles + '<div class="ch-cols">' + exits + leadBlock + views + "</div>" + people + more + upd + "</section>";
    content.querySelectorAll("[data-ch-period]").forEach(b => b.addEventListener("click", () => { chPeriod = b.dataset.chPeriod; adminStats().catch(x => status(x.message, true)); }));
    content.querySelectorAll("[data-ch-kind]").forEach(b => b.addEventListener("click", () => chShowPeople(pp, b.dataset.chKind, b.dataset.chCh, b.dataset.chDay ? [b.dataset.chDay] : w.cur)));
  }

  /** One person in a short row: name and time; phone and channel; city, gender, age, minutes; path (sign-ups) or screens; amount (paid). */
  function chMini(x, kind) {
    const tel = x.phone ? '<a href="https://wa.me/' + esc(String(x.phone).replace(/\D/g, "")) + '" target="_blank" rel="noopener noreferrer">' + esc(x.phone) + "</a>" : "";
    const g = x.gender === "male" || x.gender === "female" ? t("ch.g." + x.gender) : "";
    const facts = [x.city || "", g, x.age != null ? t("ch.ageN", { n: x.age }) : "", x.minutes != null ? chFmt(x.minutes) + " " + t("ch.minShort") : "",
      x.visits ? t("ch.visitsN", { n: x.visits }) + (x.visits > 1 ? " · " + t("ch.back") : "") : "", x.app ? t("ch.app") : ""].filter(Boolean).map(esc).join(" · ");
    const when = x.visit_times ? "<small>" + esc(t("ch.p.times")) + " " + esc(String(x.visit_times).split(", ").slice(0, 4).join(", ")) + "</small>" : "";
    const trail = kind === "signups" ? (x.path ? esc(t("ch.p.path")) + " " + esc(scrList(x.path, "→")) : "") : (x.top_views ? esc(t("ch.p.top")) + " " + esc(scrList(x.top_views, ",")) : "");
    return '<div class="list-row ch-mini"><div><strong>' + esc(x.name || t("rep.noName")) + '</strong> <small class="muted">' + esc(x.at ? date(x.at) : "") + "</small>" +
      "<p>" + [tel, esc(x.srcName), x.campaign ? esc(t("ch.p.post")) + " " + esc(x.campaign) : ""].filter(Boolean).join(" · ") + "</p>" + (facts ? "<small>" + facts + "</small>" : "") + (trail ? "<small>" + trail + "</small>" : "") + when + "</div>" +
      (kind === "paid" && x.amount != null ? '<span class="pill">' + esc(money(x.amount)) + "</span>" : "") + "</div>";
  }

  // The people behind a number: time, name, phone, channel, city, path before sign-up, minutes, top screens, gender, age (all in words, no codes).
  function chShowPeople(pp, kind, ch, days) {
    const list = chPick(pp, kind, days, ch || "");
    const nd = '<span class="muted">' + esc(t("ch.noData")) + "</span>";
    const f = (label, v) => '<div class="ch-f"><span class="muted">' + esc(label) + "</span> " + (v == null || v === "" ? nd : v) + "</div>";
    const has = (x, k) => Object.prototype.hasOwnProperty.call(x, k);
    const tel = ph => ph ? '<a href="https://wa.me/' + esc(String(ph).replace(/\D/g, "")) + '" target="_blank" rel="noopener noreferrer">' + esc(ph) + "</a>" : "";
    const gender = x => has(x, "gender") && (x.gender === "male" || x.gender === "female") ? esc(t("ch.g." + x.gender)) : null;
    const cards = (list || []).map(x => '<article class="invoice-card ch-person"><div class="invoice-top"><div><h3>' + esc(x.name || t("rep.noName")) + "</h3><small>" + esc(x.at ? date(x.at) : "") + "</small></div>" +
      (kind === "paid" && x.amount != null ? '<span class="pill">' + esc(money(x.amount)) + "</span>" : "") + "</div>" +
      f(t("ch.p.phone"), tel(x.phone)) + f(t("ch.p.source"), esc(x.srcName)) + f(t("ch.p.post"), x.campaign ? esc(x.campaign) : null) +
      f(t("ch.p.visits"), x.visits ? esc(t("ch.visitsDays", { n: x.visits, d: x.visit_days || 1 })) : null) + f(t("ch.p.times"), x.visit_times ? esc(x.visit_times) : null) +
      f(t("ch.p.app"), has(x, "app") ? esc(x.app ? t("ch.app") : t("ch.noApp")) : null) + f(t("ch.p.city"), has(x, "city") && x.city ? esc(x.city) : null) +
      f(t("ch.p.gender"), gender(x)) + f(t("ch.p.age"), has(x, "age") && x.age != null ? esc(String(x.age)) : null) +
      (kind === "signups" ? f(t("ch.p.signup"), x.verified ? esc(t("ch.p.verified")) : null) : f(t("ch.p.signup"), x.created_at ? esc(date(x.created_at)) : null)) +
      f(t("ch.p.path"), x.path ? esc(scrList(x.path, "→")) : null) + f(t("ch.p.minutes"), x.minutes != null ? esc(String(x.minutes)) : null) + f(t("ch.p.top"), x.top_views ? esc(scrList(x.top_views, ",")) : null) + "</article>").join("");
    const titleBits = [t(kind === "active" ? "ch.visitors" : "ch." + kind), ch ? t("ch.name." + ch) : "", days.length === 1 ? day(days[0] + "T12:00:00+05:00") : t("ch." + chPeriod)].filter(Boolean).join(" · ");
    content.innerHTML = '<button type="button" class="text-button" id="ch-back">← ' + esc(t("nav.adminStats")) + "</button>" +
      panel(titleBits, String(list ? list.length : 0), list == null ? nd : (cards || '<p class="muted">0</p>'));
    content.querySelector("#ch-back").addEventListener("click", () => adminStats().catch(x => status(x.message, true)));
    window.scrollTo(0, 0);
  }

  async function adminFeedback(eventId) {
    if (typeof eventId === "string") {
      const d = await api("/v1/admin/feedback?event_id=" + encodeURIComponent(eventId));
      content.innerHTML = '<button type="button" class="text-button" data-view="admin-feedback">← ' + esc(t("adminFb.back")) + "</button>" +
        panel(t("adminFb.comments"), "", d.items.length ? d.items.map(f => '<div class="list-row"><div><strong>' + esc(f.member_name || "") + " · " + "★".repeat(f.rating) + "</strong>" +
          (f.liked ? "<p>＋ " + esc(f.liked) + "</p>" : "") + (f.disliked ? "<p>－ " + esc(f.disliked) + "</p>" : "") + "<small>" + esc(t("feedback.renewShort." + f.renew_intent)) + " · " + esc(date(f.created_at)) + "</small></div></div>").join("") : '<p class="muted">' + esc(t("adminFb.empty")) + "</p>");
      return;
    }
    const d = await api("/v1/admin/feedback");
    content.innerHTML = panel(t("adminFb.title"), t("adminFb.text"), d.items.length ? '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("adminFb.event")) + '</th><th class="num">' + esc(t("adminFb.responses")) + '</th><th class="num">' + esc(t("stats.avgRating")) + '</th><th class="num">' + esc(t("stats.renewYes")) + '</th><th class="num">' + esc(t("stats.renewMaybe")) + '</th><th class="num">' + esc(t("stats.renewNo")) + "</th></tr></thead><tbody>" +
      d.items.map(e => '<tr><td><button type="button" class="text-button" data-fb-event="' + esc(e.id) + '">' + esc(e.title) + "</button><br><small class=\"muted\">" + esc(date(e.starts_at)) + '</small></td><td class="num">' + e.responses + " / " + e.registered + '</td><td class="num">' + (e.avg_rating == null ? "—" : esc(String(e.avg_rating).replace(".", ","))) + '</td><td class="num">' + e.renew_yes + '</td><td class="num">' + e.renew_maybe + '</td><td class="num">' + e.renew_no + "</td></tr>").join("") + "</tbody></table></div>" : '<p class="muted">' + esc(t("adminFb.noEvents")) + "</p>");
    content.querySelectorAll("[data-fb-event]").forEach(b => b.addEventListener("click", () => adminFeedback(b.dataset.fbEvent).catch(x => status(x.message, true))));
  }

  const REF_STATUSES = ["new", "contacted", "joined", "paid", "declined"];
  async function adminReferrals() {
    const [d, bon] = await Promise.all([api("/v1/admin/referrals"), api("/v1/admin/referral-bonuses").catch(() => null)]);
    const bonusPanel = bon ? panel(t("adminRef.bonusTitle"), t("adminRef.bonusText", { need: bon.rule.per_bonus, months: bon.rule.months }), bon.items.length ? bon.items.map(b => '<article class="invoice-card"><div class="invoice-top"><div><h3>' + ic("gift", "ic-inline") + ' ' + esc(b.member_name || "") + "</h3><small>" + esc(t("adminRef.brought", { names: (b.brought || []).join(", ") })) + '</small></div><span class="pill">' + esc(t("adminRef.bonus." + b.status)) + "</span></div>" +
      '<p class="muted">' + esc(b.status === "applied" ? t("adminRef.appliedUntil", { date: day(b.membership_until) }) : t("adminRef.currentUntil", { date: b.current_until ? day(b.current_until) : "—", months: b.months })) + "</p>" +
      (b.status === "earned" ? '<div class="receipt-actions"><button type="button" class="primary-button" data-bonus="' + esc(b.id) + '">' + esc(t("adminRef.apply", { months: b.months })) + "</button></div>" : "") + "</article>").join("") : '<p class="muted">' + esc(t("adminRef.noBonuses")) + "</p>") : "";
    content.innerHTML = bonusPanel + panel(t("adminRef.title"), t("adminRef.text"), d.items.length ? d.items.map(l => '<article class="invoice-card"><div class="invoice-top"><div><h3>' + esc(l.name) + '</h3><small><a href="tel:' + esc(l.phone) + '">' + esc(l.phone) + '</a> · <a href="https://wa.me/' + esc(l.phone.replace("+", "")) + '" target="_blank" rel="noopener noreferrer">WhatsApp</a></small></div><span class="pill">' + esc(I18N.label("referralStatus", l.status)) + "</span></div>" +
      "<p>" + esc(t("adminRef.from", { name: l.referrer_name || "" })) + (l.event_title ? " · " + esc(l.event_title) : "") + "</p>" + (l.note ? '<p class="muted">' + esc(l.note) + "</p>" : "") +
      '<label class="field"><span>' + esc(t("adminRef.status")) + '</span><select data-ref-status="' + esc(l.id) + '">' + REF_STATUSES.map(st => option(st, I18N.label("referralStatus", st), st === l.status)).join("") + "</select></label></article>").join("") : '<p class="muted">' + esc(t("adminRef.empty")) + "</p>");
    content.querySelectorAll("[data-ref-status]").forEach(sel => sel.addEventListener("change", async () => {
      try { const r = await api("/v1/admin/referrals/" + encodeURIComponent(sel.dataset.refStatus) + "/status", { method: "POST", body: JSON.stringify({ status: sel.value }) }); status(t(r.bonuses_created ? "adminRef.bonusCreated" : "adminAnn.saved")); if (r.bonuses_created) await adminReferrals(); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("[data-bonus]").forEach(b => b.addEventListener("click", async () => {
      if (!confirm(t("adminRef.applyConfirm"))) return;
      try { const r = await api("/v1/admin/referral-bonuses/" + encodeURIComponent(b.dataset.bonus) + "/apply", { method: "POST", body: "{}" }); status(t("adminRef.appliedUntil", { date: day(r.membership_until) })); await adminReferrals(); } catch (x) { status(x.message, true); }
    }));
  }


  // ---------- Bloggers (promo partners): links, free month, funnel, bonuses ----------
  // Phone sign-ups: who came, from which blogger, with what access. CSV opens in Excel / Google Sheets.
  async function adminBans() {
    let d;
    try { d = await api("/v1/admin/bans"); } catch (e) { if (e.status === 403) { content.innerHTML = panel(t("bans.title"), t("bans.noAccess"), ""); return; } throw e; }
    const rows = d.items.map(r => "<tr><td>" + esc(r.phone) + "</td><td>" + esc(r.name || "") + "</td><td>" + esc(r.reason || "") + "</td><td>" + esc(date(r.created_at)) + '</td><td><button type="button" class="text-button" data-unban="' + esc(r.phone) + '">' + esc(t("bans.unban")) + "</button></td></tr>").join("");
    content.innerHTML = panel(t("bans.title"), t("bans.text"),
      '<form id="ban-form" class="app-form">' + field(t("signups.phone"), "phone", "", "tel", 'required inputmode="tel" placeholder="+7 701 123 45 67"') + field(t("bans.reason"), "reason", "", "text", 'maxlength="500"') + '<button class="primary-button">' + esc(t("bans.add")) + "</button></form>" +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("signups.phone")) + "</th><th>" + esc(t("signups.name")) + "</th><th>" + esc(t("bans.reason")) + "</th><th>" + esc(t("signups.joined")) + "</th><th></th></tr></thead><tbody>" + (rows || '<tr><td colspan="5">' + esc(t("bans.empty")) + "</td></tr>") + "</tbody></table></div>");
    content.querySelector("#ban-form").addEventListener("submit", async e => {
      e.preventDefault(); const f = new FormData(e.currentTarget);
      try { await api("/v1/admin/bans", { method: "POST", body: JSON.stringify({ phone: String(f.get("phone")).replace(/[\s()-]/g, ""), reason: String(f.get("reason") || "").trim() || null }) }); status(t("bans.added")); await adminBans(); } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-unban]").forEach(b => b.addEventListener("click", async () => {
      if (!confirm(t("bans.unbanConfirm", { phone: b.dataset.unban }))) return;
      try { await api("/v1/admin/bans/" + encodeURIComponent(b.dataset.unban), { method: "DELETE" }); await adminBans(); } catch (x) { status(x.message, true); }
    }));
  }

  async function adminActivity() {
    const days = Number((content.querySelector("#act-days") || {}).value || 30);
    const inactive = Number((content.querySelector("#act-inactive") || {}).value || 0);
    let d;
    try { d = await api("/v1/admin/activity?days=" + days + (inactive ? "&inactive=" + inactive : "")); } catch (e) { if (e.status === 403) { content.innerHTML = panel(t("act.title"), t("act.noAccess"), ""); return; } throw e; }
    const books = await api("/v1/admin/book-ratings").then(x => x.items).catch(() => []);
    const newcomers = await api("/v1/admin/newcomers").then(x => x.items).catch(() => null);
    const introHtml = newcomers ? "<h3>" + esc(t("intro.title")) + '</h3><p class="muted">' + esc(t("intro.text")) + '</p><div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("signups.name")) + "</th><th>" + esc(t("act.city")) + "</th><th>" + esc(t("needs.admin")) + "</th><th>" + esc(t("intro.match")) + "</th><th></th></tr></thead><tbody>" +
      newcomers.map((r, i) => "<tr><td>" + esc(r.name || "\u2014") + '<br><small class="muted">' + esc(r.phone || "") + "</small></td><td>" + esc(r.city || "") + "</td><td>" + esc(((r.topics || []).map(k => t("needs.topic." + k)).join(", ")) + (r.note ? " \u00b7 " + r.note : "")) + "</td><td>" + esc((r.matches || []).map(m => m.name + (m.headline ? " (" + m.headline + ")" : "")).join("; ")) + '</td><td><button type="button" class="outline-button" data-intro="' + i + '">' + esc(t("intro.write")) + "</button></td></tr>").join("") + "</tbody></table></div>" : "";
    const needsRep = await api("/v1/admin/needs").catch(() => null);
    const needsHtml = needsRep ? "<h3>" + esc(t("needs.admin")) + '</h3><p class="muted">' + esc(t("needs.adminText", { n: needsRep.total })) + '</p><div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("act.fillField")) + "</th><th>" + esc(t("act.people")) + "</th></tr></thead><tbody>" +
      needsRep.counts.map(c => "<tr><td>" + esc(t("needs.topic." + c.topic)) + "</td><td>" + c.n + "</td></tr>").join("") + '</tbody></table></div><div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("signups.name")) + "</th><th>" + esc(t("signups.phone")) + "</th><th>" + esc(t("needs.admin")) + "</th></tr></thead><tbody>" +
      needsRep.people.map(p => "<tr><td>" + esc(p.name || "\u2014") + "</td><td>" + esc(p.phone || "") + "</td><td>" + esc((p.topics || []).map(k => t("needs.topic." + k)).join(", ")) + (p.note ? " \u00b7 " + esc(p.note) : "") + "</td></tr>").join("") + "</tbody></table></div>" : "";
    const k = d.kpi;
    const kpi = [["act.dau", k.dau], ["act.wau", k.wau], ["act.mau", k.mau], ["act.total", k.total], ["act.avgMin", k.minutes_per_visit_day], ["act.avgDays", k.days_per_person]].map(([l, v]) => '<div class="kpi"><strong>' + esc(String(v)) + "</strong><span>" + esc(t(l)) + "</span></div>").join("");
    const vrows = d.views.map(v => "<tr><td>" + esc(v.view) + "</td><td>" + v.people + "</td><td>" + v.hits + "</td><td>" + v.minutes + "</td></tr>").join("");
    const prows = d.people.map(p => "<tr><td>" + esc(p.name || "—") + "</td><td>" + esc(p.city || "") + "</td><td>" + esc(p.phone || "") + "</td><td>" + (p.last_seen ? esc(date(p.last_seen)) : esc(t("act.never"))) + "</td><td>" + p.active_days + "</td><td>" + p.minutes + "</td><td>" + esc(p.top_views || "") + "</td><td>" + esc((p.kinds || []).map(k => t("kind." + k)).join(", ")) + "</td><td>" + esc(p.membership || "") + "</td></tr>").join("");
    const sel = (id, opts, cur) => '<select id="' + id + '">' + opts.map(([v, l]) => '<option value="' + v + '"' + (Number(v) === cur ? " selected" : "") + ">" + esc(l) + "</option>").join("") + "</select>";
    content.innerHTML = panel(t("act.title"), t("act.text"),
      '<div class="kpi-row">' + kpi + "</div>" +
      '<div class="app-form"><label>' + esc(t("act.period")) + sel("act-days", [[7, "7"], [30, "30"], [90, "90"]], days) + "</label><label>" + esc(t("act.filter")) + sel("act-inactive", [[0, t("act.all")], [7, t("act.inactive", { n: 7 })], [14, t("act.inactive", { n: 14 })], [30, t("act.inactive", { n: 30 })]], inactive) + "</label></div>" +
      "<h3>" + esc(t("act.fill")) + '</h3><p class="muted">' + esc(t("act.fillText")) + '</p><div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("act.fillField")) + "</th><th>" + esc(t("act.fillDone")) + "</th><th>%</th><th>" + esc(t("act.fillMissing")) + "</th></tr></thead><tbody>" + (d.fill || []).map(x => "<tr><td>" + esc(t("act.fill." + x.key)) + "</td><td>" + x.filled + "</td><td>" + x.pct + "%</td><td>" + x.missing + "</td></tr>").join("") + "</tbody></table></div>" +
      introHtml + needsHtml + "<h3>" + esc(t("act.sections")) + '</h3><div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("act.view")) + "</th><th>" + esc(t("act.people")) + "</th><th>" + esc(t("act.opens")) + "</th><th>" + esc(t("act.minutes")) + "</th></tr></thead><tbody>" + (vrows || '<tr><td colspan="4">' + esc(t("act.empty")) + "</td></tr>") + "</tbody></table></div>" +
      "<h3>" + esc(t("bookRate.admin")) + '</h3><div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("bookRate.book")) + "</th><th>" + esc(t("bookRate.score")) + "</th><th>" + esc(t("bookRate.votes")) + "</th><th>" + esc(t("bookRate.voiceCol")) + "</th></tr></thead><tbody>" + (books.filter(b => b.count || b.voice_count).map(b => "<tr><td>" + esc(b.title) + "</td><td>" + (b.avg == null ? "—" : b.avg) + "</td><td>" + b.count + "</td><td>" + (b.voice_avg == null ? "—" : b.voice_avg + " (" + b.voice_count + ")") + "</td></tr>").join("") || '<tr><td colspan="4">' + esc(t("act.empty")) + "</td></tr>") + "</tbody></table></div>" +
      "<h3>" + esc(t("act.persons")) + '</h3><div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("signups.name")) + "</th><th>" + esc(t("act.city")) + "</th><th>" + esc(t("signups.phone")) + "</th><th>" + esc(t("act.last")) + "</th><th>" + esc(t("act.days")) + "</th><th>" + esc(t("act.minutes")) + "</th><th>" + esc(t("act.top")) + "</th><th>" + esc(t("profile.kinds")) + "</th><th>" + esc(t("act.member")) + "</th></tr></thead><tbody>" + (prows || '<tr><td colspan="9">' + esc(t("act.empty")) + "</td></tr>") + "</tbody></table></div>");
    content.querySelectorAll("[data-intro]").forEach(b => b.addEventListener("click", async () => {
      const r = newcomers[Number(b.dataset.intro)]; const first = String(r.name || "").split(" ")[0] || "";
      const need = (r.topics || []).length ? t("intro.needs", { list: r.topics.map(k => t("needs.topic." + k).toLowerCase()).join(", ") }) : "";
      const who = (r.matches || []).length ? t("intro.who", { list: r.matches.map(m => m.name).join(", ") }) : "";
      const text = prompt(t("intro.edit"), t("intro.template", { name: first, city: r.city || "", need, who }));
      if (!text || !text.trim()) return;
      try { await api("/v1/admin/newcomers/" + encodeURIComponent(r.id) + "/intro", { method: "POST", body: JSON.stringify({ body: text.trim() }) }); status(t("intro.sent")); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("#act-days, #act-inactive").forEach(el => el.addEventListener("change", () => adminActivity()));
  }

  // ---------- Subscriptions: who pays, who does not, who has free access; «Лица Friends» ----------
  let subSegment = "", subQuery = "";
  async function adminSubscriptions() {
    let d, faces = { granted: [], waiting: [] };
    try { d = await api("/v1/admin/subscriptions?" + (subSegment ? "segment=" + subSegment + "&" : "") + (subQuery ? "q=" + encodeURIComponent(subQuery) : "")); }
    catch (e) { if (e.status === 403) { content.innerHTML = panel(t("subs.title"), t("signups.noAccess"), ""); return; } throw e; }
    try { faces = await api("/v1/admin/friend-faces"); } catch { /* optional */ }
    const SEGS = ["friend", "paid_active", "trial_active", "no_payment", "paid_expired", "trial_expired", "expired", "none"];
    const chips = '<div class="chip-tabs">' + '<button type="button" class="chip-tab' + (subSegment ? "" : " active") + '" data-seg="">' + esc(t("subs.all")) + "</button>" + SEGS.map(k => '<button type="button" class="chip-tab' + (subSegment === k ? " active" : "") + '" data-seg="' + k + '">' + esc(t("subs.seg." + k)) + " · " + (d.counts[k] || 0) + "</button>").join("") + "</div>";
    const rows = d.items.map(r => "<tr><td>" + esc(r.name || "—") + "<br><small class=\"muted\">" + esc(r.phone || "") + "</small></td><td>" + esc(t("subs.seg." + r.segment)) + "</td><td>" + (r.ends_at ? esc(day(r.ends_at)) + (r.days_left != null ? "<br><small class=\"muted\">" + esc(t("subs.daysLeft", { n: r.days_left })) + "</small>" : "") : (r.segment === "friend" ? esc(t("subs.forever")) : "—")) + '</td><td class="num">' + r.paid_count + "</td><td>" + (r.last_paid_at ? esc(day(r.last_paid_at)) : "—") + "</td><td>" + esc(r.partner || "") + "</td></tr>").join("");
    const faceList = faces.granted.map(f => "<li>" + esc(f.name || f.phone || "") + ' <small class="muted">' + esc(f.phone || "") + '</small> <button type="button" class="text-button" data-face-del="' + esc(f.phone || "") + '">' + esc(t("subs.faceRemove")) + "</button></li>").join("") +
      faces.waiting.map(f => "<li>" + esc(f.name || f.phone) + ' <small class="muted">' + esc(f.phone) + " · " + esc(t("subs.faceWaiting")) + '</small> <button type="button" class="text-button" data-face-del="' + esc(f.phone) + '">' + esc(t("subs.faceRemove")) + "</button></li>").join("");
    let ft = null; try { ft = (await api("/v1/admin/flags")).free_tier_limits; } catch { /* not an admin */ }
    const ftBox = ft === null ? "" : '<div class="empty-panel"><b>' + esc(t("subs.freeTier")) + "</b><p class=\"muted\">" + esc(t("subs.freeTierText")) + '</p><button type="button" class="' + (ft ? "primary-button" : "outline-button") + '" id="ft-toggle">' + esc(t(ft ? "subs.freeTierOn" : "subs.freeTierOff")) + "</button></div>";
    content.innerHTML = ftBox + panel(t("subs.title"), t("subs.text"), chips +
      '<div class="learn-tools"><input type="search" id="subs-q" placeholder="' + esc(t("subs.search")) + '" value="' + esc(subQuery) + '"></div>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("signups.name")) + "</th><th>" + esc(t("subs.status")) + "</th><th>" + esc(t("subs.until")) + '</th><th class="num">' + esc(t("subs.paid")) + "</th><th>" + esc(t("subs.lastPaid")) + "</th><th>" + esc(t("signups.source")) + "</th></tr></thead><tbody>" + (rows || '<tr><td colspan="6">' + esc(t("act.empty")) + "</td></tr>") + "</tbody></table></div>") +
      panel(t("subs.facesTitle"), t("subs.facesText"), '<ul class="plain-list">' + (faceList || "<li class=\"muted\">" + esc(t("act.empty")) + "</li>") + "</ul>" +
        '<form id="face-form" class="app-form">' + field(t("signups.phone"), "phone", "", "tel", 'required inputmode="tel" placeholder="+7 701 123 45 67"') + field(t("signups.name"), "name", "", "text", 'maxlength="120"') + '<button class="primary-button">' + esc(t("subs.faceAdd")) + "</button></form>") +
      panel(t("chatImport.title"), t("chatImport.text"), '<form id="ci-form" class="app-form"><label class="field"><span>' + esc(t("chatImport.file")) + '</span><input type="file" name="file" accept=".zip,.txt,text/plain,application/zip" required></label>' +
        '<label class="consent-field"><input type="checkbox" name="residents" checked> <span>' + esc(t("chatImport.residents")) + '</span></label><label class="consent-field"><input type="checkbox" name="ads" checked> <span>' + esc(t("chatImport.ads")) + '</span></label><label class="consent-field"><input type="checkbox" name="thanks" checked> <span>' + esc(t("chatImport.thanks")) + "</span></label>" +
        field(t("chatImport.self"), "self", "DA", "text", 'maxlength="80"') + '<div class="receipt-actions"><button class="outline-button" value="check">' + esc(t("chatImport.check")) + '</button><button class="primary-button" value="run" id="ci-run" disabled>' + esc(t("chatImport.run")) + '</button></div></form><div id="ci-out" class="demo-note" hidden></div>') +
      panel(t("subs.codeTitle"), t("subs.codeText"), '<form id="code-form" class="app-form">' + field(t("signups.phone"), "phone", "", "tel", 'required inputmode="tel" placeholder="+375 29 123 45 67"') + '<button class="primary-button">' + esc(t("subs.codeGo")) + '</button></form><div id="code-out" class="demo-note" hidden></div><div class="receipt-actions"><button type="button" class="outline-button" id="sms-check">' + esc(t("subs.smsCheck")) + '</button></div><div id="sms-out" class="demo-note" hidden></div>') +
      panel(t("subs.waTitle"), t("subs.waText"), '<p class="muted" id="wa-state">' + esc(t("subs.waChecking")) + '</p><form id="wa-test" class="app-form"><label class="field"><span>' + esc(t("subs.waTestPhone")) + '</span><input name="phone" type="tel" inputmode="tel" required placeholder="+7 700 000 00 00"></label><button class="outline-button">' + esc(t("subs.waTest")) + '</button></form><div id="wa-test-out" class="demo-note" hidden></div><form id="wa-form" class="app-form"><label class="field"><span>' + esc(t("subs.waKey")) + '</span><input name="key" type="password" autocomplete="off" required maxlength="300" placeholder="bk_us1_..."></label><button class="primary-button">' + esc(t("subs.waSave")) + "</button></form>");
    document.querySelector("#ft-toggle")?.addEventListener("click", async () => { try { await api("/v1/admin/flags/free-tier", { method: "PUT", body: JSON.stringify({ on: !ft }) }); status(t("card.saved")); await adminSubscriptions(); } catch (x) { status(x.message, true); } });
    content.querySelectorAll("[data-seg]").forEach(b => b.addEventListener("click", () => { subSegment = b.dataset.seg; adminSubscriptions(); }));
    const q = content.querySelector("#subs-q"); q.addEventListener("keydown", e => { if (e.key === "Enter") { subQuery = q.value.trim(); adminSubscriptions(); } });
    api("/v1/admin/bird-key").then(r => { content.querySelector("#wa-state").textContent = r.set ? t("subs.waOn", { last4: r.last4 }) : t("subs.waOff"); }).catch(() => { const el = content.querySelector("#wa-state"); if (el) el.textContent = t("subs.waOff"); });
    content.querySelector("#wa-test").addEventListener("submit", async e => {
      e.preventDefault(); const out = content.querySelector("#wa-test-out");
      try {
        const r = await api("/v1/admin/wa-test", { method: "POST", body: JSON.stringify({ phone: String(new FormData(e.currentTarget).get("phone")).replace(/[\s()-]/g, "") }) });
        out.hidden = false; out.style.whiteSpace = "pre-wrap";
        out.textContent = !r.configured ? t("subs.waOff") : r.error ? "Bird: " + r.error : "Bird HTTP " + r.status + "\n" + JSON.stringify(r.body, null, 1).slice(0, 700);
      } catch (x) { status(x.message, true); }
    });
    content.querySelector("#wa-form").addEventListener("submit", async e => {
      e.preventDefault(); const f = e.currentTarget;
      try { await api("/v1/admin/bird-key", { method: "PUT", body: JSON.stringify({ key: String(new FormData(f).get("key")).trim() }) }); f.reset(); status(t("subs.waSaved")); adminSubscriptions(); }
      catch (x) { status(x.message, true); }
    });
    content.querySelector("#sms-check").addEventListener("click", async () => {
      const out = content.querySelector("#sms-out");
      try {
        const r = await api("/v1/admin/sms-status");
        const bal = r.balance ? t("subs.smsBalance", { amount: r.balance.amount || "?", currency: r.balance.currency || "" }) : (r.balance_error ? t("subs.smsBalanceErr", { err: r.balance_error }) : t("subs.smsNoBalance", { provider: r.provider }));
        const fails = (r.failures || []).length ? (r.failures || []).map(f => new Date(f.created_at).toLocaleString() + " " + f.phone_masked + " " + f.reason).join("\n") : t("subs.smsNoFails");
        let wl = "";
        try { const w = await api("/v1/admin/wa-inbound"); wl = "\n\n" + t("subs.waLinkInfo", { url: w.url, number: w.number, on: t(w.on ? "subs.yes" : "subs.no"), last: w.last ? new Date(w.last.at).toLocaleString() : "—" }); } catch { /* older server */ }
        out.hidden = false; out.style.whiteSpace = "pre-line"; out.textContent = bal + "\n" + t("subs.smsLast") + "\n" + fails + wl;
      } catch (x) { status(x.message, true); }
    });
    content.querySelector("#ci-form").addEventListener("submit", async e => {
      e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); const out = content.querySelector("#ci-out");
      const run = e.submitter && e.submitter.value === "run";
      try {
        const text = await readChatExport(f.get("file"));
        if (!text) { status(t("chatImport.bad"), true); return; }
        const parts = ["residents", "ads", "thanks"].filter(k => f.get(k));
        const self = String(f.get("self") || "").trim();
        const r = await api("/v1/admin/chat-import", { method: "POST", body: JSON.stringify({ text, parts, self_names: self ? [self] : [], dry_run: !run }) });
        out.hidden = false; out.textContent = t(run ? "chatImport.done" : "chatImport.found", r);
        content.querySelector("#ci-run").disabled = run;
      } catch (x) { status(x.message, true); }
    });
    content.querySelector("#code-form").addEventListener("submit", async e => {
      e.preventDefault(); const f = new FormData(e.currentTarget); const out = content.querySelector("#code-out");
      try {
        const r = await api("/v1/admin/login-code", { method: "POST", body: JSON.stringify({ phone: String(f.get("phone")).replace(/[\s()-]/g, "") }) });
        out.hidden = false; out.textContent = t("subs.codeResult", { phone: r.phone, code: r.code, min: Math.round(r.expires_in / 60) });
      } catch (x) { status(x.message, true); }
    });
    content.querySelector("#face-form").addEventListener("submit", async e => {
      e.preventDefault(); const f = new FormData(e.currentTarget);
      try { const r = await api("/v1/admin/friend-faces", { method: "POST", body: JSON.stringify({ phone: String(f.get("phone")).replace(/[\s()-]/g, ""), name: String(f.get("name") || "").trim() || undefined }) }); status(t(r.granted ? "subs.faceGranted" : "subs.faceQueued")); await adminSubscriptions(); } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-face-del]").forEach(b => b.addEventListener("click", async () => { if (!confirm(t("subs.faceConfirm"))) return; try { await api("/v1/admin/friend-faces/" + encodeURIComponent(b.dataset.faceDel), { method: "DELETE" }); await adminSubscriptions(); } catch (x) { status(x.message, true); } }));
  }

  // Reads _chat.txt from a WhatsApp export: a plain .txt or a .zip (stored or deflated entry).
  async function readChatExport(file) {
    if (!file || !file.size) return "";
    const buf = new Uint8Array(await file.arrayBuffer());
    if (!(buf[0] === 0x50 && buf[1] === 0x4b)) return new TextDecoder().decode(buf);
    const dv = new DataView(buf.buffer);
    let eocd = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return "";
    let p = dv.getUint32(eocd + 16, true); const n = dv.getUint16(eocd + 10, true);
    for (let k = 0; k < n; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + xl + cl;
      if (!/\.txt$/i.test(name)) continue;
      const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
      const data = buf.subarray(start, start + csize);
      if (method === 0) return new TextDecoder().decode(data);
      if (method === 8 && window.DecompressionStream) return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
      return "";
    }
    return "";
  }

  async function adminSignups() {
    let d;
    const qv = (content.querySelector("#signups-q") || {}).value || "";
    try { d = await api("/v1/admin/signups?limit=1000" + (qv ? "&q=" + encodeURIComponent(qv) : "")); } catch (e) { if (e.status === 403) { content.innerHTML = panel(t("signups.title"), t("signups.noAccess"), ""); return; } throw e; }
    const dt = v => v ? date(v) : "";
    const access = r => r.membership_status === "active" ? (r.plan_code === "trial" ? t("signups.trial", { until: day(r.trial_until) }) : t("signups.member")) : t("signups.none");
    const rows = d.items.map(r => "<tr><td>" + esc(r.phone) + "</td><td>" + esc(r.display_name || "") + "</td><td>" + esc(r.city || "") + "</td><td>" + esc(r.partner_name || r.utm_source || "") + "</td><td>" + esc(access(r)) + "</td><td>" + esc(dt(r.created_at)) + "</td><td>" + esc(dt(r.last_login_at)) + "</td></tr>").join("");
    content.innerHTML = panel(t("signups.title"), t("signups.text", { n: d.total }),
      '<form id="signups-form" class="inline-form"><input id="signups-q" type="search" value="' + esc(qv) + '" placeholder="' + esc(t("signups.search")) + '"><button class="outline-button">' + esc(t("signups.find")) + '</button><button type="button" class="primary-button" id="signups-csv">' + esc(t("signups.csv")) + "</button></form>" +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("signups.phone")) + "</th><th>" + esc(t("signups.name")) + "</th><th>" + esc(t("profile.city")) + "</th><th>" + esc(t("signups.source")) + "</th><th>" + esc(t("signups.access")) + "</th><th>" + esc(t("signups.joined")) + "</th><th>" + esc(t("signups.last")) + "</th><th></th></tr></thead><tbody>" + (rows || '<tr><td colspan="8">' + esc(t("signups.empty")) + "</td></tr>") + "</tbody></table></div>");
    content.querySelector("#signups-form").addEventListener("submit", e => { e.preventDefault(); adminSignups(); });
    content.querySelectorAll("[data-ban-phone]").forEach(b => b.addEventListener("click", async () => {
      const why = prompt(t("bans.reasonPrompt", { phone: b.dataset.banPhone }));
      if (why === null) return;
      try { await api("/v1/admin/bans", { method: "POST", body: JSON.stringify({ phone: b.dataset.banPhone, reason: why.trim() || null }) }); status(t("bans.added")); } catch (x) { status(x.message, true); }
    }));
    content.querySelector("#signups-csv").addEventListener("click", () => {
      const q = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
      const lines = [["phone", "name", "city", "source", "access", "joined", "last_login"].map(q).join(",")].concat(d.items.map(r => [r.phone, r.display_name, r.city, r.partner_name || r.utm_source, access(r), r.created_at, r.last_login_at].map(q).join(",")));
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" }));
      a.download = "friends-signups.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
  }

  const parseTiers = v => { const a = String(v || "").split(",").map(x => x.trim()).filter(Boolean).map(Number); return a.length && a.every(n => Number.isFinite(n) && n >= 0 && n <= 100) ? a.slice(0, 5) : null; };
  async function adminPartners(openId) {
    let d;
    try { d = await api("/v1/admin/partners"); } catch (e) { if (e.status === 403) { content.innerHTML = panel(t("adminPartners.title"), t("adminPartners.noAccess"), ""); return; } throw e; }
    const canPay = (await loadRoles()).some(r => r === "admin" || r === "accountant");
    const link = p => SITE_URL + "/?ref=" + encodeURIComponent(p.code);
    const sum = k => d.items.reduce((a, p) => a + Number(p[k] || 0), 0);
    const kpi = (label, v) => '<div class="stat-card"><p>' + esc(label) + "</p><strong>" + esc(String(v)) + "</strong></div>";
    const totals = '<div class="stats-grid">' + kpi(t("adminPartners.signups"), sum("signups")) + kpi(t("adminPartners.paidUsers"), sum("paid_users")) + kpi(t("adminPartners.revenue"), money(sum("revenue_kzt"))) + kpi(t("adminPartners.bonusDue"), money(sum("bonus_due_kzt"))) + "</div>";
    const card = p => '<article class="invoice-card"><div class="invoice-top"><div><h3>' + esc(p.name) + "</h3><small>" + esc(p.contact || "") + '</small></div><span class="pill">' + esc(t("adminPartners.status." + p.status)) + "</span></div>" +
      '<div class="copy-row"><input readonly value="' + esc(link(p)) + '" aria-label="' + esc(t("adminPartners.link")) + '"><button type="button" class="outline-button" data-copy-link="' + esc(link(p)) + '">' + esc(t("adminPartners.copy")) + "</button></div>" +
      '<p class="muted">' + esc(Number(p.first_bonus_pct) === 0 && (!Array.isArray(p.renewal_tiers) || !p.renewal_tiers.length) && Number(p.renewal_bonus_pct || 0) === 0 ? t("adminPartners.termsOwn", { days: p.trial_days }) : Array.isArray(p.renewal_tiers) && p.renewal_tiers.length ? t("adminPartners.termsTiers", { days: p.trial_days, first: Number(p.first_bonus_pct), tiers: p.renewal_tiers.map(Number).join("% → ") + "%" }) : t("adminPartners.terms", { days: p.trial_days, first: Number(p.first_bonus_pct), renewal: Number(p.renewal_bonus_pct), months: p.renewal_months })) + (Number(p.fixed_bonus_kzt) ? " · " + esc(t("adminPartners.fixed", { sum: money(p.fixed_bonus_kzt) })) : "") + "</p>" +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th class="num">' + esc(t("adminPartners.visits30")) + '</th><th class="num">' + esc(t("adminPartners.signups")) + '</th><th class="num">' + esc(t("adminPartners.trials")) + '</th><th class="num">' + esc(t("adminPartners.paidUsers")) + '</th><th class="num">' + esc(t("adminPartners.revenue")) + '</th><th class="num">' + esc(t("adminPartners.bonusDue")) + '</th><th class="num">' + esc(t("adminPartners.bonusPaid")) + "</th></tr></thead><tbody><tr>" +
      '<td class="num">' + p.visits_30d + '</td><td class="num">' + p.signups + '</td><td class="num">' + p.trials_active + '</td><td class="num">' + p.paid_users + '</td><td class="num">' + esc(money(p.revenue_kzt)) + '</td><td class="num"><strong>' + esc(money(p.bonus_due_kzt)) + '</strong></td><td class="num">' + esc(money(p.bonus_paid_kzt)) + "</td></tr></tbody></table></div>" +
      '<div class="receipt-actions">' + (canPay && Number(p.bonus_due_kzt) > 0 ? '<button type="button" class="primary-button" data-payout="' + esc(p.id) + '" data-sum="' + esc(money(p.bonus_due_kzt)) + '">' + esc(t("adminPartners.payout", { sum: money(p.bonus_due_kzt) })) + "</button>" : "") +
      '<button type="button" class="outline-button" data-partner-open="' + esc(p.id) + '">' + esc(t("adminPartners.details")) + "</button>" +
      '<button type="button" class="outline-button" data-partner-edit="' + esc(p.id) + '">' + esc(t("adminPartners.edit")) + "</button>" +
      '<button type="button" class="text-button" data-partner-toggle="' + esc(p.id) + '" data-next="' + (p.status === "active" ? "paused" : "active") + '">' + esc(t(p.status === "active" ? "adminPartners.pause" : "adminPartners.resume")) + "</button></div>" +
      '<div data-partner-edit-box="' + esc(p.id) + '"></div><div data-partner-details="' + esc(p.id) + '"></div></article>';
    const form = '<form id="partner-form" class="app-form">' + field(t("adminPartners.name"), "name", "", "text", 'required minlength="2" maxlength="120"') +
      field(t("adminPartners.code"), "code", "", "text", 'required pattern="[A-Za-z0-9][A-Za-z0-9_\\-]{1,39}" placeholder="assel" autocapitalize="none" autocorrect="off" spellcheck="false"') +
      '<div class="receipt-actions"><button type="button" class="outline-button" id="code-gen">' + esc(t("adminPartners.gen")) + "</button></div>" +
      field(t("adminPartners.contact"), "contact", "", "text", 'maxlength="200"') +
      '<div class="form-grid">' + field(t("adminPartners.trialDays"), "trial_days", "30", "number", 'min="0" max="90"') + field(t("adminPartners.firstPct"), "first_bonus_pct", "40", "number", 'min="0" max="100" step="0.5"') + "</div>" +
      field(t("adminPartners.tiers"), "tiers", "20,10", "text", 'placeholder="20,10" maxlength="40"') + '<p class="muted">' + esc(t("adminPartners.tiersHint")) + "</p>" +
      field(t("adminPartners.ownerPhone"), "owner_phone", "", "tel", 'placeholder="+7 701 123 45 67" inputmode="tel"') + '<p class="muted">' + esc(t("adminPartners.ownerHint")) + "</p>" +
      '<button class="primary-button">' + esc(t("adminPartners.add")) + "</button></form>";
    const shortLink = p => SITE_URL + "/" + encodeURIComponent(p.code);
    const allLinks = '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("adminPartners.sourceCol")) + "</th><th>" + esc(t("adminPartners.linkCol")) + '</th><th class="num">' + esc(t("adminPartners.visits30")) + '</th><th class="num">' + esc(t("adminPartners.signups")) + '</th><th class="num">' + esc(t("adminPartners.paidUsers")) + "</th></tr></thead><tbody>" +
      d.items.map(p => "<tr><td>" + esc(p.name) + '</td><td><a href="' + esc(shortLink(p)) + '" target="_blank" rel="noopener">' + esc(shortLink(p).replace(/^https?:\/\//, "")) + '</a> <button type="button" class="text-button" data-copy-link="' + esc(shortLink(p)) + '">' + esc(t("adminPartners.copy")) + '</button></td><td class="num">' + p.visits_30d + '</td><td class="num">' + p.signups + '</td><td class="num">' + p.paid_users + "</td></tr>").join("") +
      '</tbody></table></div><div class="receipt-actions"><button type="button" class="outline-button" id="links-csv">' + esc(t("adminPartners.csv")) + "</button></div>";
    content.innerHTML = panel(t("adminPartners.title"), t("adminPartners.text"), totals) +
      panel(t("adminPartners.allLinks"), t("adminPartners.allLinksText"), allLinks) +
      panel(t("adminPartners.listTitle"), t("adminPartners.listText"), d.items.length ? d.items.map(card).join("") : '<p class="muted">' + esc(t("adminPartners.empty")) + "</p>") +
      panel(t("adminPartners.addTitle"), t("adminPartners.addText"), form);
    // Codes from links (fr-…) that people used before a partner was created for them.
    try {
      const oc = (await api("/v1/admin/partners/orphan-codes")).items || [];
      if (oc.length) {
        const allPanel = content.querySelector("#links-csv")?.closest(".empty-panel") || null;
        const html = panel(t("adminPartners.orphanTitle"), t("adminPartners.orphanText"), '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("adminPartners.orphanCode")) + '</th><th class="num">' + esc(t("adminPartners.visits30")) + '</th><th class="num">' + esc(t("adminPartners.signups")) + '</th><th class="num">' + esc(t("adminPartners.paidUsers")) + '</th><th></th></tr></thead><tbody>' +
          oc.map(x => "<tr><td>" + esc(x.code) + (x.student_name ? '<br><small class="muted">' + esc(t("adminPartners.student", { name: x.student_name })) + "</small>" : "") + '</td><td class="num">' + x.visits + '</td><td class="num">' + x.signups + '</td><td class="num">' + x.paid + '</td><td><button type="button" class="outline-button" data-orphan-code="' + esc(x.code) + '">' + esc(t("adminPartners.fromCode")) + "</button></td></tr>").join("") + "</tbody></table></div>");
        if (allPanel) allPanel.insertAdjacentHTML("afterend", html); else content.insertAdjacentHTML("afterbegin", html);
        content.querySelectorAll("[data-orphan-code]").forEach(b => b.addEventListener("click", () => {
          const f = document.querySelector("#partner-form");
          if (!f) return;
          f.querySelector('[name="code"]').value = b.dataset.orphanCode;
          f.querySelector('[name="name"]').value = b.dataset.orphanCode;
          f.querySelector('[name="first_bonus_pct"]').value = "0";
          f.querySelector('[name="tiers"]').value = "";
          f.scrollIntoView({ behavior: "smooth", block: "start" });
          f.querySelector('[name="name"]').select();
        }));
      }
    } catch { /* optional panel */ }
    if ((await loadRoles()).includes("admin")) {
      content.insertAdjacentHTML("beforeend", panel(t("reportTok.title"), t("reportTok.text"), '<div id="rt-box"></div>'));
      const rtBox = document.querySelector("#rt-box");
      const rtLoad = async (fresh) => {
        const r = await api("/v1/admin/report-tokens");
        rtBox.innerHTML = (fresh ? '<div class="push-box"><strong>' + esc(t("reportTok.once")) + '</strong><div class="copy-row"><input readonly value="' + esc(fresh) + '" aria-label="token"><button type="button" class="outline-button" id="rt-copy">' + esc(t("adminPartners.copy")) + "</button></div></div>" : "") +
          (r.items.length ? r.items.map(x => '<article class="invoice-card"><div class="invoice-top"><div><h3>' + esc(x.label) + "</h3><small>" + esc(x.revoked_at ? t("reportTok.revoked") : (x.last_used_at ? t("reportTok.lastUsed", { d: new Date(x.last_used_at).toLocaleString() }) : t("reportTok.notUsed"))) + "</small></div></div>" + (x.revoked_at ? "" : '<div class="receipt-actions"><button type="button" class="outline-button" data-rt-revoke="' + esc(x.id) + '">' + esc(t("reportTok.revoke")) + "</button></div>") + "</article>").join("") : "") +
          '<div class="receipt-actions"><button type="button" class="primary-button" id="rt-new">' + esc(t("reportTok.create")) + "</button></div>";
        rtBox.querySelector("#rt-copy")?.addEventListener("click", async () => { try { await navigator.clipboard.writeText(fresh); status(t("reportTok.copied")); } catch { status(t("reportTok.copyFail"), true); } });
        rtBox.querySelector("#rt-new")?.addEventListener("click", async () => { try { const m = await api("/v1/admin/report-tokens", { method: "POST", body: JSON.stringify({ label: t("reportTok.label") }) }); await rtLoad(m.token); } catch (x) { status(x.message, true); } });
        rtBox.querySelectorAll("[data-rt-revoke]").forEach(b => b.addEventListener("click", async () => { if (!confirm(t("reportTok.revokeAsk"))) return; try { await api("/v1/admin/report-tokens/" + b.dataset.rtRevoke, { method: "DELETE" }); await rtLoad(); } catch (x) { status(x.message, true); } }));
      };
      try { await rtLoad(); } catch { /* optional panel */ }
    }
    // The code field accepts a pasted link too: only the last part is kept (friendscommunity.kz/assel -> assel).
    const codeInput = document.querySelector('#partner-form [name="code"]');
    if (codeInput) codeInput.addEventListener("input", () => {
      const v = codeInput.value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[?#].*$/, "").replace(/\/+$/, "");
      const cleaned = (v.includes("/") ? v.split("/").pop() : v).replace(/[^a-z0-9_-]/g, "");
      if (cleaned !== codeInput.value) codeInput.value = cleaned;
    });
    document.querySelector("#code-gen")?.addEventListener("click", () => {
      const L = "abcdefghjkmnpqrstuvwxyz", D = "23456789"; const pick = a => a[Math.floor(Math.random() * a.length)];
      const used = new Set(d.items.map(x => x.code)); let c;
      do { c = pick(L) + pick(D) + pick(L) + pick(D); } while (used.has(c));
      codeInput.value = c;
    });
    content.querySelector("#links-csv")?.addEventListener("click", () => {
      const rows = [[t("adminPartners.sourceCol"), t("adminPartners.linkCol"), t("adminPartners.visits30"), t("adminPartners.signups"), t("adminPartners.paidUsers")]].concat(d.items.map(p => [p.name, shortLink(p), p.visits_30d, p.signups, p.paid_users]));
      const csv = "\ufeff" + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(";")).join("\r\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = "friends-links.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    document.querySelector("#partner-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const num = k => Number(f.get(k) || 0);
      try {
        await api("/v1/admin/partners", { method: "POST", body: JSON.stringify({ name: String(f.get("name")).trim(), code: String(f.get("code")).trim().toLowerCase(), contact: String(f.get("contact") || "").trim() || null,
          trial_days: num("trial_days"), first_bonus_pct: num("first_bonus_pct"), renewal_bonus_pct: (parseTiers(f.get("tiers")) || [20])[0], renewal_months: 12, fixed_bonus_kzt: 0,
          renewal_tiers: parseTiers(f.get("tiers")), ...(String(f.get("owner_phone") || "").trim() ? { owner_phone: String(f.get("owner_phone")).replace(/[ ()-]/g, "") } : {}) }) });
        status(t("adminPartners.added")); await adminPartners();
      } catch (x) { status(x.code === "code_taken" ? t("adminPartners.codeTaken") : x.code === "owner_not_signed_in" ? t("adminPartners.ownerNotSignedIn") : x.message, true); }
    });
    content.querySelectorAll("[data-copy-link]").forEach(b => b.addEventListener("click", async () => { try { await navigator.clipboard.writeText(b.dataset.copyLink); status(t("tests.copied")); } catch { b.previousElementSibling.select(); } }));
    content.querySelectorAll("[data-payout]").forEach(b => b.addEventListener("click", async () => {
      if (!confirm(t("adminPartners.payoutConfirm", { sum: b.dataset.sum }))) return;
      try { const r = await api("/v1/admin/partners/" + encodeURIComponent(b.dataset.payout) + "/payout", { method: "POST", body: "{}" }); status(t("adminPartners.paidOut", { sum: money(r.total_kzt) })); await adminPartners(); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("[data-partner-toggle]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/admin/partners/" + encodeURIComponent(b.dataset.partnerToggle), { method: "PATCH", body: JSON.stringify({ status: b.dataset.next }) }); await adminPartners(); } catch (x) { status(x.message, true); }
    }));
    const openDetails = async id => {
      const box = content.querySelector('[data-partner-details="' + CSS.escape(id) + '"]');
      if (!box) return;
      if (box.innerHTML) { box.innerHTML = ""; return; }
      try {
        const x = await api("/v1/admin/partners/" + encodeURIComponent(id) + "/commissions");
        box.innerHTML = "<h4>" + esc(t("adminPartners.people")) + "</h4>" + (x.people.length ? '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("adminPartners.member")) + "</th><th>" + esc(t("adminPartners.joined")) + "</th><th>" + esc(t("adminPartners.state")) + "</th><th>" + esc(t("adminPartners.source")) + "</th></tr></thead><tbody>" +
          x.people.map(m => "<tr><td>" + esc(m.member_name) + "</td><td>" + esc(day(m.created_at)) + "</td><td>" + esc(m.first_paid_at ? t("adminPartners.statePaid", { date: day(m.first_paid_at) }) : (m.trial_until && new Date(m.trial_until) > new Date() ? t("adminPartners.stateTrial", { date: day(m.trial_until) }) : t("adminPartners.stateLapsed"))) + "</td><td>" + esc([m.utm_source, m.utm_campaign].filter(Boolean).join(" / ") || "—") + "</td></tr>").join("") + "</tbody></table></div>" : '<p class="muted">' + esc(t("adminPartners.noPeople")) + "</p>") +
          "<h4>" + esc(t("adminPartners.bonuses")) + "</h4>" + (x.commissions.length ? '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("adminPartners.member")) + "</th><th>" + esc(t("adminPartners.kind")) + '</th><th class="num">' + esc(t("adminPartners.payment")) + '</th><th class="num">' + esc(t("adminPartners.bonus")) + "</th><th>" + esc(t("adminPartners.state")) + "</th></tr></thead><tbody>" +
          x.commissions.map(c => "<tr><td>" + esc(c.member_name) + "<br><small class=\"muted\">" + esc(day(c.created_at)) + "</small></td><td>" + esc(t("adminPartners.kind." + c.kind)) + '</td><td class="num">' + esc(money(c.payment_kzt)) + '</td><td class="num">' + esc(money(c.bonus_kzt)) + "</td><td>" + esc(t("adminPartners.cstatus." + c.status)) + (c.paid_at ? " " + esc(day(c.paid_at)) : "") + "</td></tr>").join("") + "</tbody></table></div>" : '<p class="muted">' + esc(t("adminPartners.noBonuses")) + "</p>");
      } catch (x) { status(x.message, true); }
    };
    content.querySelectorAll("[data-partner-open]").forEach(b => b.addEventListener("click", () => openDetails(b.dataset.partnerOpen)));
    content.querySelectorAll("[data-partner-edit]").forEach(b => b.addEventListener("click", () => {
      const id = b.dataset.partnerEdit, p = d.items.find(x => x.id === id), box = content.querySelector('[data-partner-edit-box="' + CSS.escape(id) + '"]');
      if (!p || !box) return;
      if (box.innerHTML) { box.innerHTML = ""; return; }
      box.innerHTML = '<form class="app-form" data-edit-form="' + esc(id) + '"><div class="form-grid">' +
        field(t("adminPartners.trialDays"), "trial_days", p.trial_days, "number", 'min="0" max="90"') + field(t("adminPartners.firstPct"), "first_bonus_pct", Number(p.first_bonus_pct), "number", 'min="0" max="100" step="0.5"') + "</div>" +
        field(t("adminPartners.tiers"), "tiers", (p.renewal_tiers || []).join(","), "text", 'placeholder="20,10"') +
        field(t("adminPartners.ownerPhone"), "owner_phone", p.owner_phone || "", "tel", 'placeholder="+7 701 123 45 67"') +
        '<button class="primary-button">' + esc(t("adminPartners.save")) + "</button></form>";
      box.querySelector("form").addEventListener("submit", async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget), num = k => Number(f.get(k) || 0), ph = String(f.get("owner_phone") || "").replace(/[ ()-]/g, "");
        try {
          await api("/v1/admin/partners/" + encodeURIComponent(id), { method: "PATCH", body: JSON.stringify({ trial_days: num("trial_days"), first_bonus_pct: num("first_bonus_pct"), ...(parseTiers(f.get("tiers")) ? { renewal_bonus_pct: parseTiers(f.get("tiers"))[0] } : {}), renewal_tiers: parseTiers(f.get("tiers")), owner_phone: ph || null }) });
          status(t("adminPartners.saved")); await adminPartners();
        } catch (x) { status(x.code === "owner_not_signed_in" ? t("adminPartners.ownerNotSignedIn") : x.message, true); }
      });
    }));
    if (openId) openDetails(openId);
  }

  async function adminStaff() {
    let d;
    try { d = await api("/v1/admin/staff"); } catch (e) { if (e.status === 403) { content.innerHTML = panel(t("adminStaff.title"), t("adminStaff.onlyAdmin"), ""); return; } throw e; }
    content.innerHTML = panel(t("adminStaff.title"), t("adminStaff.text"),
      (d.items.map(u => '<div class="list-row"><div><strong>' + esc(u.name || u.email || "") + "</strong><p>" + esc(u.email || "") + '</p><div class="chip-tabs">' +
        u.roles.map(r => '<span class="pill">' + esc(I18N.label("staffRole", r)) + (d.grantable.includes(r) ? ' <button type="button" class="link-button" data-revoke="' + esc(u.user_id) + '" data-role="' + esc(r) + '" aria-label="' + esc(t("adminStaff.revoke", { role: I18N.label("staffRole", r) })) + '">×</button>' : "") + "</span>").join(" ") + "</div></div></div>").join("") || '<p class="muted">' + esc(t("adminStaff.empty")) + "</p>")) +
      panel(t("adminStaff.addTitle"), t("adminStaff.addText"), '<form id="staff-form" class="app-form">' + field(t("adminStaff.email"), "email", "", "email", 'required autocomplete="off"') +
        '<label class="field"><span>' + esc(t("adminStaff.role")) + '</span><select name="role">' + d.grantable.map(r => option(r, I18N.label("staffRole", r), r === "sales")).join("") + "</select></label>" +
        '<button class="primary-button">' + esc(t("adminStaff.add")) + "</button></form>");
    document.querySelector("#staff-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      try { await api("/v1/admin/staff", { method: "POST", body: JSON.stringify({ email: String(f.get("email")).trim(), role: String(f.get("role")) }) }); await adminStaff(); status(t("adminStaff.added")); } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-revoke]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/admin/staff/" + encodeURIComponent(b.dataset.revoke) + "/" + encodeURIComponent(b.dataset.role), { method: "DELETE" }); await adminStaff(); status(t("adminStaff.revoked")); } catch (x) { status(x.message, true); }
    }));
  }

  // ---------- My business (resident's own CRM) ----------
  const BIZ_ROLES = ["manager", "accountant", "sales", "marketing", "staff"];
  const SALE_CHANNELS = ["cash", "kaspi", "card", "transfer", "other"];
  const EXPENSE_CATS = ["goods", "payroll", "rent", "marketing", "taxes", "utilities", "other"];
  const BIZ_CAN = {
    money: r => r !== "staff", expenses: r => ["owner", "manager", "accountant"].includes(r), assign: r => r === "owner" || r === "manager",
    team: r => r === "owner" || r === "manager", feedback: r => r === "owner" || r === "manager", salesForOthers: r => ["owner", "manager", "accountant", "sales"].includes(r)
  };
  let bizList = null, bizWs = null, bizTab = "report", bizReportDay = null;
  const dayLabel = d => d ? String(d).slice(0, 10).split("-").reverse().join(".") : "—";
  const almatyDay = (offset = 0) => new Date(Date.now() + 5 * 3600000 + offset * 86400000).toISOString().slice(0, 10);
  const bizBase = () => "/v1/biz/" + encodeURIComponent(bizWs.id);

  async function business() {
    bizList = (await api("/v1/biz")).items || [];
    if (!bizList.length) { bizWs = null; return bizStart(); }
    if (!bizWs || !bizList.some(w => w.id === bizWs.id)) bizWs = bizList[0];
    else bizWs = bizList.find(w => w.id === bizWs.id);
    const r = bizWs.role;
    const mgr = ["owner", "manager", "accountant"].includes(r);
    const tabs = [["report", BIZ_CAN.money(r)], ["clock", true], ["sales", true], ["expenses", BIZ_CAN.expenses(r)], ["money", mgr], ["calendar", mgr], ["pnl", mgr], ["balance", mgr], ["payroll", true], ["timesheet", mgr], ["tasks", true], ["finance", BIZ_CAN.expenses(r)], ["team", true], ["feedback", true]].filter(x => x[1]).map(x => x[0]);
    if (!tabs.includes(bizTab)) bizTab = tabs[0];
    const picker = bizList.length > 1 ? '<label class="field biz-picker"><span>' + esc(t("biz.workspace")) + '</span><select id="biz-ws">' + bizList.map(w => option(w.id, w.name, w.id === bizWs.id)).join("") + "</select></label>" : "";
    content.innerHTML = crmDevNote() + '<div class="biz-head"><div><p class="eyebrow">' + esc(I18N.label("bizRole", r)) + "</p><h2>" + esc(bizWs.name) + "</h2></div>" + picker + "</div>" +
      '<div class="chip-tabs biz-tabs" role="tablist" aria-label="' + esc(t("biz.sections")) + '">' + tabs.map(x => '<button type="button" role="tab" class="chip-tab' + (x === bizTab ? " active" : "") + '" aria-selected="' + (x === bizTab) + '" data-biz-tab="' + x + '">' + esc(t("biz.tab." + x)) + "</button>").join("") + '</div><div id="biz-body"><div class="loading-panel">' + esc(t("common.loading")) + "</div></div>";
    content.querySelectorAll("[data-biz-tab]").forEach(b => b.addEventListener("click", () => { bizTab = b.dataset.bizTab; business().catch(x => status(x.message, true)); }));
    const sel = document.querySelector("#biz-ws");
    if (sel) sel.addEventListener("change", () => { bizWs = bizList.find(w => w.id === sel.value); business().catch(x => status(x.message, true)); });
    await ({ report: bizReport, clock: bizClock, sales: bizSales, expenses: bizExpenses, money: bizMoney, calendar: bizCalendar, pnl: bizPnl, balance: bizBalance, payroll: bizPayroll, timesheet: bizTimesheet, tasks: bizTasks, finance: bizFinance, team: bizTeam, feedback: bizFeedback })[bizTab]();
  }
  const bizBody = html => { document.querySelector("#biz-body").innerHTML = html; return document.querySelector("#biz-body"); };

  const crmDevNote = () => '<p class="app-status dev-note" role="note"><span class="pill dev-pill">' + esc(t("crm.dev")) + "</span> " + esc(t("crm.devNote")) + "</p>";
  function bizStart() {
    content.innerHTML = crmDevNote() + panel(t("biz.startTitle"), t("biz.startText"),
        '<ul class="biz-features">' + ["report", "team", "tasks", "feedback"].map(k => "<li>" + esc(t("biz.feature." + k)) + "</li>").join("") + "</ul>" +
        '<form id="biz-create" class="app-form">' + field(t("biz.name"), "name", "", "text", 'required minlength="2" maxlength="160"') + '<button class="primary-button">' + esc(t("biz.create")) + "</button></form>") +
      panel(t("biz.joinTitle"), t("biz.joinText"), '<form id="biz-join" class="app-form">' + field(t("biz.code"), "code", "", "text", 'required minlength="6" maxlength="20" autocomplete="off" autocapitalize="characters"') + '<button class="outline-button">' + esc(t("biz.join")) + "</button></form>");
    document.querySelector("#biz-create").addEventListener("submit", async e => {
      e.preventDefault();
      const name = String(new FormData(e.currentTarget).get("name") || "").trim();
      try { const w = await api("/v1/biz", { method: "POST", body: JSON.stringify({ name }) }); bizWs = w; bizTab = "team"; await business(); status(t("biz.created")); } catch (x) { status(x.message, true); }
    });
    document.querySelector("#biz-join").addEventListener("submit", async e => {
      e.preventDefault();
      const code = String(new FormData(e.currentTarget).get("code") || "").trim();
      try { const j = await api("/v1/biz/join", { method: "POST", body: JSON.stringify({ code }) }); bizWs = { id: j.workspace_id }; bizTab = "tasks"; await business(); status(t("biz.joined")); } catch (x) { status(x.message, true); }
    });
  }

  function insightText(i) {
    const p = Object.assign({}, i.params);
    for (const k of ["revenue", "profit", "value", "expenses"]) if (k in p) p[k] = money(p[k]);
    return t("insight." + i.type, p);
  }
  async function bizReport() {
    const day = bizReportDay || almatyDay(-1);
    const r = await api(bizBase() + "/report?day=" + day);
    const wow = r.sameWeekdayRevenue > 0 ? Math.round((r.revenue - r.sameWeekdayRevenue) / r.sameWeekdayRevenue * 100) : null;
    const max = Math.max(1, ...r.series.map(x => x.revenue));
    const people = r.byResponsible.filter(x => x.member_id);
    const body = bizBody(
      '<form id="rep-day" class="inline-form"><label class="field"><span>' + esc(t("biz.reportDay")) + '</span><input type="date" name="day" value="' + esc(day) + '" max="' + esc(almatyDay(0)) + '"></label></form>' +
      '<div class="kpi-grid">' + statTile(t("biz.revenue"), money(r.revenue), wow === null ? t("biz.noCompare") : t("biz.vsWeek", { change: (wow > 0 ? "+" : "") + wow + "%" })) +
        statTile(t("biz.orders"), r.orders || "—", r.orders ? t("biz.avgCheck", { value: money(Math.round(r.revenue / r.orders)) }) : "") +
        (BIZ_CAN.expenses(r.role) ? statTile(t("biz.expensesDay"), money(r.expensesDay), t("biz.monthProfit", { value: money(r.revenueMonth - r.expensesMonth) })) : statTile(t("biz.revenueMonth"), money(r.revenueMonth))) +
        statTile(t("biz.tasksOpen"), r.tasks.open, t("biz.tasksOverdue", { n: r.tasks.overdue })) + "</div>" +
      '<section class="empty-panel"><h2>' + esc(t("biz.analysis")) + '</h2><ul class="insights">' + (r.insights.length ? r.insights.map(i => '<li class="insight ' + esc(i.severity) + '">' + esc(insightText(i)) + "</li>").join("") : "<li>" + esc(t("biz.allGood")) + "</li>") + "</ul></section>" +
      (people.length ? panel(t("biz.byPeople"), t("biz.byPeopleText"), '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("biz.person")) + '</th><th class="num">' + esc(t("biz.revenue")) + '</th><th class="num">' + esc(t("biz.avg7")) + "</th></tr></thead><tbody>" +
        people.map(x => "<tr><td>" + esc(x.name) + '</td><td class="num">' + esc(money(x.revenue)) + '</td><td class="num">' + esc(money(x.avg7)) + "</td></tr>").join("") + "</tbody></table></div>") : "") +
      (Object.keys(r.byChannel).length ? panel(t("biz.byChannel"), "", Object.entries(r.byChannel).map(([c, v]) => '<div class="list-row"><div><strong>' + esc(I18N.label("saleChannel", c)) + "</strong></div><span>" + esc(money(v)) + "</span></div>").join("")) : "") +
      panel(t("biz.series"), t("biz.seriesText"), '<ol class="bars">' + r.series.map(x => '<li><span class="bar-label">' + esc(dayLabel(x.day).slice(0, 5)) + '</span><span class="bar-track"><span class="bar" style="width:' + Math.round(x.revenue / max * 100) + '%"></span></span><span class="bar-value">' + esc(money(x.revenue)) + "</span></li>").join("") + "</ol>"));
    body.querySelector("#rep-day input").addEventListener("change", e => { bizReportDay = e.target.value || null; bizReport().catch(x => status(x.message, true)); });
  }

  async function bizMembers() { return api(bizBase() + "/members"); }
  async function bizSales() {
    const r = bizWs.role;
    const [d, team] = await Promise.all([api(bizBase() + "/sales"), BIZ_CAN.salesForOthers(r) ? bizMembers() : Promise.resolve(null)]);
    const people = team ? team.items.filter(m => m.status === "active") : [];
    const body = bizBody(panel(t("biz.addSale"), t(BIZ_CAN.salesForOthers(r) ? "biz.addSaleText" : "biz.addSaleOwn"),
        '<form id="sale-form" class="app-form">' + field(t("biz.day"), "day", almatyDay(0), "date", 'required max="' + esc(almatyDay(0)) + '"') +
        field(t("biz.amount"), "amount_kzt", "", "number", 'required min="1" step="1" inputmode="numeric"') + field(t("biz.ordersField"), "orders", "", "number", 'min="0" step="1" inputmode="numeric"') +
        '<label class="field"><span>' + esc(t("biz.channel")) + '</span><select name="channel">' + SALE_CHANNELS.map(c => option(c, I18N.label("saleChannel", c), c === "kaspi")).join("") + "</select></label>" +
        (people.length ? '<label class="field"><span>' + esc(t("biz.responsible")) + '</span><select name="responsible_member_id">' + people.map(m => option(m.id, m.display_name + (m.position ? " · " + m.position : ""), m.id === team.me.member_id)).join("") + "</select></label>" : "") +
        field(t("biz.note"), "note", "", "text", 'maxlength="300"') + '<button class="primary-button">' + esc(t("biz.save")) + "</button></form>") +
      panel(t("biz.salesList"), t("biz.last14"), d.items.length ? '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("biz.day")) + "</th><th>" + esc(t("biz.responsible")) + "</th><th>" + esc(t("biz.channel")) + '</th><th class="num">' + esc(t("biz.amount")) + "</th><th></th></tr></thead><tbody>" +
        d.items.map(x => "<tr><td>" + esc(dayLabel(x.day)) + "</td><td>" + esc(x.responsible_name || "—") + "</td><td>" + esc(I18N.label("saleChannel", x.channel)) + '</td><td class="num">' + esc(money(x.amount_kzt)) + (x.orders ? '<br><small class="muted">' + esc(t("biz.ordersN", { n: x.orders })) + "</small>" : "") + '</td><td><button type="button" class="link-button" data-del-sale="' + esc(x.id) + '" aria-label="' + esc(t("biz.delete")) + '">×</button></td></tr>').join("") + "</tbody></table></div>" : '<p class="muted">' + esc(t("biz.noSales")) + "</p>"));
    body.querySelector("#sale-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const payload = { day: String(f.get("day")), amount_kzt: Math.round(Number(f.get("amount_kzt"))), orders: f.get("orders") ? Number(f.get("orders")) : null, channel: String(f.get("channel")), note: String(f.get("note") || "").trim() || null };
      if (f.get("responsible_member_id")) payload.responsible_member_id = String(f.get("responsible_member_id"));
      try { await api(bizBase() + "/sales", { method: "POST", body: JSON.stringify(payload) }); await bizSales(); status(t("biz.saved")); } catch (x) { status(x.message, true); }
    });
    body.querySelectorAll("[data-del-sale]").forEach(b => b.addEventListener("click", async () => {
      try { await api(bizBase() + "/sales/" + encodeURIComponent(b.dataset.delSale), { method: "DELETE" }); await bizSales(); status(t("biz.deleted")); } catch (x) { status(x.message, true); }
    }));
  }

  async function bizExpenses() {
    const d = await api(bizBase() + "/expenses");
    const body = bizBody(panel(t("biz.addExpense"), t("biz.addExpenseText"),
        '<form id="exp-form" class="app-form">' + field(t("biz.day"), "day", almatyDay(0), "date", 'required') + field(t("biz.amount"), "amount_kzt", "", "number", 'required min="1" step="1" inputmode="numeric"') +
        '<label class="field"><span>' + esc(t("biz.category")) + '</span><select name="category">' + EXPENSE_CATS.map(c => option(c, I18N.label("expenseCategory", c), c === "goods")).join("") + "</select></label>" +
        field(t("biz.note"), "note", "", "text", 'maxlength="300"') + '<button class="primary-button">' + esc(t("biz.save")) + "</button></form>") +
      panel(t("biz.expensesList"), t("biz.last14"), d.items.length ? '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("biz.day")) + "</th><th>" + esc(t("biz.category")) + '</th><th class="num">' + esc(t("biz.amount")) + "</th><th></th></tr></thead><tbody>" +
        d.items.map(x => "<tr><td>" + esc(dayLabel(x.day)) + "</td><td>" + esc(I18N.label("expenseCategory", x.category)) + (x.note ? '<br><small class="muted">' + esc(x.note) + "</small>" : "") + '</td><td class="num">' + esc(money(x.amount_kzt)) + '</td><td><button type="button" class="link-button" data-del-exp="' + esc(x.id) + '" aria-label="' + esc(t("biz.delete")) + '">×</button></td></tr>').join("") + "</tbody></table></div>" : '<p class="muted">' + esc(t("biz.noExpenses")) + "</p>"));
    body.querySelector("#exp-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      try { await api(bizBase() + "/expenses", { method: "POST", body: JSON.stringify({ day: String(f.get("day")), amount_kzt: Math.round(Number(f.get("amount_kzt"))), category: String(f.get("category")), note: String(f.get("note") || "").trim() || null }) }); await bizExpenses(); status(t("biz.saved")); } catch (x) { status(x.message, true); }
    });
    body.querySelectorAll("[data-del-exp]").forEach(b => b.addEventListener("click", async () => {
      try { await api(bizBase() + "/expenses/" + encodeURIComponent(b.dataset.delExp), { method: "DELETE" }); await bizExpenses(); status(t("biz.deleted")); } catch (x) { status(x.message, true); }
    }));
  }

  async function bizTasks() {
    const d = await api(bizBase() + "/tasks");
    const [team, stats] = d.can_assign ? await Promise.all([bizMembers(), api(bizBase() + "/tasks/stats")]) : [null, null];
    const people = team ? team.items.filter(m => m.status !== "removed") : [];
    const card = x => {
      const mineTask = x.assignee_member_id === d.me;
      const canAct = mineTask || d.can_assign;
      const open = x.status === "todo" || x.status === "in_progress";
      return '<article class="invoice-card task-card' + (x.overdue ? " overdue" : "") + '"><div class="invoice-top"><div><h3>' + esc(x.title) + "</h3><small>" + esc(t("biz.taskFor", { name: x.assignee_name || "—" })) + (x.due_at ? " · " + esc(t("biz.due", { date: date(x.due_at) })) : "") + '</small></div><span class="pill">' + esc(x.overdue ? t("biz.overdue") : I18N.label("taskStatus", x.status)) + "</span></div>" +
        (x.description ? "<p>" + esc(x.description) + "</p>" : "") + (x.report ? '<p class="demo-note"><strong>' + esc(t("biz.report")) + ":</strong> " + esc(x.report) + "</p>" : "") +
        (canAct && open ? '<div class="receipt-actions">' + (x.status === "todo" ? '<button type="button" class="outline-button" data-task="' + esc(x.id) + '" data-to="in_progress">' + esc(t("biz.start")) + "</button>" : "") +
          '<button type="button" class="primary-button" data-task-done="' + esc(x.id) + '">' + esc(t("biz.complete")) + "</button>" + (d.can_assign ? '<button type="button" class="outline-button" data-task="' + esc(x.id) + '" data-to="cancelled">' + esc(t("biz.cancel")) + "</button>" : "") + "</div>" +
          '<form class="app-form done-form" data-done-form="' + esc(x.id) + '" hidden><label class="field"><span>' + esc(t("biz.reportField")) + '</span><textarea name="report" rows="3" required maxlength="2000"></textarea></label><button class="primary-button">' + esc(t("biz.sendReport")) + "</button></form>" : "") + "</article>";
    };
    const open = d.items.filter(x => x.status === "todo" || x.status === "in_progress"), closed = d.items.filter(x => !(x.status === "todo" || x.status === "in_progress"));
    const body = bizBody(
      panel(t(d.can_assign ? "biz.newTask" : "biz.newOwnTask"), t(d.can_assign ? "biz.newTaskText" : "biz.newOwnTaskText"), '<form id="task-form" class="app-form">' + field(t("biz.taskTitle"), "title", "", "text", 'required minlength="2" maxlength="200"') + area(t("biz.taskDesc"), "description", "") +
        (people.length ? '<label class="field"><span>' + esc(t("biz.assignee")) + '</span><select name="assignee_member_id">' + people.map(m => option(m.id, m.display_name + (m.position ? " · " + m.position : ""), false)).join("") + "</select></label>" : "") +
        field(t("biz.dueField"), "due", "", "datetime-local", "") + '<button class="primary-button">' + esc(t(d.can_assign ? "biz.handOff" : "biz.save")) + "</button></form>") +
      (stats ? panel(t("biz.control"), t("biz.controlText"), '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("biz.person")) + '</th><th class="num">' + esc(t("biz.open")) + '</th><th class="num">' + esc(t("biz.overdue")) + '</th><th class="num">' + esc(t("biz.done30")) + '</th><th class="num">' + esc(t("biz.onTime")) + "</th></tr></thead><tbody>" +
        stats.items.map(x => "<tr><td>" + esc(x.name) + '</td><td class="num">' + x.open + '</td><td class="num">' + (x.overdue ? "<strong>" + x.overdue + "</strong>" : "0") + '</td><td class="num">' + x.done_30d + '</td><td class="num">' + (x.done_30d ? Math.round(x.on_time_30d / x.done_30d * 100) + "%" : "—") + "</td></tr>").join("") + "</tbody></table></div>") : "") +
      panel(t("biz.openTasks"), "", open.length ? open.map(card).join("") : '<p class="muted">' + esc(t("biz.noTasks")) + "</p>") +
      (closed.length ? panel(t("biz.closedTasks"), "", closed.slice(0, 30).map(card).join("")) : ""));
    body.querySelector("#task-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const due = String(f.get("due") || "");
      const payload = { title: String(f.get("title")).trim(), description: String(f.get("description") || "").trim() || null, due_at: due ? new Date(due).toISOString() : null };
      if (f.get("assignee_member_id")) payload.assignee_member_id = String(f.get("assignee_member_id"));
      try { await api(bizBase() + "/tasks", { method: "POST", body: JSON.stringify(payload) }); await bizTasks(); status(t(d.can_assign ? "biz.taskHanded" : "biz.saved")); } catch (x) { status(x.message, true); }
    });
    body.querySelectorAll("[data-task]").forEach(b => b.addEventListener("click", async () => {
      try { await api(bizBase() + "/tasks/" + encodeURIComponent(b.dataset.task), { method: "PATCH", body: JSON.stringify({ status: b.dataset.to }) }); await bizTasks(); status(t("biz.saved")); } catch (x) { status(x.message, true); }
    }));
    body.querySelectorAll("[data-task-done]").forEach(b => b.addEventListener("click", () => { const f = body.querySelector('[data-done-form="' + b.dataset.taskDone + '"]'); f.hidden = false; f.querySelector("textarea").focus(); }));
    body.querySelectorAll("[data-done-form]").forEach(form => form.addEventListener("submit", async e => {
      e.preventDefault();
      const report = String(new FormData(form).get("report") || "").trim();
      try { await api(bizBase() + "/tasks/" + encodeURIComponent(form.dataset.doneForm), { method: "PATCH", body: JSON.stringify({ status: "done", report }) }); await bizTasks(); status(t("biz.taskDone")); } catch (x) { status(x.message, true); }
    }));
  }

  // ---------- Приход/уход, зарплата и ОПИУ ----------
  const bizMonth = () => almatyDay().slice(0, 7);
  let bizPayMonth = null;
  const timeOf = v => v ? new Date(v).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Almaty" }) : "—";

  // ---------- Time clock protection: rotating office QR + radius, scanned with the phone camera ----------
  function getPosition() {
    return new Promise(resolve => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }), () => resolve(null), { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 });
    });
  }
  async function clockWithCode(ws, code, action) {
    const pos = await getPosition();
    await api("/v1/biz/" + encodeURIComponent(ws) + "/attendance/" + action, { method: "POST", body: JSON.stringify({ qr: code, ...(pos || {}) }) });
    status(t(action === "check-in" ? "clock.inDone" : "clock.outDone"));
  }
  const CLOCK_KEY = "friends.clock";
  function captureClockLink() {
    const v = (new URLSearchParams(location.search).get("clock") || "").trim().toLowerCase();
    if (!/^[0-9a-f-]{36}\.[0-9a-f]{12}$/.test(v)) return;
    try { sessionStorage.setItem(CLOCK_KEY, v); } catch { /* one page only */ }
    try { history.replaceState(null, "", location.pathname); } catch { /* none */ }
  }
  /** Opened from the office QR: mark arrival, or leaving if already at work today. */
  async function runClockLink() {
    let raw = null;
    try { raw = sessionStorage.getItem(CLOCK_KEY); sessionStorage.removeItem(CLOCK_KEY); } catch { /* none */ }
    const m = raw && /^([0-9a-f-]{36})\.([0-9a-f]{12})$/.exec(raw);
    if (!m) return;
    bizWs = { id: m[1] }; bizTab = "clock";
    let msg = "", bad = false;
    try {
      const d = await api("/v1/biz/" + m[1] + "/attendance");
      if (d.today && d.today.check_out_at) msg = t("clock.alreadyDone");
      else { await clockWithCode(m[1], m[2], d.today ? "check-out" : "check-in"); }
    } catch (x) { msg = x.message; bad = true; }
    await render("business");
    if (msg) status(msg, bad);
  }
  async function clockGuardPanel() {
    let c;
    try { c = await api(bizBase() + "/clock"); } catch { return ""; }
    const canEdit = ["owner", "manager"].includes(bizWs.role);
    return panel(t("clock.guardTitle"), t("clock.guardText"),
      '<div class="clock-guard"><label class="consent-field"><input type="checkbox" id="clock-req"' + (c.qr_required ? " checked" : "") + (canEdit ? "" : " disabled") + "> <span>" + esc(t("clock.require")) + "</span></label>" +
      '<p class="muted">' + esc(c.lat != null ? t("clock.placeSet", { r: c.radius_m }) : t("clock.placeNone")) + "</p>" +
      '<div class="actions-row"><button type="button" class="primary-button" id="clock-show">' + esc(t("clock.showQr")) + "</button>" +
      (canEdit ? '<button type="button" class="outline-button" id="clock-place">' + esc(t("clock.setPlace")) + "</button>" + (c.lat != null ? '<button type="button" class="text-button" id="clock-noplace">' + esc(t("clock.clearPlace")) + "</button>" : "") : "") + "</div></div>");
  }
  function wireClockGuard(root) {
    const patch = body => api(bizBase() + "/clock", { method: "PATCH", body: JSON.stringify(body) });
    const req = root.querySelector("#clock-req");
    if (req) req.addEventListener("change", async () => { try { await patch({ qr_required: req.checked }); status(t("clock.saved")); } catch (x) { status(x.message, true); } });
    const place = root.querySelector("#clock-place");
    if (place) place.addEventListener("click", async () => {
      const pos = await getPosition();
      if (!pos) { status(t("clock.noGeo"), true); return; }
      if (!confirm(t("clock.placeConfirm"))) return;
      try { await patch({ lat: pos.lat, lng: pos.lng }); status(t("clock.saved")); await bizClock(); } catch (x) { status(x.message, true); }
    });
    const noPlace = root.querySelector("#clock-noplace");
    if (noPlace) noPlace.addEventListener("click", async () => { try { await patch({ lat: null, lng: null }); await bizClock(); } catch (x) { status(x.message, true); } });
    const show = root.querySelector("#clock-show");
    if (show) show.addEventListener("click", () => showClockScreen());
  }
  /** Full-screen QR for the office tablet or the manager's phone. Refreshes itself; a photo of it stops working in about a minute. */
  function showClockScreen() {
    const wsId = bizWs.id;
    const box = document.createElement("div");
    box.className = "clock-screen";
    box.innerHTML = '<div class="clock-screen-card"><h2>' + esc(bizWs.name) + '</h2><div id="cs-qr"></div><p class="clock-code" id="cs-code"></p><p>' + esc(t("clock.screenHint")) + '</p><button type="button" class="outline-button" id="cs-close">' + esc(t("clock.close")) + "</button></div>";
    document.body.appendChild(box);
    let timer = null, wake = null;
    const stop = () => { clearInterval(timer); if (wake) { try { wake.release(); } catch { /* none */ } } box.remove(); };
    box.querySelector("#cs-close").addEventListener("click", stop);
    const tick = async () => {
      try {
        const c = await api("/v1/biz/" + encodeURIComponent(wsId) + "/clock");
        const url = location.origin + location.pathname + "?clock=" + wsId + "." + c.code;
        const q = window.qrcode(0, "M"); q.addData(url); q.make();
        box.querySelector("#cs-qr").innerHTML = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
        box.querySelector("#cs-code").textContent = c.code;
      } catch (x) { box.querySelector("#cs-code").textContent = x.message; }
    };
    tick(); timer = setInterval(tick, 15000);
    try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(l => { wake = l; }).catch(() => undefined); } catch { /* none */ }
  }

  async function bizClock() {
    const d = await api(bizBase() + "/attendance");
    const tdy = d.today;
    const mgr = ["owner", "manager", "accountant"].includes(bizWs.role);
    const big = !tdy ? '<button type="button" class="primary-button clock-btn" data-clock="check-in">' + esc(t("clock.in")) + "</button>"
      : !tdy.check_out_at ? '<p class="clock-state">' + esc(t("clock.since", { time: timeOf(tdy.check_in_at) })) + (tdy.late_minutes ? ' <span class="pill warn-pill">' + esc(t("clock.late", { n: tdy.late_minutes })) + "</span>" : "") + '</p><button type="button" class="outline-button clock-btn" data-clock="check-out">' + esc(t("clock.out")) + "</button>"
      : '<p class="clock-state">' + esc(t("clock.done", { from: timeOf(tdy.check_in_at), to: timeOf(tdy.check_out_at) })) + "</p>";
    const qrBox = d.qr_required && !(tdy && tdy.check_out_at)
      ? '<form class="app-form clock-qr" id="clock-code-form"><p class="muted">' + esc(t("clock.qrHint")) + "</p>" + field(t("clock.codeLabel"), "code", "", "text", 'maxlength="12" autocomplete="off" autocapitalize="off" inputmode="text" pattern="[0-9a-fA-F]{12}" required') +
        '<button class="primary-button">' + esc(t(tdy ? "clock.out" : "clock.in")) + "</button></form>" : "";
    const rows = d.items.map(a => "<tr><td>" + esc(dayLabel(a.day)) + "</td>" + (mgr ? "<td>" + esc(a.display_name) + "</td>" : "") + "<td>" + esc(timeOf(a.check_in_at)) + "</td><td>" + esc(timeOf(a.check_out_at)) + '</td><td class="num">' + (a.late_minutes ? '<span class="warn-text">' + a.late_minutes + "</span>" : "0") + "</td></tr>").join("");
    const guard = mgr ? await clockGuardPanel() : "";
    const body = bizBody(panel(t("clock.title"), t("clock.text"), '<div class="clock-box">' + (d.qr_required ? (tdy && tdy.check_out_at ? big : (tdy ? '<p class="clock-state">' + esc(t("clock.since", { time: timeOf(tdy.check_in_at) })) + "</p>" : "") + qrBox) : big) + "</div>") + guard +
      panel(t(mgr ? "clock.journalAll" : "clock.journalMine"), "", rows ? '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("clock.day")) + "</th>" + (mgr ? "<th>" + esc(t("clock.who")) + "</th>" : "") + "<th>" + esc(t("clock.inCol")) + "</th><th>" + esc(t("clock.outCol")) + '</th><th class="num">' + esc(t("clock.lateCol")) + "</th></tr></thead><tbody>" + rows + "</tbody></table></div>" : '<p class="muted">' + esc(t("clock.empty")) + "</p>"));
    wireClockGuard(body);
    const codeForm = body.querySelector("#clock-code-form");
    if (codeForm) codeForm.addEventListener("submit", async e => {
      e.preventDefault();
      const code = String(new FormData(codeForm).get("code") || "").trim().toLowerCase();
      try { await clockWithCode(bizWs.id, code, tdy && !tdy.check_out_at ? "check-out" : "check-in"); await bizClock(); } catch (x) { status(x.message, true); }
    });
    body.querySelectorAll("[data-clock]").forEach(b => b.addEventListener("click", async () => { try { await api(bizBase() + "/attendance/" + b.dataset.clock, { method: "POST", body: "{}" }); status(t(b.dataset.clock === "check-in" ? "clock.inDone" : "clock.outDone")); await bizClock(); } catch (x) { status(x.message, true); } }));
  }

  async function bizPayroll() {
    const month = bizPayMonth || bizMonth();
    const d = await api(bizBase() + "/payroll?month=" + month);
    const row = p => '<article class="invoice-card pay-card"><div class="invoice-top"><div><h3>' + esc(p.name) + "</h3><small>" + esc(p.position || "") + (p.shift_start ? " · " + esc(t("pay.shiftFrom", { time: p.shift_start })) : "") + "</small></div><strong>" + esc(money(p.to_pay)) + "</strong></div>" +
      '<div class="table-scroll"><table class="data-table pay-table"><tbody>' +
      [[t("pay.fixed"), p.pay_fixed_kzt], [t("pay.shifts", { n: p.shifts, rate: money(p.pay_per_shift_kzt) }), p.shifts * p.pay_per_shift_kzt], [t("pay.percent", { pct: p.pay_percent, sales: money(p.own_sales_kzt) }), p.percent_part], [t("pay.bonus"), p.bonus_kzt], [t("pay.fine"), -p.fine_kzt], [t("pay.accrued"), p.accrued], [t("pay.advance"), -p.advance_kzt]]
        .filter(([, v]) => v).map(([k, v]) => "<tr><th>" + esc(k) + '</th><td class="num">' + esc(money(v)) + "</td></tr>").join("") +
      '<tr class="total"><th>' + esc(t("pay.toPay")) + '</th><td class="num">' + esc(money(p.to_pay)) + "</td></tr></tbody></table></div>" +
      (p.late_days ? '<p class="muted">' + esc(t("pay.lateInfo", { days: p.late_days, min: p.late_minutes })) + "</p>" : "") +
      (!p.configured ? '<p class="demo-note">' + esc(t("pay.notConfigured")) + "</p>" : "") +
      (d.can_manage ? '<details class="pay-setup"><summary>' + esc(t("pay.setup")) + '</summary><form class="app-form" data-pay="' + esc(p.member_id) + '">' + field(t("pay.fShift"), "shift_start", p.shift_start || "", "time", "") + field(t("pay.fFixed"), "pay_fixed_kzt", p.pay_fixed_kzt || "", "number", 'min="0" step="1000"') + field(t("pay.fPerShift"), "pay_per_shift_kzt", p.pay_per_shift_kzt || "", "number", 'min="0" step="500"') + field(t("pay.fPercent"), "pay_percent", p.pay_percent || "", "number", 'min="0" max="100" step="0.5"') + '<button class="outline-button">' + esc(t("biz.save")) + "</button></form>" +
        '<form class="inline-form" data-adj="' + esc(p.member_id) + '"><label class="field"><span>' + esc(t("pay.adjKind")) + '</span><select name="kind">' + option("bonus", t("pay.bonus"), true) + option("fine", t("pay.fine"), false) + option("advance", t("pay.advance"), false) + "</select></label>" + field(t("pay.adjAmount"), "amount_kzt", "", "number", 'min="1" step="1" required') + field(t("pay.adjNote"), "note", "", "text", 'maxlength="300"') + '<button class="outline-button">' + esc(t("pay.adjAdd")) + "</button></form></details>" : "") + "</article>";
    const body = bizBody('<div class="biz-month"><label class="field"><span>' + esc(t("pay.month")) + '</span><input type="month" id="pay-month" value="' + esc(month) + '"></label></div>' +
      (d.can_manage ? '<div class="kpi-grid">' + statTile(t("pay.totalAccrued"), money(d.total_accrued)) + statTile(t("pay.totalToPay"), money(d.total_to_pay)) + "</div>" : "") +
      panel(t(d.can_manage ? "pay.title" : "pay.mine"), t("pay.text"), d.items.map(row).join("") || '<p class="muted">' + esc(t("pay.empty")) + "</p>") +
      (d.can_manage && ["owner", "accountant"].includes(bizWs.role) ? '<div class="card-cta"><div><strong>' + esc(t("pay.postTitle")) + "</strong><p>" + esc(d.posted ? t("pay.posted", { sum: money(d.posted.total_kzt) }) : t("pay.postText")) + '</p></div><button type="button" class="primary-button" id="pay-post">' + esc(t(d.posted ? "pay.repost" : "pay.post")) + "</button></div>" : ""));
    body.querySelector("#pay-month").addEventListener("change", e => { bizPayMonth = e.target.value || null; bizPayroll(); });
    body.querySelectorAll("[data-pay]").forEach(f => f.addEventListener("submit", async e => {
      e.preventDefault();
      const v = new FormData(f), num = k => { const x = String(v.get(k) || "").trim(); return x === "" ? null : Number(x); };
      try { await api(bizBase() + "/members/" + f.dataset.pay + "/pay", { method: "PATCH", body: JSON.stringify({ shift_start: String(v.get("shift_start") || "") || null, pay_fixed_kzt: num("pay_fixed_kzt"), pay_per_shift_kzt: num("pay_per_shift_kzt"), pay_percent: num("pay_percent") }) }); status(t("biz.saved")); await bizPayroll(); } catch (x) { status(x.message, true); }
    }));
    body.querySelectorAll("[data-adj]").forEach(f => f.addEventListener("submit", async e => {
      e.preventDefault();
      const v = new FormData(f);
      try { await api(bizBase() + "/payroll/adjustments", { method: "POST", body: JSON.stringify({ member_id: f.dataset.adj, month, kind: String(v.get("kind")), amount_kzt: Number(v.get("amount_kzt")), note: String(v.get("note") || "").trim() || undefined }) }); status(t("biz.saved")); await bizPayroll(); } catch (x) { status(x.message, true); }
    }));
    body.querySelector("#pay-post")?.addEventListener("click", async () => { try { const r = await api(bizBase() + "/payroll/post", { method: "POST", body: JSON.stringify({ month }) }); status(t("pay.posted", { sum: money(r.total_kzt) })); await bizPayroll(); } catch (x) { status(x.message, true); } });
  }

  async function bizPnl() {
    const month = bizPayMonth || bizMonth();
    const d = await api(bizBase() + "/pnl?month=" + month);
    const c = d.current, p = d.previous;
    const delta = (a, b) => b ? ' <small class="' + (a >= b ? "good-text" : "warn-text") + '">' + (a >= b ? "▲" : "▼") + " " + Math.abs(Math.round((a - b) / Math.abs(b) * 100)) + "%</small>" : "";
    const line = (label, a, b, cls = "") => '<tr class="' + cls + '"><th>' + esc(label) + '</th><td class="num">' + esc(money(a)) + delta(a, b) + '</td><td class="num muted">' + esc(money(b)) + "</td></tr>";
    const body = bizBody('<div class="biz-month"><label class="field"><span>' + esc(t("pay.month")) + '</span><input type="month" id="pnl-month" value="' + esc(month) + '"></label></div>' +
      '<div class="kpi-grid">' + statTile(t("pnl.revenue"), money(c.revenue)) + statTile(t("pnl.net"), money(c.net_profit), c.net_margin != null ? t("pnl.margin", { pct: String(c.net_margin).replace(".", ",") }) : "") + "</div>" +
      panel(t("pnl.title"), t("pnl.text"), '<div class="table-scroll"><table class="data-table pnl-table"><thead><tr><th></th><th class="num">' + esc(t("pnl.this")) + '</th><th class="num">' + esc(t("pnl.prev")) + "</th></tr></thead><tbody>" +
        line(t("pnl.revenue"), c.revenue, p.revenue, "strong") + line(t("pnl.cogs"), -c.cogs, -p.cogs) + line(t("pnl.gross"), c.gross_profit, p.gross_profit, "strong") +
        line(t("pnl.payroll") + (c.payroll_estimated ? " *" : ""), -c.opex.payroll, -p.opex.payroll) + line(t("pnl.rent"), -c.opex.rent, -p.opex.rent) + line(t("pnl.marketing"), -c.opex.marketing, -p.opex.marketing) + line(t("pnl.utilities"), -c.opex.utilities, -p.opex.utilities) + line(t("pnl.other"), -c.opex.other, -p.opex.other) +
        line(t("pnl.operating"), c.operating_profit, p.operating_profit, "strong") + line(t("pnl.taxes"), -c.taxes, -p.taxes) + line(t("pnl.net"), c.net_profit, p.net_profit, "total") + "</tbody></table></div>" +
        (c.payroll_estimated ? '<p class="muted">' + esc(t("pnl.estimated")) + "</p>" : "") + '<p class="muted">' + esc(t("pnl.howto")) + "</p>"));
    body.querySelector("#pnl-month").addEventListener("change", e => { bizPayMonth = e.target.value || null; bizPnl(); });
  }

  // ---------- Деньги: счета, ДДС, импорт выписки, баланс, табель ----------
  const MONEY_IN = ["sales", "other_income", "loan_in", "owner_in"];
  const MONEY_OUT = ["goods", "payroll", "rent", "marketing", "taxes", "utilities", "other", "loan_out", "owner_out", "capex"];
  const MONEY_KINDS = ["cash", "bank", "kaspi", "card", "other"];
  const catLabel = c => t("money.cat." + c);
  const catOptions = (dir, sel) => (dir === "in" ? MONEY_IN : MONEY_OUT).map(c => option(c, catLabel(c), c === sel)).join("");
  const signed = (dir, v) => (dir === "in" ? "+" : dir === "out" ? "−" : "") + money(v);
  async function readStatement(file) {
    const buf = await file.arrayBuffer();
    try { return new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch { return new TextDecoder("windows-1251").decode(buf); }
  }

  async function bizMoney() {
    const month = bizPayMonth || bizMonth();
    const [acc, dds, ops] = await Promise.all([api(bizBase() + "/money/accounts"), api(bizBase() + "/money/dds?month=" + month), api(bizBase() + "/money/ops?month=" + month)]);
    const accounts = acc.items.filter(a => !a.archived);
    const accOpts = sel => accounts.map(a => option(a.id, a.name, a.id === sel)).join("");
    const accountsHtml = accounts.map(a => '<div class="list-row"><div><strong>' + esc(a.name) + "</strong><p>" + esc(t("money.kind." + a.kind)) + (a.iban ? " · " + esc(a.iban) : "") + '</p></div><strong class="num">' + esc(money(a.balance_kzt)) + "</strong></div>").join("");
    const accountForm = '<details class="pay-setup"' + (accounts.length ? "" : " open") + "><summary>" + esc(t("money.addAccount")) + '</summary><form id="acc-form" class="app-form">' + field(t("money.accName"), "name", "", "text", 'required maxlength="80"') +
      '<label class="field"><span>' + esc(t("money.accKind")) + '</span><select name="kind">' + MONEY_KINDS.map(k => option(k, t("money.kind." + k), k === "bank")).join("") + "</select></label>" +
      field(t("money.iban"), "iban", "", "text", 'maxlength="20" pattern="[Kk][Zz][0-9A-Za-z]{18}" placeholder="KZ…"') + field(t("money.opening"), "opening_balance_kzt", "", "number", 'step="1"') + '<button class="outline-button">' + esc(t("biz.save")) + "</button></form></details>";
    if (!accounts.length) {
      const body = bizBody(panel(t("money.startTitle"), t("money.startText"), accountForm));
      return bindAccountForm(body);
    }
    const opForm = '<form id="op-form" class="app-form">' +
      '<label class="field"><span>' + esc(t("money.direction")) + '</span><select name="direction" id="op-dir">' + ["in", "out", "transfer"].map(d => option(d, t("money.dir." + d), d === "out")).join("") + "</select></label>" +
      '<label class="field"><span>' + esc(t("money.account")) + '</span><select name="account_id">' + accOpts() + "</select></label>" +
      '<label class="field" id="op-to" hidden><span>' + esc(t("money.toAccount")) + '</span><select name="to_account_id">' + accOpts(accounts[1]?.id) + "</select></label>" +
      '<label class="field" id="op-cat"><span>' + esc(t("money.category")) + '</span><select name="category">' + catOptions("out", "other") + "</select></label>" +
      field(t("money.day"), "day", almatyDay(), "date", "required") + field(t("money.amount"), "amount_kzt", "", "number", 'min="1" step="1" required') +
      field(t("money.counterparty"), "counterparty", "", "text", 'maxlength="200"') + field(t("money.description"), "description", "", "text", 'maxlength="500"') +
      '<button class="primary-button">' + esc(t("money.addOp")) + "</button></form>";
    const importForm = '<form id="imp-form" class="app-form"><label class="field"><span>' + esc(t("money.account")) + '</span><select name="account_id">' + accOpts(accounts.find(a => a.kind !== "cash")?.id) + "</select></label>" +
      '<label class="field"><span>' + esc(t("money.file")) + '</span><input type="file" name="file" accept=".csv,.txt,.tsv,text/csv,text/plain" required></label>' +
      '<button class="outline-button">' + esc(t("money.parse")) + '</button></form><div id="imp-preview"></div>';
    const act = dds.activities;
    const catRows = ["operating", "investing", "financing"].map(a => {
      const items = dds.categories.filter(c => c.activity === a);
      return '<tr class="strong"><th>' + esc(t("money.act." + a)) + '</th><td class="num">' + esc(money(act[a])) + "</td></tr>" + items.map(c => "<tr><th>" + esc(catLabel(c.category)) + '</th><td class="num">' + esc(signed(c.direction, c.amount)) + "</td></tr>").join("");
    }).join("");
    const accRows = dds.accounts.map(a => "<tr><th>" + esc(a.name) + '</th><td class="num">' + esc(money(a.opening)) + '</td><td class="num">' + esc(money(a.inflow)) + '</td><td class="num">' + esc(money(a.outflow)) + '</td><td class="num">' + esc(money(a.closing)) + "</td></tr>").join("");
    const opRows = ops.items.map(o => "<tr><td>" + esc(dayLabel(o.day)) + "</td><td>" + esc(o.account_name) + (o.to_account_name ? " → " + esc(o.to_account_name) : "") + "</td><td>" +
      (o.direction === "transfer" ? esc(t("money.cat.transfer")) : '<select class="mini-select" data-op-cat="' + esc(o.id) + '" aria-label="' + esc(t("money.category")) + '">' + catOptions(o.direction, o.category) + "</select>") + "</td><td>" + esc([o.counterparty, o.description].filter(Boolean).join(" — ")) +
      '</td><td class="num ' + (o.direction === "in" ? "good-text" : o.direction === "out" ? "warn-text" : "") + '">' + esc(signed(o.direction, o.amount_kzt)) + '</td><td><button type="button" class="link-button" data-op-del="' + esc(o.id) + '" aria-label="' + esc(t("money.delete")) + '">✕</button></td></tr>').join("");
    const body = bizBody('<div class="biz-month"><label class="field"><span>' + esc(t("pay.month")) + '</span><input type="month" id="money-month" value="' + esc(month) + '"></label></div>' +
      '<div class="kpi-grid">' + statTile(t("money.openingK"), money(dds.opening)) + statTile(t("money.inflow"), money(dds.inflow)) + statTile(t("money.outflow"), money(dds.outflow)) + statTile(t("money.closing"), money(dds.closing), t("money.net", { sum: money(dds.net) })) + "</div>" +
      panel(t("money.accounts"), t("money.accountsText"), accountsHtml + accountForm) +
      panel(t("money.opTitle"), t("money.opText"), opForm) +
      panel(t("money.importTitle"), t("money.importText"), importForm) +
      panel(t("money.ddsTitle"), t("money.ddsText"), '<div class="table-scroll"><table class="data-table pnl-table"><tbody>' + catRows + '<tr class="total"><th>' + esc(t("money.netFlow")) + '</th><td class="num">' + esc(money(dds.net)) + "</td></tr></tbody></table></div>" +
        '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("money.account")) + '</th><th class="num">' + esc(t("money.openingK")) + '</th><th class="num">' + esc(t("money.inflow")) + '</th><th class="num">' + esc(t("money.outflow")) + '</th><th class="num">' + esc(t("money.closing")) + "</th></tr></thead><tbody>" + accRows + "</tbody></table></div>") +
      panel(t("money.opsTitle"), t("money.opsText"), opRows ? '<div class="table-scroll"><table class="data-table ops-table"><thead><tr><th>' + esc(t("money.day")) + "</th><th>" + esc(t("money.account")) + "</th><th>" + esc(t("money.category")) + "</th><th>" + esc(t("money.counterparty")) + '</th><th class="num">' + esc(t("money.amount")) + "</th><th></th></tr></thead><tbody>" + opRows + "</tbody></table></div>" : '<p class="muted">' + esc(t("money.noOps")) + "</p>"));
    bindAccountForm(body);
    body.querySelector("#money-month").addEventListener("change", e => { bizPayMonth = e.target.value || null; bizMoney(); });
    const dir = body.querySelector("#op-dir"), catSel = body.querySelector('#op-form [name="category"]');
    dir.addEventListener("change", () => { body.querySelector("#op-to").hidden = dir.value !== "transfer"; body.querySelector("#op-cat").hidden = dir.value === "transfer"; if (dir.value !== "transfer") catSel.innerHTML = catOptions(dir.value, dir.value === "in" ? "sales" : "other"); });
    body.querySelector("#op-form").addEventListener("submit", async e => {
      e.preventDefault();
      const v = new FormData(e.currentTarget), d = String(v.get("direction"));
      const payload = { account_id: String(v.get("account_id")), day: String(v.get("day")), direction: d, amount_kzt: Number(v.get("amount_kzt")), counterparty: String(v.get("counterparty") || "").trim() || null, description: String(v.get("description") || "").trim() || null };
      if (d === "transfer") payload.to_account_id = String(v.get("to_account_id")); else payload.category = String(v.get("category"));
      try { await api(bizBase() + "/money/ops", { method: "POST", body: JSON.stringify(payload) }); status(t("money.saved")); await bizMoney(); } catch (x) { status(x.message, true); }
    });
    body.querySelectorAll("[data-op-cat]").forEach(s => s.addEventListener("change", async () => { try { await api(bizBase() + "/money/ops/" + s.dataset.opCat, { method: "PATCH", body: JSON.stringify({ category: s.value }) }); status(t("money.saved")); await bizMoney(); } catch (x) { status(x.message, true); } }));
    body.querySelectorAll("[data-op-del]").forEach(b => b.addEventListener("click", async () => { if (!confirm(t("money.confirmDelete"))) return; try { await api(bizBase() + "/money/ops/" + b.dataset.opDel, { method: "DELETE" }); status(t("money.deleted")); await bizMoney(); } catch (x) { status(x.message, true); } }));
    body.querySelector("#imp-form").addEventListener("submit", async e => {
      e.preventDefault();
      const v = new FormData(e.currentTarget), file = v.get("file"), accountId = String(v.get("account_id"));
      if (!file || !file.size) return;
      if (/\.xlsx?$/i.test(file.name)) return status(t("money.xlsxHint"), true);
      let p;
      try { p = await api(bizBase() + "/money/import/preview", { method: "POST", body: JSON.stringify({ account_id: accountId, text: await readStatement(file) }) }); } catch (x) { return status(x.message, true); }
      const fresh = p.rows.filter(r => !r.duplicate).length;
      const box = body.querySelector("#imp-preview");
      box.innerHTML = '<p class="muted">' + esc(t("money.previewInfo", { n: p.rows.length, fresh, dup: p.rows.length - fresh, skipped: p.skipped })) + "</p>" +
        '<div class="table-scroll"><table class="data-table ops-table"><thead><tr><th></th><th>' + esc(t("money.day")) + "</th><th>" + esc(t("money.counterparty")) + "</th><th>" + esc(t("money.category")) + '</th><th class="num">' + esc(t("money.amount")) + "</th></tr></thead><tbody>" +
        p.rows.map((r, i) => '<tr class="' + (r.duplicate ? "muted" : "") + '"><td><input type="checkbox" data-imp-on="' + i + '"' + (r.duplicate ? " disabled" : " checked") + ' aria-label="' + esc(t("money.include")) + '"></td><td>' + esc(dayLabel(r.day)) + "</td><td>" + esc([r.counterparty, r.description].filter(Boolean).join(" — ")) + (r.duplicate ? ' <span class="pill">' + esc(t("money.duplicate")) + "</span>" : "") +
          '</td><td><select class="mini-select" data-imp-cat="' + i + '" aria-label="' + esc(t("money.category")) + '">' + catOptions(r.direction, r.category) + '</select></td><td class="num ' + (r.direction === "in" ? "good-text" : "warn-text") + '">' + esc(signed(r.direction, r.amount_kzt)) + "</td></tr>").join("") +
        '</tbody></table></div><button type="button" class="primary-button" id="imp-commit"' + (fresh ? "" : " disabled") + ">" + esc(t("money.commit", { n: fresh })) + "</button>";
      box.querySelector("#imp-commit").addEventListener("click", async () => {
        const rows = p.rows.map((r, i) => box.querySelector('[data-imp-on="' + i + '"]').checked ? { day: r.day, direction: r.direction, amount_kzt: r.amount_kzt, category: box.querySelector('[data-imp-cat="' + i + '"]').value, counterparty: r.counterparty, description: r.description, external_id: r.external_id } : null).filter(Boolean);
        if (!rows.length) return;
        try { const res = await api(bizBase() + "/money/import/commit", { method: "POST", body: JSON.stringify({ account_id: accountId, rows }) }); status(t("money.imported", { n: res.created })); await bizMoney(); } catch (x) { status(x.message, true); }
      });
    });
  }
  // ---------- Платёжный календарь: what comes in and goes out, and whether money runs short ----------
  async function bizCalendar() {
    const [d, acc] = await Promise.all([api(bizBase() + "/money/calendar?days=60"), api(bizBase() + "/money/accounts")]);
    const accounts = acc.items.filter(a => !a.archived);
    const accOpts = accounts.map(a => option(a.id, a.name + " · " + money(a.balance_kzt), false)).join("");
    const gap = d.gap ? '<div class="card-cta warn-cta"><div><strong>' + esc(t("cal.gapTitle", { date: dayLabel(d.gap.day) })) + "</strong><p>" + esc(t("cal.gapText", { sum: money(-d.gap.balance) })) + "</p></div></div>"
      : '<p class="demo-note">' + esc(t("cal.noGap", { sum: money(d.min.balance), date: dayLabel(d.min.day) })) + "</p>";
    const seenPay = new Set();
    const item = o => '<div class="cal-item"><div><strong>' + esc(o.counterparty || catLabel(o.category)) + "</strong><small>" + esc(catLabel(o.category)) + (o.description && o.description !== catLabel(o.category) ? " · " + esc(o.description) : "") + (o.repeat === "monthly" ? " · " + esc(t("cal.monthly")) : "") + (o.overdue ? ' <span class="pill warn-pill">' + esc(t("cal.overdue", { date: dayLabel(o.due_day) })) + "</span>" : "") +
      '</small></div><span class="num ' + (o.direction === "in" ? "good-text" : "warn-text") + '">' + esc(signed(o.direction, o.amount)) + "</span>" +
      (accounts.length && !seenPay.has(o.id) && seenPay.add(o.id) ? '<button type="button" class="outline-button" data-cal-pay="' + esc(o.id) + '">' + esc(t(o.direction === "in" ? "cal.received" : "cal.paid")) + "</button>" : "") +
      '<button type="button" class="link-button" data-cal-del="' + esc(o.id) + '" aria-label="' + esc(t("money.delete")) + '">✕</button></div>';
    const daysHtml = d.days.map(g => '<section class="cal-day"><div class="cal-day-head"><strong>' + esc(dayLabel(g.day)) + '</strong><span class="' + (g.balance < 0 ? "warn-text" : "muted") + '">' + esc(t("cal.balanceAfter", { sum: money(g.balance) })) + "</span></div>" + g.items.map(item).join("") + "</section>").join("");
    const form = '<form id="cal-form" class="app-form"><label class="field"><span>' + esc(t("money.direction")) + '</span><select name="direction" id="cal-dir">' + option("out", t("cal.dirOut"), true) + option("in", t("cal.dirIn"), false) + "</select></label>" +
      '<label class="field"><span>' + esc(t("money.category")) + '</span><select name="category">' + catOptions("out", "rent") + "</select></label>" +
      field(t("money.amount"), "amount_kzt", "", "number", 'min="1" step="1" required') + field(t("cal.dueDay"), "due_day", almatyDay(), "date", "required") +
      field(t("money.counterparty"), "counterparty", "", "text", 'maxlength="200"') + field(t("money.description"), "description", "", "text", 'maxlength="500"') +
      '<label class="consent-field"><input type="checkbox" name="monthly"> <span>' + esc(t("cal.repeatMonthly")) + '</span></label><button class="primary-button">' + esc(t("cal.add")) + "</button></form>";
    const body = bizBody('<div class="kpi-grid">' + statTile(t("cal.cashNow"), money(d.cash)) + statTile(t("cal.inflow"), money(d.inflow)) + statTile(t("cal.outflow"), money(d.outflow)) + statTile(t("cal.closing"), money(d.closing), t("cal.horizon", { date: dayLabel(d.horizon_end) })) + "</div>" + gap +
      panel(t("cal.title"), t("cal.text"), daysHtml || '<p class="muted">' + esc(t("cal.empty")) + "</p>") + panel(t("cal.addTitle"), t("cal.addText"), form) +
      '<dialog class="nudge-dialog" id="cal-pay-dlg"><form method="dialog" class="app-form" id="cal-pay-form"><h2>' + esc(t("cal.payTitle")) + '</h2><label class="field"><span>' + esc(t("money.account")) + '</span><select name="account_id">' + accOpts + "</select></label>" + field(t("money.day"), "day", almatyDay(), "date", "required") + field(t("cal.actualAmount"), "amount_kzt", "", "number", 'min="1" step="1"') +
      '<div class="nudge-actions"><button class="primary-button" value="ok">' + esc(t("cal.confirm")) + '</button><button type="button" class="text-button" id="cal-pay-cancel">' + esc(t("common.close")) + "</button></div></form></dialog>");
    const dir = body.querySelector("#cal-dir"), catSel = body.querySelector('#cal-form [name="category"]');
    dir.addEventListener("change", () => { catSel.innerHTML = catOptions(dir.value, dir.value === "in" ? "sales" : "rent"); });
    body.querySelector("#cal-form").addEventListener("submit", async e => {
      e.preventDefault();
      const v = new FormData(e.currentTarget);
      try { await api(bizBase() + "/money/calendar", { method: "POST", body: JSON.stringify({ direction: String(v.get("direction")), category: String(v.get("category")), amount_kzt: Number(v.get("amount_kzt")), due_day: String(v.get("due_day")), counterparty: String(v.get("counterparty") || "").trim() || null, description: String(v.get("description") || "").trim() || null, repeat: v.get("monthly") ? "monthly" : "none" }) }); status(t("money.saved")); await bizCalendar(); } catch (x) { status(x.message, true); }
    });
    body.querySelectorAll("[data-cal-del]").forEach(b => b.addEventListener("click", async () => { if (!confirm(t("cal.confirmDelete"))) return; try { await api(bizBase() + "/money/calendar/" + b.dataset.calDel, { method: "DELETE" }); await bizCalendar(); } catch (x) { status(x.message, true); } }));
    const dlg = body.querySelector("#cal-pay-dlg");
    let payId = null;
    body.querySelector("#cal-pay-cancel").addEventListener("click", () => dlg.close());
    body.querySelectorAll("[data-cal-pay]").forEach(b => b.addEventListener("click", () => { payId = b.dataset.calPay; if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", ""); }));
    body.querySelector("#cal-pay-form").addEventListener("submit", async e => {
      e.preventDefault();
      const v = new FormData(e.currentTarget), amt = String(v.get("amount_kzt") || "").trim();
      dlg.close();
      try { const r = await api(bizBase() + "/money/calendar/" + payId + "/pay", { method: "POST", body: JSON.stringify(Object.assign({ account_id: String(v.get("account_id")), day: String(v.get("day")) }, amt ? { amount_kzt: Number(amt) } : {})) }); status(r.next_due ? t("cal.paidNext", { date: dayLabel(r.next_due) }) : t("cal.paidDone")); await bizCalendar(); } catch (x) { status(x.message, true); }
    });
  }
  function bindAccountForm(body) {
    body.querySelector("#acc-form")?.addEventListener("submit", async e => {
      e.preventDefault();
      const v = new FormData(e.currentTarget), iban = String(v.get("iban") || "").trim().toUpperCase();
      try { await api(bizBase() + "/money/accounts", { method: "POST", body: JSON.stringify({ name: String(v.get("name")).trim(), kind: String(v.get("kind")), iban: iban || null, opening_balance_kzt: Math.round(Number(v.get("opening_balance_kzt") || 0)) }) }); status(t("money.saved")); await bizMoney(); } catch (x) { status(x.message, true); }
    });
  }

  async function bizBalance() {
    const d = await api(bizBase() + "/money/balance");
    const KINDS = { asset: ["inventory", "receivable", "fixed_asset", "prepaid", "other"], liability: ["loan", "payable", "tax_payable", "other"] };
    const line = (label, v, cls = "") => '<tr class="' + cls + '"><th>' + label + '</th><td class="num">' + esc(money(v)) + "</td></tr>";
    const item = i => line(esc(i.name) + ' <small class="muted">' + esc(t("bal.kind." + i.kind)) + '</small> <button type="button" class="link-button" data-bal-del="' + esc(i.id) + '" aria-label="' + esc(t("money.delete")) + '">✕</button>', i.amount_kzt);
    const assets = d.accounts.map(a => line(esc(a.name), a.balance)).join("") + (d.deals_receivable ? line(esc(t("bal.dealsReceivable")), d.deals_receivable) : "") + d.items.filter(i => i.side === "asset").map(item).join("");
    const liab = (d.deals_payable ? line(esc(t("bal.dealsPayable")), d.deals_payable) : "") + d.items.filter(i => i.side === "liability").map(item).join("");
    const form = side => '<form class="inline-form" data-bal-form="' + side + '"><label class="field"><span>' + esc(t("bal.kind")) + '</span><select name="kind">' + KINDS[side].map(k => option(k, t("bal.kind." + k), false)).join("") + "</select></label>" +
      field(t("bal.name"), "name", "", "text", 'required maxlength="120"') + field(t("money.amount"), "amount_kzt", "", "number", 'min="0" step="1" required') + '<button class="outline-button">' + esc(t("bal.add")) + "</button></form>";
    const body = bizBody('<div class="kpi-grid">' + statTile(t("bal.assets"), money(d.assets)) + statTile(t("bal.liabilities"), money(d.liabilities)) + statTile(t("bal.equity"), money(d.equity)) + "</div>" +
      panel(t("bal.assets"), t("bal.assetsText"), '<div class="table-scroll"><table class="data-table pnl-table"><tbody>' + assets + line(esc(t("bal.assetsTotal")), d.assets, "total") + "</tbody></table></div>" + form("asset")) +
      panel(t("bal.liabilities"), t("bal.liabText"), '<div class="table-scroll"><table class="data-table pnl-table"><tbody>' + liab + line(esc(t("bal.liabTotal")), d.liabilities, "total") + line(esc(t("bal.equity")), d.equity, "strong") + "</tbody></table></div>" + form("liability")) +
      '<p class="muted">' + esc(t("bal.note")) + "</p>");
    body.querySelectorAll("[data-bal-form]").forEach(f => f.addEventListener("submit", async e => {
      e.preventDefault();
      const v = new FormData(f);
      try { await api(bizBase() + "/money/balance-items", { method: "POST", body: JSON.stringify({ side: f.dataset.balForm, kind: String(v.get("kind")), name: String(v.get("name")).trim(), amount_kzt: Math.round(Number(v.get("amount_kzt"))) }) }); status(t("money.saved")); await bizBalance(); } catch (x) { status(x.message, true); }
    }));
    body.querySelectorAll("[data-bal-del]").forEach(b => b.addEventListener("click", async () => { try { await api(bizBase() + "/money/balance-items/" + b.dataset.balDel, { method: "DELETE" }); await bizBalance(); } catch (x) { status(x.message, true); } }));
  }

  async function bizTimesheet() {
    const month = bizPayMonth || bizMonth();
    const [att, mem] = await Promise.all([api(bizBase() + "/attendance?month=" + month), bizMembers()]);
    const [y, m] = month.split("-").map(Number), days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const people = mem.items.filter(p => p.status === "active");
    const byKey = new Map(att.items.map(a => [a.member_id + "|" + a.day, a]));
    const head = "<tr><th>" + esc(t("clock.who")) + "</th>" + Array.from({ length: days }, (_, i) => '<th class="ts-day">' + (i + 1) + "</th>").join("") + '<th class="num">' + esc(t("ts.shifts")) + '</th><th class="num">' + esc(t("ts.late")) + "</th></tr>";
    const rows = people.map(p => {
      let shifts = 0, late = 0;
      const cells = Array.from({ length: days }, (_, i) => {
        const a = byKey.get(p.id + "|" + month + "-" + String(i + 1).padStart(2, "0"));
        if (!a) return '<td class="ts-cell"></td>';
        shifts++; if (a.late_minutes) late++;
        return '<td class="ts-cell ' + (a.late_minutes ? "ts-late" : "ts-ok") + '" title="' + esc(timeOf(a.check_in_at) + "–" + timeOf(a.check_out_at) + (a.late_minutes ? " · " + t("clock.late", { n: a.late_minutes }) : "")) + '">' + (a.late_minutes ? "!" : "✓") + "</td>";
      }).join("");
      return "<tr><th>" + esc(p.display_name) + "</th>" + cells + '<td class="num">' + shifts + '</td><td class="num">' + (late ? '<span class="warn-text">' + late + "</span>" : "0") + "</td></tr>";
    }).join("");
    const body = bizBody('<div class="biz-month"><label class="field"><span>' + esc(t("pay.month")) + '</span><input type="month" id="ts-month" value="' + esc(month) + '"></label></div>' +
      panel(t("ts.title"), t("ts.text"), '<div class="table-scroll"><table class="data-table ts-table"><thead>' + head + "</thead><tbody>" + rows + "</tbody></table></div>" + '<p class="muted">' + esc(t("ts.legend")) + "</p>"));
    body.querySelector("#ts-month").addEventListener("change", e => { bizPayMonth = e.target.value || null; bizTimesheet(); });
  }

  async function bizTeam() {
    const d = await bizMembers();
    const r = d.me.role;
    const body = bizBody(panel(t("biz.teamTitle"), t("biz.teamText", { n: d.items.length, limit: d.limit }), d.items.map(m => '<div class="list-row"><div><strong>' + esc(m.display_name) + "</strong><p>" + esc(I18N.label("bizRole", m.role)) + (m.position ? " · " + esc(m.position) : "") + "</p><small>" + esc(m.status === "invited" ? t("biz.invited") : t("biz.active")) + "</small></div>" +
        (BIZ_CAN.team(r) && m.role !== "owner" && !(r !== "owner" && m.role === "manager") ? '<button type="button" class="outline-button" data-remove-member="' + esc(m.id) + '">' + esc(t("biz.remove")) + "</button>" : "") + "</div>").join("")) +
      (BIZ_CAN.team(r) ? panel(t("biz.addMember"), t("biz.addMemberText"), '<form id="member-form" class="app-form">' + field(t("biz.memberName"), "display_name", "", "text", 'required maxlength="120"') + field(t("biz.position"), "position", "", "text", 'maxlength="120"') +
        '<label class="field"><span>' + esc(t("biz.role")) + '</span><select name="role">' + BIZ_ROLES.filter(x => r === "owner" || x !== "manager").map(x => option(x, I18N.label("bizRole", x), x === "staff")).join("") + "</select></label>" +
        '<button class="primary-button">' + esc(t("biz.invite")) + '</button></form><div id="invite-result" aria-live="polite"></div>') : ""));
    const form = body.querySelector("#member-form");
    if (form) form.addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(form);
      try {
        const m = await api(bizBase() + "/members", { method: "POST", body: JSON.stringify({ display_name: String(f.get("display_name")).trim(), position: String(f.get("position") || "").trim() || null, role: String(f.get("role")) }) });
        await bizTeam();
        document.querySelector("#invite-result").innerHTML = '<div class="demo-note"><strong>' + esc(t("biz.inviteCode", { name: m.display_name })) + '</strong><p class="card-code">' + esc(m.invite_code) + "</p><p>" + esc(t("biz.inviteHowTo")) + "</p></div>";
        status(t("biz.inviteCreated"));
      } catch (x) { status(x.message, true); }
    });
    body.querySelectorAll("[data-remove-member]").forEach(b => b.addEventListener("click", async () => {
      if (!confirm(t("biz.removeConfirm"))) return;
      try { await api(bizBase() + "/members/" + encodeURIComponent(b.dataset.removeMember), { method: "PATCH", body: JSON.stringify({ remove: true }) }); await bizTeam(); status(t("biz.removed")); } catch (x) { status(x.message, true); }
    }));
  }

  const FB_STATUSES = ["new", "accepted", "done", "rejected"];
  async function bizFeedback() {
    const d = await api(bizBase() + "/feedback");
    const body = bizBody(panel(t("biz.fbTitle"), t("biz.fbText"), '<form id="bfb-form" class="app-form"><label class="field"><span>' + esc(t("biz.fbKind")) + '</span><select name="kind">' + ["suggestion", "plus", "minus"].map(k => option(k, I18N.label("staffFeedback", k), k === "suggestion")).join("") + "</select></label>" +
        area(t("biz.fbBody"), "body", "") + '<label class="consent-field"><input type="checkbox" name="anonymous" value="yes"> <span>' + esc(t("biz.fbAnonymous")) + '</span></label><button class="primary-button">' + esc(t("biz.fbSend")) + "</button></form>") +
      panel(t(d.can_manage ? "biz.fbAll" : "biz.fbMine"), d.can_manage ? t("biz.fbAllText") : "", d.items.length ? d.items.map(f => '<article class="invoice-card"><div class="invoice-top"><div><span class="pill">' + esc(I18N.label("staffFeedback", f.kind)) + "</span><p>" + esc(f.body) + "</p><small>" + esc(f.anonymous ? t("biz.fbAnon") : (f.author_name || "")) + " · " + esc(date(f.created_at)) + '</small></div><span class="pill">' + esc(I18N.label("staffFeedbackStatus", f.status)) + "</span></div>" +
        (f.response ? '<p class="demo-note"><strong>' + esc(t("biz.fbResponse")) + ":</strong> " + esc(f.response) + "</p>" : "") +
        (d.can_manage ? '<form class="inline-form" data-fb-manage="' + esc(f.id) + '"><label class="field"><span>' + esc(t("biz.fbStatus")) + '</span><select name="status">' + FB_STATUSES.map(st => option(st, I18N.label("staffFeedbackStatus", st), st === f.status)).join("") + '</select></label><label class="field"><span>' + esc(t("biz.fbReply")) + '</span><input name="response" maxlength="1000"></label><button class="outline-button">' + esc(t("biz.save")) + "</button></form>" : "") + "</article>").join("") : '<p class="muted">' + esc(t("biz.fbEmpty")) + "</p>"));
    body.querySelector("#bfb-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      try { await api(bizBase() + "/feedback", { method: "POST", body: JSON.stringify({ kind: String(f.get("kind")), body: String(f.get("body") || "").trim(), anonymous: f.get("anonymous") === "yes" }) }); await bizFeedback(); status(t("biz.fbSent")); } catch (x) { status(x.message, true); }
    });
    body.querySelectorAll("[data-fb-manage]").forEach(form => form.addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(form);
      try { await api(bizBase() + "/feedback/" + encodeURIComponent(form.dataset.fbManage), { method: "PATCH", body: JSON.stringify({ status: String(f.get("status")), response: String(f.get("response") || "").trim() || null }) }); await bizFeedback(); status(t("biz.saved")); } catch (x) { status(x.message, true); }
    }));
  }

  const monthLabel = m => { const [y, mo] = String(m).split("-"); return t("month." + Number(mo)) + " " + y; };
  async function bizFinance() {
    const book = (await api(bizBase() + "/ledger?months=12")).months;
    const max = Math.max(1, ...book.map(x => Math.max(x.revenue, x.expenses)));
    let html = panel(t("fin.bookTitle"), t("fin.bookText"), '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("fin.month")) + '</th><th class="num">' + esc(t("biz.revenue")) + '</th><th class="num">' + esc(t("fin.expenses")) + '</th><th class="num">' + esc(t("fin.profit")) + '</th><th class="num">' + esc(t("fin.margin")) + "</th></tr></thead><tbody>" +
      book.map(x => "<tr><td>" + esc(monthLabel(x.month)) + '</td><td class="num">' + esc(money(x.revenue)) + '</td><td class="num">' + esc(money(x.expenses)) + '</td><td class="num' + (x.profit < 0 ? " negative" : "") + '"><strong>' + esc(money(x.profit)) + '</strong></td><td class="num">' + (x.revenue > 0 ? Math.round(x.profit / x.revenue * 100) + "%" : "—") + "</td></tr>").join("") + "</tbody></table></div>" +
      '<ol class="bars fin-bars">' + book.slice().reverse().map(x => '<li><span class="bar-label">' + esc(String(x.month).slice(5) + "." + String(x.month).slice(2, 4)) + '</span><span class="bar-track"><span class="bar" style="width:' + Math.round(x.revenue / max * 100) + '%"></span><span class="bar bar-exp" style="width:' + Math.round(x.expenses / max * 100) + '%"></span></span><span class="bar-value">' + esc(money(x.profit)) + "</span></li>").join("") + "</ol>" +
      '<p class="muted">' + esc(t("fin.legend")) + "</p>");
    if (bizWs.role === "owner") {
      const f = await api(bizBase() + "/financing");
      const mtr = f.metrics;
      html += panel(t("fin.loansTitle"), t("fin.loansText"),
        '<div class="kpi-grid">' + statTile(t("fin.avgRevenue"), money(mtr.avg_monthly_revenue), t("fin.last3")) + statTile(t("fin.avgProfit"), money(mtr.avg_monthly_profit), t("fin.last3")) + statTile(t("fin.history"), t("fin.historyN", { n: mtr.history_months })) + "</div>" +
        (f.offers.length ? f.offers.map(o => '<article class="invoice-card loan-card' + (o.eligible ? " eligible" : "") + '"><div class="invoice-top"><div><span class="pill">' + esc(o.eligible ? t("fin.eligible") : t("fin.notYet")) + "</span><h3>" + esc(o.bank_name) + " · " + esc(o.product_name) + "</h3><small>" +
          esc([o.rate_from != null ? t("fin.rateFrom", { rate: String(o.rate_from).replace(".", ",") }) : "", o.amount_max ? t("fin.upTo", { amount: money(o.amount_max) }) : "", o.term_months_max ? t("fin.termUpTo", { n: o.term_months_max }) : ""].filter(Boolean).join(" · ")) + "</small></div></div>" +
          (o.description ? "<p>" + esc(o.description) + "</p>" : "") + '<p class="muted">' + esc(t("fin.requirements", { revenue: money(o.min_monthly_revenue), months: o.min_history_months })) + (o.require_profit ? " " + esc(t("fin.needProfit")) : "") + "</p>" +
          (f.applications.some(a => a.offer_id === o.id && ["new", "sent", "approved"].includes(a.status)) ? '<p class="demo-note">' + esc(t("fin.pending")) + "</p>" :
          o.eligible ? '<button type="button" class="primary-button" data-loan-apply="' + esc(o.id) + '">' + esc(t("fin.apply")) + '</button><form class="app-form loan-form" data-loan-form="' + esc(o.id) + '" hidden>' +
            field(t("fin.amount"), "amount", "", "number", 'required step="1" ' + (o.amount_min ? 'min="' + o.amount_min + '" ' : 'min="1" ') + (o.amount_max ? 'max="' + o.amount_max + '"' : "")) + field(t("fin.term"), "term", "", "number", 'required min="1" step="1" ' + (o.term_months_max ? 'max="' + o.term_months_max + '"' : 'max="360"')) +
            field(t("fin.purpose"), "purpose", "", "text", 'maxlength="500"') + field(t("fin.phone"), "phone", "", "tel", 'inputmode="tel" placeholder="+7 701 123 45 67" maxlength="20"') +
            '<label class="consent-field"><input type="checkbox" name="consent" value="yes" required> <span>' + esc(t("fin.consent", { bank: o.bank_name })) + '</span></label><button class="primary-button">' + esc(t("fin.send")) + "</button></form>"
            : '<p class="muted">' + esc(o.reasons.map(r => t("fin.reason." + r)).join(" ")) + "</p>") + "</article>").join("") : '<p class="muted">' + esc(t("fin.noOffers")) + "</p>") +
        '<p class="muted fin-disclaimer">' + esc(t("fin.disclaimer")) + "</p>") +
        (f.applications.length ? panel(t("fin.myApps"), "", f.applications.map(a => '<div class="list-row"><div><strong>' + esc(a.bank_name) + " · " + esc(a.product_name) + "</strong><p>" + esc(money(a.amount_requested)) + " · " + esc(t("fin.months", { n: a.term_months })) + (a.amount_issued ? " · " + esc(t("fin.issued", { amount: money(a.amount_issued) })) : "") + "</p>" + (a.bank_note ? "<small>" + esc(a.bank_note) + "</small>" : "") + '</div><span class="pill">' + esc(I18N.label("loanStatus", a.status)) + "</span>" +
          (a.status === "new" || a.status === "sent" ? '<button type="button" class="outline-button" data-loan-cancel="' + esc(a.id) + '">' + esc(t("biz.cancel")) + "</button>" : "") + "</div>").join("")) : "");
      const body = bizBody(html);
      body.querySelectorAll("[data-loan-apply]").forEach(b => b.addEventListener("click", () => { const fm = body.querySelector('[data-loan-form="' + b.dataset.loanApply + '"]'); fm.hidden = false; b.hidden = true; fm.querySelector("input").focus(); }));
      body.querySelectorAll("[data-loan-form]").forEach(form => form.addEventListener("submit", async e => {
        e.preventDefault();
        const d = new FormData(form);
        try {
          await api(bizBase() + "/financing/applications", { method: "POST", body: JSON.stringify({ offer_id: form.dataset.loanForm, amount_requested: Math.round(Number(d.get("amount"))), term_months: Number(d.get("term")), purpose: String(d.get("purpose") || "").trim() || null, contact_phone: String(d.get("phone") || "").trim() || null, consent_version: f.consent_current_version }) });
          await bizFinance(); status(t("fin.sent"));
        } catch (x) { status(x.message, true); }
      }));
      body.querySelectorAll("[data-loan-cancel]").forEach(b => b.addEventListener("click", async () => {
        try { await api(bizBase() + "/financing/applications/" + encodeURIComponent(b.dataset.loanCancel) + "/cancel", { method: "POST", body: "{}" }); await bizFinance(); status(t("biz.saved")); } catch (x) { status(x.message, true); }
      }));
    } else bizBody(html);
  }

  const LOAN_STATUSES = ["new", "sent", "approved", "rejected", "issued", "cancelled"];
  async function adminLoans() {
    const [offers, apps] = await Promise.all([api("/v1/admin/loan-offers"), api("/v1/admin/loan-applications")]);
    const tot = apps.totals;
    content.innerHTML = '<div class="kpi-grid">' + statTile(t("adminLoans.issuedCount"), tot.issued_count) + statTile(t("adminLoans.issuedAmount"), money(tot.issued_amount)) + statTile(t("adminLoans.commission"), money(tot.commission)) + statTile(t("adminLoans.commissionMonth"), money(tot.commission_this_month)) + "</div>" +
      panel(t("adminLoans.appsTitle"), t("adminLoans.appsText"), apps.items.length ? apps.items.map(a => '<article class="invoice-card"><div class="invoice-top"><div><h3>' + esc(a.company_name) + "</h3><small>" + esc(a.applicant_name || "") + (a.contact_phone ? ' · <a href="tel:' + esc(a.contact_phone) + '">' + esc(a.contact_phone) + "</a>" : "") + "</small></div>" + '<span class="pill">' + esc(I18N.label("loanStatus", a.status)) + "</span></div>" +
        "<p><strong>" + esc(a.bank_name) + " · " + esc(a.product_name) + "</strong> — " + esc(money(a.amount_requested)) + ", " + esc(t("fin.months", { n: a.term_months })) + (a.purpose ? " · " + esc(a.purpose) : "") + "</p>" +
        '<p class="muted">' + esc(t("adminLoans.snapshot", { revenue: money(a.snapshot.metrics.avg_monthly_revenue), profit: money(a.snapshot.metrics.avg_monthly_profit), months: a.snapshot.metrics.history_months })) + "</p>" +
        (a.status === "issued" ? '<p class="demo-note">' + esc(t("adminLoans.issuedLine", { amount: money(a.amount_issued), commission: money(a.commission_kzt), rate: String(Math.round(a.commission_rate * 10000) / 100).replace(".", ",") })) + "</p>" : "") +
        '<form class="inline-form" data-loan-status="' + esc(a.id) + '"><label class="field"><span>' + esc(t("adminLoans.status")) + '</span><select name="status">' + LOAN_STATUSES.map(st => option(st, I18N.label("loanStatus", st), st === a.status)).join("") + '</select></label>' +
        '<label class="field"><span>' + esc(t("adminLoans.amountIssued")) + '</span><input name="amount_issued" type="number" min="1" step="1" value="' + esc(a.amount_issued || "") + '"></label><label class="field"><span>' + esc(t("adminLoans.note")) + '</span><input name="bank_note" maxlength="1000"></label><button class="outline-button">' + esc(t("biz.save")) + "</button></form></article>").join("") : '<p class="muted">' + esc(t("adminLoans.noApps")) + "</p>") +
      panel(t("adminLoans.offersTitle"), t("adminLoans.offersText"), offers.items.map(o => '<div class="list-row"><div><strong>' + esc(o.bank_name) + " · " + esc(o.product_name) + "</strong><p>" + esc(t("fin.requirements", { revenue: money(o.min_monthly_revenue), months: o.min_history_months })) + "</p><small>" + esc(t("adminLoans.commissionRate", { rate: String(Math.round(o.commission_rate * 10000) / 100).replace(".", ",") })) + " · " + esc(o.status === "active" ? t("adminLoans.active") : t("adminLoans.hidden")) + '</small></div><button type="button" class="outline-button" data-offer-toggle="' + esc(o.id) + '" data-to="' + (o.status === "active" ? "hidden" : "active") + '">' + esc(o.status === "active" ? t("adminLoans.hide") : t("adminLoans.show")) + "</button></div>").join("") +
        '<form id="loan-offer-form" class="app-form"><h3>' + esc(t("adminLoans.newOffer")) + "</h3>" + field(t("adminLoans.bank"), "bank_name", "", "text", 'required minlength="2" maxlength="120"') + field(t("adminLoans.product"), "product_name", "", "text", 'required minlength="2" maxlength="160"') + area(t("adminLoans.description"), "description", "") +
        field(t("adminLoans.rate"), "rate_from", "", "number", 'min="0" max="100" step="0.1"') + field(t("adminLoans.amountMin"), "amount_min", "", "number", 'min="1" step="1"') + field(t("adminLoans.amountMax"), "amount_max", "", "number", 'min="1" step="1"') + field(t("adminLoans.termMax"), "term_months_max", "", "number", 'min="1" max="360" step="1"') +
        field(t("adminLoans.minRevenue"), "min_monthly_revenue", "0", "number", 'min="0" step="1" required') + field(t("adminLoans.minHistory"), "min_history_months", "3", "number", 'min="0" max="60" step="1" required') +
        '<label class="consent-field"><input type="checkbox" name="require_profit" value="yes"> <span>' + esc(t("adminLoans.requireProfit")) + "</span></label>" + field(t("adminLoans.commissionField"), "commission_pct", "", "number", 'min="0" max="20" step="0.01" required') +
        '<button class="primary-button">' + esc(t("adminLoans.add")) + "</button></form>");
    const num = (f, k) => f.get(k) === "" || f.get(k) == null ? null : Number(f.get(k));
    document.querySelector("#loan-offer-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      try {
        await api("/v1/admin/loan-offers", { method: "POST", body: JSON.stringify({ bank_name: String(f.get("bank_name")).trim(), product_name: String(f.get("product_name")).trim(), description: String(f.get("description") || "").trim() || null,
          rate_from: num(f, "rate_from"), amount_min: num(f, "amount_min"), amount_max: num(f, "amount_max"), term_months_max: num(f, "term_months_max"), min_monthly_revenue: num(f, "min_monthly_revenue") || 0, min_history_months: num(f, "min_history_months") || 0,
          require_profit: f.get("require_profit") === "yes", commission_rate: Math.round((num(f, "commission_pct") || 0) * 100) / 10000 }) });
        await adminLoans(); status(t("adminLoans.added"));
      } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-offer-toggle]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/admin/loan-offers/" + encodeURIComponent(b.dataset.offerToggle), { method: "PATCH", body: JSON.stringify({ status: b.dataset.to }) }); await adminLoans(); status(t("biz.saved")); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("[data-loan-status]").forEach(form => form.addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(form);
      try { await api("/v1/admin/loan-applications/" + encodeURIComponent(form.dataset.loanStatus), { method: "PATCH", body: JSON.stringify({ status: String(f.get("status")), amount_issued: f.get("amount_issued") ? Number(f.get("amount_issued")) : null, bank_note: String(f.get("bank_note") || "").trim() || null }) }); await adminLoans(); status(t("biz.saved")); } catch (x) { status(x.message, true); }
    }));
  }

  // ---------- Learning for non-members: catalog with locks and the AI academy ----------
  async function learnGuest(access) {
    const [d, prods] = await Promise.all([api("/v1/learn/courses"), api("/v1/learn/products").catch(() => ({ items: [] }))]);
    await Promise.all([loadCovers(), loadFreeBooks()]);
    const allItems = d.items.slice();
    d.items = await sortVoicedFirst(scoped(d.items));
    const owned = new Set(access.tracks || []);
    const offer = (prods.items || []).map(pr => {
      const o = pr.my_order;
      const state = owned.has(pr.track) ? '<p class="demo-note">' + esc(t("academy.owned")) + "</p>"
        : o && o.status === "pending" ? '<div class="demo-note"><strong>' + esc(t("academy.orderTitle", { number: o.order_number, amount: money(o.amount_kzt) })) + "</strong><p>" + esc(prods.payment_instructions) + "</p>" +
            (o.marked_paid_at ? "<p><strong>" + esc(t("academy.checking")) + "</strong></p>" : '<form class="inline-form" data-order-paid="' + esc(o.id) + '"><label class="field"><span>' + esc(t("academy.payerNote")) + '</span><input name="note" maxlength="300"></label><button class="primary-button">' + esc(t("academy.iPaid")) + "</button></form>") + "</div>"
        : pr.track === "ai-academy" ? '<p class="access-alt">' + esc(t("access.aiYear")) + "</p>" + residentBox() // sold only inside the online year
        : priceBox({ old: PRODUCT_OLD[pr.slug] || oldFor(pr.price_kzt), price: pr.price_kzt, item: pr.title, buy: pr.slug });
      return '<section class="academy-card"><p class="eyebrow">' + esc(t("academy.eyebrow")) + "</p><h2>" + esc(pr.title) + "</h2><p>" + esc(pr.description || "") + '</p><p class="academy-meta">' + esc(t("academy.meta", { courses: pr.course_count, lessons: pr.lesson_count })) + "</p>" + state + "</section>";
    }).join("");
    const draw = () => {
    const list = d.items.filter(catalogMatch);
    const cards = list.map(c => '<article class="invoice-card course-card' + (c.locked ? " locked" : "") + '">' + courseCover(c) + '<div class="invoice-top"><div><span class="pill">' + esc(I18N.label("courseCategory", c.category)) + "</span>" + (I18N.getLocale() === "kk" && !c.translated ? ' <span class="pill muted-pill">' + esc(t("learn.ruOnly")) + "</span>" : "") + (c.is_free ? ' <span class="pill free-pill">' + esc(t("academy.free")) + "</span>" : "") + "<h3>" + (c.locked ? ic("lock", "ic-inline") + " " : "") + esc(c.title) + '</h3><small>' +
      esc(t("learn.meta", { lessons: c.lesson_count, minutes: c.duration_min })) + "</small></div></div><p>" + esc(c.description || "") + "</p>" +
      (c.locked && c.preview ? '<p class="muted">' + esc(t("learn.previewNote", { n: d.free_lessons || 2 })) + '</p><div class="receipt-actions"><button class="primary-button" data-course="' + esc(c.slug) + '">' + esc(t("learn.previewStart")) + "</button></div>"
      : c.locked ? '<p class="muted">' + esc(t(c.track ? "academy.lockedTrack" : "academy.lockedMembers")) + "</p>" : progressBar(c.completed_count, c.lesson_count) + '<div class="receipt-actions"><button class="primary-button" data-course="' + esc(c.slug) + '">' + esc(t(c.completed_count ? "learn.continue" : "learn.start")) + "</button></div>") + "</article>").join("");
    // Without paid access the academy offer opens the page; the talent test card goes above it so it stays visible (owner, 06.12).
    content.innerHTML = (catalogScope === "books" ? "" : topTiles(allItems.filter(c => UNI_COURSES.includes(c.slug)), coverManifest || {}) + restoFeature()) + offer + '<div class="card-cta"><div><strong>' + esc(t("academy.membersTitle")) + "</strong><p>" + esc(t("academy.membersText")) + '</p></div><button type="button" class="primary-button" data-view="membership">' + esc(t("academy.membersCta")) + "</button></div>" +
      (catalogScope === "books" ? bookShelf(d.items) : libraryHome(allItems, { noTalent: true }) + testsTeaser()) + panel(t(catalogScope === "books" ? "books.section" : "learn.section"), t(catalogScope === "books" ? "books.sectionText" : "academy.catalogText"), catalogTools(d.items) + '<div class="course-grid">' + (cards || '<p class="muted">' + esc(t(d.items.length ? "learn.nothingFound" : "learn.empty")) + "</p>") + "</div>") +
      panel(t("learn.noAccessTitle"), t("learn.noAccessText"), joinForm());
    wireJoin(learn);
    wireCatalog(draw);
    content.querySelectorAll("[data-course]").forEach(b => b.addEventListener("click", () => { learnCourse = b.dataset.course; render("course"); }));
    if (catalogScope === "books") driftShelf(); else wireLibraryHome(draw, allItems);
    content.querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/learn/products/" + encodeURIComponent(b.dataset.buy) + "/orders", { method: "POST", body: JSON.stringify({}) }); await learn(); status(t("academy.ordered")); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("[data-order-paid]").forEach(form => form.addEventListener("submit", async e => {
      e.preventDefault();
      const note = String(new FormData(form).get("note") || "").trim() || null;
      try { await api("/v1/learn/orders/" + encodeURIComponent(form.dataset.orderPaid) + "/paid", { method: "POST", body: JSON.stringify({ note }) }); await learn(); status(t("academy.paidSent")); } catch (x) { status(x.message, true); }
    }));    };
    draw();
  }

  async function adminLearningOrders() {
    const d = await api("/v1/admin/learning-orders");
    const myRoles = await loadRoles(), isAdmin = myRoles.includes("admin");
    const gifts = myRoles.some(r => ["admin", "billing_admin", "sales"].includes(r)) ? await api("/v1/admin/phone-gifts").catch(() => null) : null;
    const offers = gifts ? await api("/v1/admin/gift-offers").catch(() => null) : null;
    const offerPanel = offers ? panel(t("adminOffer.title"), t("adminOffer.text"), '<div class="kpi-grid">' + statTile(t("adminOffer.today"), offers.auto_today) + statTile(t("adminOffer.total"), offers.auto_total) + statTile(t("adminOffer.listed"), offers.offered) + "</div>" +
      '<form class="app-form" data-offer-form><label class="field"><span>' + esc(t("adminOffer.phones")) + '</span><textarea name="phones" rows="4" required minlength="5" inputmode="tel" placeholder="+7 707 000 00 00"></textarea></label><button class="outline-button">' + esc(t("adminOffer.submit")) + '</button></form>' +
      (offers.manual.length ? "<h3>" + esc(t("adminOffer.manual")) + '</h3><ul class="plain-list">' + offers.manual.map(m => "<li>" + esc(m.phone) + " · «" + esc(m.message) + "» · " + esc(date(m.created_at)) + "</li>").join("") + "</ul>" : "")) : "";
    const giftPanel = gifts ? panel(t("adminGift.title"), t("adminGift.text"), '<form class="app-form" data-gift-form><label class="field"><span>' + esc(t("adminGift.phones")) + '</span><textarea name="phones" rows="5" required minlength="5" inputmode="tel" placeholder="+7 707 000 00 00"></textarea></label>' +
      '<label class="field"><span>' + esc(t("adminGift.days")) + '</span><select name="days"><option value="365">' + esc(t("adminGift.d365")) + '</option><option value="90">' + esc(t("adminGift.d90")) + '</option><option value="30">' + esc(t("adminGift.d30")) + "</option></select></label>" +
      '<button class="primary-button">' + esc(t("adminGift.submit")) + '</button></form><p class="muted" data-gift-result></p><p><strong>' + esc(t("adminGift.active", { n: gifts.active })) + "</strong></p>" +
      (gifts.items.length ? '<ul class="plain-list">' + gifts.items.slice(0, 30).map(g => "<li>" + esc(g.phone) + " · " + esc(t(g.signed_in ? "adminGift.signed" : "adminGift.notSigned")) + " · " + esc(t("adminGift.until", { date: date(g.expires_at) })) + "</li>").join("") + "</ul>" : "")) : "";
    content.innerHTML = giftPanel + offerPanel + '<div class="kpi-grid">' + statTile(t("adminOrders.paid"), d.totals.paid_count, money(d.totals.paid_amount)) + statTile(t("adminOrders.pending"), d.totals.pending_count) + "</div>" +
      panel(t("adminOrders.productsTitle"), t("adminOrders.productsText"), d.products.map(pr => '<form class="inline-form" data-product="' + esc(pr.slug) + '"><strong>' + esc(pr.title) + "</strong>" +
        '<label class="field"><span>' + esc(t("adminOrders.price")) + '</span><input name="price" type="number" min="1000" step="1000" value="' + esc(pr.price_kzt) + '"' + (isAdmin ? "" : " disabled") + "></label>" + (isAdmin ? '<button class="outline-button">' + esc(t("biz.save")) + "</button>" : "") + "</form>").join("")) +
      panel(t("adminOrders.title"), t("adminOrders.text"), d.items.length ? d.items.map(o => '<article class="invoice-card' + (o.status === "pending" && o.marked_paid_at ? " task-card overdue" : "") + '"><div class="invoice-top"><div><h3>' + esc(o.order_number) + " · " + esc(money(o.amount_kzt)) + "</h3><small>" + esc(o.buyer_name || "") + (o.buyer_email && o.buyer_email !== o.buyer_name ? " · " + esc(o.buyer_email) : "") + " · " + esc(o.product_title) + '</small></div><span class="pill">' + esc(I18N.label("orderStatus", o.status)) + "</span></div>" +
        (o.marked_paid_at ? "<p>" + esc(t("adminOrders.markedPaid", { date: date(o.marked_paid_at) })) + (o.payer_note ? " — " + esc(o.payer_note) : "") + "</p>" : "") +
        (o.buyer_is_member ? "" : '<p class="muted">' + esc(t("adminOrders.notMember")) + "</p>") +
        (o.status === "pending" ? '<div class="receipt-actions"><button class="primary-button" data-order-act="confirm" data-id="' + esc(o.id) + '">' + esc(t("adminOrders.confirm")) + '</button><button class="outline-button" data-order-act="cancel" data-id="' + esc(o.id) + '">' + esc(t("adminOrders.cancel")) + "</button></div>" : "") + "</article>").join("") : '<p class="muted">' + esc(t("adminOrders.empty")) + "</p>");
    content.querySelector("[data-gift-form]")?.addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      try {
        const r = await api("/v1/admin/phone-gifts", { method: "POST", body: JSON.stringify({ phones: String(f.get("phones") || ""), days: Number(f.get("days")) || 365 }) });
        await adminLearningOrders();
        const out = t("adminGift.done", { n: r.opened }) + (r.invalid.length ? " " + t("adminGift.invalid", { list: r.invalid.join(", ") }) : "");
        const el = content.querySelector("[data-gift-result]"); if (el) el.textContent = out;
        status(out, !r.opened);
      } catch (x) { status(x.message, true); }
    });
    content.querySelector("[data-offer-form]")?.addEventListener("submit", async e => {
      e.preventDefault();
      try {
        const r = await api("/v1/admin/gift-offers", { method: "POST", body: JSON.stringify({ phones: String(new FormData(e.target).get("phones") || "") }) });
        await adminLearningOrders();
        status(t("adminOffer.done", { n: r.added, k: r.known }) + (r.invalid.length ? " " + t("adminGift.invalid", { list: r.invalid.join(", ") }) : ""), !r.added && !r.known);
      } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-product]").forEach(form => form.addEventListener("submit", async e => {
      e.preventDefault();
      try { await api("/v1/admin/learning-products/" + encodeURIComponent(form.dataset.product), { method: "PATCH", body: JSON.stringify({ price_kzt: Number(new FormData(form).get("price")) }) }); await adminLearningOrders(); status(t("biz.saved")); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("[data-order-act]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/admin/learning-orders/" + encodeURIComponent(b.dataset.id) + "/" + b.dataset.orderAct, { method: "POST", body: JSON.stringify({}) }); await adminLearningOrders(); status(t(b.dataset.orderAct === "confirm" ? "adminOrders.confirmed" : "adminOrders.cancelled")); } catch (x) { status(x.message, true); }
    }));
  }

  // ---------- Lesson figures (charts and posters instead of video) ----------
  // Funnel stages: blues dark enough for white labels (contrast ≥ 4.5:1).
  const FUNNEL_BLUES = ["#0b3d82", "#0f4fa8", "#1258b8", "#1462cc", "#1468d8", "#1b6fd6"];
  const FIG_COLORS = ["#1877f2", "#e8710a", "#2e9e5b", "#9b51e0", "#d93f5c", "#0aa5b8", "#8a6d00"];
  const figNum = (v, unit) => unit === "₸" ? money(v) : (unit === "%" ? String(v).replace(".", ",") + "%" : Number(v).toLocaleString(I18N.getLocale() === "en" ? "en-US" : "ru-RU"));
  function renderFigure(f) {
    const items = Array.isArray(f.items) ? f.items : [];
    const summary = items.map(i => i.label + (i.value != null ? ": " + (typeof i.value === "number" ? figNum(i.value, f.unit) : i.value) : "")).join("; ");
    let body = "";
    if (f.type === "bars" || f.type === "funnel") {
      const max = Math.max(1, ...items.map(i => Number(i.value) || 0));
      body = '<div class="fig-rows fig-rows-' + f.type + '" role="img" aria-label="' + esc(f.title + ". " + summary) + '"><div aria-hidden="true">' + items.map((i, k) => {
        const w = Math.max(3, Math.round((Number(i.value) || 0) / max * 100));
        const conv = f.type === "funnel" && k > 0 && items[k - 1].value ? " · " + Math.round(i.value / items[k - 1].value * 100) + "%" : "";
        const color = f.type === "funnel" ? FUNNEL_BLUES[Math.min(k, FUNNEL_BLUES.length - 1)] : FIG_COLORS[k % FIG_COLORS.length];
        return '<div class="fig-row"><div class="fig-row-label">' + esc(i.label) + '</div><div class="fig-row-track"><span class="fig-row-bar" style="width:' + w + "%;background:" + color + '"></span></div><div class="fig-row-value">' + esc(figNum(i.value, f.unit) + conv) + "</div></div>";
      }).join("") + "</div></div>";
    } else if (f.type === "pie") {
      const total = items.reduce((a, i) => a + (Number(i.value) || 0), 0) || 1;
      let a0 = -Math.PI / 2;
      const arcs = items.map((i, k) => {
        const a1 = a0 + (Number(i.value) || 0) / total * Math.PI * 2;
        const large = a1 - a0 > Math.PI ? 1 : 0, r = 80, cx = 100, cy = 100;
        const d = "M" + (cx + r * Math.cos(a0)).toFixed(2) + " " + (cy + r * Math.sin(a0)).toFixed(2) + " A" + r + " " + r + " 0 " + large + " 1 " + (cx + r * Math.cos(a1 - 0.0001)).toFixed(2) + " " + (cy + r * Math.sin(a1 - 0.0001)).toFixed(2);
        a0 = a1;
        return '<path d="' + d + '" fill="none" stroke="' + FIG_COLORS[k % FIG_COLORS.length] + '" stroke-width="34"></path>';
      }).join("");
      body = '<div class="fig-pie"><svg class="fig-donut" viewBox="0 0 200 200" role="img" aria-label="' + esc(f.title + ". " + summary) + '">' + arcs + "</svg><ul class=\"fig-legend\">" +
        items.map((i, k) => '<li><span class="fig-dot" style="background:' + FIG_COLORS[k % FIG_COLORS.length] + '" aria-hidden="true"></span>' + esc(i.label) + " — <strong>" + Math.round((Number(i.value) || 0) / total * 100) + "%</strong></li>").join("") + "</ul></div>";
    } else if (f.type === "steps") {
      body = '<ol class="fig-steps">' + items.map(i => '<li><strong>' + esc(i.label) + "</strong>" + (i.text ? "<span>" + esc(i.text) + "</span>" : "") + "</li>").join("") + "</ol>";
    } else if (f.type === "compare") {
      const col = (side, cls) => '<div class="fig-col ' + cls + '"><h4>' + esc(side.title || "") + "</h4><ul>" + (side.points || []).map(x => "<li>" + esc(x) + "</li>").join("") + "</ul></div>";
      body = '<div class="fig-compare">' + col(f.left || {}, "left") + col(f.right || {}, "right") + "</div>";
    } else if (f.type === "table") {
      const cols = Array.isArray(f.columns) ? f.columns : [], rows = Array.isArray(f.rows) ? f.rows : [];
      body = '<div class="table-scroll"><table class="data-table fig-table"><thead><tr>' + cols.map(h => '<th scope="col">' + esc(h) + "</th>").join("") + "</tr></thead><tbody>" +
        rows.map(r => "<tr>" + r.map((v, k) => (k ? "<td>" : '<th scope="row">') + esc(v) + (k ? "</td>" : "</th>")).join("") + "</tr>").join("") + "</tbody></table></div>";
    } else if (f.type === "mistakes") {
      body = '<ul class="fig-mistakes">' + items.map(i => '<li><div class="fig-wrong"><span aria-hidden="true">✕</span><span class="sr-only">' + esc(t("fig.wrong")) + ": </span>" + esc(i.label) + '</div><div class="fig-right"><span aria-hidden="true">✓</span><span class="sr-only">' + esc(t("fig.right")) + ": </span>" + esc(i.text) + "</div></li>").join("") + "</ul>";
    } else if (f.type === "kpi") {
      body = '<div class="fig-kpis">' + items.map((i, k) => '<div class="fig-kpi" style="border-top-color:' + FIG_COLORS[k % FIG_COLORS.length] + '"><strong>' + esc(String(i.value)) + "</strong><span>" + esc(i.label) + "</span></div>").join("") + "</div>";
    } else return "";
    return '<figure class="lesson-figure fig-' + esc(f.type) + '"><figcaption class="fig-title">' + esc(f.title) + "</figcaption>" + body + (f.caption ? '<p class="muted fig-caption">' + esc(f.caption) + "</p>" : "") + "</figure>";
  }

  // ---------- Lesson test ----------
  function lessonQuizView(l, ex) {
    const box = document.querySelector("#lesson-quiz");
    const best = ex.best;
    box.innerHTML = '<section class="lesson-box quiz-box" aria-labelledby="quiz-title"><h3 id="quiz-title">' + esc(t("quiz.title")) + '</h3><p class="muted">' + esc(t("quiz.rules", { need: ex.pass_mark, total: ex.quiz.length })) + "</p>" +
      (best ? '<p class="demo-note">' + esc(t(best.passed ? "quiz.bestPassed" : "quiz.bestFailed", { correct: best.correct, total: best.total })) + "</p>" : "") +
      '<form id="quiz-form" class="app-form">' + ex.quiz.map((q, i) => '<fieldset class="quiz-q" data-q="' + i + '"><legend>' + (i + 1) + ". " + esc(q.question) + "</legend>" +
        q.options.map((o, k) => '<label class="quiz-option"><input type="radio" name="q' + i + '" value="' + k + '" required> <span>' + esc(o) + "</span></label>").join("") + '<p class="quiz-explain" hidden></p></fieldset>').join("") +
      '<button class="primary-button">' + esc(t("quiz.submit")) + '</button></form><div id="quiz-result" aria-live="polite"></div></section>';
    const form = box.querySelector("#quiz-form");
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(form);
      const answers = ex.quiz.map((_, i) => Number(f.get("q" + i)));
      try {
        const r = await api("/v1/learn/lessons/" + encodeURIComponent(l.id) + "/quiz", { method: "POST", body: JSON.stringify({ answers }) });
        r.results.forEach((res, i) => {
          const fs = form.querySelector('[data-q="' + i + '"]');
          fs.classList.toggle("right", res.correct); fs.classList.toggle("wrong", !res.correct);
          fs.querySelectorAll(".quiz-option").forEach((lab, k) => lab.classList.toggle("is-correct", k === res.correct_option));
          const ex2 = fs.querySelector(".quiz-explain");
          ex2.hidden = false;
          ex2.textContent = (res.correct ? "✓ " + t("quiz.right") : "✗ " + t("quiz.wrong", { answer: ex.quiz[i].options[res.correct_option] })) + (res.explanation ? " " + res.explanation : "");
        });
        const out = box.querySelector("#quiz-result");
        out.innerHTML = '<p class="demo-note quiz-score ' + (r.passed ? "passed" : "failed") + '"><strong>' + esc(t(r.passed ? "quiz.passed" : "quiz.failed", { correct: r.correct, total: r.total, need: r.pass_mark })) + "</strong></p>" +
          (r.passed ? (l.next_lesson_id ? '<button type="button" class="primary-button" data-go-lesson="' + esc(l.next_lesson_id) + '">' + esc(t("learn.next")) + "</button>" : '<button type="button" class="primary-button" id="quiz-to-course">' + esc(t("quiz.toCourse")) + "</button>")
            : '<button type="button" class="outline-button" id="quiz-retry">' + esc(t("quiz.retry")) + "</button>");
        out.querySelector("[data-go-lesson]")?.addEventListener("click", ev => { learnLesson = ev.currentTarget.dataset.goLesson; render("lesson"); window.scrollTo(0, 0); });
        out.querySelector("#quiz-to-course")?.addEventListener("click", () => render("course"));
        out.querySelector("#quiz-retry")?.addEventListener("click", () => { lessonQuizView(l, ex); document.querySelector("#quiz-title").scrollIntoView(); });
        status(t(r.passed ? "quiz.passedShort" : "quiz.failedShort"));
        if (r.passed && r.share) setTimeout(() => studentShare(r.share), 700);
      } catch (x) { status(x.message, true); }
    });
  }

  // ---------- «Я учусь в Friends» (T255): story card with the module takeaway and a QR of the learner's personal link ----------
  const studentLink = code => SITE_URL + "/live/?ref=" + encodeURIComponent(code);
  function wrapLines(ctx, text, maxWidth, maxLines) {
    const words = String(text || "").split(/\s+/).filter(Boolean), lines = [];
    let line = "";
    for (const w of words) {
      const next = line ? line + " " + w : w;
      if (ctx.measureText(next).width <= maxWidth || !line) line = next; else { lines.push(line); line = w; }
      if (lines.length === maxLines) break;
    }
    if (lines.length < maxLines && line) lines.push(line);
    if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
      let last = lines[maxLines - 1];
      while (last && ctx.measureText(last + "…").width > maxWidth) last = last.slice(0, -1);
      lines[maxLines - 1] = last.replace(/[\s,.;:]+$/, "") + "…";
    }
    return lines;
  }
  /** Draws the 1080×1920 story card on a canvas; the QR is drawn module by module (no external service). */
  function drawStudentCard(canvas, sh, showName) {
    const W = 1080, H = 1920, ctx = canvas.getContext("2d");
    canvas.width = W; canvas.height = H;
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#1877f2"); g.addColorStop(1, "#0b3d91");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.beginPath(); ctx.arc(W - 80, 260, 340, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(90, H - 520, 260, 0, Math.PI * 2); ctx.fill();
    const F = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
    ctx.fillStyle = "#fff"; ctx.font = "800 84px " + F; ctx.fillText("friends.", 96, 190);
    ctx.font = "700 40px " + F; ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillText(t("stuShare.eyebrow").toUpperCase(), 96, 330);
    ctx.fillStyle = "#fff"; ctx.font = "800 64px " + F;
    let y = 430;
    for (const ln of wrapLines(ctx, sh.course_title, W - 192, 2)) { ctx.fillText(ln, 96, y); y += 78; }
    ctx.font = "600 38px " + F; ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fillText(t("stuShare.module", { n: sh.module_no }), 96, y + 10);
    // takeaway card
    ctx.font = "700 52px " + F;
    const tLines = wrapLines(ctx, sh.takeaway, W - 288, 6);
    const cardY = y + 70, cardH = Math.max(330, 230 + tLines.length * 66);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(72, cardY, W - 144, cardH, 40); else ctx.rect(72, cardY, W - 144, cardH); ctx.fill();
    ctx.fillStyle = "#1877f2"; ctx.font = "800 120px Georgia, serif"; ctx.fillText("“", 112, cardY + 130);
    ctx.fillStyle = "#65676b"; ctx.font = "700 32px " + F; ctx.fillText(t("stuShare.takeawayLabel"), 196, cardY + 92);
    ctx.fillStyle = "#050505"; ctx.font = "700 52px " + F;
    let ty = cardY + 190;
    for (const ln of tLines) { ctx.fillText(ln, 144, ty); ty += 66; }
    if (showName && sh.name) { ctx.fillStyle = "#fff"; ctx.font = "700 44px " + F; ctx.fillText(sh.name, 96, cardY + cardH + 90); }
    // QR block
    const qrSize = 360, qx = W - 96 - qrSize - 40, qy = H - 96 - qrSize - 40;
    ctx.fillStyle = "#fff";
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(qx, qy, qrSize + 80, qrSize + 80, 32); else ctx.rect(qx, qy, qrSize + 80, qrSize + 80); ctx.fill();
    try {
      const q = window.qrcode(0, "M"); q.addData(studentLink(sh.code)); q.make();
      const n = q.getModuleCount(), cell = qrSize / n;
      ctx.fillStyle = "#050505";
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(Math.floor(qx + 40 + c * cell), Math.floor(qy + 40 + r * cell), Math.ceil(cell), Math.ceil(cell));
    } catch { /* card without QR still has the link text */ }
    ctx.fillStyle = "#fff"; ctx.font = "800 50px " + F;
    let cy = qy + 70;
    for (const ln of wrapLines(ctx, t("stuShare.cta"), qx - 140, 4)) { ctx.fillText(ln, 96, cy); cy += 62; }
    ctx.font = "600 34px " + F; ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillText(t("stuShare.free"), 96, cy + 20);
    ctx.fillText("friendscommunity.kz/live", 96, qy + qrSize + 60);
  }
  async function studentShare(sh) {
    const link = studentLink(sh.code);
    const dlg = authDialog('<div class="stu-share"><h3>' + esc(t("stuShare.title")) + '</h3><p class="muted">' + esc(t("stuShare.text")) + '</p>' +
      '<canvas class="stu-canvas" width="1080" height="1920" role="img" aria-label="' + esc(t("stuShare.aria", { course: sh.course_title })) + '"></canvas>' +
      (sh.name ? '<label class="quiz-option"><input type="checkbox" data-stu-name checked> <span>' + esc(t("stuShare.showName")) + "</span></label>" : "") +
      '<p class="muted stu-stats" data-stu-stats></p>' +
      '<div class="auth-actions auth-actions-col">' + (navigator.share ? '<button type="button" class="primary-button" data-stu-share>' + esc(t("stuShare.share")) + "</button>" : "") +
      '<button type="button" class="' + (navigator.share ? "outline-button" : "primary-button") + '" data-stu-dl>' + esc(t("stuShare.download")) + '</button>' +
      '<button type="button" class="outline-button" data-stu-copy>' + esc(t("stuShare.copy")) + '</button>' +
      '<button type="button" class="text-button" data-stu-x>' + esc(t("stuShare.later")) + "</button></div></div>");
    const canvas = dlg.q(".stu-canvas"), nameBox = dlg.q("[data-stu-name]");
    const draw = () => drawStudentCard(canvas, sh, !nameBox || nameBox.checked);
    draw();
    nameBox?.addEventListener("change", draw);
    const blob = () => new Promise(res => canvas.toBlob(b => res(b), "image/png"));
    const filename = "friends-" + (sh.course_slug || "learning") + "-" + sh.module_no + ".png";
    dlg.q("[data-stu-x]").addEventListener("click", dlg.close);
    dlg.root.addEventListener("click", e => { if (e.target === dlg.root) dlg.close(); });
    dlg.q("[data-stu-copy]").addEventListener("click", async () => { try { await navigator.clipboard.writeText(link); status(t("tests.copied")); } catch { status(link); } });
    dlg.q("[data-stu-dl]").addEventListener("click", async () => {
      try {
        const b = await blob();
        const url = URL.createObjectURL(b);
        const a = document.createElement("a"); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      } catch { status(t("cert.downloadFailed"), true); }
    });
    dlg.q("[data-stu-share]")?.addEventListener("click", async () => {
      try {
        const b = await blob(), file = new File([b], filename, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text: t("stuShare.shareText") + " " + link });
        else await navigator.share({ url: link, text: t("stuShare.shareText") });
      } catch { /* cancelled */ }
    });
    try {
      const r = await api("/v1/me/learning/referral");
      const el = dlg.q("[data-stu-stats]");
      if (el && (r.visits || r.signups)) el.textContent = t("stuShare.stats", { visits: r.visits, signups: r.signups });
      // T255 reward: the first visit by the personal link opens the 3rd lesson of every course (non-members only)
      if (el && r.bonus_applies) el.insertAdjacentHTML("afterend", '<p class="stu-bonus" data-stu-bonus>' + esc(t(r.bonus_lesson ? "stuShare.bonusOpen" : "stuShare.bonus")) + "</p>");
    } catch { /* counter is optional */ }
  }

  // ---------- Course certificate ----------
  // The certificate's QR opens /live/?cert=<code>.<course>&ref=<code>: anyone can check it, and a visit or sign-up
  // from it counts for the learner (the «fr-stu-…» code, T255).
  const certLink = (code, slug) => SITE_URL + "/live/?cert=" + encodeURIComponent(code + "." + slug) + "&ref=" + encodeURIComponent(code);
  function certQr(url, x, y, size) {
    if (!url || !window.qrcode) return "";
    try {
      const q = window.qrcode(0, "M"); q.addData(url); q.make();
      const n = q.getModuleCount(), m = size / (n + 2);
      let d = "";
      for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (q.isDark(r, col)) d += "M" + ((col + 1) * m).toFixed(2) + " " + ((r + 1) * m).toFixed(2) + "h" + m.toFixed(2) + "v" + m.toFixed(2) + "h-" + m.toFixed(2) + "z";
      return '<g transform="translate(' + x + " " + y + ')"><rect width="' + size + '" height="' + size + '" fill="#fff"/><path d="' + d + '" fill="#050505"/></g>';
    } catch { return ""; }
  }
  /** Public check of a certificate opened from its QR, signed in or not. */
  async function openPublicCert(code, slug) {
    let c = null;
    try { c = await api("/v1/public/certificates/" + encodeURIComponent(code) + "/" + encodeURIComponent(slug)); } catch { c = null; }
    atrack("open", c ? "cert-public" : "cert-missing");
    const day = c ? new Date(c.completed_at || Date.now()).toLocaleDateString(I18N.getLocale() === "en" ? "en-GB" : (I18N.getLocale() === "kk" ? "kk-KZ" : "ru-RU"), { day: "numeric", month: "long", year: "numeric" }) : "";
    const body = c
      ? '<p class="eyebrow cert-ok">' + esc(t("certPub.eyebrow")) + "</p><h3>" + esc(c.name || t("certPub.noName")) + '</h3><p>' + esc(t("certPub.completed", { course: c.course_title })) + "</p>" +
        '<ul class="cert-pub-facts"><li>' + esc(t("certPub.date", { date: day })) + "</li>" + (c.score_pct != null ? "<li>" + esc(t("cert.score", { pct: c.score_pct })) + "</li>" : "") + "<li>№ " + esc(c.certificate_no) + "</li></ul>" +
        '<p class="muted">' + esc(t("certPub.offer")) + "</p>"
      : "<h3>" + esc(t("certPub.missingTitle")) + '</h3><p class="muted">' + esc(t("certPub.missing")) + "</p>";
    const dlg = authDialog('<div class="cert-pub">' + body + '<div class="auth-actions auth-actions-col"><button type="button" class="primary-button" data-cert-start>' + esc(t("certPub.start")) + '</button><button type="button" class="text-button" data-cert-x>' + esc(t("certPub.close")) + "</button></div></div>");
    dlg.q("[data-cert-x]").addEventListener("click", dlg.close);
    dlg.q("[data-cert-start]").addEventListener("click", () => { atrack("click", "cert-start"); dlg.close(); if (token()) render("learn"); });
  }
  async function certificate() {
    if (mustVerify() && !(await needVerify("cert"))) { active = "learn"; setHeading("learn"); return learn(); }
    if (!learnCourse) { active = "learn"; setHeading("learn"); return learn(); }
    let c;
    try { c = await api("/v1/learn/courses/" + encodeURIComponent(learnCourse) + "/certificate"); }
    catch (e) { if (e.code === "course_not_completed") { content.innerHTML = panel(t("cert.notYetTitle"), t("cert.notYet", { done: e.data?.done ?? 0, total: e.data?.total ?? 0 }), '<button type="button" class="primary-button" data-view="course">' + esc(t("cert.back")) + "</button>"); return; } throw e; }
    const day = new Date(c.completed_at || Date.now()).toLocaleDateString(I18N.getLocale() === "en" ? "en-GB" : (I18N.getLocale() === "kk" ? "kk-KZ" : "ru-RU"), { day: "numeric", month: "long", year: "numeric" });
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" class="cert-svg" role="img" aria-label="' + esc(t("cert.aria", { name: c.name, course: c.course_title })) + '">' +
      '<rect width="800" height="560" rx="24" fill="#ffffff"/><rect x="18" y="18" width="764" height="524" rx="16" fill="none" stroke="#1877f2" stroke-width="4"/>' +
      '<rect x="18" y="18" width="764" height="92" rx="16" fill="#1877f2"/><text x="400" y="76" text-anchor="middle" font-family="system-ui,Segoe UI,Arial" font-size="40" font-weight="700" fill="#fff">friends.</text>' +
      '<text x="400" y="170" text-anchor="middle" font-family="system-ui,Segoe UI,Arial" font-size="18" letter-spacing="4" fill="#65676b">' + esc(t("cert.heading").toUpperCase()) + "</text>" +
      '<text x="400" y="240" text-anchor="middle" font-family="system-ui,Segoe UI,Arial" font-size="40" font-weight="700" fill="#050505">' + esc(c.name) + "</text>" +
      '<text x="400" y="290" text-anchor="middle" font-family="system-ui,Segoe UI,Arial" font-size="18" fill="#65676b">' + esc(t("cert.completed")) + "</text>" +
      '<text x="400" y="336" text-anchor="middle" font-family="system-ui,Segoe UI,Arial" font-size="28" font-weight="700" fill="#1468d8">«' + esc(c.course_title) + "»</text>" +
      (c.score_pct != null ? '<text x="400" y="384" text-anchor="middle" font-family="system-ui,Segoe UI,Arial" font-size="18" fill="#050505">' + esc(t("cert.score", { pct: c.score_pct })) + "</text>" : "") +
      '<line x1="120" y1="456" x2="330" y2="456" stroke="#ced0d4"/><text x="225" y="482" text-anchor="middle" font-family="system-ui,Segoe UI,Arial" font-size="16" fill="#65676b">' + esc(day) + "</text>" +
      '<line x1="470" y1="456" x2="680" y2="456" stroke="#ced0d4"/><text x="575" y="482" text-anchor="middle" font-family="system-ui,Segoe UI,Arial" font-size="16" fill="#65676b">№ ' + esc(c.certificate_no) + "</text>" +
      certQr(c.student_code ? certLink(c.student_code, learnCourse) : "", 680, 122, 96) +
      '<text x="400" y="526" text-anchor="middle" font-family="system-ui,Segoe UI,Arial" font-size="13" fill="#65676b">' + esc(t("cert.footer")) + "</text></svg>";
    const link = c.student_code ? certLink(c.student_code, learnCourse) : "";
    content.innerHTML = '<div class="cert-wrap">' + svg + '</div>' + (link ? '<p class="muted cert-qr-note">' + esc(t("cert.qrNote")) + "</p>" : "") +
      '<div class="receipt-actions"><button type="button" class="primary-button" id="cert-download">' + esc(t("cert.download")) + "</button>" +
      (link ? '<button type="button" class="outline-button" id="cert-copy">' + esc(t("cert.copyLink")) + "</button>" : "") + "</div>";
    document.querySelector("#cert-copy")?.addEventListener("click", async () => {
      try { if (navigator.share) await navigator.share({ url: link, title: t("certPub.eyebrow") }); else { await navigator.clipboard.writeText(link); status(t("tests.copied")); } }
      catch (e) { if (!e || e.name !== "AbortError") status(link); }
    });
    document.querySelector("#cert-download").addEventListener("click", async () => {
      const filename = "friends-certificate-" + c.certificate_no + ".svg";
      // Inside the Claude viewer files are saved through its downloads permission.
      try {
        const dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null;
        if (dl) { await dl.save({ filename, data: new Blob([svg], { type: "image/svg+xml" }) }); return; }
      } catch (e) { if (e && e.code && e.code !== "unavailable") { status(t("cert.downloadFailed"), true); return; } }
      try {
        const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
        const a = document.createElement("a"); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      } catch { status(t("cert.downloadFailed"), true); }
    });
  }

  // ---------- Member pulse: monthly check-in, questions from Friends ----------
  const IN_APP_LINKS = { "/checkin": "checkin", "/polls": "polls", "/events": "events", "/business": "business", "/membership": "membership" };
  const HELP_TOPICS = ["sales", "marketing", "finance", "staff", "legal", "it", "other"];
  const monthName = period => { const [y, m] = String(period).split("-"); return t("month." + Number(m)).toLowerCase() + " " + y; };

  async function checkin() {
    const d = await api("/v1/me/checkin");
    if (!d.eligible) { content.innerHTML = panel(t("checkin.title", { month: monthName(d.period) }), t("checkin.needMembership"), ""); return; }
    const c = d.current || {};
    const radio = (name, value, label, checked) => '<label class="choice-card"><input type="radio" name="' + name + '" value="' + value + '" required' + (checked ? " checked" : "") + "> <span>" + esc(label) + "</span></label>";
    content.innerHTML = panel(t("checkin.title", { month: monthName(d.period) }), t(d.current ? "checkin.editText" : "checkin.text"),
      '<form id="checkin-form" class="app-form">' +
      '<fieldset class="plain-fieldset"><legend>' + esc(t("checkin.mood")) + '</legend><div class="choice-row">' + ["growing", "stable", "hard"].map(v => radio("business_mood", v, t("checkin.moodOpt." + v), c.business_mood === v)).join("") + "</div></fieldset>" +
      '<fieldset class="plain-fieldset"><legend>' + esc(t("checkin.helpQuestion")) + '</legend><div class="choice-row wrap">' + HELP_TOPICS.map(v => '<label class="choice-card"><input type="checkbox" name="help_topics" value="' + v + '"' + ((c.help_topics || []).includes(v) ? " checked" : "") + "> <span>" + esc(I18N.label("helpTopic", v)) + "</span></label>").join("") + "</div>" +
      area(t("checkin.helpText"), "help_text", c.help_text || "") + "</fieldset>" +
      '<fieldset class="plain-fieldset"><legend>' + esc(t("checkin.recommend")) + '</legend><div class="nps-scale">' + Array.from({ length: 11 }, (_, i) => '<label class="nps-option"><input type="radio" name="recommend_score" value="' + i + '" required' + (c.recommend_score === i ? " checked" : "") + '><span>' + i + "</span></label>").join("") +
      '</div><div class="nps-legend"><span>' + esc(t("checkin.npsLow")) + "</span><span>" + esc(t("checkin.npsHigh")) + "</span></div></fieldset>" +
      '<fieldset class="plain-fieldset"><legend>' + esc(t("feedback.renewQuestion")) + '</legend><div class="choice-row">' + ["yes", "maybe", "no"].map(v => radio("renew_intent", v, t("feedback.renew." + v), c.renew_intent === v)).join("") + "</div></fieldset>" +
      area(t("checkin.comment"), "comment", c.comment || "") + '<button class="primary-button">' + esc(t(d.current ? "checkin.update" : "checkin.send")) + "</button></form>" +
      (c.help_status && c.help_status !== "none" ? '<p class="demo-note">' + esc(t("checkin.helpStatus." + c.help_status)) + (c.help_note ? " " + esc(c.help_note) : "") + "</p>" : ""));
    document.querySelector("#checkin-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      try {
        await api("/v1/me/checkin", { method: "POST", body: JSON.stringify({ business_mood: String(f.get("business_mood")), recommend_score: Number(f.get("recommend_score")), renew_intent: String(f.get("renew_intent")),
          help_topics: f.getAll("help_topics").map(String), help_text: String(f.get("help_text") || "").trim() || null, comment: String(f.get("comment") || "").trim() || null }) });
        content.innerHTML = panel(t("checkin.thanksTitle"), t(f.getAll("help_topics").length || String(f.get("help_text") || "").trim() ? "checkin.thanksHelp" : "checkin.thanks"), '<button type="button" class="primary-button" data-view="overview">' + esc(t("feedback.back")) + "</button>");
        status(t("checkin.sent"));
      } catch (x) { status(x.message, true); }
    });
  }

  async function polls() {
    const d = await api("/v1/polls");
    content.innerHTML = panel(t("polls.title"), t("polls.text"), d.items.length ? d.items.map(pl => '<form class="app-form poll-card" data-poll="' + esc(pl.id) + '"><h3>' + esc(pl.question) + "</h3>" +
      (pl.options ? pl.options.map((o, i) => '<label class="quiz-option"><input type="radio" name="option" value="' + i + '" required' + (pl.my_option === i ? " checked" : "") + "> <span>" + esc(o) + "</span></label>").join("")
        : '<label class="field"><span>' + esc(t("polls.yourAnswer")) + '</span><textarea name="text" rows="3" required maxlength="1000">' + esc(pl.my_text || "") + "</textarea></label>") +
      (pl.answered ? '<p class="muted">' + esc(t("polls.answered")) + "</p>" : "") + '<button class="primary-button">' + esc(t(pl.answered ? "polls.change" : "polls.send")) + "</button></form>").join("") : '<p class="muted">' + esc(t("polls.empty")) + "</p>");
    content.querySelectorAll("[data-poll]").forEach(form => form.addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(form);
      const body = f.has("option") ? { option_index: Number(f.get("option")) } : { answer_text: String(f.get("text") || "").trim() };
      try { await api("/v1/polls/" + encodeURIComponent(form.dataset.poll) + "/answer", { method: "POST", body: JSON.stringify(body) }); await polls(); status(t("polls.thanks")); } catch (x) { status(x.message, true); }
    }));
  }

  async function adminPulse() {
    const d = await api("/v1/admin/pulse" + (pulsePeriod ? "?period=" + pulsePeriod : ""));
    const nps = d.nps.score == null ? "—" : (d.nps.score > 0 ? "+" : "") + d.nps.score;
    const help = d.items.filter(x => x.help_status !== "none");
    const row = x => '<article class="invoice-card' + (x.help_status === "new" ? " task-card overdue" : "") + '"><div class="invoice-top"><div><h3>' + esc(x.name) + "</h3><small>" + esc(t("checkin.moodOpt." + x.business_mood)) + " · " + esc(t("pulse.scoreShort", { n: x.recommend_score })) + " · " + esc(t("feedback.renewShort." + x.renew_intent)) +
      (x.whatsapp ? ' · <a href="https://wa.me/' + esc(x.whatsapp.replace("+", "")) + '" target="_blank" rel="noopener noreferrer">WhatsApp</a>' : "") + '</small></div><span class="pill">' + esc(I18N.label("helpStatus", x.help_status)) + "</span></div>" +
      ((x.help_topics || []).length ? "<p><strong>" + esc(t("pulse.helpWith")) + ":</strong> " + esc(x.help_topics.map(v => I18N.label("helpTopic", v)).join(", ")) + "</p>" : "") + (x.help_text ? "<p>" + esc(x.help_text) + "</p>" : "") + (x.comment ? '<p class="muted">' + esc(x.comment) + "</p>" : "") +
      (x.help_status !== "none" ? '<form class="inline-form" data-help="' + esc(x.id) + '"><label class="field"><span>' + esc(t("adminRef.status")) + '</span><select name="help_status">' + ["new", "in_progress", "done"].map(v => option(v, I18N.label("helpStatus", v), v === x.help_status)).join("") + '</select></label><label class="field"><span>' + esc(t("pulse.note")) + '</span><input name="help_note" maxlength="1000" value="' + esc(x.help_note || "") + '"></label><button class="outline-button">' + esc(t("biz.save")) + "</button></form>" : "") + "</article>";
    content.innerHTML = '<form id="pulse-period" class="inline-form"><label class="field"><span>' + esc(t("pulse.month")) + '</span><input type="month" name="period" value="' + esc(d.period) + '"></label><button type="button" class="outline-button" id="pulse-send">' + esc(t("pulse.sendNow")) + "</button></form>" +
      '<div class="kpi-grid">' + statTile(t("pulse.responses"), d.responses + " / " + d.active_members, t("pulse.responsesHint")) + statTile(t("pulse.nps"), nps, t("pulse.npsHint", { p: d.nps.promoters, d: d.nps.detractors })) +
        statTile(t("stats.renewYes"), d.renew.yes, t("pulse.renewHint", { maybe: d.renew.maybe, no: d.renew.no })) + statTile(t("pulse.hard"), d.mood.hard, t("pulse.moodHint", { growing: d.mood.growing, stable: d.mood.stable })) + statTile(t("pulse.helpOpen"), d.help_open) + "</div>" +
      (d.trend.length ? panel(t("pulse.trend"), "", '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("pulse.month")) + '</th><th class="num">' + esc(t("pulse.responses")) + '</th><th class="num">' + esc(t("pulse.nps")) + "</th></tr></thead><tbody>" +
        d.trend.map(x => "<tr><td>" + esc(monthName(x.period)) + '</td><td class="num">' + x.responses + '</td><td class="num">' + (x.nps == null ? "—" : (x.nps > 0 ? "+" : "") + x.nps) + "</td></tr>").join("") + "</tbody></table></div>") : "") +
      panel(t("pulse.helpTitle"), t("pulse.helpText"), help.length ? help.map(row).join("") : '<p class="muted">' + esc(t("pulse.noHelp")) + "</p>") +
      panel(t("pulse.allTitle"), "", d.items.filter(x => x.help_status === "none").map(row).join("") || '<p class="muted">' + esc(t("pulse.noAnswers")) + "</p>");
    document.querySelector("#pulse-period input").addEventListener("change", e => { pulsePeriod = e.target.value || null; adminPulse().catch(x => status(x.message, true)); });
    document.querySelector("#pulse-send").addEventListener("click", async () => {
      try { const r = await api("/v1/admin/pulse/send", { method: "POST", body: JSON.stringify({}) }); status(t("pulse.sent", { n: r.sent, wa: r.whatsapp })); } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-help]").forEach(form => form.addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(form);
      try { await api("/v1/admin/checkins/" + encodeURIComponent(form.dataset.help) + "/help", { method: "PATCH", body: JSON.stringify({ help_status: String(f.get("help_status")), help_note: String(f.get("help_note") || "").trim() || null }) }); await adminPulse(); status(t("biz.saved")); } catch (x) { status(x.message, true); }
    }));
  }
  let pulsePeriod = null;

  async function adminPolls() {
    const d = await api("/v1/admin/polls");
    content.innerHTML = panel(t("adminPolls.newTitle"), t("adminPolls.newText"), '<form id="poll-form" class="app-form">' + field(t("adminPolls.question"), "question", "", "text", 'required minlength="5" maxlength="300"') +
        '<label class="field"><span>' + esc(t("adminPolls.options")) + '</span><textarea name="options" rows="4" placeholder="' + esc(t("adminPolls.optionsHint")) + '"></textarea></label><button class="primary-button">' + esc(t("adminPolls.send")) + "</button></form>") +
      panel(t("adminPolls.results"), t("adminPolls.resultsText", { n: d.active_members }), d.items.length ? d.items.map(pl => {
        const total = Math.max(1, pl.responses);
        return '<article class="invoice-card"><div class="invoice-top"><div><h3>' + esc(pl.question) + "</h3><small>" + esc(t("adminPolls.responses", { n: pl.responses })) + " · " + esc(date(pl.created_at)) + '</small></div><span class="pill">' + esc(pl.status === "open" ? t("adminPolls.open") : t("adminPolls.closed")) + "</span></div>" +
          (pl.options ? '<div class="fig-rows"><div>' + pl.options.map((o, i) => '<div class="fig-row"><div class="fig-row-label">' + esc(o) + '</div><div class="fig-row-track"><span class="fig-row-bar" style="width:' + Math.round(pl.counts[i] / total * 100) + '%;background:#1877f2"></span></div><div class="fig-row-value">' + pl.counts[i] + "</div></div>").join("") + "</div></div>" : "") +
          (pl.texts.length ? '<ul class="poll-texts">' + pl.texts.map(x => "<li><strong>" + esc(x.name) + ":</strong> " + esc(x.text) + "</li>").join("") + "</ul>" : "") +
          (pl.status === "open" ? '<button type="button" class="outline-button" data-poll-close="' + esc(pl.id) + '">' + esc(t("adminPolls.close")) + "</button>" : "") + "</article>";
      }).join("") : '<p class="muted">' + esc(t("adminPolls.empty")) + "</p>");
    document.querySelector("#poll-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const options = String(f.get("options") || "").split("\n").map(x => x.trim()).filter(Boolean);
      if (options.length === 1 || options.length > 6) { status(t("adminPolls.optionsInvalid"), true); return; }
      try { const r = await api("/v1/admin/polls", { method: "POST", body: JSON.stringify({ question: String(f.get("question")).trim(), options: options.length ? options : null }) }); await adminPolls(); status(t("adminPolls.sent", { n: r.sent, wa: r.whatsapp })); } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-poll-close]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/admin/polls/" + encodeURIComponent(b.dataset.pollClose) + "/close", { method: "POST", body: JSON.stringify({}) }); await adminPolls(); status(t("biz.saved")); } catch (x) { status(x.message, true); }
    }));
  }

  // ---------- Сервисы: every section as a tile grid (Kaspi-style) ----------
  // ---------- Профиль: everything personal in one place (5th bottom tab) ----------
  const ME_GROUPS = [
    ["me.groupAccount", [["my-card", "star", "card.myTitle"], ["business", "business", "nav.business"]]],
    ["me.groupCommunity", [["notifications", "bell"], ["checkin", "pen"], ["polls", "help"]]],
    ["me.groupApp", [["settings", "gear"]]]
  ];
  // Blogger cabinet: own funnel and bonus. Opens from the "me" page when a partner is linked to this account.
  // Anyone can become a partner in one step: name and surname, the phone they signed in with is their identity.
  const partnerKey = () => "friends.partnerOk." + String((user && (user.id || user.email)) || "");
  async function partnerApply() {
    try { const have = await api("/v1/me/partner"); if (have && have.partner) { active = "blogger"; return blogger(); } } catch { /* not a partner yet */ }
    content.innerHTML = panel(t("partnerApply.title"), t("partnerApply.text"),
      '<form id="apply-form" class="app-form">' + field(t("partnerApply.first"), "first_name", profile?.display_name ? String(profile.display_name).split(" ")[0] : "", "text", 'required maxlength="40" autocomplete="given-name"') +
      field(t("partnerApply.last"), "last_name", profile?.display_name ? String(profile.display_name).split(" ").slice(1).join(" ") : "", "text", 'required maxlength="40" autocomplete="family-name"') +
      '<button class="primary-button">' + esc(t("partnerApply.go")) + "</button></form>");
    content.querySelector("#apply-form").addEventListener("submit", async e => {
      e.preventDefault(); const f = new FormData(e.currentTarget);
      try { await api("/v1/me/partner/apply", { method: "POST", body: JSON.stringify({ first_name: String(f.get("first_name")).trim(), last_name: String(f.get("last_name")).trim() }) }); store.set(partnerKey(), "1"); status(t("partnerApply.done")); await render("blogger"); }
      catch (x) { status(x.code === "invalid_name" ? t("partnerApply.badName") : x.message, true); }
    });
  }

  async function blogger() {
    let d;
    try { d = await api("/v1/me/partner"); } catch (e) { content.innerHTML = panel(t("blogger.title"), t("blogger.none"), ""); return; }
    const p = d.partner, kpi = (label, v) => '<div class="stat-card"><p>' + esc(label) + "</p><strong>" + esc(String(v)) + "</strong></div>";
    const link = SITE_URL + "/" + encodeURIComponent(p.code), linkKk = SITE_URL + "/kk/?ref=" + encodeURIComponent(p.code);
    const st = s => t("blogger.status." + s);
    const rows = d.items.map(r => "<tr><td>" + esc(r.first_name || "") + "</td><td>" + esc(r.phone_masked) + "</td><td>" + esc(st(r.status)) + (r.status === "trial" ? " " + esc(day(r.trial_until)) : "") + "</td><td>" + esc(day(r.created_at)) + "</td><td class=\"num\">" + (Number(r.bonus_kzt) ? esc(money(r.bonus_kzt)) : "") + "</td></tr>").join("");
    content.innerHTML = panel(t("blogger.title"), t("blogger.text", { name: p.name }),
      '<div class="stats-grid">' + kpi(t("blogger.visits"), p.visits_30d) + kpi(t("blogger.signups"), p.signups) + kpi(t("blogger.trials"), p.trials_active) + kpi(t("blogger.paid"), p.paid_users) + "</div>" +
      '<div class="stats-grid">' + kpi(t("blogger.due"), money(p.bonus_due_kzt)) + kpi(t("blogger.paidOut"), money(p.bonus_paid_kzt)) + "</div>" +
      '<p class="muted">' + esc(Array.isArray(p.renewal_tiers) && p.renewal_tiers.length ? t("blogger.termsTiers", { days: p.trial_days, first: Number(p.first_bonus_pct), tiers: p.renewal_tiers.map(Number).join("% → ") + "%" }) : t("blogger.terms", { days: p.trial_days, first: Number(p.first_bonus_pct), renewal: Number(p.renewal_bonus_pct), months: p.renewal_months })) + "</p>" +
      '<div class="copy-row"><input readonly value="' + esc(link) + '" aria-label="' + esc(t("blogger.linkRu")) + '"><button type="button" class="outline-button" data-copy-link="' + esc(link) + '">' + esc(t("adminPartners.copy")) + "</button></div>" +
      '<div class="copy-row"><input readonly value="' + esc(linkKk) + '" aria-label="' + esc(t("blogger.linkKk")) + '"><button type="button" class="outline-button" data-copy-link="' + esc(linkKk) + '">' + esc(t("adminPartners.copy")) + "</button></div>" +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t("blogger.name")) + "</th><th>" + esc(t("blogger.phone")) + "</th><th>" + esc(t("blogger.state")) + "</th><th>" + esc(t("blogger.date")) + '</th><th class="num">' + esc(t("blogger.bonus")) + "</th></tr></thead><tbody>" + (rows || '<tr><td colspan="5">' + esc(t("blogger.empty")) + "</td></tr>") + "</tbody></table></div>");
    content.querySelectorAll("[data-copy-link]").forEach(b => b.addEventListener("click", async () => { try { await navigator.clipboard.writeText(b.dataset.copyLink); status(t("tests.copied")); } catch { /* manual copy */ } }));
  }

  async function me() {
    const mem = await api("/v1/me/membership").catch(() => ({ membership: null }));
    const m = mem.membership;
    // Right after the application is approved (instantly) the row reads «Мой кабинет партнёра», even before the next server answer.
    const hasPartner = APP === "admin" ? false : await api("/v1/me/partner").then(() => { store.set(partnerKey(), "1"); return true; }, () => store.get(partnerKey()) === "1");
    const listed = new Set(ME_GROUPS.flatMap(g => g[1].map(x => x[0])).concat(["overview", "business", "card", "learn", "me", "services", "events", "experts", "members", "announcements", "tests", "deals", "discounts", "partner", "messages"].concat(Object.values(BLOCK_TABS).flat()))); // views reachable through a block tab are not repeated under "More"
    const extra = [...document.querySelectorAll(".sidebar nav .nav-item[data-view]:not([hidden]), .sidebar nav a[data-crm-link]")].filter(el => !listed.has(el.dataset.view) && !(APP === "pilot" && el.hasAttribute("data-admin-item")));
    const row = (view, icon, label) => '<button type="button" class="me-row" data-view="' + view + '"><span class="me-ic">' + ic(icon) + "</span><span>" + esc(t(label || "nav." + view)) + (view === "business" ? ' <span class="pill dev-pill">' + esc(t("crm.dev")) + "</span>" : "") + '</span><span class="me-go">' + ic("chevron") + "</span></button>";
    const name = profile?.display_name || user?.email || "";
    const sub = !m ? t("settings.subNone") : m.active ? (m.ends_at ? t("me.subUntil", { date: day(m.ends_at) }) : t("settings.subActive")) : t("settings.subExpired", { date: m.ends_at ? day(m.ends_at) : "—" });
    content.innerHTML = '<section class="me-head"><div class="member-avatar big" aria-hidden="true">' + esc((name || "?").slice(0, 1).toUpperCase()) + '</div><div><h2>' + esc(name) + '</h2><p class="muted">' + esc(user?.email || "") + '</p><span class="pill">' + esc(sub) + "</span></div></section>" +
      (APP === "pilot" ? pilotModeCard() : "") +
      (hasPartner ? '<section class="me-group"><div class="me-list"><button type="button" class="me-row" data-view="blogger"><span class="me-ic">' + ic("megaphone") + "</span><span>" + esc(t("blogger.myCabinet")) + '</span><span class="me-go">›</span></button></div></section>' : (APP === "admin" ? "" : '<section class="me-group"><div class="me-list"><button type="button" class="me-row" data-view="partner-apply"><span class="me-ic">' + ic("megaphone") + "</span><span>" + esc(t("partnerApply.tile")) + '</span><span class="me-go">›</span></button></div></section>')) +
      ME_GROUPS.map(([title, list]) => '<section class="me-group"><h3>' + esc(t(title)) + '</h3><div class="me-list">' + list.map(([v, i, l]) => row(v, i, l)).join("") + "</div></section>").join("") +
      (extra.length ? '<section class="me-group"><h3>' + esc(t("services.more")) + '</h3><div class="me-list" id="me-extra"></div></section>' : "") +
      (APP === "resident" && await realStaff() ? '<section class="me-group"><h3>' + esc(t("viewas.title")) + '</h3><p class="muted">' + esc(t("viewas.text")) + '</p><div class="receipt-actions viewas-row">' + [["guest", "viewas.guest"], ["resident", "viewas.resident"], ["", "viewas.off"]].map(([k, l]) => '<button type="button" class="' + ((viewAs() || "") === k ? "primary-button" : "outline-button") + '" data-viewas="' + k + '" aria-pressed="' + ((viewAs() || "") === k) + '">' + esc(t(l)) + "</button>").join("") + "</div></section>" : "") +
      '<div class="receipt-actions"><button type="button" class="outline-button" id="me-logout">' + ic("logout", "ic-inline") + " " + esc(t("auth.logout")) + "</button></div>";
    const box = document.querySelector("#me-extra");
    extra.forEach(el => {
      const c2 = el.cloneNode(true);
      c2.className = "me-row";
      c2.removeAttribute("data-primary");
      const icn = c2.querySelector("span[aria-hidden]");
      if (icn) icn.className = "me-ic";
      box.appendChild(c2);
    });
    I18N.applyStatic(content);
    document.querySelector("#me-logout").addEventListener("click", logout);
    bindSupport();
    wirePilotMode();
  }
  const services = me;

  // ---------- Demo / pilot: switch between the resident app and the admin app ----------
  const pilotMode = () => store.get("friends.pilotMode") === "admin" ? "admin" : "resident";
  function pilotModeCard() {
    return '<section class="mode-card"><p class="eyebrow">' + esc(t("mode.title")) + '</p><p class="muted">' + esc(t("mode.text")) + '</p><div class="seg" role="group" aria-label="' + esc(t("mode.title")) + '">' +
      ["resident", "admin"].map(x => '<button type="button" class="seg-btn' + (pilotMode() === x ? " active" : "") + '" data-pilot-mode="' + x + '" aria-pressed="' + (pilotMode() === x) + '">' + esc(t("mode." + x)) + "</button>").join("") + "</div></section>";
  }
  function wirePilotMode() {
    document.querySelectorAll("[data-pilot-mode]").forEach(b => b.addEventListener("click", () => { closeMenu(); store.set("friends.pilotMode", b.dataset.pilotMode); applyPilotMode(); render(b.dataset.pilotMode === "admin" ? "admin-stats" : "me"); }));
  }
  const ADMIN_PRIMARY = ["admin-stats", "admin-referrals", "admin", "events-admin"];
  function applyPilotMode() {
    if (APP !== "pilot") return;
    const admin = pilotMode() === "admin";
    document.body.dataset.mode = pilotMode();
    const nav = document.querySelector(".sidebar nav");
    if (!nav) return;
    nav.querySelectorAll(".nav-item[data-view]").forEach(b => {
      const isAdmin = b.hasAttribute("data-admin-item") || ADMIN_VIEWS.includes(b.dataset.view);
      b.hidden = admin ? !isAdmin : isAdmin;
      if (!b.dataset.primaryHome) b.dataset.primaryHome = b.hasAttribute("data-primary") ? "1" : "0";
      const primary = admin ? ADMIN_PRIMARY.includes(b.dataset.view) : b.dataset.primaryHome === "1";
      if (primary) b.setAttribute("data-primary", ""); else b.removeAttribute("data-primary");
    });
    let more = nav.querySelector(".nav-more");
    if (admin && !more) {
      more = document.createElement("button");
      more.type = "button"; more.className = "nav-item nav-more";
      more.innerHTML = '<span aria-hidden="true">' + ic("grid") + '</span> <span>' + esc(t("nav.more")) + "</span>";
      nav.appendChild(more);
    }
    if (more) more.hidden = !admin;
  }
  applyPilotMode();

  // ---------- Сообщения: group chats by direction + notifications ----------
  let chatRoom = null, chatTimer = null, chatLastId = null;
  async function refreshMessageBadge() {
    const badge = document.querySelector("#msg-badge");
    if (!badge) return;
    try {
      const [c2, n] = await Promise.all([api("/v1/chats").catch(() => ({ unread_total: 0 })), api("/v1/me/notifications?limit=1").catch(() => ({ unread_count: 0 }))]);
      const total = (c2.unread_total || 0) + (n.unread_count || 0);
      badge.hidden = !total;
      badge.textContent = total > 99 ? "99+" : String(total);
      badge.setAttribute("aria-label", t("messages.unread", { n: total }));
    } catch { /* badge is optional */ }
  }
  // ---- Stories: a strip of circles on top of Messages; tap to watch, 24 hours ----
  async function loadStories() { try { return await api("/v1/stories"); } catch { return { can_post: false, items: [] }; } }
  const storyAvatar = g => g.photo_url ? '<img alt="" data-fb="' + esc(String(g.name || "?").slice(0, 1).toUpperCase()) + '" src="' + esc(apiBase + g.photo_url) + '">' : '<span aria-hidden="true">' + esc(String(g.name || "?").slice(0, 1).toUpperCase()) + "</span>";
  function storiesStrip(d) {
    if (!d || (!d.items.length && !d.can_post)) return "";
    return '<div class="stories" role="list">' + (d.can_post ? '<label class="story story-add" role="listitem"><input type="file" accept="image/*" data-story-add hidden><span class="story-ring add" aria-hidden="true"><span>+</span></span><small>' + esc(t("stories.add")) + "</small></label>" : "") +
      d.items.map((g, i) => '<button type="button" class="story" role="listitem" data-story="' + i + '"><span class="story-ring' + (g.unseen ? " new" : "") + '">' + storyAvatar(g) + "</span><small>" + esc(String(g.name || "").split(" ")[0]) + "</small></button>").join("") + "</div>";
  }
  function openStories(d, start) {
    let gi = start, si = 0, timer = null;
    const box = document.createElement("div"); box.className = "story-view"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", t("stories.title"));
    document.body.appendChild(box);
    const close = () => { clearTimeout(timer); box.remove(); document.removeEventListener("keydown", onKey); render(active).catch(() => undefined); };
    const onKey = e => { if (e.key === "Escape") close(); if (e.key === "ArrowRight") next(); if (e.key === "ArrowLeft") prev(); };
    document.addEventListener("keydown", onKey);
    function show() {
      clearTimeout(timer);
      const g = d.items[gi]; if (!g) return close();
      const st = g.stories[si]; if (!st) return next();
      box.innerHTML = '<div class="story-bars">' + g.stories.map((x, k) => '<i class="' + (k < si ? "done" : k === si ? "run" : "") + '"></i>').join("") + '</div>' +
        '<div class="story-head"><span class="story-ring sm">' + storyAvatar(g) + '</span><b>' + esc(g.name) + '</b><button type="button" class="icon-button" data-sv-close aria-label="' + esc(t("stories.close")) + '">\u00d7</button></div>' +
        '<img class="story-img" alt="" src="' + esc(apiBase + st.url) + '">' + (st.caption ? '<p class="story-cap">' + esc(st.caption) + "</p>" : "") +
        '<button type="button" class="story-tap prev" data-sv-prev aria-label="' + esc(t("stories.prev")) + '"></button><button type="button" class="story-tap next" data-sv-next aria-label="' + esc(t("stories.next")) + '"></button>' +
        (st.mine ? '<button type="button" class="story-del" data-sv-del>' + esc(t("stories.delete")) + "</button>" : "");
      box.querySelector("[data-sv-close]").addEventListener("click", close);
      box.querySelector("[data-sv-next]").addEventListener("click", next);
      box.querySelector("[data-sv-prev]").addEventListener("click", prev);
      box.querySelector("[data-sv-del]")?.addEventListener("click", async () => { if (!confirm(t("stories.deleteAsk"))) return; try { await api("/v1/stories/" + st.id, { method: "DELETE" }); } catch (x) { status(x.message, true); } close(); });
      if (!st.seen) { st.seen = true; api("/v1/stories/" + st.id + "/view", { method: "POST", body: "{}" }).catch(() => undefined); }
      timer = setTimeout(next, 5000);
    }
    function next() { const g = d.items[gi]; if (g && si < g.stories.length - 1) { si++; show(); } else if (gi < d.items.length - 1) { gi++; si = 0; show(); } else close(); }
    function prev() { if (si > 0) { si--; show(); } else if (gi > 0) { gi--; si = 0; show(); } }
    show();
  }
  async function pickStory(file) {
    const resize = async f => {
      if (!/^image\/(jpeg|png|webp)$/.test(f.type) || !window.createImageBitmap) return f;
      try { const bmp = await createImageBitmap(f); const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height)); const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
        c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); const blob = await new Promise(res => c.toBlob(res, "image/jpeg", 0.85)); return blob ? new File([blob], "story.jpg", { type: "image/jpeg" }) : f; } catch { return f; }
    };
    const cap = (prompt(t("stories.captionPrompt")) || "").trim().slice(0, 140);
    try { const small = await resize(file); const fd = new FormData(); fd.append("file", small, small.name);
      await api("/v1/stories" + (cap ? "?caption=" + encodeURIComponent(cap) : ""), { method: "POST", body: fd }); status(t("stories.posted")); await render(active); } catch (x) { status(x.message, true); }
  }
  function bindStories(root, d) {
    root.querySelectorAll("[data-story]").forEach(b => b.addEventListener("click", () => openStories(d, Number(b.dataset.story))));
    root.querySelector("[data-story-add]")?.addEventListener("change", e => { const f = e.target.files && e.target.files[0]; if (f) pickStory(f); });
  }
  async function shrinkPhoto(f) {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type) || !window.createImageBitmap) return f;
    try { const bmp = await createImageBitmap(f); const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)); const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); const blob = await new Promise(res => c.toBlob(res, "image/jpeg", 0.85)); return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : f; } catch { return f; }
  }
  async function uploadJournalPhotos(id, files) {
    for (const f of files) { const small = await shrinkPhoto(f); const fd = new FormData(); fd.append("file", small, small.name); await api("/v1/journal/" + encodeURIComponent(id) + "/photos", { method: "POST", body: fd }); }
  }
  // ---- Thanks: words of gratitude to the community, its events and people ----
  let thanksLimit = 30;
  async function thanks() {
    const d = await api("/v1/thanks?limit=" + thanksLimit);
    content.innerHTML = panel(t("thanks.title"), t("thanks.text", { n: d.total }),
      '<button type="button" class="primary-button mt-new" id="th-new">+ ' + esc(t("thanks.write")) + "</button>" +
      (d.items.length ? '<div class="thanks-list">' + d.items.map(x => '<article class="thanks-card"><p>' + esc(x.body).replace(/\n/g, "<br>") + '</p><small>' + esc(x.author_name || "") + " \u00b7 " + esc(date(x.created_at)) + (x.source === "whatsapp" ? " \u00b7 " + esc(t("announcements.fromChat")) : "") + "</small>" +
        (x.mine ? ' <button type="button" class="text-button" data-th-del="' + esc(x.id) + '">' + esc(t("stories.delete")) + "</button>" : "") + "</article>").join("") + "</div>" : '<p class="muted">' + esc(t("thanks.empty")) + "</p>") +
      (d.items.length < d.total ? '<button type="button" class="outline-button" id="th-more">' + esc(t("announcements.more")) + "</button>" : ""));
    document.querySelector("#th-more")?.addEventListener("click", () => { thanksLimit = Math.min(100, thanksLimit + 30); thanks(); });
    content.querySelectorAll("[data-th-del]").forEach(b => b.addEventListener("click", async () => { try { await api("/v1/thanks/" + encodeURIComponent(b.dataset.thDel), { method: "DELETE" }); await thanks(); } catch (x) { status(x.message, true); } }));
    document.querySelector("#th-new").addEventListener("click", () => {
      const dlg = authDialog('<h3>' + esc(t("thanks.write")) + '</h3><form class="app-form" id="th-form">' + area(t("thanks.field"), "body") +
        '<div class="auth-actions auth-actions-col"><button class="primary-button">' + esc(t("together.publish")) + '</button><button type="button" class="text-button" data-x>' + esc(t("auth.cancel")) + "</button></div></form>");
      dlg.q("[data-x]").addEventListener("click", dlg.close); dlg.q("textarea").required = true; dlg.q("textarea").setAttribute("minlength", "10"); dlg.q("textarea").setAttribute("maxlength", "2000"); dlg.q("textarea").rows = 5;
      dlg.q("#th-form").addEventListener("submit", async e => { e.preventDefault(); const f = new FormData(e.currentTarget);
        try { await api("/v1/thanks", { method: "POST", body: JSON.stringify({ body: String(f.get("body")).trim() }) }); dlg.close(); status(t("together.published")); await thanks(); } catch (x) { dlg.close(); status(x.message, true); } });
    });
  }
  // ---- Journal: articles by the team and experts ----
  let journalId = null;
  async function journal() {
    if (journalId) {
      const a = await api("/v1/journal/" + encodeURIComponent(journalId)).catch(() => null);
      if (!a) { journalId = null; return journal(); }
      const ph = a.photo_urls || [];
      content.innerHTML = '<button type="button" class="text-button" id="j-back">\u2039 ' + esc(t("journal.back")) + '</button><article class="j-article">' + (ph[0] ? '<img class="j-hero" alt="" src="' + esc(apiBase + ph[0]) + '">' : "") + '<h2>' + esc(a.title) + '</h2><p class="muted">' + esc(a.author) + " \u00b7 " + esc(date(a.created_at)) + "</p>" +
        a.body.split(/\n{2,}/).map(par => "<p>" + esc(par).replace(/\n/g, "<br>") + "</p>").join("") +
        (ph.length > 1 ? '<div class="j-gallery">' + ph.slice(1).map(u => '<img alt="" loading="lazy" src="' + esc(apiBase + u) + '">').join("") + "</div>" : "") +
        (a.mine && ph.length < 6 ? '<label class="outline-button j-add-photo">' + esc(t("journal.addPhoto")) + '<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden id="j-photo"></label>' : "") + (a.mine ? '<button type="button" class="text-button" id="j-del">' + esc(t("stories.delete")) + "</button>" : "") + "</article>";
      document.querySelector("#j-back").addEventListener("click", () => { journalId = null; journal(); });
      document.querySelector("#j-photo")?.addEventListener("change", async e => { const files = [...(e.target.files || [])].slice(0, 6 - ph.length); if (!files.length) return; try { await uploadJournalPhotos(a.id, files); await journal(); } catch (x) { status(x.message, true); } });
      document.querySelector("#j-del")?.addEventListener("click", async () => { if (!confirm(t("journal.deleteAsk"))) return; try { await api("/v1/journal/" + a.id, { method: "DELETE" }); journalId = null; await journal(); } catch (x) { status(x.message, true); } });
      return;
    }
    const d = await api("/v1/journal");
    content.innerHTML = (d.can_write ? '<button type="button" class="primary-button mt-new" id="j-new">+ ' + esc(t("journal.write")) + "</button>" : "") +
      (d.items.length ? '<div class="mt-list">' + d.items.map(x => '<button type="button" class="mt-card j-card" data-j="' + esc(x.id) + '">' + (x.cover_url ? '<img class="j-cover" alt="" loading="lazy" src="' + esc(apiBase + x.cover_url) + '">' : "") + '<h3>' + esc(x.title) + '</h3><p class="muted">' + esc(x.excerpt) + "\u2026</p><small>" + esc(x.author) + " \u00b7 " + esc(date(x.created_at)) + "</small></button>").join("") + "</div>" : '<p class="muted">' + esc(t("journal.empty")) + "</p>");
    content.querySelectorAll("[data-j]").forEach(b => b.addEventListener("click", () => { journalId = b.dataset.j; journal(); }));
    document.querySelector("#j-new")?.addEventListener("click", () => {
      const dlg = authDialog('<h3>' + esc(t("journal.write")) + '</h3><form class="app-form" id="j-form">' + field(t("journal.title"), "title", "", "text", 'required minlength="3" maxlength="140"') + area(t("journal.body"), "body") +
        '<label class="field"><span>' + esc(t("journal.photos")) + '</span><input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple></label>' +
        '<div class="auth-actions auth-actions-col"><button class="primary-button">' + esc(t("together.publish")) + '</button><button type="button" class="text-button" data-x>' + esc(t("auth.cancel")) + "</button></div></form>");
      dlg.q("[data-x]").addEventListener("click", dlg.close); dlg.q("textarea").setAttribute("minlength", "20"); dlg.q("textarea").setAttribute("maxlength", "8000"); dlg.q("textarea").required = true; dlg.q("textarea").rows = 8;
      dlg.q("#j-form").addEventListener("submit", async e => { e.preventDefault(); const f = new FormData(e.currentTarget);
        const files = f.getAll("photos").filter(x => x && x.size).slice(0, 6);
        try { const r = await api("/v1/journal", { method: "POST", body: JSON.stringify({ title: String(f.get("title")).trim(), body: String(f.get("body")).trim() }) });
          dlg.close(); if (files.length) await uploadJournalPhotos(r.id, files).catch(x => status(x.message, true)); status(t("together.published")); await journal(); } catch (x) { dlg.close(); status(x.message, true); } });
    });
  }
  // ---- Together: coffee, sport, a concert, a trip: propose, join, a chat opens ----
  const MEETUP_KINDS = ["coffee", "sport", "concert", "trip", "online", "other"];
  async function together() {
    const d = await api("/v1/meetups");
    const when = v => v ? new Date(v).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) : t("together.anytime");
    const card = m => '<article class="mt-card"><div class="mt-top"><span class="mt-kind">' + esc(t("together.kind." + m.kind)) + '</span><span class="mt-when">' + esc(when(m.starts_at)) + "</span></div><h3>" + esc(m.title) + "</h3>" +
      (m.place ? '<p class="muted">' + esc(m.place) + "</p>" : "") + '<p class="mt-people">' + esc(m.author) + " \u00b7 " + esc(t("together.going", { n: m.going })) + (m.capacity ? " / " + m.capacity : "") + "</p>" +
      '<div class="receipt-actions">' + (m.joined ? (m.room_id ? '<button type="button" class="primary-button" data-mt-chat="' + esc(m.room_id) + '">' + esc(t("together.chat")) + "</button>" : "") +
        (m.mine ? '<button type="button" class="text-button" data-mt-del="' + esc(m.id) + '">' + esc(t("stories.delete")) + "</button>" : '<button type="button" class="outline-button" data-mt-leave="' + esc(m.id) + '">' + esc(t("together.leave")) + "</button>")
        : '<button type="button" class="primary-button" data-mt-join="' + esc(m.id) + '"' + (m.capacity && m.going >= m.capacity ? " disabled" : "") + ">" + esc(m.capacity && m.going >= m.capacity ? t("together.full") : t("together.join")) + "</button>") + "</div></article>";
    content.innerHTML = '<button type="button" class="primary-button mt-new" id="mt-new">+ ' + esc(t("together.propose")) + "</button>" +
      (d.items.length ? '<div class="mt-list">' + d.items.map(card).join("") + "</div>" : '<p class="muted">' + esc(t("together.empty")) + "</p>");
    const act = (sel, fn) => content.querySelectorAll(sel).forEach(b => b.addEventListener("click", async () => { try { await fn(b); } catch (x) { status(x.message, true); } }));
    act("[data-mt-join]", async b => { const r = await api("/v1/meetups/" + b.dataset.mtJoin + "/join", { method: "POST", body: "{}" }); status(t("together.joined")); await together(); if (r.room_id) { /* chat button appears */ } });
    act("[data-mt-leave]", async b => { await api("/v1/meetups/" + b.dataset.mtLeave + "/leave", { method: "POST", body: "{}" }); await together(); });
    act("[data-mt-del]", async b => { if (!confirm(t("together.deleteAsk"))) return; await api("/v1/meetups/" + b.dataset.mtDel, { method: "DELETE" }); await together(); });
    act("[data-mt-chat]", async b => { chatRoom = b.dataset.mtChat; render("chat"); });
    document.querySelector("#mt-new")?.addEventListener("click", () => {
      const dlg = authDialog('<h3>' + esc(t("together.propose")) + '</h3><form class="app-form" id="mt-form">' +
        '<label class="field"><span>' + esc(t("together.what")) + '</span><select name="kind">' + MEETUP_KINDS.map(k => '<option value="' + k + '">' + esc(t("together.kind." + k)) + "</option>").join("") + "</select></label>" +
        field(t("together.title"), "title", "", "text", 'required minlength="3" maxlength="120" placeholder="' + esc(t("together.titleHint")) + '"') + field(t("together.place"), "place", "", "text", 'maxlength="120"') +
        field(t("together.when"), "starts_at", "", "datetime-local") + field(t("together.capacity"), "capacity", "", "number", 'min="2" max="200"') +
        '<div class="auth-actions auth-actions-col"><button class="primary-button">' + esc(t("together.publish")) + '</button><button type="button" class="text-button" data-x>' + esc(t("auth.cancel")) + "</button></div></form>");
      dlg.q("[data-x]").addEventListener("click", dlg.close);
      dlg.q("#mt-form").addEventListener("submit", async e => { e.preventDefault(); const f = new FormData(e.currentTarget);
        const body = { kind: f.get("kind"), title: String(f.get("title")).trim() }; if (String(f.get("place") || "").trim()) body.place = String(f.get("place")).trim();
        if (f.get("starts_at")) body.starts_at = new Date(String(f.get("starts_at"))).toISOString(); if (f.get("capacity")) body.capacity = Number(f.get("capacity"));
        try { await api("/v1/meetups", { method: "POST", body: JSON.stringify(body) }); dlg.close(); status(t("together.published")); await together(); } catch (x) { dlg.close(); status(x.message, true); } });
    });
  }
  const withTimeout = (p, ms, fallback) => Promise.race([p.catch(() => fallback), new Promise(r => setTimeout(() => r(fallback), ms))]);
  /** Install card: Android gets a button (browser install prompt), iPhone gets the three steps (Safari has no button). */
  let installEvent = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvent = e; });
  const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  function installBlock() {
    if (isStandalone()) return "";
    const ua = navigator.userAgent, ios = /iphone|ipad|ipod/i.test(ua), android = /android/i.test(ua);
    if (!ios && !android) return "";
    if (ios) return '<div class="push-box"><strong>' + esc(t("install.title")) + "</strong><ol><li>" + esc(t("install.ios1")) + "</li><li>" + esc(t("install.ios2")) + "</li><li>" + esc(t("install.ios3")) + "</li></ol></div>";
    return '<div class="push-box"><strong>' + esc(t("install.title")) + "</strong><p>" + esc(installEvent ? t("install.androidText") : t("install.androidMenu")) + "</p>" + (installEvent ? '<button type="button" class="primary-button" id="install-app">' + esc(t("install.button")) + "</button>" : "") + "</div>";
  }
  function bindInstall(root) {
    root.querySelector("#install-app")?.addEventListener("click", async () => { if (!installEvent) return; installEvent.prompt(); try { await installEvent.userChoice; } catch { /* ignore */ } installEvent = null; root.querySelector("#install-app")?.closest(".push-box")?.remove(); });
  }
  /** Push: a button on top of Messages; on iPhone it works only for the app added to the Home Screen. */
  const b64 = v => { const p = "=".repeat((4 - v.length % 4) % 4); const r = atob((v + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };
  async function pushState() {
    const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return ios && !standalone ? "install" : "none";
    if (Notification.permission === "denied") return "denied";
    try { const reg = await navigator.serviceWorker.ready; if (await reg.pushManager.getSubscription()) return "on"; } catch { return "none"; }
    return "off";
  }
  async function pushBlock() {
    const st = await pushState();
    if (st === "on" || st === "none" || st === "install") return "";
    const text = st === "install" ? t("push.install") : st === "denied" ? t("push.denied") : t("push.text");
    return '<div class="push-box"><p>' + esc(text) + "</p>" + (st === "off" ? '<button type="button" class="primary-button" id="push-on">' + esc(t("push.enable")) + "</button>" : "") + "</div>";
  }
  function bindPush(root) {
    root.querySelector("#push-on")?.addEventListener("click", async () => {
      try {
        if ((await Notification.requestPermission()) !== "granted") { status(t("push.denied"), true); return; }
        const reg = await navigator.serviceWorker.ready;
        const { key } = await api("/v1/push/key");
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
        await api("/v1/push/subscribe", { method: "POST", body: JSON.stringify(sub.toJSON()) });
        status(t("push.done")); root.querySelector(".push-box")?.remove();
      } catch (x) { status(x.message, true); }
    });
  }
  /** "Meet today": three residents present themselves; shown on top of Messages. */
  async function todayBlock() {
    let d; try { d = await api("/v1/today"); } catch { return ""; }
    if (!d.items.length) return "";
    return '<section class="today"><h3>' + esc(t("today.title")) + '</h3><div class="today-list">' + d.items.map(m =>
      '<article class="today-card">' + (m.photo_url ? '<img class="today-photo" alt="" loading="lazy" src="' + esc(apiBase + m.photo_url) + '">' : '<div class="today-photo today-ph" aria-hidden="true">' + esc(String(m.name || "?").slice(0, 1)) + "</div>") +
      '<div class="today-body"><strong>' + esc(m.name) + "</strong><small>" + esc((m.headline || "") + (m.city ? " \u00b7 " + m.city : "")) + "</small><p>" + esc(m.pitch) + "</p>" +
      '<div class="receipt-actions"><button type="button" class="outline-button" data-today-open="' + esc(m.user_id) + '">' + esc(t("today.page")) + "</button>" +
      (m.mine ? "" : '<button type="button" class="primary-button" data-today-write="' + esc(m.user_id) + '">' + esc(t("today.write")) + "</button>") + "</div></div></article>").join("") + "</div></section>";
  }
  function bindToday(root) {
    root.querySelectorAll("[data-today-open]").forEach(b => b.addEventListener("click", () => { memberId = b.dataset.todayOpen; render("member"); }));
    root.querySelectorAll("[data-today-write]").forEach(b => b.addEventListener("click", async () => { try { const r = await api("/v1/chats/direct", { method: "POST", body: JSON.stringify({ user_id: b.dataset.todayWrite }) }); chatRoom = r.room_id; render("chat"); } catch (x) { status(x.message, true); } }));
  }
  /** The stories strip stays on top of every tab of the Messages block. */
  async function mountStories(row) {
    const d = await loadStories(); const html = storiesStrip(d);
    if (!html || !row.isConnected || row.nextElementSibling?.classList.contains("stories")) return;
    row.insertAdjacentHTML("afterend", html); bindStories(row.parentElement, d);
  }
  async function messages() {
    const stories = await withTimeout(loadStories(), 3000, { can_post: false, items: [] });
    const todayHtml = installBlock() + (await Promise.all([withTimeout(pushBlock(), 1500, ""), withTimeout(todayBlock(), 2500, "")])).join("");
    const d = await api("/v1/chats");
    const q = d.quota || {};
    const row = r => '<button type="button" class="chat-row" data-chat="' + esc(r.id) + '"><span class="chat-avatar" aria-hidden="true">' + esc((r.name || "?").slice(0, 1)) + '</span><span class="chat-main"><strong>' + esc(r.name) + "</strong><small>" +
      esc(r.last_message && r.last_message.body ? (r.last_message.author ? r.last_message.author + ": " : "") + r.last_message.body : (r.description || t("messages.noMessages"))) + "</small></span>" +
      (r.room_type === "support" && r.waiting ? '<span class="pill">' + esc(t("support.waiting")) + "</span>" : r.unread ? '<span class="chat-unread">' + r.unread + "</span>" : !r.joined && r.can_join ? '<span class="pill">' + esc(t("messages.open")) + "</span>" : "") + "</button>";
    const pinned = d.items.filter(r => r.room_type === "main");
    const direct = d.items.filter(r => r.room_type === "direct");
    const mineSupport = r => r.room_type === "support" && r.name === "Friends \u2014 \u043a\u043e\u043c\u0430\u043d\u0434\u0430";
    const supportRows = d.items.filter(r => r.room_type === "support" && !mineSupport(r));
    const rest = d.items.filter(r => r.room_type !== "main" && r.room_type !== "direct" && r.room_type !== "support");
    const groups = [["news", r => r.room_type === "advertising"], ["meetup", r => r.room_type === "meetup"], ["city", r => r.room_type === "city"], ["sports", r => r.room_type === "sports"], ["topic", r => !["advertising", "city", "sports", "meetup"].includes(r.room_type)]];
    const quota = q.limit == null ? (q.plan === "premium" ? '<p class="demo-note">' + esc(t("messages.quotaPremium")) + "</p>" : "")
      : '<p class="demo-note">' + esc(t("messages.quota", { used: q.used, limit: q.limit })) + (q.limit < 3 ? " " + esc(t("messages.quotaUpgradeTrial")) : " " + esc(t("messages.quotaUpgrade"))) + "</p>";
    content.innerHTML = storiesStrip(stories) + todayHtml + '<button type="button" class="outline-button new-msg" id="new-msg">+ ' + esc(t("newmsg.title")) + "</button>" + quota + (supportRows.length ? panel(t("messages.group.support"), "", '<div class="chat-list">' + supportRows.map(row).join("") + "</div>") : "") + (pinned.length ? '<div class="chat-list chat-pinned">' + pinned.map(row).join("") + "</div>" : "") +
      (direct.length ? panel(t("messages.group.direct"), "", '<div class="chat-list">' + direct.map(row).join("") + "</div>") : "") +
      groups.map(([k, f]) => { const mine = rest.filter(f).filter(r => r.joined), open = rest.filter(f).filter(r => !r.joined);
        return mine.length || open.length ? panel(t("messages.group." + k), "", '<div class="chat-list">' + mine.concat(open).map(row).join("") + "</div>") : ""; }).join("") +
      (d.items.length ? "" : panel(t("nav.messages"), t("messages.empty"), ""));
    content.querySelectorAll("[data-chat]").forEach(b => b.addEventListener("click", () => { chatRoom = b.dataset.chat; render("chat"); }));
    bindSupport();
    document.querySelector("#new-msg")?.addEventListener("click", () => {
      const dlg = authDialog('<h3>' + esc(t("newmsg.title")) + '</h3><input class="auth-input" type="search" id="nm-q" placeholder="' + esc(t("newmsg.search")) + '" autocomplete="off"><div id="nm-res" class="nm-res"></div><div class="auth-actions auth-actions-col"><button type="button" class="text-button" data-x>' + esc(t("auth.cancel")) + "</button></div>");
      dlg.q("[data-x]").addEventListener("click", dlg.close);
      let tm = null; const box = dlg.q("#nm-res");
      const run = async () => { const q = dlg.q("#nm-q").value.trim(); try { const r = await api("/v1/members?limit=15" + (q ? "&q=" + encodeURIComponent(q) : ""));
        box.innerHTML = r.items.length ? r.items.map(m => '<button type="button" class="member-result member-open" data-nm="' + esc(m.user_id) + '">' + (m.photo_url ? '<img class="member-avatar member-photo" alt="" data-fb="' + esc(String(m.display_name || "?").slice(0, 1)) + '" src="' + esc(apiBase + m.photo_url) + '">' : '<div class="member-avatar" aria-hidden="true">' + esc(String(m.display_name || "?").slice(0, 1)) + "</div>") + '<div class="member-copy"><strong>' + esc(m.display_name) + "</strong><span>" + esc(m.headline || "") + "</span></div></button>").join("") : '<p class="muted">' + esc(t("newmsg.none")) + "</p>";
        box.querySelectorAll("[data-nm]").forEach(b => b.addEventListener("click", async () => { try { const d = await api("/v1/chats/direct", { method: "POST", body: JSON.stringify({ user_id: b.dataset.nm }) }); dlg.close(); chatRoom = d.room_id; render("chat"); } catch (x) { dlg.close(); status(x.message, true); } })); } catch (x) { box.innerHTML = '<p class="auth-error">' + esc(x.message) + "</p>"; } };
      dlg.q("#nm-q").addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(run, 250); }); run(); dlg.q("#nm-q").focus();
    });
    bindStories(content, stories); bindToday(content); bindPush(content); bindInstall(content);
  }
  /** Opens (creating on first use) the private dialogue with the Friends team. */
  function bindSupport() {
    content.querySelectorAll("[data-support]").forEach(b => b.addEventListener("click", async () => {
      try { const r = await api("/v1/chats/support", { method: "POST", body: "{}" }); chatRoom = r.room_id; render("chat"); } catch (x) { status(x.message, true); }
    }));
  }
  const linkify = text => esc(text).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]])/g, u => '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + u + "</a>");
  const fileSize = n => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
  const attachHtml = a => {
    const url = esc((apiBase || "") + a.url);
    if (a.kind === "image") return '<a class="msg-img" href="' + url + '" target="_blank" rel="noopener noreferrer"><img src="' + url + '" alt="' + esc(a.name) + '" loading="lazy"></a>';
    if (a.kind === "video") return '<video class="msg-video" controls preload="metadata" playsinline src="' + url + '"></video>';
    return '<a class="msg-file" href="' + url + '" target="_blank" rel="noopener noreferrer">' + ic("file", "ic-inline") + '<span><strong>' + esc(a.name) + "</strong><small>" + esc(fileSize(a.size)) + "</small></span></a>";
  };
  let chatDirect = false, chatPeerRead = null, chatLastDay = "";
  const chatDayKey = v => { const d = new Date(v); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
  const chatDayLabel = v => {
    const d = new Date(v), now = new Date(), yest = new Date(now.getTime() - 86400000);
    if (chatDayKey(d) === chatDayKey(now)) return t("chat.today");
    if (chatDayKey(d) === chatDayKey(yest)) return t("chat.yesterday");
    return d.toLocaleDateString([], { day: "numeric", month: "long", ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}) });
  };
  const tickHtml = m => chatDirect && m.mine && !m.deleted ? '<span class="tick' + (chatPeerRead && new Date(chatPeerRead) >= new Date(m.created_at) ? " read" : "") + '" data-t="' + esc(m.created_at) + '" role="img" aria-label="' + esc(t(chatPeerRead && new Date(chatPeerRead) >= new Date(m.created_at) ? "chat.read" : "chat.sent")) + '">' + (chatPeerRead && new Date(chatPeerRead) >= new Date(m.created_at) ? "\u2713\u2713" : "\u2713") + "</span>" : "";
  const bubble = m => '<div class="msg' + (m.mine ? " mine" : "") + '" data-msg="' + esc(m.id) + '">' + (m.mine || chatDirect ? "" : '<strong class="msg-author">' + esc(m.author) + "</strong>") +
    (m.deleted ? '<em class="muted">' + esc(t("messages.deleted")) + "</em>" : (m.attachments || []).map(attachHtml).join("") + (m.body ? "<p>" + linkify(m.body) + "</p>" : "")) + '<small>' + esc(new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })) + tickHtml(m) + "</small></div>";
  /** Bubbles with a date line ("Today", "Yesterday", a date) whenever the day changes. */
  const bubblesWithDays = items => items.map(m => { const k = chatDayKey(m.created_at); const sep = k !== chatLastDay ? '<div class="msg-day"><span>' + esc(chatDayLabel(m.created_at)) + "</span></div>" : ""; chatLastDay = k; return sep + bubble(m); }).join("");
  const EMOJI = "😀 😁 😂 🤣 😊 😍 😘 😎 🤔 😅 😉 🙏 👍 👏 🙌 💪 🔥 ✨ 🎉 ❤️ 💯 ✅ 👌 🤝 🚀 💡 📈 💰 ☕ 🌟 😢 😮 🙈 🤷 👋 🎯 📌 📎 🏆 🎁".split(" ");
  /** Photos are shrunk on the phone before upload (max 1600 px), everything else goes as it is. */
  async function prepareUpload(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || !window.createImageBitmap) return file;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise(res => c.toBlob(res, "image/jpeg", 0.82));
      return blob ? new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
    } catch { return file; }
  }
  async function chat() {
    if (!chatRoom) { active = "messages"; setHeading("messages"); return messages(); }
    const d = await api("/v1/chats/" + encodeURIComponent(chatRoom) + "/messages");
    const r = d.room;
    chatDirect = r.room_type === "direct"; chatPeerRead = r.peer_read_at || null; chatLastDay = "";
    chatLastId = d.items.length ? d.items.at(-1).id : null;
    const callBox = r.room_type === "direct" ? await callButtons("direct") + '<div class="call-row"><button type="button" class="text-button" id="share-phone">' + esc(t("chat.sharePhone")) + "</button></div>"
      : r.room_type !== "support" && r.can_post ? await callButtons("group") : "";
    content.innerHTML = '<div class="chat-head"><h2>' + esc(r.name) + "</h2>" + (r.description ? '<p class="muted">' + esc(r.description) + "</p>" : "") + callBox + "</div>" +
      '<div class="chat-log" id="chat-log" role="log" aria-live="polite" aria-label="' + esc(r.name) + '">' + (d.items.length ? bubblesWithDays(d.items) : '<p class="muted">' + esc(t("messages.first")) + "</p>") + "</div>" +
      (r.can_post ? '<div id="chat-pending" class="chat-pending" hidden></div><div id="emoji-panel" class="emoji-panel" hidden>' + EMOJI.map(e => '<button type="button" data-emoji="' + e + '">' + e + "</button>").join("") + '</div><form id="chat-form" class="chat-form"><input type="file" id="chat-file" hidden multiple accept="image/*,video/mp4,video/quicktime,application/pdf,.docx,.xlsx,.pptx"><button type="button" class="icon-button" id="chat-attach" aria-label="' + esc(t("chat.attach")) + '">' + ic("attach") + '</button><button type="button" class="icon-button" id="chat-emoji" aria-label="' + esc(t("chat.emoji")) + '">' + ic("smile") + '</button><label class="sr-only" for="chat-input">' + esc(t("messages.write")) + '</label><textarea id="chat-input" name="body" rows="1" maxlength="2000" placeholder="' + esc(t("messages.write")) + '"></textarea><button class="primary-button">' + esc(t("messages.send")) + "</button></form>"
        : r.can_join ? '<button type="button" class="primary-button" id="chat-join">' + esc(t("messages.join")) + "</button>"
        : '<p class="muted chat-readonly">' + esc(t(r.status === "active" ? "messages.readOnlyPolicy" : "messages.readOnly")) + "</p>");
    const log = document.querySelector("#chat-log");
    log.scrollTop = log.scrollHeight;
    const roomNow = chatRoom;
    wireCalls(content, async () => roomNow);
    document.querySelector("#share-phone")?.addEventListener("click", async () => {
      if (!confirm(t("chat.sharePhoneConfirm"))) return;
      try { await api("/v1/chats/" + encodeURIComponent(roomNow) + "/share-phone", { method: "POST", body: "{}" }); status(t("chat.phoneShared")); await pollChat(); } catch (x) { status(x.message, true); }
    });
    document.querySelector("#chat-join")?.addEventListener("click", async () => {
      try { await api("/v1/chats/" + encodeURIComponent(chatRoom) + "/join", { method: "POST", body: "{}" }); await chat(); status(t("messages.joined")); } catch (x) { status(x.message, true); }
    });
    const form = document.querySelector("#chat-form");
    if (form) {
      const input = form.querySelector("textarea");
      input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
      const pending = []; // files chosen but not yet sent
      const pendingBox = document.querySelector("#chat-pending"), emojiBox = document.querySelector("#emoji-panel"), fileInput = document.querySelector("#chat-file");
      const drawPending = () => { pendingBox.hidden = !pending.length; pendingBox.innerHTML = pending.map((f, i) => '<span class="pending-chip">' + esc(f.name) + ' <button type="button" data-rm="' + i + '" aria-label="' + esc(t("chat.remove")) + '">×</button></span>').join(""); pendingBox.querySelectorAll("[data-rm]").forEach(b => b.addEventListener("click", () => { pending.splice(Number(b.dataset.rm), 1); drawPending(); })); };
      document.querySelector("#chat-attach").addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", () => { for (const f of fileInput.files) { if (f.size > 40 * 1048576) { status(t("chat.tooLarge"), true); continue; } if (pending.length < 5) pending.push(f); } fileInput.value = ""; drawPending(); });
      document.querySelector("#chat-emoji").addEventListener("click", () => { emojiBox.hidden = !emojiBox.hidden; });
      emojiBox.addEventListener("click", e => { const b = e.target.closest("[data-emoji]"); if (!b) return; const p = input.selectionStart ?? input.value.length; input.value = input.value.slice(0, p) + b.dataset.emoji + input.value.slice(input.selectionEnd ?? p); input.focus(); input.setSelectionRange(p + b.dataset.emoji.length, p + b.dataset.emoji.length); });
      form.addEventListener("submit", async e => {
        e.preventDefault();
        const body = input.value.trim();
        if (!body && !pending.length) return;
        const send = form.querySelector(".primary-button"); send.disabled = true;
        try {
          const ids = [];
          for (const f of pending) {
            const small = await prepareUpload(f);
            const fd = new FormData(); fd.append("file", small, small.name);
            const up = await api("/v1/chats/" + encodeURIComponent(chatRoom) + "/upload", { method: "POST", body: fd });
            ids.push(up.id);
          }
          await api("/v1/chats/" + encodeURIComponent(chatRoom) + "/messages", { method: "POST", body: JSON.stringify({ body, ...(ids.length ? { attachments: ids } : {}) }) });
          input.value = ""; pending.length = 0; drawPending(); emojiBox.hidden = true; await pollChat(); input.focus();
        } catch (x) { status(x.message, true); } finally { send.disabled = false; }
      });
    }
    clearInterval(chatTimer);
    chatTimer = setInterval(() => { if (active === "chat") pollChat().catch(() => {}); else clearInterval(chatTimer); }, 4000);
  }
  async function pollChat() {
    const log = document.querySelector("#chat-log");
    if (!log || !chatRoom) return;
    const d = await api("/v1/chats/" + encodeURIComponent(chatRoom) + "/messages" + (chatLastId ? "?after_id=" + encodeURIComponent(chatLastId) : ""));
    if (d.room && chatDirect && d.room.peer_read_at !== chatPeerRead) {
      chatPeerRead = d.room.peer_read_at || null;
      log.querySelectorAll(".tick[data-t]").forEach(el => { if (chatPeerRead && new Date(chatPeerRead) >= new Date(el.dataset.t)) { el.classList.add("read"); el.textContent = "\u2713\u2713"; el.setAttribute("aria-label", t("chat.read")); } });
    }
    if (!d.items.length) return;
    if (!chatLastId) log.innerHTML = "";
    const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    log.insertAdjacentHTML("beforeend", bubblesWithDays(d.items.filter(m => !log.querySelector('[data-msg="' + m.id + '"]'))));
    chatLastId = d.items.at(-1).id;
    if (atBottom) log.scrollTop = log.scrollHeight;
  }

  async function adminChats() {
    const d = await api("/v1/admin/chats");
    content.innerHTML = panel(t("adminChats.newTitle"), t("adminChats.newText"), '<form id="room-form" class="app-form">' + field(t("adminChats.name"), "name", "", "text", 'required minlength="2" maxlength="80"') + field(t("adminChats.description"), "description", "", "text", 'maxlength="300"') +
        '<label class="field"><span>' + esc(t("adminChats.visibility")) + '</span><select name="visibility">' + option("all_members", t("adminChats.vis.all_members"), true) + option("invite_only", t("adminChats.vis.invite_only"), false) + "</select></label>" +
        '<label class="field"><span>' + esc(t("adminChats.posting")) + '</span><select name="posting_policy">' + option("members", t("adminChats.post.members"), true) + option("moderators_only", t("adminChats.post.moderators_only"), false) + "</select></label>" +
        '<button class="primary-button">' + esc(t("adminChats.create")) + "</button></form>") +
      panel(t("adminChats.listTitle"), "", d.items.length ? d.items.map(r => '<article class="invoice-card"><div class="invoice-top"><div><h3>' + esc(r.name) + "</h3><small>" + esc(t("adminChats.vis." + r.visibility)) + " · " + esc(t("adminChats.post." + r.posting_policy)) + " · " + esc(t("adminChats.stats", { members: r.member_count, msgs: r.messages_7d })) + '</small></div><span class="pill">' + esc(t("adminChats.status." + r.status)) + "</span></div>" +
        '<form class="inline-form" data-room-member="' + esc(r.id) + '"><label class="field"><span>' + esc(t("adminChats.addEmail")) + '</span><input name="email" type="email" required></label><label class="field"><span>' + esc(t("adminStaff.role")) + '</span><select name="role">' + option("member", t("adminChats.role.member"), true) + option("moderator", t("adminChats.role.moderator"), false) + '</select></label><button class="outline-button">' + esc(t("adminChats.add")) + "</button></form>" +
        '<div class="receipt-actions">' + (r.status !== "archived" ? '<button type="button" class="outline-button" data-room-status="archived" data-id="' + esc(r.id) + '">' + esc(t("adminChats.archive")) + "</button>" : '<button type="button" class="outline-button" data-room-status="active" data-id="' + esc(r.id) + '">' + esc(t("adminChats.restore")) + "</button>") + "</div></article>").join("") : '<p class="muted">' + esc(t("adminChats.empty")) + "</p>");
    document.querySelector("#room-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      try { await api("/v1/admin/chats", { method: "POST", body: JSON.stringify({ name: String(f.get("name")).trim(), description: String(f.get("description") || "").trim() || null, visibility: String(f.get("visibility")), posting_policy: String(f.get("posting_policy")) }) }); await adminChats(); status(t("adminChats.created")); } catch (x) { status(x.message, true); }
    });
    content.querySelectorAll("[data-room-member]").forEach(form => form.addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(form);
      try { await api("/v1/admin/chats/" + encodeURIComponent(form.dataset.roomMember) + "/members", { method: "POST", body: JSON.stringify({ email: String(f.get("email")).trim(), role: String(f.get("role")) }) }); form.reset(); status(t("adminChats.added")); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("[data-room-status]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/admin/chats/" + encodeURIComponent(b.dataset.id), { method: "PATCH", body: JSON.stringify({ status: b.dataset.roomStatus }) }); await adminChats(); status(t("biz.saved")); } catch (x) { status(x.message, true); }
    }));
  }

  // ---------- Тесты: self-assessments and hiring tests (content in ru/kk/en) ----------
  // The strengths test has its own Friends name; the server title may still hold the old one.
  const tx = o => { const s = (o && (o[I18N.getLocale()] || o.ru)) || ""; return /gallup pro/i.test(s) ? t("talent.testTitle") : s; };
  let testSlug = null, testResult = null;
  const LIKERT = [1, 2, 3, 4, 5];
  // T-0912d steps 2-3 (owner 09.12): the talent result as 4 screens, one per domain, and «Записаться на разбор» in WhatsApp.
  function talentReviewCta(sorted) {
    const top = sorted.slice(0, 5).map(s => tx(s.title)).join(", ");
    const url = "https://wa.me/" + HELP_WA + "?text=" + encodeURIComponent(t("talent.step.msg", { top }));
    return '<section class="lesson-box talent-cta"><h3>' + esc(t("talent.step.ctaTitle")) + "</h3><p>" + esc(t("talent.step.ctaText")) + '</p><div class="receipt-actions"><a class="primary-button" data-talent-review href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(t("talent.step.ctaBtn")) + "</a></div></section>";
  }
  function talentStepsHtml(sorted, doms, opts) {
    const n = doms.length, rank = new Map(sorted.map((s, i) => [s.id, i]));
    const step = (d, i) => {
      const mine = sorted.filter(s => s.domain === d.id && rank.get(s.id) < 10);
      const level = i === 0 ? "strong" : i === n - 1 ? "weak" : "mid";
      // «Что делать в бизнесе» is part of the paid decoding, so it shows only without the lock.
      const apply = opts.locked ? "" : mine.filter(s => s.detail && s.detail.apply).slice(0, 3).map(s => "<li><b>" + esc(tx(s.title)) + "</b>: " + esc(tx(s.detail.apply)) + "</li>").join("");
      return '<section class="lesson-box talent-step" data-tstep="' + i + '"' + (i ? " hidden" : "") + '><p class="eyebrow">' + esc(t("talent.step.of", { i: i + 1, n })) + "</p><h3>" + esc(tx(d.title)) + ' <span class="pill">' + d.score + "%</span></h3>" +
        '<div class="fig-row-track" aria-hidden="true"><span class="fig-row-bar" style="width:' + Math.max(3, d.score) + '%;background:#7c3aed"></span></div>' +
        (d.text ? "<p>" + esc(tx(d.text)) + "</p>" : "") + '<p class="talent-level talent-level-' + level + '"><b>' + esc(t("talent.step." + level)) + "</b></p>" +
        "<h4>" + esc(t("talent.step.yours")) + "</h4>" + (mine.length ? '<ul class="talent-step-list">' + mine.map(s => "<li><b>" + (rank.get(s.id) + 1) + ". " + esc(tx(s.title)) + "</b> · " + esc(tx(s.short)) + "</li>").join("") + "</ul>" : '<p class="muted">' + esc(t("talent.step.none")) + "</p>") +
        (apply ? "<h4>" + esc(t("talent.step.apply")) + "</h4><ul>" + apply + "</ul>" : "") +
        '<div class="receipt-actions">' + (i ? '<button type="button" class="outline-button" data-tstep-go="' + (i - 1) + '">← ' + esc(t("tests.stepBack")) + "</button>" : "") +
        (i < n - 1 ? '<button type="button" class="primary-button" data-tstep-go="' + (i + 1) + '">' + esc(t("tests.stepNext")) + " →</button>" : "") + "</div></section>";
    };
    return '<div class="talent-steps">' + doms.map(step).join("") + "</div>";
  }
  function wireTalentSteps(root) {
    root.querySelectorAll("[data-tstep-go]").forEach(b => b.addEventListener("click", () => {
      const go = b.dataset.tstepGo;
      root.querySelectorAll("[data-tstep]").forEach(x => { x.hidden = x.dataset.tstep !== go; });
      const cur = root.querySelector('[data-tstep="' + go + '"]');
      if (cur) cur.scrollIntoView({ block: "start", behavior: "smooth" });
    }));
    root.querySelectorAll("[data-talent-review]").forEach(a => a.addEventListener("click", () => atrack("click", "talent-review")));
  }
  /** Talent test result: domain balance and top-5 free; every talent with business, team, delegation, roles and growth after payment. */
  function talentHtml(r, opts = {}) {
    const sorted = [...r.scales].sort((a, b) => b.score - a.score), n = sorted.length;
    const doms = [...r.domains].sort((a, b) => b.score - a.score);
    const domTitle = id => { const d = r.domains.find(x => x.id === id); return d ? tx(d.title) : ""; };
    const domFig = '<figure class="lesson-figure"><figcaption class="fig-title">' + esc(t("talent.domains")) + '</figcaption><div class="fig-rows" role="img" aria-label="' + esc(doms.map(d => tx(d.title) + " " + d.score + "%").join("; ")) + '"><div aria-hidden="true">' +
      doms.map(d => '<div class="fig-row"><div class="fig-row-label">' + esc(tx(d.title)) + '</div><div class="fig-row-track"><span class="fig-row-bar" style="width:' + Math.max(3, d.score) + '%;background:#7c3aed"></span></div><div class="fig-row-value">' + d.score + "%</div></div>").join("") + "</div></div></figure>";
    const top = '<section class="talent-top"><h3>' + esc(t("talent.top5")) + '</h3><ol class="talent-list">' + sorted.slice(0, 5).map((s, i) =>
      '<li class="talent-card"><span class="talent-rank" aria-hidden="true">' + (i + 1) + "</span><div><h4>" + esc(tx(s.title)) + '</h4><p class="talent-dom">' + esc(domTitle(s.domain)) + "</p><p>" + esc(tx(s.short)) + "</p></div></li>").join("") + "</ol></section>";
    const disclaimer = '<p class="muted test-disclaimer">' + esc(tx(r.disclaimer)) + "</p>";
    if (opts.locked) {
      return domFig + talentStepsHtml(sorted, doms, opts) + top + '<section class="decode-lock talent-lock"><div class="decode-blur" aria-hidden="true">' + sorted.slice(5, 8).map(s => "<h3>" + esc(tx(s.title)) + "</h3><p>" + esc(tx(s.short)) + "</p>").join("") +
        '</div><div class="decode-cta"><p class="eyebrow">' + esc(t("decode.eyebrow")) + "</p><h3>" + esc(t("talent.lockTitle", { n })) + "</h3><p>" + esc(t("talent.lockText")) + "</p>" +
        priceBox({ title: t("talent.price"), old: PRICES.talent.old, price: PRICES.talent.price, item: t("talent.price") + ": " + money(PRICES.talent.price) }) +
        priceBox({ title: t("price.decodeAll"), old: PRICES.all.old, price: PRICES.all.price }).replace('class="primary-button learn-pay"', 'class="primary-button learn-pay" data-decode-buy="all-access"') +
        '<a class="text-button" href="' + esc(PAY_URL) + '" target="_blank" rel="noopener noreferrer">' + esc(t("decode.friends")) + "</a>" + kaspiSum(PRICES.resident.price) + "</div></section>" + talentReviewCta(sorted) + disclaimer;
    }
    const lead = doms[0];
    const sec = (k, v) => v ? "<h4>" + esc(t("talent.d." + k)) + "</h4><p>" + esc(tx(v)) + "</p>" : "";
    const full = '<section class="talent-full"><h3>' + esc(t("talent.fullTitle", { n })) + "</h3>" + sorted.map((s, i) =>
      '<details class="lesson-box talent-detail"' + (i < 5 ? " open" : "") + "><summary><b>" + (i + 1) + ". " + esc(tx(s.title)) + '</b> <span class="pill">' + s.score + "% · " + esc(t("talent.band." + s.band)) + '</span></summary><p class="talent-dom">' + esc(domTitle(s.domain)) + "</p><p>" + esc(tx(s.short)) + "</p>" +
        (s.detail ? ["apply", "team", "delegate", "roles", "grow"].map(k => sec(k, s.detail[k])).join("") : "") + "</details>").join("") + "</section>";
    const gaps = '<section class="lesson-box"><h3>' + esc(t("talent.gapsTitle")) + "</h3><p>" + esc(t("talent.gapsText")) + "</p><ul>" + sorted.slice(-5).reverse().map(s => "<li><b>" + esc(tx(s.title)) + "</b>: " + esc(tx(s.short)) + "</li>").join("") + "</ul></section>";
    return domFig + (lead ? '<section class="lesson-box"><h3>' + esc(t("talent.leadDomain", { domain: tx(lead.title) })) + "</h3></section>" + talentStepsHtml(sorted, doms, opts) : "") + top + talentReviewCta(sorted) + full + gaps + disclaimer;
  }
  function resultHtml(r, opts = {}) {
    if (Array.isArray(r.domains) && r.domains.length) return talentHtml(r, opts);
    const bar = s => '<div class="fig-row"><div class="fig-row-label">' + esc(tx(s.title)) + (r.top.includes(s.id) && s.band === "high" ? ' <span class="pill top-pill">' + esc(r.top_label ? tx(r.top_label) : t("tests.top")) + "</span>" : "") + '</div><div class="fig-row-track"><span class="fig-row-bar" style="width:' + Math.max(3, s.score) + "%;background:" + (s.band === "high" ? "#2e9e5b" : s.band === "low" ? "#d93f5c" : "#1877f2") + '"></span></div><div class="fig-row-value">' + s.score + (s.total != null ? "% · " + s.correct + "/" + s.total : "%") + "</div></div>";
    const sorted = [...r.scales].sort((a, b) => b.score - a.score);
    // A diagnostic test links each scale to a course; the button shows only where the band calls for action.
    const courseBtn = s => opts.courses && s.course && s.band !== "low" ? '<div class="receipt-actions"><button type="button" class="outline-button" data-course="' + esc(s.course) + '">' + esc(t("tests.openCourse")) + "</button></div>" : "";
    const offer = opts.courses && r.offer ? '<section class="lesson-box test-offer"><h3>' + esc(tx(r.offer.title)) + "</h3><p>" + esc(tx(r.offer.text)) + '</p><div class="receipt-actions"><a class="primary-button" href="' + esc(PAY_URL) + '" target="_blank" rel="noopener noreferrer">' + esc(tx(r.offer.cta)) + "</a></div>" + kaspiSum(PRICES.resident.price) + "</section>" : "";
    return (r.overall != null ? '<div class="kpi-grid">' + statTile(t("tests.overall"), r.overall + "%") + "</div>" : "") +
      '<figure class="lesson-figure"><figcaption class="fig-title">' + esc(t("tests.profile")) + '</figcaption><div class="fig-rows" role="img" aria-label="' + esc(sorted.map(s => tx(s.title) + " " + s.score + "%").join("; ")) + '"><div aria-hidden="true">' + sorted.map(bar).join("") + "</div></div></figure>" +
      (opts.locked
        ? '<div class="test-scales">' + sorted.slice(0, 1).map(s => '<section class="lesson-box top-scale"><h3>' + esc(tx(s.title)) + " · " + s.score + "%</h3><p>" + esc(tx(s.text)) + "</p>" + courseBtn(s) + "</section>").join("") + offer + "</div>" +
          '<section class="decode-lock"><div class="decode-blur" aria-hidden="true">' + sorted.slice(1, 4).map(s => "<h3>" + esc(tx(s.title)) + "</h3><p>" + esc(tx(s.text)).slice(0, 160) + "</p>").join("") + '</div><div class="decode-cta"><p class="eyebrow">' + esc(t("decode.eyebrow")) + "</p><h3>" + esc(t("decode.title", { n: sorted.length - 1 })) + "</h3><p>" + esc(t("decode.text", { n: sorted.length - 1 })) + "</p>" + priceBox({ title: t("price.decode"), old: PRICES.decode.old, price: PRICES.decode.price, pct: PRICES.decode.pct, item: t("price.decode") + " — " + money(PRICES.decode.price) }) +
            priceBox({ title: t("price.decodeAll"), old: PRICES.all.old, price: PRICES.all.price }).replace('class="primary-button learn-pay"', 'class="primary-button learn-pay" data-decode-buy="all-access"') +
            '<a class="text-button" href="' + esc(PAY_URL) + '" target="_blank" rel="noopener noreferrer">' + esc(t("decode.friends")) + "</a>" + kaspiSum(PRICES.resident.price) + "</div></section>"
        : '<div class="test-scales">' + sorted.map(s => '<section class="lesson-box' + (r.top.includes(s.id) && s.band === "high" ? " top-scale" : "") + '"><h3>' + esc(tx(s.title)) + " · " + s.score + "%</h3><p>" + esc(tx(s.text)) + "</p>" + courseBtn(s) + "</section>").join("") + "</div>" + offer) +
      (opts.review && r.review ? '<details class="lesson-box"><summary>' + esc(t("tests.review")) + "</summary><ol>" + r.review.map(q => "<li><p>" + esc(tx(q.text)) + "</p><p class=\"" + (q.answer === q.correct ? "good-text" : "warn-text") + '">' + esc(t("tests.answered")) + ": " + esc(tx(q.options[q.answer])) + (q.answer === q.correct ? " ✓" : " ✕ · " + esc(t("tests.correctIs")) + ": " + esc(tx(q.options[q.correct]))) + "</p>" + (q.explanation ? '<p class="muted">' + esc(tx(q.explanation)) + "</p>" : "") + "</li>").join("") + "</ol></details>" : "") +
      '<p class="muted test-disclaimer">' + esc(tx(r.disclaimer)) + "</p>";
  }
  function runnerHtml(test, extraTop = "") {
    const q = (it, i) => {
      const legend = '<legend><span class="test-num">' + (i + 1) + "/" + test.items.length + "</span> " + esc(tx(it.text)) + "</legend>";
      const opts = test.kind === "likert"
        ? '<div class="likert">' + LIKERT.map(v => '<label class="likert-opt"><input type="radio" name="a' + i + '" value="' + v + '" required><span>' + esc(t("tests.likert" + v)) + "</span></label>").join("") + "</div>"
        : it.options.map((o, k) => '<label class="quiz-option"><input type="radio" name="a' + i + '" value="' + k + '" required> <span>' + esc(tx(o)) + "</span></label>").join("");
      return '<fieldset class="quiz-q test-q">' + legend + opts + "</fieldset>";
    };
    return '<section class="lesson-box"><p class="eyebrow">' + esc(t(test.audience === "hiring" ? "tests.hiring" : "tests.self")) + "</p><h2>" + esc(tx(test.title)) + "</h2><p>" + esc(tx(test.description)) + '</p><p class="muted">' + esc(t("tests.meta", { n: test.item_count, minutes: test.minutes })) + "</p>" +
      (test.kind === "choice" ? '<p class="demo-note">' + esc(t("tests.choiceHint")) + "</p>" : "") + "</section>" + extraTop +
      '<form id="test-form" class="app-form test-form"><div class="test-progress learn-progress" aria-hidden="true"><span id="test-bar" style="width:0%"></span></div><small id="test-count" aria-live="polite">' + esc(t("tests.progress", { done: 0, total: test.items.length })) + "</small>" +
      test.items.map(q).join("") + '<div id="test-extra"></div><button class="primary-button">' + esc(t("tests.finish")) + '</button><p class="muted test-disclaimer">' + esc(tx(test.disclaimer)) + "</p></form>";
  }
  // One question per screen (owner 09.12, T-0912d): «Вопрос 12 из 120», large answers, auto-advance,
  // «Назад», answers kept on the device so a closed tab continues from the first open question.
  const testDraftKey = (slug, n) => "fr_test_" + (slug || "x") + "_" + n;
  const dropTestDraft = (slug, n) => { try { localStorage.removeItem(testDraftKey(slug, n)); } catch { /* private mode */ } };
  /** onSubmit returns "keep" when the result is not shown yet (a guest still has to enter the code): the saved answers stay on the device. */
  function wireRunner(test, onSubmit) {
    const form = document.querySelector("#test-form");
    const n = test.items.length;
    const qs = [...form.querySelectorAll(".test-q")];
    const btn = form.querySelector("button.primary-button");
    const count = document.querySelector("#test-count");
    const key = testDraftKey(test.slug, n);
    const picked = i => form.querySelector('input[name="a' + i + '"]:checked');
    const save = () => { try { const a = {}; for (let i = 0; i < n; i++) { const c = picked(i); if (c) a[i] = c.value; } localStorage.setItem(key, JSON.stringify(a)); } catch { /* private mode: no autosave */ } };
    try { const a = JSON.parse(localStorage.getItem(key) || "{}"); Object.keys(a).forEach(i => { const el = form.querySelector('input[name="a' + Number(i) + '"][value="' + Number(a[i]) + '"]'); if (el) el.checked = true; }); } catch { /* ignore */ }
    form.classList.add("step");
    const nav = document.createElement("div");
    nav.className = "step-nav";
    nav.innerHTML = '<button type="button" class="outline-button" id="step-back">← ' + esc(t("tests.stepBack")) + '</button><span class="muted" id="step-done"></span><button type="button" class="outline-button" id="step-next">' + esc(t("tests.stepNext")) + ' →</button>';
    btn.before(nav);
    const back = nav.querySelector("#step-back"), next = nav.querySelector("#step-next");
    let cur = 0, timer = null;
    const firstOpen = () => { for (let i = 0; i < n; i++) if (!picked(i)) return i; return n - 1; };
    const show = i => {
      if (!form.isConnected) return;
      cur = Math.max(0, Math.min(n - 1, i));
      qs.forEach((q, k) => q.classList.toggle("cur", k === cur));
      const done = test.items.filter((_, k) => picked(k)).length;
      document.querySelector("#test-bar").style.width = Math.round(done / n * 100) + "%";
      count.textContent = t("tests.step", { i: cur + 1, n });
      nav.querySelector("#step-done").textContent = t("tests.progress", { done, total: n });
      back.style.visibility = cur === 0 ? "hidden" : "visible";
      next.style.visibility = picked(cur) && cur < n - 1 ? "visible" : "hidden";
      btn.hidden = done < n;
    };
    form.addEventListener("change", e => {
      save();
      show(cur);
      if (!/^a\d+$/.test((e.target && e.target.name) || "")) return;
      clearTimeout(timer);
      // Next unanswered question; when all are answered the «Узнать результат» button shows.
      timer = setTimeout(() => { const nx = firstOpen(); show(picked(nx) ? cur : nx); }, 260);
    });
    back.addEventListener("click", () => { clearTimeout(timer); show(cur - 1); });
    next.addEventListener("click", () => { clearTimeout(timer); show(cur + 1); });
    show(firstOpen());
    form.addEventListener("submit", async e => {
      e.preventDefault();
      clearTimeout(timer);
      const miss = firstOpen();
      if (!picked(miss)) { show(miss); return; }
      const f = new FormData(form);
      const answers = test.items.map((_, i) => Number(f.get("a" + i)));
      btn.disabled = true;
      try { if (await onSubmit(answers, f) === "keep") btn.disabled = false; else dropTestDraft(test.slug, n); } catch (x) { status(x.message, true); btn.disabled = false; }
    });
  }

  const TEST_GROUPS = [["psy", [["stress-burnout", "battery-low", "#ea580c"], ["emotional-intelligence", "heart", "#e11d48"], ["ext:depressiya", "cloud-rain", "#2563eb"], ["ext:trevoga", "activity", "#0891b2"]]], ["money", [["money-mindset", "wallet", "#059669"], ["entrepreneur-potential", "rocket", "#db2777"], ["decision-style", "git-branch", "#4f46e5"], ["manager-roles-paei", "briefcase", "#4338ca"]]], ["person", [["strengths", "sparkles", "#7c3aed"], ["behavior-style", "users", "#9333ea"], ["big-five", "layers", "#1d4ed8"], ["personality-types", "compass", "#c2410c"], ["logic-iq", "brain", "#0d9488"]]], ["career", [["career-interests", "map", "#15803d"], ["career-values", "gem", "#be123c"], ["work-motivation", "flame", "#dc2626"]]], ["team", [["leadership-style", "crown", "#d97706"], ["conflict-style", "swords", "#b45309"], ["team-roles", "puzzle", "#0369a1"]]], ["hire", [["hire-sales-manager", "handshake", "#334155"], ["hire-administrator", "clipboard", "#334155"], ["hire-customer-service", "smile", "#334155"], ["hire-logic-numbers", "calculator", "#334155"], ["hire-reliability", "shield-check", "#334155"], ["hire-team-lead", "user-check", "#334155"]]]];
  async function tests() {
    const [d, inv, mine] = await Promise.all([api("/v1/tests"), api("/v1/tests/invites").catch(() => ({ items: [] })), api("/v1/me/test-results").catch(() => ({ items: [] }))]);
    // «Мои результаты» (06.12): every saved result, newest first; a tap opens it the same way as right after the test.
    const myRes = (mine.items || []).filter(r => r && r.test && r.test.slug).slice(0, 12);
    const myBox = myRes.length ? '<section class="empty-panel my-results" aria-labelledby="my-res-title"><h2 id="my-res-title">' + esc(t("tests.myResults")) + '</h2><p class="muted">' + esc(t("tests.myResultsText")) + "</p>" +
      myRes.map((r, i) => '<div class="list-row"><div><strong>' + esc(tx(r.test.title)) + "</strong><small>" + esc(date(r.created_at)) + (r.overall != null ? " · " + r.overall + "%" : "") + '</small></div><button type="button" class="outline-button" data-my-res="' + i + '">' + esc(t("tests.openResult")) + "</button></div>").join("") + "</section>" : "";
    const card = x => '<article class="invoice-card test-card"><div class="invoice-top"><div><span class="pill">' + esc(t("tests.meta", { n: x.item_count, minutes: x.minutes })) + "</span><h3>" + esc(tx(x.title)) + "</h3></div></div><p>" + esc(tx(x.description)) + "</p>" +
      (x.last ? '<p class="demo-note">' + esc(t("tests.lastAt", { date: date(x.last.created_at) })) + (x.last.overall != null ? " · " + x.last.overall + "%" : "") + "</p>" : "") +
      '<div class="receipt-actions"><button type="button" class="' + (x.audience === "hiring" ? "outline-button" : "primary-button") + '" data-test="' + esc(x.slug) + '">' + esc(t(x.audience === "hiring" ? "tests.tryYourself" : x.last ? "tests.retake" : "tests.start")) + "</button>" +
      (x.audience === "hiring" ? '<button type="button" class="primary-button" data-invite="' + esc(x.slug) + '">' + esc(t("tests.sendCandidate")) + "</button>" : "") + "</div></article>";
    const self = d.items.filter(x => x.audience === "self"), hiring = d.items.filter(x => x.audience === "hiring");
    const invRow = i => '<article class="invoice-card"><div class="invoice-top"><div><h3>' + esc(i.candidate_name) + (i.position ? " · " + esc(i.position) : "") + "</h3><small>" + esc(tx(i.test_title)) + " · " + esc(date(i.created_at)) + '</small></div><span class="pill">' + esc(t("tests.status." + i.status)) + "</span></div>" +
      (i.result ? '<details><summary>' + esc(t("tests.showResult")) + (i.result.overall != null ? " · " + i.result.overall + "%" : "") + "</summary>" + resultHtml(i.result, { review: true }) + "</details>" : "") +
      '<div class="receipt-actions"><button type="button" class="text-button" data-invite-del="' + esc(i.id) + '">' + esc(t("tests.deleteInvite")) + "</button></div></article>";
    // One screen: every test as a chip in a themed group; hiring chips open their card below the groups.
    const bySlug = Object.fromEntries(d.items.map(x => [x.slug, x]));
    const chip = ([slug, , color]) => {
      const ext = slug.startsWith("ext:"), x = bySlug[slug];
      if (!ext && !x) return "";
      const label = esc(t("testShort." + slug.replace("ext:", "")));
      const done = x && x.last ? " done" : "";
      return ext ? '<a class="tchip" style="--c:' + color + '" href="/tests/' + slug.slice(4) + '.html?s=app"><i></i>' + label + "</a>"
        : '<button type="button" class="tchip' + done + '" style="--c:' + color + '" ' + (x.audience === "hiring" ? 'data-hire="' : 'data-test="') + esc(slug) + '"><i></i>' + label + "</button>";
    };
    const groups = TEST_GROUPS.map(([g, list]) => '<section class="tgroup"><h3>' + esc(t("testGroup." + g)) + '</h3><div class="tchips">' + list.map(chip).join("") + "</div></section>").join("");
    const ts = bySlug.strengths;
    const hero = ts ? '<article class="talent-hero"><p class="eyebrow">' + esc(t("talent.eyebrow")) + "</p><h2>" + esc(t("testShort.strengths")) + '</h2><p class="talent-tag">' + esc(t("talent.tagline")) + "</p><p>" + esc(t("talent.heroText", { items: ts.item_count, minutes: ts.minutes, price: money(PRICES.talent.price), old: money(PRICES.talent.old) })) + "</p>" +
      '<div class="receipt-actions"><button type="button" class="primary-button" data-test="strengths">' + esc(t(ts.last ? "tests.retake" : "talent.cta")) + "</button></div>" + gallupNote() + "</article>" : "";
    content.innerHTML = myBox + hero + '<div class="tgroups">' + groups + '</div><div id="hire-card"></div><div id="invite-box"></div>' +
      (inv.items.length ? panel(t("tests.invitesTitle"), t("tests.invitesText"), inv.items.map(invRow).join("")) : "");
    const wireTest = root => root.querySelectorAll("[data-test]").forEach(b => b.addEventListener("click", () => { testSlug = b.dataset.test; testResult = null; render("test"); }));
    wireTest(content);
    content.querySelectorAll("[data-my-res]").forEach(b => b.addEventListener("click", () => { const r = myRes[Number(b.dataset.myRes)]; testSlug = r.test.slug; testResult = r; render("test"); }));
    content.querySelectorAll("[data-hire]").forEach(b => b.addEventListener("click", () => {
      const box = document.querySelector("#hire-card"); box.innerHTML = card(bySlug[b.dataset.hire]); wireTest(box); wireInvite(box); box.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }));
    const wireInvite = root => root.querySelectorAll("[data-invite]").forEach(b => b.addEventListener("click", () => {
      const x = d.items.find(y => y.slug === b.dataset.invite);
      const box = document.querySelector("#invite-box");
      box.innerHTML = '<form id="invite-form" class="app-form lesson-box"><h3>' + esc(t("tests.inviteTitle", { test: tx(x.title) })) + "</h3>" + field(t("tests.candidate"), "candidate_name", "", "text", 'required maxlength="120"') + field(t("tests.position"), "position", "", "text", 'maxlength="120"') +
        '<button class="primary-button">' + esc(t("tests.createLink")) + '</button><div id="invite-link"></div></form>';
      box.scrollIntoView({ block: "nearest" });
      box.querySelector("[name=candidate_name]").focus();
      box.querySelector("#invite-form").addEventListener("submit", async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        try {
          const r = await api("/v1/tests/" + encodeURIComponent(x.slug) + "/invites", { method: "POST", body: JSON.stringify({ candidate_name: String(f.get("candidate_name")).trim(), position: String(f.get("position") || "").trim() || undefined }) });
          const url = location.origin + location.pathname + "?test=" + encodeURIComponent(r.token);
          const msg = t("tests.inviteMessage", { name: String(f.get("candidate_name")).trim(), url });
          document.querySelector("#invite-link").innerHTML = '<label class="field"><span>' + esc(t("tests.linkReady")) + '</span><input readonly value="' + esc(url) + '" id="invite-url"></label><div class="receipt-actions"><button type="button" class="outline-button" id="copy-invite">' + esc(t("tests.copy")) + '</button><a class="primary-button" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=' + encodeURIComponent(msg) + '">WhatsApp</a></div>';
          document.querySelector("#copy-invite").addEventListener("click", async () => { try { await navigator.clipboard.writeText(url); status(t("tests.copied")); } catch { document.querySelector("#invite-url").select(); } });
        } catch (x2) { status(x2.message, true); }
      });
    }));
    content.querySelectorAll("[data-invite-del]").forEach(b => b.addEventListener("click", async () => {
      if (!confirm(t("tests.deleteConfirm"))) return;
      try { await api("/v1/tests/invites/" + encodeURIComponent(b.dataset.inviteDel), { method: "DELETE" }); await tests(); } catch (x) { status(x.message, true); }
    }));
  }

  const gallupNote = () => '<p class="gallup-note">' + esc(t("gallup.disclaimer")) + "</p>";
  async function test() {
    if (!testSlug) { active = "tests"; setHeading("tests"); return tests(); }
    if (!testResult) atrack("click", "test-start");
    const back = "";
    if (testResult) {
      // Self tests: the profile is free, the full decoding comes with any paid learning (AI academy, all-access) or membership.
      const acc = testResult.test.audience === "self" ? await api("/v1/learn/access").catch(() => ({ access: true })) : { access: true };
      const locked = !(acc.access || (acc.tracks || []).length);
      content.innerHTML = back + '<section class="lesson-box"><p class="eyebrow">' + esc(t("tests.result")) + "</p><h2>" + esc(tx(testResult.test.title)) + "</h2></section>" + resultHtml(testResult, { review: true, locked, courses: true }) + (testResult.test.slug === "strengths" ? gallupNote() : "") +
        '<div class="receipt-actions"><button type="button" class="outline-button" id="test-again">' + esc(t("tests.retake")) + "</button></div>";
      document.querySelector("#test-again").addEventListener("click", () => { testResult = null; render("test"); });
      wireTalentSteps(content);
      content.querySelectorAll("[data-course]").forEach(b => b.addEventListener("click", () => { learnCourse = b.dataset.course; render("course"); }));
      content.querySelectorAll("[data-decode-buy]").forEach(b => b.addEventListener("click", async () => {
        try { await api("/v1/learn/products/" + encodeURIComponent(b.dataset.decodeBuy) + "/orders", { method: "POST", body: JSON.stringify({}) }); status(t("academy.ordered")); }
        catch (x) { if (x.code !== "product_already_owned") { status(x.message, true); return; } }
        render("learn");
      }));
      return;
    }
    const tdef = await api("/v1/tests/" + encodeURIComponent(testSlug));
    content.innerHTML = back + runnerHtml(tdef) + (testSlug === "strengths" ? gallupNote() : "");
    wireRunner(tdef, async answers => {
      if (!token()) { const slug = testSlug; giftOffer(t("gift.test", { title: tx(tdef.title) }), () => { pendingAnswers = { slug, answers }; }); return "keep"; }
      testResult = await api("/v1/tests/" + encodeURIComponent(testSlug) + "/submit", { method: "POST", body: JSON.stringify({ answers, locale: I18N.getLocale() }) });
      await render("test");
      window.scrollTo(0, 0);
    });
  }

  // Candidate opens ?test=TOKEN without an account.
  async function candidateTest(tokenValue) {
    setHeading("tests");
    const bar = document.querySelector(".topbar-right");
    if (bar) bar.innerHTML = I18N.switcherHtml() + themeButton();
    let d;
    try { d = await api("/v1/public/test-invites/" + encodeURIComponent(tokenValue)); }
    catch (x) { content.innerHTML = '<div class="empty-panel"><h2>' + esc(t("tests.candidateUnavailable")) + "</h2><p>" + esc(x.message) + "</p></div>"; return; }
    const hello = '<div class="demo-note">' + esc(t("tests.candidateHello", { name: d.candidate_name, sender: d.sender || "Friends" })) + "</div>";
    content.innerHTML = runnerHtml(d.test, hello);
    document.querySelector("#test-extra").innerHTML = '<label class="consent-field"><input type="checkbox" name="consent" required> <span>' + esc(t("tests.candidateConsent", { sender: d.sender || "Friends" })) + "</span></label>";
    wireRunner(d.test, async (answers, f) => {
      await api("/v1/public/test-invites/" + encodeURIComponent(tokenValue), { method: "POST", body: JSON.stringify({ answers, consent: f.get("consent") === "on", locale: I18N.getLocale() }) });
      content.innerHTML = '<div class="empty-panel"><div class="brand-mark" aria-hidden="true">✓</div><h2>' + esc(t("tests.candidateDone")) + "</h2><p>" + esc(t("tests.candidateDoneText")) + "</p></div>";
      window.scrollTo(0, 0);
    });
  }

  // ---------- Карточка дня: one helpful pop-up a day ----------
  let nudgeChecked = false;
  const MOODS = ["face1", "face2", "face3", "face4", "face5"];
  const NUDGE_GO = { event_soon: "events", missed_events: "events", poll_open: "polls", crm_sales: "business", jobs_new: "announcements", course_continue: "course", test_try: "test",
    crm_start: "business", crm_team: "business", learn_start: "learn", ai_try: "learn", chats_join: "messages", discounts_try: "discounts", whatsapp_connect: "profile",
    newbie1: "profile", newbie2: "learn", newbie3: "events", newbie4: "professions", newbie5: "messages", newbie7: "membership" };
  // The «карточка дня» never greets a person at the door: it waits until they have spent
  // NUDGE_AFTER_MS of visible time in the app, and until they are not typing or in another dialog.
  // A newcomer (first seen on this device less than 8 days ago) gets the first-week card after 90 seconds, not 7 minutes.
  const FIRST_SEEN = (() => { try { const k = "friends.firstSeen"; let v = Number(localStorage.getItem(k)); if (!v) { v = Date.now(); localStorage.setItem(k, String(v)); } return v; } catch { return Date.now(); } })();
  const NEWCOMER = Date.now() - FIRST_SEEN < 8 * 86400000;
  const NUDGE_AFTER_MS = typeof window.FRIENDS_NUDGE_AFTER_MS === "number" ? window.FRIENDS_NUDGE_AFTER_MS : (NEWCOMER ? 90 * 1000 : 7 * 60 * 1000);
  function waitActiveTime(ms) {
    return new Promise(res => {
      let spent = 0, last = Date.now();
      const tick = () => {
        const now = Date.now();
        if (document.visibilityState === "visible" && !document.querySelector("#demo-welcome")) spent += now - last;
        last = now;
        const busy = document.querySelector("dialog[open], #demo-welcome") || (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName));
        if (spent >= ms && !busy && token()) { clearInterval(timer); res(); }
      };
      const timer = setInterval(tick, Math.min(1000, Math.max(100, ms / 4)));
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") last = Date.now(); });
    });
  }
  async function maybeNudge() {
    if (nudgeChecked) return;
    nudgeChecked = true;
    await waitActiveTime(NUDGE_AFTER_MS);
    let r;
    try { r = await api("/v1/me/nudge/today", { method: "POST", body: "{}" }); } catch { return; }
    const n = r && r.nudge;
    if (!n) return;
    const d = n.data || {};
    const when = d.starts_at ? date(d.starts_at) : "";
    const icon = ic({ event_soon: "calendar", missed_events: "wave", poll_open: "help", crm_sales: "business", course_continue: "learn", test_try: "test", jobs_new: "briefcase", mood: d.winter ? "coffee" : "sun", crm_start: "trend", crm_team: "users", learn_start: "learn", ai_try: "spark", chats_join: "chat", discounts_try: "percent", whatsapp_connect: "phone",
      newbie1: "users", newbie2: "learn", newbie3: "calendar", newbie4: "trend", newbie5: "chat", newbie6: "phone", newbie7: "spark" }[n.kind]);
    const title = t("nudge." + n.kind + ".title" + (n.kind === "mood" && d.winter ? "Winter" : ""), { title: d.title || "", when, name: d.name || "", count: d.count || 0 });
    const text = t("nudge." + n.kind + ".text" + (n.kind === "mood" && d.winter ? "Winter" : ""), { title: d.title || d.question || "", when, name: d.name || "", count: d.count || 0, done: d.done || 0, total: d.total || 0 });
    const dlg = document.createElement("dialog");
    dlg.className = "nudge-dialog";
    dlg.setAttribute("aria-labelledby", "nudge-title");
    dlg.innerHTML = '<div class="nudge-icon" aria-hidden="true">' + icon + '</div><p class="eyebrow">' + esc(t("nudge.eyebrow")) + '</p><h2 id="nudge-title">' + esc(title) + "</h2><p>" + esc(text) + "</p>" +
      (n.kind === "mood" ? '<div class="mood-row" role="group" aria-label="' + esc(t("nudge.moodLabel")) + '">' + MOODS.map((e, i) => '<button type="button" class="mood-btn" data-mood="' + (i + 1) + '" aria-label="' + esc(t("nudge.mood" + (i + 1))) + '">' + ic(e, "ic-mood") + "<small>" + esc(t("nudge.mood" + (i + 1))) + "</small></button>").join("") + '</div><div id="mood-reply" aria-live="polite"></div>'
        : '<div class="nudge-actions"><button type="button" class="primary-button" id="nudge-go">' + esc(t("nudge." + n.kind + ".cta")) + "</button></div>") +
      '<div class="nudge-foot"><button type="button" class="text-button" id="nudge-later">' + esc(t("nudge.later")) + '</button><button type="button" class="text-button" id="nudge-off">' + esc(t("nudge.off")) + "</button></div>";
    document.body.appendChild(dlg);
    const close = () => { if (dlg.open && typeof dlg.close === "function") dlg.close(); dlg.remove(); };
    const act = action => api("/v1/me/nudge/action", { method: "POST", body: JSON.stringify({ action }) }).catch(() => {});
    dlg.addEventListener("cancel", () => { act("later"); });
    dlg.addEventListener("close", () => dlg.remove());
    dlg.querySelector("#nudge-later").addEventListener("click", () => { act("later"); close(); });
    dlg.querySelector("#nudge-off").addEventListener("click", async () => {
      try { await api("/v1/me/nudge/settings", { method: "PUT", body: JSON.stringify({ enabled: false }) }); status(t("nudge.offDone")); } catch (x) { status(x.message, true); }
      close();
    });
    const go = dlg.querySelector("#nudge-go");
    if (go) go.addEventListener("click", () => {
      act("done");
      close();
      if (n.kind === "course_continue") learnCourse = n.ref;
      if (n.kind === "test_try") { testSlug = n.ref; testResult = null; }
      if (n.kind === "ai_try") learnFilter = "ai";
      if (n.kind === "newbie6") { window.open("https://wa.me/77010999592?text=" + encodeURIComponent(t("nudge.newbie6.wa")), "_blank", "noopener"); return; }
      render(NUDGE_GO[n.kind]);
    });
    dlg.querySelectorAll("[data-mood]").forEach(b => b.addEventListener("click", async () => {
      const mood = Number(b.dataset.mood);
      dlg.querySelectorAll("[data-mood]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      let res = { support: mood <= 2 };
      try { res = await api("/v1/me/mood", { method: "POST", body: JSON.stringify({ mood }) }); } catch { /* still show the reply */ }
      const box = dlg.querySelector("#mood-reply");
      box.innerHTML = '<p class="demo-note">' + esc(t(res.support ? "nudge.moodLow" : mood === 3 ? "nudge.moodMid" : "nudge.moodHigh")) + "</p>" +
        (res.support ? '<div class="nudge-actions"><button type="button" class="primary-button" data-nudge-view="checkin">' + esc(t("nudge.askHelp")) + '</button><button type="button" class="outline-button" data-nudge-view="messages">' + esc(t("nudge.talk")) + "</button></div>"
          : '<div class="nudge-actions"><button type="button" class="primary-button" id="nudge-thanks">' + esc(t("nudge.thanks")) + "</button></div>");
      box.querySelectorAll("[data-nudge-view]").forEach(x => x.addEventListener("click", () => { close(); render(x.dataset.nudgeView); }));
      box.querySelector("#nudge-thanks")?.addEventListener("click", close);
      box.querySelector("button")?.focus();
    }));
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }

  // ---------- Настройки ----------
  async function settings() {
    const [mem, nud] = await Promise.all([api("/v1/me/membership").catch(() => ({ membership: null })), api("/v1/me/nudge/settings").catch(() => ({ enabled: true }))]);
    const m = mem.membership;
    const themeOpt = (id, sw) => '<button type="button" class="theme-card' + (themeChoice() === id ? " active" : "") + '" data-set-theme="' + id + '" aria-pressed="' + (themeChoice() === id) + '"><span class="theme-swatch" style="background:' + sw[0] + '"><i style="background:' + sw[1] + '"></i><i style="background:' + sw[2] + '"></i></span><span>' + esc(palName(id)) + "</span></button>";
    const subText = !m ? t("settings.subNone") : m.active ? (m.ends_at ? t("settings.subUntil", { date: day(m.ends_at), days: m.days_left }) : t("settings.subActive")) : t("settings.subExpired", { date: m.ends_at ? day(m.ends_at) : "—" });
    const warn = m && m.active && m.days_left != null && m.days_left <= 30;
    const va = viewAs();
    const viewBox = await realStaff() ? panel(t("viewas.title"), t("viewas.text"), '<div class="receipt-actions viewas-row">' +
      [["guest", "viewas.guest"], ["resident", "viewas.resident"], ["", "viewas.off"]].map(([k, l]) => '<button type="button" class="' + ((va || "") === k ? "primary-button" : "outline-button") + '" data-viewas="' + k + '" aria-pressed="' + ((va || "") === k) + '">' + esc(t(l)) + "</button>").join("") + "</div>") : "";
    content.innerHTML = viewBox +
      panel(t("settings.language"), t("settings.languageText"), I18N.switcherHtml()) +
      panel(t("settings.look"), t("settings.lookText"), '<div class="theme-row">' + Object.keys(PALETTES).map(id => themeOpt(id, [PALETTES[id][1], PALETTES[id][1], PAL_SW[id]])).join("") + "</div>") +
      (canSpeak() ? panel(t("voice.title"), t("voice.text"), '<div id="voice-box" class="loading-panel">' + esc(t("common.loading")) + "</div>") : "") +
      panel(t("settings.subscription"), "", '<div class="sub-box' + (warn ? " warn" : "") + '"><strong>' + esc(subText) + "</strong>" + (m && m.days_left != null && m.active ? '<div class="learn-progress" aria-hidden="true"><span style="width:' + Math.max(3, Math.min(100, Math.round(m.days_left / 365 * 100))) + '%"></span></div>' : "") + '</div><div class="receipt-actions"><button type="button" class="primary-button" data-view="membership">' + esc(t(warn || (m && !m.active) ? "settings.renew" : "settings.invoices")) + "</button></div>") +
      panel(t("settings.notifications"), "", '<label class="consent-field"><input type="checkbox" id="set-nudge"' + (nud.enabled ? " checked" : "") + "> <span>" + esc(t("nudge.settingsLabel")) + '</span></label><div id="push-toggle"></div><div class="receipt-actions"><button type="button" class="outline-button" data-view="profile">' + esc(t("settings.whatsapp")) + "</button></div>") +
      panel(t("settings.account"), t("settings.remembered"), '<div class="receipt-actions"><button type="button" class="outline-button" data-view="profile">' + esc(t("settings.profile")) + '</button><button type="button" class="outline-button" id="logout-all">' + esc(t("settings.logoutAll")) + "</button>" +
        (privacyPolicyUrl ? '<a class="outline-button" href="' + esc(safeUrl(privacyPolicyUrl)) + '" target="_blank" rel="noopener noreferrer">' + esc(t("consent.link")) + "</a>" : "") + "</div>");
    voiceSettings();
    pushToggle();
    document.querySelector("#logout-all")?.addEventListener("click", () => { if (confirm(t("settings.logoutAllConfirm"))) logout(true); });
    content.querySelectorAll("[data-set-theme]").forEach(b => b.addEventListener("click", () => { store.set(THEME_KEY, b.dataset.setTheme); applyTheme(b.dataset.setTheme); settings(); }));
    content.querySelectorAll("[data-set-accent]").forEach(b => b.addEventListener("click", () => { store.set("friends.accent", b.dataset.setAccent); applyTheme(themeChoice()); settings(); }));
    document.querySelector("#set-nudge").addEventListener("change", async e => {
      try { await api("/v1/me/nudge/settings", { method: "PUT", body: JSON.stringify({ enabled: e.target.checked }) }); status(t("biz.saved")); } catch (x) { status(x.message, true); }
    });
  }

  /** Push on/off in Settings (06.12): turning it off removes the subscription on the server and on the phone. */
  async function pushToggle() {
    const box = document.querySelector("#push-toggle");
    if (!box) return;
    const st = await pushState();
    if (st === "none") return;
    if (st === "install" || st === "denied") { box.innerHTML = '<p class="muted">' + esc(t(st === "install" ? "push.install" : "push.denied")) + "</p>"; return; }
    box.innerHTML = '<label class="consent-field"><input type="checkbox" id="set-push"' + (st === "on" ? " checked" : "") + "> <span>" + esc(t("push.toggle")) + "</span></label>";
    box.querySelector("#set-push").addEventListener("change", async e => {
      const on = e.target.checked;
      e.target.disabled = true;
      try {
        const reg = await navigator.serviceWorker.ready;
        if (on) {
          if ((await Notification.requestPermission()) !== "granted") { e.target.checked = false; status(t("push.denied"), true); return; }
          const { key } = await api("/v1/push/key");
          const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
          await api("/v1/push/subscribe", { method: "POST", body: JSON.stringify(sub.toJSON()) });
          status(t("push.done"));
        } else {
          const sub = await reg.pushManager.getSubscription();
          if (sub) { await api("/v1/push/unsubscribe", { method: "POST", body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => undefined); await sub.unsubscribe().catch(() => undefined); }
          status(t("push.offDone"));
        }
      } catch (x) { e.target.checked = !on; status(x.message, true); }
      finally { e.target.disabled = false; }
    });
  }

  async function voiceSettings() {
    const box = document.querySelector("#voice-box");
    if (!box) return;
    const lang = ["kk", "en"].includes(I18N.getLocale()) ? I18N.getLocale() : "ru";
    const all = await loadVoices();
    let list = all.filter(v => v.lang && v.lang.toLowerCase().startsWith(lang));
    if (lang === "kk" && !list.length) list = all.filter(v => v.lang && v.lang.toLowerCase().startsWith("ru"));
    list.sort((a, b) => voiceScore(b) - voiceScore(a) || a.name.localeCompare(b.name));
    if (!document.contains(box)) return;
    if (!list.length) { box.className = ""; box.innerHTML = '<p class="muted">' + esc(t("voice.none")) + "</p>"; return; }
    const cur = store.get("friends.voice") || (bestVoice(list, list[0].lang.slice(0, 2).toLowerCase()) || list[0]).voiceURI;
    const label = v => v.name.replace(/^(Microsoft|Google|Apple)\s+/, "").replace(/\s*-\s*.*$/, "") + (voiceGender(v) ? " \u00b7 " + t("voice." + voiceGender(v)) : "") + (voiceScore(v) >= 2 ? " \u00b7 " + t("voice.hq") : "");
    box.className = "";
    box.innerHTML = '<div class="voice-list" role="radiogroup" aria-label="' + esc(t("voice.title")) + '">' + list.map((v, i) => '<label class="voice-row"><input type="radio" name="voice" value="' + i + '"' + (v.voiceURI === cur ? " checked" : "") + "> <span>" + esc(label(v)) + '</span><button type="button" class="text-button" data-voice-try="' + i + '">' + ic("speaker", "ic-inline") + " " + esc(t("voice.try")) + "</button></label>").join("") + "</div>" +
      '<p class="muted">' + esc(t("voice.more")) + "</p>";
    box.querySelectorAll('input[name="voice"]').forEach(r => r.addEventListener("change", () => { store.set("friends.voice", list[Number(r.value)].voiceURI); status(t("biz.saved")); }));
    box.querySelectorAll("[data-voice-try]").forEach(b => b.addEventListener("click", () => {
      const v = list[Number(b.dataset.voiceTry)];
      stopSpeaking();
      const u = new SpeechSynthesisUtterance(t("voice.sample"));
      u.voice = v; u.lang = v.lang; u.rate = Number(store.get("friends.voiceRate")) || 1;
      speechSynthesis.speak(u);
    }));
  }

  // ---------- Рейтинг и доверие ----------
  const stars = r => r == null ? "" : '<span class="stars" aria-label="' + esc(t("trust.ratingLabel", { r: String(r).replace(".", ",") })) + '"><span aria-hidden="true">' + "★".repeat(Math.round(r)) + "☆".repeat(5 - Math.round(r)) + "</span> " + String(r).replace(".", ",") + "</span>";
  const badgeHtml = k => '<span class="trust-badge badge-' + esc(k) + '"><span aria-hidden="true">' + ({ tax_clear: ic("receipt", "ic-inline"), credit_history: ic("bank", "ic-inline"), company: ic("building", "ic-inline") }[k] || "✓") + "</span> " + esc(t("trust.badge." + k)) + "</span>";
  function trustSummary(c) {
    return '<div class="trust-summary">' + (c.reviews_count ? stars(c.rating) + ' <span class="muted">' + esc(t("trust.reviewsCount", { n: c.reviews_count })) + "</span>" : '<span class="muted">' + esc(t("trust.noReviews")) + "</span>") +
      '<div class="trust-badges">' + (c.badges || []).map(b => badgeHtml(b.kind || b)).join("") + "</div>" +
      '<div class="trust-facts"><span>' + esc(t("trust.years", { n: c.member_years || 0 })) + "</span><span>" + esc(t("trust.events", { n: c.events_year || 0 })) + "</span><span>" + esc(t("trust.lessons", { n: c.lessons_done || 0 })) + "</span></div></div>";
  }
  function reviewList(c, canReply) {
    return (c.reviews || []).length ? c.reviews.map(r => '<article class="review"><div class="review-top"><strong>' + esc(r.reviewer) + "</strong>" + (r.by_team ? ' <span class="pill">' + esc(t("trust.byTeam")) + "</span>" : "") + stars(r.rating) + "</div>" + (r.body ? "<p>" + esc(r.body) + "</p>" : "") + '<small class="muted">' + esc(day(r.created_at)) + "</small>" +
      (r.reply ? '<p class="review-reply"><strong>' + esc(t("trust.reply")) + ":</strong> " + esc(r.reply) + "</p>" : canReply ? '<form class="inline-form" data-reply="' + esc(r.id) + '"><label class="field"><span>' + esc(t("trust.replyLabel")) + '</span><input name="reply" maxlength="1000" required></label><button class="outline-button">' + esc(t("trust.replySend")) + "</button></form>" : "") + "</article>").join("")
      : '<p class="muted">' + esc(t("trust.noReviews")) + "</p>";
  }
  let memberId = null;
  async function member() {
    if (!memberId) { active = "members"; setHeading("members"); return members(); }
    const c = await api("/v1/members/" + encodeURIComponent(memberId) + "/trust");
    const mine = c.my_review;
    let cardHtml = "";
    try { cardHtml = cardView(await api("/v1/members/" + encodeURIComponent(memberId) + "/card")); } catch { /* the old header below is the fallback */ }
    content.innerHTML = (cardHtml ? cardHtml + "<!--c-->" : "") + (cardHtml ? "" :
      '<section class="lesson-box member-head"><div class="member-avatar big" aria-hidden="true">' + esc((c.display_name || "?").slice(0, 1)) + "</div><div><h2>" + esc(c.display_name) + "</h2><p class=\"muted\">" + esc([c.headline, c.city_name].filter(Boolean).join(" · ")) + "</p></div></section>") +
      panel(t("trust.title"), t("trust.text"), trustSummary(c)) +
      panel(t("trust.reviews"), "", reviewList(c, false)) +
      (c.user_id ? '<div class="member-calls">' + await callButtons("person") + "</div>" : "") +
      '<div class="receipt-actions member-deal"><button type="button" class="primary-button" id="message-member">' + ic("chat", "ic-inline") + ' ' + esc(t("chat.message")) + '</button> <button type="button" class="outline-button" id="propose-deal">' + ic("deal", "ic-inline") + ' ' + esc(t("deals.proposeTo")) + "</button></div>" +
      (isStaff(await loadRoles()) ? panel(t("trust.teamTitle"), t("trust.teamText"), '<form id="team-form" class="app-form"><fieldset class="rating-pick"><legend>' + esc(t("trust.yourRating")) + "</legend>" + [5, 4, 3, 2, 1].map(n => '<label><input type="radio" name="trating" value="' + n + '" required> <span>' + "\u2605".repeat(n) + "</span></label>").join("") + '</fieldset><label class="field"><span>' + esc(t("trust.teamNote")) + '</span><input name="tnote" maxlength="300"></label><button class="primary-button">' + esc(t("trust.teamSend")) + "</button></form>") : "") +
      panel(t("trust.leaveTitle"), t("trust.leaveText"), mine && mine.status !== "rejected" ? '<p class="demo-note">' + esc(t(mine.status === "pending" ? "trust.minePending" : "trust.mineDone")) + "</p>" :
        '<form id="review-form" class="app-form"><fieldset class="rating-pick"><legend>' + esc(t("trust.yourRating")) + "</legend>" + [5, 4, 3, 2, 1].map(n => '<label><input type="radio" name="rating" value="' + n + '" required> <span>' + "★".repeat(n) + "</span></label>").join("") + "</fieldset>" +
        area(t("trust.reviewText"), "body") + '<button class="primary-button">' + esc(t("trust.send")) + "</button></form>");
    document.querySelector("#message-member")?.addEventListener("click", async () => {
      try { const r = await api("/v1/chats/direct", { method: "POST", body: JSON.stringify({ user_id: c.user_id }) }); chatRoom = r.room_id; render("chat"); } catch (x) { status(x.message, true); }
    });
    wireCalls(content, async () => (await api("/v1/chats/direct", { method: "POST", body: JSON.stringify({ user_id: c.user_id }) })).room_id);
    document.querySelector("#propose-deal")?.addEventListener("click", () => { dealId = null; dealDraftFor = { id: c.user_id, name: c.display_name }; render("deal"); });
    document.querySelector("#team-form")?.addEventListener("submit", async e => { e.preventDefault(); const f2 = new FormData(e.currentTarget);
      try { await api("/v1/admin/members/" + encodeURIComponent(c.user_id) + "/team-rating", { method: "POST", body: JSON.stringify({ rating: Number(f2.get("trating")), body: String(f2.get("tnote") || "") }) }); status(t("card.saved")); await member(); } catch (x) { status(x.message, true); } });
    const f = document.querySelector("#review-form");
    if (f) {
      f.querySelector("textarea").setAttribute("maxlength", "1000");
      f.addEventListener("submit", async e => {
        e.preventDefault();
        const d = new FormData(f);
        try { await api("/v1/members/" + encodeURIComponent(memberId) + "/reviews", { method: "POST", body: JSON.stringify({ rating: Number(d.get("rating")), body: String(d.get("body")).trim() }) }); status(t("trust.sent")); await member(); } catch (x) { status(x.message, true); }
      });
    }
  }
  // ---- Resident business card (profile page) ----
  const CARD_LINKS = ["map2gis", "whatsapp", "instagram", "tiktok", "telegram", "youtube", "website", "menu", "booking"];
  const CARD_SOCIALS = ["instagram", "youtube", "tiktok", "telegram", "website"];
  const CARD_REV = ["lt10", "10_50", "50_100", "100_500", "gt500"];
  const safeHref = u => /^https?:\/\//i.test(String(u || "")) ? esc(u) : "#";
  const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
  /** YouTube video id from watch / youtu.be / shorts / embed links; null for channels and other sites. */
  const ytId = u => { const m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/.exec(String(u || "")); return m ? m[1] : null; };
  function cardLinksView(links, kind, titleKey) {
    const list = links.filter(l => l.kind === kind);
    return list.length ? '<section class="cv-box"><h3>' + esc(t(titleKey)) + '</h3>' + list.map(l => { const id = ytId(l.url);
      return '<a class="cv-link' + (id ? " has-thumb" : "") + '" href="' + safeHref(l.url) + '" target="_blank" rel="noopener noreferrer nofollow">' + (id ? '<img class="cv-thumb" alt="" loading="lazy" src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg">' : "") + "<span>" + esc(/^(https?:\/\/|www\.)/i.test(l.title) ? (id ? t("card.ytTitle") : hostOf(l.url) || l.title) : l.title) + "</span><small>" + esc(hostOf(l.url)) + "</small></a>"; }).join("") + "</section>" : "";
  }
  function cardView(d) {
    const p = d.person || {}, c = d.card || {}, biz = d.businesses || [], gal = d.gallery || [], links = d.links || [];
    const stats = [];
    if (c.years_in_business != null) stats.push([String(c.years_in_business), t("card.statYears")]);
    if (c.branches != null) stats.push([String(c.branches), t("card.statBranches")]);
    if (c.employees != null) stats.push([String(c.employees), t("card.statStaff")]);
    if (c.revenue_range) stats.push([t("card.rev." + c.revenue_range), t("card.statRevenue")]);
    const since = p.member_since ? new Date(p.member_since).getFullYear() : "";
    if (!stats.length && since) stats.push([String(since), t("card.sinceShort")]);
    const social = CARD_SOCIALS.filter(k => c.socials && c.socials[k]).map(k => '<a class="cv-chip" href="' + safeHref(c.socials[k]) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(t("card.link." + k)) + "</a>").join("");
    const coverStyle = p.cover_url ? ' style="background-image:url(\'' + esc(apiBase + p.cover_url) + '\')"' : "";
    const initial = String(p.display_name || "?").slice(0, 1).toUpperCase();
    const av = p.photo_url ? '<img class="cv-av cv-av-img" alt="" data-fb="' + esc(initial) + '" src="' + esc(apiBase + p.photo_url) + '">' : '<div class="cv-av" aria-hidden="true">' + esc(initial) + "</div>";
    const vids = links.filter(l => l.kind === "video"), press = links.filter(l => l.kind === "press");
    const ytThumb = l => { const id = ytId(l.url); return id ? "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg" : null; };
    const linkLabel = l => /^(https?:\/\/|www\.)/i.test(l.title) ? (ytId(l.url) ? t("card.ytTitle") : hostOf(l.url) || l.title) : l.title;
    const vidHtml = vids.length ? '<div class="cv-vids">' + vids.map(l => { const th = ytThumb(l);
      return '<a class="cv-vid' + (th ? "" : " plain") + '"' + (ytId(l.url) ? ' data-yt="' + ytId(l.url) + '"' : "") + ' href="' + safeHref(l.url) + '" target="_blank" rel="noopener noreferrer nofollow">' + (th ? '<span class="cv-vthumb"><img alt="" loading="lazy" data-fb="" src="' + th + '"><i class="cv-play" aria-hidden="true"></i></span>' : "") + "<strong>" + esc(linkLabel(l)) + "</strong><small>" + esc(hostOf(l.url)) + "</small></a>"; }).join("") + "</div>" : "";
    const pressHtml = press.length ? "<h3>" + esc(t("card.press")) + "</h3>" + press.map(l => '<a class="cv-link" href="' + safeHref(l.url) + '" target="_blank" rel="noopener noreferrer nofollow"><span>' + esc(linkLabel(l)) + "</span><small>" + esc(hostOf(l.url)) + "</small></a>").join("") : "";
    const IC_SEEK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
    const IC_OFFER = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12v8H4v-8M2 7h20v5H2zM12 22V7M12 7H8a2.5 2.5 0 110-5c2 0 4 5 4 5zM12 7h4a2.5 2.5 0 100-5c-2 0-4 5-4 5z"/></svg>';
    const aboutParts = c.about ? String(c.about).trim().split(/(?<=[.!?])\s+/) : [];
    const aboutHtml = (c.about ? '<section class="cv-box cv-about"><h3>' + esc(t("card.about")) + '</h3><p class="cv-lead">' + esc(aboutParts[0]) + "</p>" + (aboutParts.length > 1 ? '<p class="cv-rest">' + esc(aboutParts.slice(1).join(" ")) + "</p>" : "") + ((c.tags || []).length ? '<div class="cv-tags">' + c.tags.map(x => "<span>" + esc(x) + "</span>").join("") + "</div>" : "") + "</section>" : "") +
      (c.seeking || c.offering ? '<section class="cv-box cv-so"><h3>' + esc(t("card.seekOffer")) + '</h3><div class="cv-two">' +
        (c.seeking ? '<div class="cv-seek"><span class="cv-ico" aria-hidden="true">' + IC_SEEK + "</span><b>" + esc(t("card.seeking")) + "</b><p>" + esc(c.seeking) + "</p></div>" : "") +
        (c.offering ? '<div class="cv-offer"><span class="cv-ico" aria-hidden="true">' + IC_OFFER + "</span><b>" + esc(t("card.offering")) + "</b><p>" + esc(c.offering) + "</p></div>" : "") + "</div></section>" : "") +
      ((d.achievements || []).length ? '<section class="cv-box"><h3>' + esc(t("card.path")) + '</h3><ol class="cv-path">' + d.achievements.map(a => "<li><b>" + esc(a.year || "") + "</b> " + esc(a.title) + "</li>").join("") + "</ol></section>" : "");
    const bizHtml = biz.map(b =>
      '<div class="cv-biz"><div class="cv-biz-head"><div class="cv-logo" aria-hidden="true">' + esc(String(b.name || "?").slice(0, 1).toUpperCase()) + "</div><div><strong>" + esc(b.name) + '</strong><small>' + esc([b.kind, b.city].filter(Boolean).join(" · ")) + "</small></div></div>" +
      (b.description ? "<p>" + esc(b.description) + "</p>" : "") +
      ((b.links || []).length ? '<div class="cv-links">' + b.links.map(l => '<a class="cv-chip ' + esc(l.type) + '" href="' + safeHref(l.url) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(t("card.link." + l.type)) + "</a>").join("") + "</div>" : "") +
      (b.offer_text ? '<div class="cv-deal"><b>' + esc(t("card.forResidents")) + "</b> " + esc(b.offer_text) + "</div>" : "") + "</div>").join("");
    const photoHtml = gal.length ? '<div class="cv-ph">' + gal.map(g => '<button type="button" class="cv-ph-item" data-gal-src="' + esc(apiBase + g.url) + '"><img alt="" loading="lazy" data-fb="" src="' + esc(apiBase + g.url) + '"></button>').join("") + "</div>" : "";
    const mediaTop = (vids.length ? '<section class="cv-box cv-media"><h3>' + esc(t("card.tabVideo")) + "</h3>" + vidHtml + "</section>" : "") +
      (gal.length ? '<section class="cv-box cv-media"><h3>' + esc(t("card.gallery")) + "</h3>" + photoHtml + "</section>" : "");
    return '<article class="cv"><div class="cv-cover' + (p.cover_url ? " has-img" : "") + '" aria-hidden="true"' + coverStyle + '></div><div class="cv-ig">' + av +
      '<div class="cv-stats">' + stats.slice(0, 3).map(x => '<div><b>' + esc(x[0]) + "</b><span>" + esc(x[1]) + "</span></div>").join("") + "</div></div>" +
      '<div class="cv-id"><h2>' + esc(p.display_name || "") + (p.badges && p.badges.face ? ' <span class="cv-badge gold">★ ' + esc(t("card.badgeFace")) + "</span>" : "") + '</h2><p class="cv-role">' + esc(p.headline || "") + '</p><p class="cv-city">' + esc([p.city_name, since ? t("card.since", { year: since }) : ""].filter(Boolean).join(" · ")) + "</p>" + (social ? '<div class="cv-links cv-social">' + social + "</div>" : "") + "</div>" +
      '<div class="cv-body">' + mediaTop + aboutHtml +
      (biz.length ? '<section class="cv-box"><h3>' + esc(t("card.businesses")) + '</h3><div class="cv-biz-row">' + bizHtml + "</div></section>" : "") +
      (press.length ? '<section class="cv-box">' + pressHtml + "</section>" : "") + "</div></article>";
  }
  const linkRow = (l) => '<div class="cv-row"><input name="lu" type="url" inputmode="url" maxlength="400" placeholder="' + esc(t("card.rowUrl")) + '" value="' + esc(l ? l.url : "") + '"><input name="lt" maxlength="120" placeholder="' + esc(t("card.rowTitle")) + '" value="' + esc(l ? l.title : "") + '"><button type="button" class="icon-button" data-row-del aria-label="' + esc(t("card.rowDelete")) + '">\u00d7</button></div>';
  const achRow = a => { const y0 = new Date().getFullYear(); let opts = '<option value="">' + esc(t("card.year")) + "</option>"; for (let y = y0; y >= 1990; y--) opts += '<option value="' + y + '"' + (a && Number(a.year) === y ? " selected" : "") + ">" + y + "</option>";
    return '<div class="cv-row"><select name="ay" aria-label="' + esc(t("card.year")) + '">' + opts + '</select><input name="at" maxlength="160" placeholder="' + esc(t("card.achPlaceholder")) + '" value="' + esc(a ? a.title : "") + '"><button type="button" class="icon-button" data-row-del aria-label="' + esc(t("card.rowDelete")) + '">\u00d7</button></div>'; };
  const achRows = list => '<div class="cv-rows" data-kind="ach"><b>' + esc(t("card.path")) + "</b><div>" + (list.length ? list.map(achRow).join("") : achRow(null)) + '</div><button type="button" class="outline-button" data-row-add>+ ' + esc(t("card.achAdd")) + "</button></div>";
  const linkRows = (kind, label, list) => '<div class="cv-rows" data-kind="' + kind + '"><b>' + esc(label) + "</b><div>" + (list.length ? list.map(linkRow).join("") : linkRow(null)) + '</div><button type="button" class="outline-button" data-row-add>+ ' + esc(t("card.rowAdd")) + "</button></div>";
  let cardEditing = false;
  async function myCard() {
    const d = await api("/v1/me/card");
    let pitch = { pitch: "", active: false }; try { pitch = await api("/v1/me/pitch"); } catch { /* optional */ }
    const c = d.card || {}, so = c.socials || {};
    const n = v => v == null ? "" : String(v);
    const bizForm = b => {
      const links = Object.fromEntries((b.links || []).map(l => [l.type, l.url]));
      return '<details class="cv-edit"' + (b._open ? " open" : "") + "><summary>" + esc(b.name) + '</summary><form class="app-form" data-biz="' + esc(b.id) + '">' +
        field(t("card.bizName"), "name", b.name, "text", 'required maxlength="80"') + field(t("card.bizKind"), "kind", n(b.kind), "text", 'maxlength="60"') + field(t("card.bizCity"), "city", n(b.city), "text", 'maxlength="60"') +
        area(t("card.bizDesc"), "description", n(b.description)) + field(t("card.bizOffer"), "offer_text", n(b.offer_text), "text", 'maxlength="120"') +
        "<h4>" + esc(t("card.bizLinks")) + "</h4>" + CARD_LINKS.map(k => field(t("card.link." + k), "link_" + k, n(links[k]), "text", 'maxlength="300" placeholder="' + esc(t("card.linkHint")) + '"')).join("") +
        '<div class="receipt-actions"><button class="primary-button">' + esc(t("card.save")) + '</button><button type="button" class="outline-button" data-biz-del="' + esc(b.id) + '">' + esc(t("card.bizDelete")) + "</button></div></form></details>";
    };
    content.innerHTML = '<p class="muted">' + esc(t("card.previewHint")) + "</p>" + cardView(d) + '<button type="button" class="primary-button cv-edit-btn" id="card-edit-open"' + (cardEditing ? " hidden" : "") + ">" + esc(t("card.edit")) + "</button>" +
      '<div id="card-edit"' + (cardEditing ? "" : " hidden") + ">" +
      panel(t("card.photoTitle"), t("card.photoText"),
        '<div class="cv-pick"><div><b>' + esc(t("card.photo")) + '</b><label class="outline-button cv-file"><input type="file" accept="image/*" data-media="photo" hidden>' + esc(t("card.pickGallery")) + '</label>' + (d.person.photo_url ? '<button type="button" class="text-button" data-media-del="photo">' + esc(t("card.photoDelete")) + "</button>" : "") + '</div>' +
        '<div><b>' + esc(t("card.cover")) + '</b><label class="outline-button cv-file"><input type="file" accept="image/*" data-media="cover" hidden>' + esc(t("card.pickGallery")) + '</label>' + (d.person.cover_url ? '<button type="button" class="text-button" data-media-del="cover">' + esc(t("card.photoDelete")) + "</button>" : "") + "</div></div>") +
      panel(t("card.linksTitle"), t("card.linksText"),
        '<form id="links-form" class="app-form">' +
        linkRows("video", t("card.videos"), (d.links || []).filter(l => l.kind === "video")) +
        linkRows("press", t("card.press"), (d.links || []).filter(l => l.kind === "press")) +
        "</form>") +
      panel(t("card.galleryTitle"), t("card.galleryText"),
        '<div class="gal-edit">' + (d.gallery || []).map(g => '<div class="gal-item"><img alt="" loading="lazy" data-fb="" src="' + esc(apiBase + g.url) + '"><button type="button" class="icon-button" data-gal-del="' + esc(g.id) + '" aria-label="' + esc(t("card.rowDelete")) + '">\u00d7</button></div>').join("") +
        ((d.gallery || []).length < 12 ? '<label class="gal-add"><input type="file" accept="image/*" multiple data-gal-add hidden><span>+</span><small>' + esc(t("card.galleryAdd")) + "</small></label>" : "") + "</div>") +
      panel(t("card.editTitle"), t("card.editText"),
        '<form id="card-form" class="app-form">' +
        "<h4>" + esc(t("card.socials")) + "</h4>" + CARD_SOCIALS.map(k => field(t("card.link." + k), "soc_" + k, n(so[k]), "text", 'maxlength="300" placeholder="' + esc(t("card.linkHint")) + '"')).join("") +
        '<details class="cv-edit cv-story"><summary>' + esc(t("card.storyBtn")) + "</summary>" +
        '<div class="app-grid">' +
        field(t("card.statYears"), "years_in_business", n(c.years_in_business), "number", 'min="0" max="80"') + field(t("card.statBranches"), "branches", n(c.branches), "number", 'min="0" max="500"') + field(t("card.statStaff"), "employees", n(c.employees), "number", 'min="0" max="100000"') + "</div>" +
        '<label class="field"><span>' + esc(t("card.statRevenue")) + '</span><select name="revenue_range">' + option("", t("card.rev.none"), !c.revenue_range) + CARD_REV.map(r => option(r, t("card.rev." + r), c.revenue_range === r)).join("") + "</select></label>" +
        '<label class="check"><input type="checkbox" name="revenue_visible"' + (c.revenue_visible ? " checked" : "") + "> " + esc(t("card.revShow")) + "</label>" +
        area(t("card.about"), "about", n(c.about)) + area(t("card.seeking"), "seeking", n(c.seeking)) + area(t("card.offering"), "offering", n(c.offering)) +
        field(t("card.tags"), "tags", (c.tags || []).join(", "), "text", 'maxlength="250"') + achRows(d.achievements || []) + "</details></form>") +
      panel(t("today.optTitle"), t("today.optText"), '<form class="app-form" id="pitch-form"><label class="check"><input type="checkbox" name="active"' + (pitch.active ? " checked" : "") + "> " + esc(t("today.optIn")) + "</label>" + area(t("today.pitch"), "pitch", pitch.pitch || "") + "</form>") +
      panel(t("card.businesses"), t("card.bizText"), (d.businesses || []).map(bizForm).join("") + '<button type="button" class="outline-button" id="biz-add">' + esc(t("card.bizAdd")) + "</button>") + "</div>" +
      '<div class="cv-savebar"' + (cardEditing ? "" : " hidden") + '><button type="button" class="primary-button" id="card-save">' + esc(t("card.save")) + '</button><button type="button" class="outline-button" id="card-cancel">' + esc(t("auth.cancel")) + "</button></div>";
    const resizeImage = async (file, max) => {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || !window.createImageBitmap) return file;
      try {
        const bmp = await createImageBitmap(file);
        const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
        const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
        c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
        const blob = await new Promise(res => c.toBlob(res, "image/jpeg", 0.85));
        return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
      } catch { return file; }
    };
    document.querySelectorAll("input[data-media]").forEach(inp => inp.addEventListener("change", async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      try {
        const small = await resizeImage(f, inp.dataset.media === "cover" ? 1600 : 900);
        const fd = new FormData(); fd.append("file", small, small.name);
        await api("/v1/me/card/media/" + inp.dataset.media, { method: "POST", body: fd });
        status(t("card.saved")); await myCard();
      } catch (x) { status(x.message, true); }
    }));
    document.querySelectorAll("[data-media-del]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/me/card/media/" + b.dataset.mediaDel, { method: "DELETE" }); status(t("card.saved")); await myCard(); } catch (x) { status(x.message, true); }
    }));
    document.querySelector("[data-gal-add]")?.addEventListener("change", async e => {
      const files = [...(e.target.files || [])].slice(0, 12); if (!files.length) return;
      try {
        for (const f of files) { const small = await resizeImage(f, 1600); const fd = new FormData(); fd.append("file", small, small.name); await api("/v1/me/card/gallery", { method: "POST", body: fd }); }
        status(t("card.saved")); await myCard();
      } catch (x) { status(x.message, true); await myCard(); }
    });
    document.querySelectorAll("[data-gal-del]").forEach(b => b.addEventListener("click", async () => {
      try { await api("/v1/me/card/gallery/" + b.dataset.galDel, { method: "DELETE" }); status(t("card.saved")); await myCard(); } catch (x) { status(x.message, true); }
    }));
    const saveLinks = async () => {
      const rowItems = kind => [...document.querySelectorAll('.cv-rows[data-kind="' + kind + '"] .cv-row')].map(r => { let u = r.querySelector('[name="lu"]').value.trim(), ti = r.querySelector('[name="lt"]').value.trim();
        if (!u && /^(https?:\/\/|www\.|youtu)/i.test(ti)) { u = ti; ti = ""; } // a link pasted into the title field still counts
        if (!u) return null; if (!/^https?:/i.test(u)) u = "https://" + u;
        const yid = ytId(u); if (yid) u = "https://www.youtube.com/watch?v=" + yid; // drop tracking parameters (si, list, feature)
        return { kind, title: ti || (yid ? t("card.ytTitle") : hostOf(u) || u), url: u }; }).filter(Boolean);
      const items = rowItems("video").concat(rowItems("press"));
      try {
        const saved = await api("/v1/me/card/links", { method: "PUT", body: JSON.stringify({ items }) });
        if (saved && typeof saved.saved === "number" && saved.saved < items.length) { status(t("card.linksDropped", { n: items.length - saved.saved }), true); return false; }
        return true;
      } catch (x) { status(x.message, true); return false; }
    };
    document.querySelectorAll(".cv-rows").forEach(box => {
      box.addEventListener("click", e => {
        const del = e.target.closest("[data-row-del]"), add = e.target.closest("[data-row-add]");
        if (del) { const rows = box.querySelectorAll(".cv-row"); if (rows.length > 1) del.closest(".cv-row").remove(); else box.querySelectorAll("input").forEach(i => { i.value = ""; }); }
        if (add) { box.querySelector("div").insertAdjacentHTML("beforeend", box.dataset.kind === "ach" ? achRow(null) : linkRow(null)); const ins = box.querySelectorAll(".cv-row:last-child input"); ins[0]?.focus(); }
      });
    });
    const form = document.querySelector("#card-form");
    const saveCard = async () => {
      const f = new FormData(form);
      const body = { years_in_business: f.get("years_in_business") || null, branches: f.get("branches") || null, employees: f.get("employees") || null, revenue_range: f.get("revenue_range") || null,
        revenue_visible: form.elements.revenue_visible.checked, about: f.get("about"), seeking: f.get("seeking"), offering: f.get("offering"),
        tags: String(f.get("tags") || "").split(",").map(x => x.trim()).filter(Boolean), socials: Object.fromEntries(CARD_SOCIALS.map(k => [k, f.get("soc_" + k)])) };
      const ach = [...document.querySelectorAll('.cv-rows[data-kind="ach"] .cv-row')].map(r => { const ti = r.querySelector('[name="at"]').value.trim(), y = r.querySelector('[name="ay"]').value; return ti ? { year: y ? Number(y) : null, title: ti } : null; }).filter(Boolean);
      try { await api("/v1/me/card", { method: "PUT", body: JSON.stringify(body) }); await api("/v1/me/card/achievements", { method: "PUT", body: JSON.stringify({ items: ach }) }); return true; } catch (x) { status(x.message, true); return false; }
    };
    const savePitch = async () => { const pf = document.querySelector("#pitch-form"); if (!pf) return true; const f = new FormData(pf); try { await api("/v1/me/pitch", { method: "PUT", body: JSON.stringify({ pitch: String(f.get("pitch") || "").trim(), active: f.get("active") === "on" }) }); return true; } catch (x) { status(x.message === "pitch_too_short" ? t("today.short") : x.message, true); return false; } };
    const saveAll = async () => { if (!(await saveLinks())) return; if (!(await savePitch())) return; if (!(await saveCard())) return; cardEditing = false; status(t("card.saved")); await myCard(); };
    document.querySelector("#links-form")?.addEventListener("submit", e => { e.preventDefault(); saveAll(); });
    form.addEventListener("submit", e => { e.preventDefault(); saveAll(); });
    document.querySelector("#card-save")?.addEventListener("click", saveAll);
    document.querySelector("#card-cancel")?.addEventListener("click", async () => { cardEditing = false; await myCard(); });
    document.querySelector("#card-edit-open")?.addEventListener("click", () => { cardEditing = true; document.querySelector("#card-edit").hidden = false; document.querySelector(".cv-savebar").hidden = false; document.querySelector("#card-edit-open").hidden = true; document.querySelector("#card-edit").scrollIntoView({ behavior: "smooth", block: "start" }); });
    document.querySelectorAll("form[data-biz]").forEach(bf => bf.addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(bf);
      const body = { name: String(f.get("name")).trim(), kind: f.get("kind"), city: f.get("city"), description: f.get("description"), offer_text: f.get("offer_text"), links: CARD_LINKS.map(k => ({ type: k, url: f.get("link_" + k) })).filter(l => String(l.url || "").trim()) };
      try { await api("/v1/me/businesses/" + encodeURIComponent(bf.dataset.biz), { method: "PUT", body: JSON.stringify(body) }); status(t("card.saved")); await myCard(); } catch (x) { status(x.message, true); }
    }));
    document.querySelectorAll("[data-biz-del]").forEach(b => b.addEventListener("click", async () => {
      if (!confirm(t("card.bizDeleteAsk"))) return;
      try { await api("/v1/me/businesses/" + encodeURIComponent(b.dataset.bizDel), { method: "DELETE" }); status(t("card.saved")); await myCard(); } catch (x) { status(x.message, true); }
    }));
    document.querySelector("#biz-add")?.addEventListener("click", async () => {
      try { await api("/v1/me/businesses", { method: "POST", body: JSON.stringify({ name: t("card.bizNew") }) }); await myCard(); document.querySelector(".cv-edit:last-of-type")?.setAttribute("open", ""); } catch (x) { status(x.message, true); }
    });
  }
  async function trust() {
    const c = await api("/v1/me/trust");
    const req = c.verification_requests || [];
    const state = k => { const r = req.find(x => x.kind === k); return r ? r.status : null; };
    const vbox = k => {
      const st = state(k), badge = (c.badges || []).find(b => b.kind === k);
      return '<article class="invoice-card"><div class="invoice-top"><div><h3>' + badgeHtml(k) + "</h3><small>" + esc(t("trust.verify." + k)) + "</small></div>" + (badge ? '<span class="pill">' + esc(t("trust.validUntil", { date: day(badge.valid_until) })) + "</span>" : st === "pending" ? '<span class="pill">' + esc(t("trust.pending")) + "</span>" : "") + "</div>" +
        (badge ? '<div class="receipt-actions"><button type="button" class="text-button" data-revoke="' + k + '">' + esc(t("trust.revoke")) + "</button></div>"
          : st === "pending" ? "" : '<form class="app-form" data-verify="' + k + '">' + (k !== "credit_history" ? field(t("trust.bin"), "bin", "", "text", 'inputmode="numeric" pattern="[0-9]{12}" maxlength="12" required') : "") +
            '<label class="consent-field"><input type="checkbox" name="consent" required> <span>' + esc(t("trust.consent." + k)) + '</span></label><button class="outline-button">' + esc(t("trust.request")) + "</button></form>") + "</article>";
    };
    content.innerHTML = panel(t("trust.myTitle"), t("trust.myText"), trustSummary(c) + (c.reviews_pending_about_me ? '<p class="demo-note">' + esc(t("trust.pendingAboutMe", { n: c.reviews_pending_about_me })) + "</p>" : "")) +
      panel(t("trust.verifyTitle"), t("trust.verifyText"), ["tax_clear", "credit_history", "company"].map(vbox).join("")) +
      panel(t("trust.reviews"), "", reviewList(c, true)) +
      panel(t("trust.howTitle"), t("trust.howText"), '<ol class="how-list">' + [1, 2, 3, 4, 5, 6].map(i => "<li>" + esc(t("trust.how" + i)) + "</li>").join("") + "</ol>");
    content.querySelectorAll("[data-verify]").forEach(form => form.addEventListener("submit", async e => {
      e.preventDefault();
      const d = new FormData(form);
      const body = { kind: form.dataset.verify, consent: d.get("consent") === "on" };
      if (d.get("bin")) body.bin = String(d.get("bin")).trim();
      try { await api("/v1/me/verifications", { method: "POST", body: JSON.stringify(body) }); status(t("trust.requested")); await trust(); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("[data-revoke]").forEach(b => b.addEventListener("click", async () => {
      if (!confirm(t("trust.revokeConfirm"))) return;
      try { await api("/v1/me/verifications/" + encodeURIComponent(b.dataset.revoke), { method: "DELETE" }); await trust(); } catch (x) { status(x.message, true); }
    }));
    content.querySelectorAll("[data-reply]").forEach(form => form.addEventListener("submit", async e => {
      e.preventDefault();
      try { await api("/v1/me/reviews/" + encodeURIComponent(form.dataset.reply) + "/reply", { method: "POST", body: JSON.stringify({ reply: String(new FormData(form).get("reply")).trim() }) }); await trust(); } catch (x) { status(x.message, true); }
    }));
  }
  async function adminTrust() {
    const d = await api("/v1/admin/trust");
    content.innerHTML = panel(t("adminTrust.reviewsTitle"), t("adminTrust.reviewsText"), d.reviews.length ? d.reviews.map(r => '<article class="invoice-card"><div class="invoice-top"><div><h3>' + esc(r.reviewer) + " → " + esc(r.subject) + "</h3><small>" + esc(date(r.created_at)) + "</small></div>" + stars(r.rating) + "</div><p>" + esc(r.body) + '</p><div class="receipt-actions"><button class="primary-button" data-rev="publish" data-id="' + esc(r.id) + '">' + esc(t("adminTrust.publish")) + '</button><button class="outline-button" data-rev="reject" data-id="' + esc(r.id) + '">' + esc(t("adminTrust.reject")) + "</button></div></article>").join("") : '<p class="muted">' + esc(t("adminTrust.empty")) + "</p>") +
      panel(t("adminTrust.verTitle"), t("adminTrust.verText"), d.verifications.length ? d.verifications.map(v => '<article class="invoice-card"><div class="invoice-top"><div><h3>' + badgeHtml(v.kind) + "</h3><small>" + esc(v.member) + " · " + esc(v.email || "") + (v.bin ? " · " + esc(t("trust.binShort")) + " " + esc(v.bin) : "") + "</small></div><small>" + esc(t("adminTrust.consentAt", { date: date(v.consent_at) })) + "</small></div>" + (v.member_note ? "<p>" + esc(v.member_note) + "</p>" : "") + '<p class="muted">' + esc(t("adminTrust.how." + v.kind)) + '</p><div class="receipt-actions"><button class="primary-button" data-ver="approve" data-id="' + esc(v.id) + '">' + esc(t("adminTrust.approve", { days: d.valid_days[v.kind] })) + '</button><button class="outline-button" data-ver="reject" data-id="' + esc(v.id) + '">' + esc(t("adminTrust.reject")) + "</button></div></article>").join("") : '<p class="muted">' + esc(t("adminTrust.empty")) + "</p>");
    content.querySelectorAll("[data-rev]").forEach(b => b.addEventListener("click", async () => { try { await api("/v1/admin/reviews/" + b.dataset.id + "/" + b.dataset.rev, { method: "POST", body: "{}" }); await adminTrust(); status(t("biz.saved")); } catch (x) { status(x.message, true); } }));
    content.querySelectorAll("[data-ver]").forEach(b => b.addEventListener("click", async () => { try { await api("/v1/admin/verifications/" + b.dataset.id + "/" + b.dataset.ver, { method: "POST", body: "{}" }); await adminTrust(); status(t("biz.saved")); } catch (x) { status(x.message, true); } }));
  }

  // ---------- Сделки Friends: договор, оплата, претензия, медиация, взыскание ----------
  let dealId = null, dealDraftFor = null;
  const PARTY_KEY = "friends.dealParty";
  const savedParty = () => { try { return JSON.parse(store.get(PARTY_KEY) || "null") || {}; } catch { return {}; } };
  const partyFields = p => field(t("deals.pName"), "p_name", p.name || "", "text", 'required minlength="2" maxlength="200"') + field(t("deals.pBin"), "p_bin", p.bin || "", "text", 'required inputmode="numeric" pattern="[0-9]{12}" maxlength="12"') +
    field(t("deals.pAddress"), "p_address", p.address || "", "text", 'required minlength="5" maxlength="300"') + field(t("deals.pSigner"), "p_signer", p.signer || "", "text", 'required minlength="3" maxlength="200"') +
    field(t("deals.pIban"), "p_iban", p.iban || "", "text", 'pattern="KZ[0-9A-Z]{18}" maxlength="20"') + field(t("deals.pBank"), "p_bank", p.bank || "", "text", 'maxlength="200"');
  const readParty = f => { const p = { name: String(f.get("p_name")).trim(), bin: String(f.get("p_bin")).trim(), address: String(f.get("p_address")).trim(), signer: String(f.get("p_signer")).trim() };
    const iban = String(f.get("p_iban") || "").trim().toUpperCase(), bank = String(f.get("p_bank") || "").trim(); if (iban) p.iban = iban; if (bank) p.bank = bank; store.set(PARTY_KEY, JSON.stringify(p)); return p; };
  const saveText = (name, text) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
  const docBox = (title, text, file) => '<section class="lesson-box doc-box"><h3>' + esc(title) + '</h3><pre class="doc-text">' + esc(text) + '</pre><div class="receipt-actions"><button type="button" class="outline-button" data-copy-doc>' + esc(t("tests.copy")) + '</button><button type="button" class="outline-button" data-save-doc="' + esc(file) + '">' + esc(t("deals.download")) + "</button></div></section>";
  function wireDocs(root) {
    root.querySelectorAll("[data-copy-doc]").forEach(b => b.addEventListener("click", async () => { const txt = b.closest(".doc-box").querySelector("pre").textContent; try { await navigator.clipboard.writeText(txt); status(t("tests.copied")); } catch { status(t("deals.copyFail"), true); } }));
    root.querySelectorAll("[data-save-doc]").forEach(b => b.addEventListener("click", () => saveText(b.dataset.saveDoc, b.closest(".doc-box").querySelector("pre").textContent)));
  }
  const dealStatus = d => d.overdue ? t("deals.overdueDays", { n: d.days_overdue }) : I18N.label("dealStatus", d.status);

  async function deals() {
    const d = await api("/v1/deals");
    const card = x => '<button type="button" class="deal-row' + (x.overdue ? " overdue" : "") + '" data-deal="' + esc(x.id) + '"><span class="deal-main"><strong>' + esc(x.title) + "</strong><small>" + esc(x.number) + " · " + esc(t(x.role === "seller" ? "deals.withBuyer" : "deals.withSeller", { name: x.role === "seller" ? x.buyer_name : x.seller_name })) + " · " + esc(t("deals.dueShort", { date: day(x.due_date) })) + '</small></span><span class="deal-side"><strong>' + esc(money(x.amount_kzt)) + '</strong><span class="pill' + (x.overdue ? " warn-pill" : "") + '">' + esc(dealStatus(x)) + "</span></span></button>";
    content.innerHTML = '<div class="kpi-grid">' + statTile(t("deals.earned"), money(d.earned_in_club_kzt)) + statTile(t("deals.count"), d.items.length) + statTile(t("deals.overdueToMe"), d.overdue_to_me) + "</div>" +
      '<div class="card-cta"><div><strong>' + esc(t("deals.ctaTitle")) + "</strong><p>" + esc(t("deals.ctaText")) + '</p></div><button type="button" class="primary-button" id="deal-new">' + esc(t("deals.new")) + "</button></div>" +
      panel(t("deals.listTitle"), t("deals.listText"), d.items.length ? '<div class="deal-list">' + d.items.map(card).join("") + "</div>" : '<p class="muted">' + esc(t("deals.empty")) + "</p>");
    document.querySelector("#deal-new").addEventListener("click", () => { dealId = null; dealDraftFor = null; render("deal"); });
    content.querySelectorAll("[data-deal]").forEach(b => b.addEventListener("click", () => { dealId = b.dataset.deal; render("deal"); }));
  }

  async function dealNewForm() {
    const p = savedParty();
    const cp = dealDraftFor;
    content.innerHTML =
      panel(t("deals.newTitle"), t("deals.newText"), '<form id="deal-form" class="app-form">' +
        '<div class="field"><span>' + esc(t("deals.counterparty")) + "</span>" + (cp ? '<p class="pill-line"><strong>' + esc(cp.name) + '</strong> <button type="button" class="text-button" id="cp-change">' + esc(t("deals.change")) + "</button></p>" :
          '<div class="search-form"><input id="cp-q" placeholder="' + esc(t("deals.cpSearch")) + '" aria-label="' + esc(t("deals.cpSearch")) + '"><button type="button" class="outline-button" id="cp-find">' + esc(t("members.search")) + '</button></div><div id="cp-results" class="data-list"></div>') + "</div>" +
        '<fieldset class="rating-pick"><legend>' + esc(t("deals.myRole")) + '</legend><label><input type="radio" name="my_role" value="seller" checked> <span>' + esc(t("deals.roleSeller")) + '</span></label><label><input type="radio" name="my_role" value="buyer"> <span>' + esc(t("deals.roleBuyer")) + "</span></label></fieldset>" +
        '<label class="field"><span>' + esc(t("deals.kind")) + '</span><select name="kind">' + option("services", t("deals.kindServices"), true) + option("supply", t("deals.kindSupply"), false) + "</select></label>" +
        field(t("deals.title"), "title", "", "text", 'required minlength="3" maxlength="200"') + area(t("deals.description"), "description", "") +
        field(t("deals.amount"), "amount_kzt", "", "number", 'required min="1" step="1"') + field(t("deals.due"), "due_date", "", "date", "required") +
        '<h3>' + esc(t("deals.myRequisites")) + "</h3>" + partyFields(p) +
        '<p class="muted">' + esc(t("deals.draftNote")) + '</p><button class="primary-button">' + esc(t("deals.send")) + "</button></form>");
    document.querySelector("#cp-change")?.addEventListener("click", () => { dealDraftFor = null; dealNewForm(); });
    const find = async () => {
      const q = document.querySelector("#cp-q").value.trim();
      const box = document.querySelector("#cp-results");
      if (q.length < 2) return;
      try { const r = await api("/v1/members?limit=10&q=" + encodeURIComponent(q)); box.innerHTML = r.items.map(m => '<button type="button" class="member-result member-open" data-cp="' + esc(m.user_id) + '" data-cp-name="' + esc(m.display_name) + '"><div class="member-copy"><strong>' + esc(m.display_name) + "</strong><span>" + esc(m.headline || "") + "</span></div></button>").join("") || '<p class="muted">' + esc(t("members.empty")) + "</p>";
        box.querySelectorAll("[data-cp]").forEach(b => b.addEventListener("click", () => { dealDraftFor = { id: b.dataset.cp, name: b.dataset.cpName }; dealNewForm(); })); } catch (x) { status(x.message, true); }
    };
    document.querySelector("#cp-find")?.addEventListener("click", find);
    document.querySelector("#deal-form").addEventListener("submit", async e => {
      e.preventDefault();
      if (!dealDraftFor) { status(t("deals.pickCounterparty"), true); return; }
      const f = new FormData(e.currentTarget);
      const body = { counterparty_user_id: dealDraftFor.id, my_role: String(f.get("my_role")), kind: String(f.get("kind")), title: String(f.get("title")).trim(), amount_kzt: Number(f.get("amount_kzt")), due_date: String(f.get("due_date")), my_party: readParty(f) };
      const desc = String(f.get("description") || "").trim(); if (desc) body.description = desc;
      try { const r = await api("/v1/deals", { method: "POST", body: JSON.stringify(body) }); dealId = r.id; status(t("deals.sent")); render("deal"); } catch (x) { status(x.message, true); }
    });
  }

  async function deal() {
    if (!dealId) return dealNewForm();
    const d = await api("/v1/deals/" + encodeURIComponent(dealId));
    const mine = d.role, other = mine === "seller" ? d.buyer_name : d.seller_name;
    const myAccepted = mine === "seller" ? d.seller_accepted_at : d.buyer_accepted_at;
    const act = (a, label, cls = "outline-button") => '<button type="button" class="' + cls + '" data-act="' + a + '">' + esc(label) + "</button>";
    let actions = "";
    if (d.status === "proposed" && !myAccepted) actions = '<form id="accept-form" class="app-form"><h3>' + esc(t("deals.acceptTitle")) + '</h3><p class="muted">' + esc(t("deals.acceptText")) + "</p>" + partyFields(savedParty()) + '<div class="receipt-actions"><button class="primary-button">' + esc(t("deals.accept")) + "</button>" + act("decline", t("deals.decline")) + "</div></form>";
    else if (d.status === "proposed") actions = '<p class="demo-note">' + esc(t("deals.waitingOther", { name: other })) + "</p>" + act("cancel", t("deals.cancel"));
    else {
      if (mine === "seller" && d.status === "accepted") actions += act("delivered", t(d.kind === "services" ? "deals.markDone" : "deals.markShipped"), "primary-button");
      if (mine === "buyer" && ["accepted", "delivered"].includes(d.status)) actions += act("report-payment", t("deals.reportPayment"), "primary-button");
      if (mine === "seller" && ["accepted", "delivered", "payment_reported", "mediation", "enforcement"].includes(d.status)) actions += act("confirm-payment", t("deals.confirmPayment"), d.status === "payment_reported" ? "primary-button" : "outline-button");
      if (mine === "seller" && d.overdue) actions += act("claim", t("deals.claim"));
      if (["accepted", "delivered", "payment_reported"].includes(d.status) && (d.overdue || mine === "buyer")) actions += act("mediation", t("deals.mediation"));
      if (mine === "seller" && (d.overdue || d.status === "mediation")) actions += act("enforcement", t("deals.enforcement"));
      if (mine === "seller" && ["paid", "mediation", "enforcement"].includes(d.status)) actions += act("close", t("deals.close"));
    }
    const steps = ["proposed", "accepted", "delivered", "paid"].map((s2, i) => { const order = { proposed: 0, accepted: 1, delivered: 2, payment_reported: 2, paid: 3, closed: 3, mediation: 2, enforcement: 2 }[d.status] ?? 0; return '<li class="' + (i <= order ? "done" : "") + '">' + esc(I18N.label("dealStatus", s2)) + "</li>"; }).join("");
    content.innerHTML =
      '<section class="lesson-box"><p class="eyebrow">' + esc(d.number) + '</p><h2>' + esc(d.title) + '</h2><p><strong>' + esc(money(d.amount_kzt)) + "</strong> · " + esc(t("deals.dueShort", { date: day(d.due_date) })) + ' · <span class="pill' + (d.overdue ? " warn-pill" : "") + '">' + esc(dealStatus(d)) + "</span></p>" +
        "<p>" + esc(t(mine === "seller" ? "deals.youSeller" : mine === "buyer" ? "deals.youBuyer" : "deals.youStaff", { seller: d.seller_name, buyer: d.buyer_name })) + "</p>" + (d.description ? '<p class="muted">' + esc(d.description) + "</p>" : "") + '<ol class="deal-steps">' + steps + "</ol></section>" +
      (d.overdue && mine === "seller" ? '<div class="demo-note warn-note">' + esc(t("deals.overdueHelp", { n: d.days_overdue })) + "</div>" : "") +
      (actions ? '<section class="lesson-box"><div class="receipt-actions deal-actions">' + actions + "</div></section>" : "") + '<div id="deal-extra"></div>' +
      docBox(t("deals.contract"), d.contract, "dogovor-" + d.number + ".txt") +
      '<section class="lesson-box"><h3>' + esc(t("deals.history")) + '</h3><ol class="deal-log">' + d.events.map(e => "<li><strong>" + esc(I18N.label("dealEvent", e.kind)) + "</strong> · " + esc(e.actor) + " · " + esc(date(e.created_at)) + (e.note ? "<br><span class=\"muted\">" + esc(e.note) + "</span>" : "") + "</li>").join("") + "</ol></section>";
    wireDocs(content);
    const accept = document.querySelector("#accept-form");
    if (accept) accept.addEventListener("submit", async e => { e.preventDefault(); try { await api("/v1/deals/" + encodeURIComponent(d.id) + "/accept", { method: "POST", body: JSON.stringify({ party: readParty(new FormData(accept)) }) }); status(t("deals.accepted")); await deal(); } catch (x) { status(x.message, true); } });
    content.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", async () => {
      const a = b.dataset.act;
      let note;
      if (a === "mediation") { note = prompt(t("deals.mediationPrompt")); if (note === null) return; }
      if (["decline", "cancel", "confirm-payment", "enforcement"].includes(a) && !confirm(t("deals.confirm." + a))) return;
      try {
        const r = await api("/v1/deals/" + encodeURIComponent(d.id) + "/" + a, { method: "POST", body: JSON.stringify(note ? { note } : {}) });
        if (a === "claim") { await deal(); document.querySelector("#deal-extra").innerHTML = docBox(t("deals.claimTitle"), r.claim, "pretenziya-" + d.number + ".txt"); wireDocs(document.querySelector("#deal-extra")); document.querySelector("#deal-extra").scrollIntoView(); return; }
        if (a === "enforcement") { await deal(); const g = r.guide; document.querySelector("#deal-extra").innerHTML = '<section class="lesson-box"><h3>' + esc(t("deals.guideTitle")) + "</h3><h4>" + esc(t("deals.guideDocs")) + "</h4><ul>" + g.documents.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul>" + g.steps.map(s2 => "<h4>" + esc(s2.title) + "</h4><p>" + esc(s2.text) + "</p>").join("") + '<p class="muted">' + esc(g.disclaimer) + '</p><div class="receipt-actions"><button type="button" class="outline-button" data-view="experts">' + esc(t("deals.findLawyer")) + "</button></div></section>"; document.querySelector("#deal-extra").scrollIntoView(); return; }
        status(t("biz.saved")); await deal();
      } catch (x) { status(x.message, true); }
    }));
  }

  async function adminDeals() {
    const d = await api("/v1/admin/deals");
    content.innerHTML = '<div class="kpi-grid">' + statTile(t("adminDeals.total"), d.deals_total) + statTile(t("adminDeals.paid"), money(d.paid_in_club_kzt)) + "</div>" +
      panel(t("adminDeals.title"), t("adminDeals.text"), d.items.length ? d.items.map(x => '<article class="invoice-card"><div class="invoice-top"><div><h3>' + esc(x.number) + " · " + esc(x.title) + "</h3><small>" + esc(x.seller_name) + " → " + esc(x.buyer_name) + " · " + esc(money(x.amount_kzt)) + '</small></div><span class="pill' + (x.overdue ? " warn-pill" : "") + '">' + esc(dealStatus(x)) + "</span></div>" + (x.mediation_note ? "<p>" + esc(x.mediation_note) + "</p>" : "") + '<div class="receipt-actions"><button type="button" class="outline-button" data-deal="' + esc(x.id) + '">' + esc(t("adminDeals.open")) + "</button></div></article>").join("") : '<p class="muted">' + esc(t("adminDeals.empty")) + "</p>");
    content.querySelectorAll("[data-deal]").forEach(b => b.addEventListener("click", () => { dealId = b.dataset.deal; render("deal"); }));
  }

  const RENDERERS = { journal, thanks, together, support: async () => { const r = await api("/v1/chats/support", { method: "POST", body: "{}" }); chatRoom = r.room_id; return chat(); }, "my-card": myCard, "admin-bans": adminBans, "admin-activity": adminActivity, "admin-subscriptions": adminSubscriptions, blogger, overview, profile: profileView, members, companies, events, "events-admin": eventsAdmin, notifications, admin, experts, "admin-experts": adminExperts, learn: () => { switchCatalog("courses"); return ROOM ? roomHome() : learn(); }, books: () => { switchCatalog("books"); return ROOM ? roomHome() : learn(); }, reads, course, lesson, team, "admin-learn": adminLearn, announcements, "admin-announcements": adminAnnouncements, discounts, card, partner, "admin-discounts": adminDiscounts, membership: membershipWithInvite, feedback, "admin-stats": adminStats, "admin-channels": adminStats, "admin-feedback": adminFeedback, "admin-referrals": adminReferrals, "admin-staff": adminStaff, business, "admin-loans": adminLoans, certificate, checkin, polls, "admin-pulse": adminPulse, "admin-polls": adminPolls, "admin-learning-orders": adminLearningOrders, services: me, me, messages, chat, "admin-chats": adminChats, tests, test, settings, member, trust, "admin-trust": adminTrust, deals, deal, "admin-deals": adminDeals, "admin-partners": () => adminPartners(), "admin-proposals": adminProposals, "partner-apply": partnerApply, host, recordings, templates, professions };

  function allowed(view) {
    if (!RENDERERS[view]) return false;
    if (APP === "pilot") return pilotMode() === "admin" ? !RESIDENT_ONLY.includes(view) || view === "me" : !ADMIN_VIEWS.includes(view);
    if (ROOM && !ROOM_VIEWS.includes(view)) return false;
    if (APP === "admin" && RESIDENT_ONLY.includes(view)) return false;
    return true;
  }

  // Public link names of tests: ?quiz=gallup-pro opens «strengths» (owner 09.12, T-0912b).
  const QUIZ_ALIAS = { "gallup-pro": "strengths" };
  /** The address bar shows a link that can be sent as is: ?quiz=, ?prof= or ?course= for the open screen (T-0912a). */
  function syncShareUrl(view) {
    try {
      const q = new URLSearchParams(location.search);
      ["quiz", "prof", "course"].forEach(k => q.delete(k));
      const alias = s => Object.keys(QUIZ_ALIAS).find(k => QUIZ_ALIAS[k] === s) || s;
      if (view === "test" && testSlug) q.set("quiz", alias(testSlug));
      else if (view === "professions" && profOpen) q.set("prof", profOpen);
      else if (view === "course" && learnCourse) q.set("course", learnCourse);
      const qs = q.toString(), url = location.pathname + (qs ? "?" + qs : "") + location.hash;
      if (url !== location.pathname + location.search + location.hash) history.replaceState(history.state, "", url);
    } catch { /* sandboxed frame */ }
  }
  // Screens render one after another: a slow screen can't finish after a
  // newer tap and overwrite it. Renderers never call render() themselves.
  let renderQueue = Promise.resolve();
  function render(view = active, opts = {}) {
    if (view !== active && token()) {
      if (opts.back) { /* history already moved */ }
      else if (opts.tab) { navStack = []; try { history.replaceState({ v: view }, ""); } catch { /* sandboxed frame */ } }
      else { navStack.push(active); if (navStack.length > 50) navStack.shift(); try { history.pushState({ v: view }, ""); } catch { /* sandboxed frame */ } }
    }
    const run = renderQueue.then(() => renderNow(view));
    renderQueue = run.catch(() => undefined);
    return run;
  }
  async function renderNow(view) {
    if (typeof cardTimer !== "undefined") clearInterval(cardTimer);
    if (typeof chatTimer !== "undefined") clearInterval(chatTimer);
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    active = allowed(view) ? view : (APP === "admin" || (APP === "pilot" && pilotMode() === "admin") ? "admin-stats" : ROOM ? "learn" : "overview");
    if (active === "professions" && ROOM && !profOpen && roomCache && !roomCache.full) active = "learn"; // the list of all professions sells what is not sold any more
    I18N.applyStatic();
    if (isGuestPreview(view)) { active = view; return guestPreview(view); }
    if (ROOM) {
      if (!token()) { signedOut(); return; }
      let a = null;
      try { a = await roomAccess(); } catch (e) { if (e.status === 401) { clearTokens(); signedOut(); status(t("auth.sessionExpired"), true); return; } status(e.message, true); }
      if (a && !a.has && !["settings", "profile"].includes(active)) { roomClosed(true); return; }
      document.body.classList.remove("room-closed");
    }
    if (!token()) { await signedOut(); return; } // the guest showcase left the site on 26.12
    document.body.classList.remove("room-closed");
    authBar();
    viewAsChip();
    if (APP === "admin" && !isStaff(await loadRoles())) { noAdminAccess(); return; }
    if (APP === "resident" && !ROOM && view !== "settings") { const ent = await entitlements(); if (ent.expired && !(!FREE_TRIAL && OPEN_VIEWS.includes(view)) && !(EXPIRED_LEARN_VIEWS.includes(view) && (await ownTracks()).length)) { document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active")); setHeading("overview"); await renderExpired(); return; } }
    syncShareUrl(active);
    const navActive = navBlock(active);
    openNavGroup(navActive);
    document.querySelectorAll(".nav-item").forEach(b => {
      const on = b.hasAttribute("data-primary") || !b.closest(".nav-sub") ? b.dataset.view === navActive : b.dataset.view === active;
      b.classList.toggle("active", on);
      if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    syncMoreButton();
    syncBackButton();
    setHeading(active);
    status("");
    content.innerHTML = '<div class="loading-panel">' + esc(t("common.loading")) + "</div>";
    try {
      await RENDERERS[active]();
      trackView(active);
      blockTabs();
      // «Сейчас в эфире» is the very first thing on the screen, above the tabs and the search.
      const toTop = () => { const lb = content.querySelector(".live-banner"); if (lb && content.firstElementChild !== lb) content.prepend(...content.querySelectorAll(".live-banner")); };
      toTop(); setTimeout(toTop, 0); setTimeout(toTop, 400);
      if (!ROOM) { refreshMessageBadge(); maybeNudge(); }
    } catch (e) {
      if (e.status === 401) { clearTokens(); signedOut(); status(t("auth.sessionExpired"), true); return; }
      content.innerHTML = '<div class="empty-panel"><h2>' + esc(t("render.errorTitle")) + "</h2><p>" + esc(e.message) + '</p><button class="primary-button" id="retry">' + esc(t("render.retry")) + "</button></div>";
      document.querySelector("#retry").addEventListener("click", () => render(active));
    }
  }

  // Usage stats for the team: which section is open and for how long. No content, never blocks the UI.
  let trackedView = "";
  function trackSend(body) {
    if (!token() || APP === "admin" || (APP === "pilot" && pilotMode() === "admin") || isStaffDevice()) return;
    api("/v1/me/activity", { method: "POST", body: JSON.stringify(body) }).catch(() => undefined);
  }
  function trackView(view) {
    if (ADMIN_VIEWS.includes(view)) { trackedView = ""; return; }
    trackedView = view;
    trackSend({ view, hit: true });
    atrack("view", view);
  }
  setInterval(() => { if (trackedView && !document.hidden && token()) trackSend({ view: trackedView, seconds: 30 }); }, 30000);

  document.addEventListener("click", e => {
    const b = e.target.closest("[data-view]");
    if (b) { e.preventDefault(); render(b.dataset.view, { tab: !!b.closest(".sidebar nav") && b.hasAttribute("data-primary") }); }
    const crm = e.target.closest("[data-crm-link]");
    if (crm && !crmUrl) { e.preventDefault(); status(t("adminApp.crmMissing"), true); }
  });

  // Source codes of posts that promised one thing (th-resto1, ig-story-mba, th-test): the link opens that thing, as ?prof= does.
  var guestFocus = false;
  function sourceTopic(src) {
    const v = String(src || "").toLowerCase();
    if (/^qa|qa-/.test(v)) return null;
    if (/resto/.test(v)) return { prof: "restaurateur" };
    if (/mba/.test(v)) return { prof: "entrepreneur" };
    if (/^(th|ig|ig-story|wa|tt|yt)-(test|quiz)[0-9]*$/.test(v)) return { quiz: "strengths" };
    return null;
  }
  async function boot() {
    I18N.applyStatic();
    captureInvite();
    captureClockLink();
    const evParam = new URLSearchParams(location.search).get("event");
    if (evParam && /^[0-9a-f-]{36}$/i.test(evParam)) { focusEvent = evParam; active = "events"; }
    const expertToken = new URLSearchParams(location.search).get("expert");
    if (expertToken) { try { sessionStorage.setItem("friends.expertInvite", expertToken); } catch { /* single page */ } history.replaceState(null, "", location.pathname); }
    // ?quiz=<slug>: a free self-test link from a broadcast; signed-out people open it right after phone entry.
    const quizParam = (new URLSearchParams(location.search).get("quiz") || "").trim().toLowerCase();
    if (/^[a-z0-9-]{2,60}$/.test(quizParam)) { const qs = QUIZ_ALIAS[quizParam] || quizParam; pendingQuiz = qs; testSlug = qs; testResult = null; active = "test"; }
    // ?prof=<id>: a profession link from a broadcast, matched to the person's niche.
    const profParam = (new URLSearchParams(location.search).get("prof") || "").trim().toLowerCase();
    if (/^[a-z0-9-]{2,60}$/.test(profParam)) { profOpen = profParam; pendingView = "professions"; active = "professions"; }
    // ?course=<slug>: a free course (lesson 1 as a preview for guests) straight from a post.
    const courseParam = /^[a-z0-9-]{2,80}$/.test((new URLSearchParams(location.search).get("course") || "").trim().toLowerCase()) ? new URLSearchParams(location.search).get("course").trim().toLowerCase() : "";
    // ?book=<id>: a free full-text book opens in the reader, signed in or not.
    const bookParam = (new URLSearchParams(location.search).get("book") || "").trim().toLowerCase();
    if (!ROOM && /^[a-z0-9-]{2,60}$/.test(bookParam)) setTimeout(() => openFreeBook(bookParam), 700);
    // ?cert=<fr-stu-code>.<course>: the QR of a course certificate; the check opens over the app.
    const certParam = (new URLSearchParams(location.search).get("cert") || "").trim().toLowerCase();
    const certM = /^(fr-stu-[0-9a-f]{10})\.([a-z0-9-]{2,80})$/.exec(certParam);
    if (certM) setTimeout(() => openPublicCert(certM[1], certM[2]), 700);
    candidateToken = new URLSearchParams(location.search).get("test");
    if (candidateToken) { document.body.classList.add("candidate-mode"); return candidateTest(candidateToken); }
    trackFirstVisit();
    // Opened as an installed app (Android or iPhone home screen): counted once per visit.
    try { if (matchMedia("(display-mode: standalone)").matches || navigator.standalone === true) atrack("view", "app-open"); } catch { /* old browser */ }
    authBar();
    try { await callback(); } catch (e) { signedOut(); status(e.message || t("auth.error"), true); return; }
    if (!token()) {
      const srcParam = new URLSearchParams(location.search).get("s") || new URLSearchParams(location.search).get("utm_source") || "";
      const topic = !profOpen && !pendingQuiz && !courseParam && APP === "resident" ? sourceTopic(srcParam) : null;
      if (topic && topic.prof) profOpen = topic.prof;
      else if (topic && topic.quiz) { testSlug = topic.quiz; testResult = null; pendingQuiz = topic.quiz; }
      // cold visitors from a video or a profile link (youtube, yt-shorts, tiktok, ig-bio): one offer first, everything else on tap
      // 14.12 audit: the Threads profile link (Threads adds utm_campaign=link-in-bio) showed 20 tiles, 6 of 6 visits left at once.
      const q0 = new URLSearchParams(location.search), campParam = String(q0.get("utm_campaign") || q0.get("utm_content") || q0.get("p") || "").toLowerCase();
      guestFocus = APP === "resident" && (/^(youtube|yt|tiktok|tt|ig-bio|dosbol)([-_].*)?$/.test(srcParam.toLowerCase()) || /[-_]bio$/.test(srcParam.toLowerCase()) || /^link[-_]in[-_]bio$/.test(campParam));
      signedOut();
      return;
      // A link from a post opens what the post promised, not the general screen (owner 08.12: «ресторатор» led to 20 tiles, 0 sign-ups).
      try {
        if (profOpen) await profPreview(profOpen);
        else if (pendingQuiz) render("test");
        else if (courseParam) { learnCourse = courseParam; learnLesson = null; render("course"); }
      } catch { /* the general screen stays */ }
      return;
    }
    // Signed in already: a ?course= link from WhatsApp opens that course, not the home screen (08.12).
    if (courseParam && !profOpen && !pendingQuiz) pendingCourse = courseParam;
    try {
      user = await api("/v1/auth/me");
      await syncLocaleAfterSignIn();
      let pendingExpert = null;
      try { pendingExpert = sessionStorage.getItem("friends.expertInvite"); } catch { /* none */ }
      if (pendingExpert) {
        try { sessionStorage.removeItem("friends.expertInvite"); } catch { /* none */ }
        try { const acc = await api("/v1/expert-invites/" + encodeURIComponent(pendingExpert) + "/accept", { method: "POST", body: "{}" }); active = "experts"; nudgeChecked = true; status(t("partners.accepted", { months: acc.free_months })); } catch (x) { status(x.message, true); }
      }
      await afterSignIn();
    } catch (e) {
      clearTokens();
      signedOut();
      status(e.message, true);
    }
  }

  // Add-on modules (networker.js) open a dialogue the same way the app does.
  window.FriendsOpenChat = roomId => { if (!roomId) return; chatRoom = roomId; render("chat"); };

  boot();
})();
