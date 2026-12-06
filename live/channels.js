/*
 * Sales channels for the admin "Kanaly prodazh" view: every link tag (utm_source / s= / ref / partner name)
 * is put into one channel. To add a tag, add a line to RULES (first match wins). Tags are compared
 * after normalising: lower case, anything except a-z and 0-9 becomes "-" (the app stores ig_story as ig-story).
 */
(function (root) {
  "use strict";
  const CHANNELS = ["ig_stories", "ig_reels", "ig_bio", "ig_dm", "th_posts", "th_replies", "th_bio", "th_dm", "wa_broadcast", "wa_status",
    "tg_broadcast", "tg_chats", "tiktok", "youtube", "partners", "direct", "nosource", "other"];
  // [channel, pattern on the normalised tag]
  const RULES = [
    ["ig_stories", /^(ig-?stor|insta-?stor|stories|story)/],
    ["ig_reels", /^(reel|ig-?reel|insta-?reel|ai-reel)/],
    ["ig_bio", /^(ig-?bio|ig-?profile|ig-?link|linkinbio|instagram$|instagram-com$|l-instagram-com$|insta$)/],
    ["ig_dm", /^(ig-?dm|ig-?direct|direct-ig)/],
    ["th_replies", /^(th-?reply|th-?repl|th-?comment|th-?com-|th-?r-)/],
    ["th_bio", /^(th-?bio|th-?profile|th-?fr$|th-?frnds$)/],
    ["th_dm", /^(th-?dm|th-?direct)/],
    ["th_posts", /^(th-|threads|threads-net$|threads-com$|l-threads-)/],
    ["wa_status", /^(wa-?status|wa-?st-)/],
    ["wa_broadcast", /^(wa-|whatsapp|wa$|wa-me$)/],
    ["tg_chats", /^(tg-?chat|tg-?group)/],
    ["tg_broadcast", /^(tg-|telegram|t-me$|tg$)/],
    ["tiktok", /^(tt-|tiktok)/],
    ["youtube", /^(yt-|youtube|youtu-be$)/],
    ["partners", /^(bl-|blog|partner|promo-|pp-)/],
    ["direct", /^(site|app|direct|pwa|friendscommunity)/]
  ];
  const norm = v => String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  /** Channel key for one source tag. Empty = nosource (no tag at all); site/app/pwa tags = direct (the friendscommunity.kz site). Free text with letters outside a-z (a partner's name) = partners. */
  function channelOf(source) {
    const raw = String(source || "").trim();
    if (!raw) return "nosource";
    const n = norm(raw);
    for (const [ch, re] of RULES) if (re.test(n)) return ch;
    if (/[^\x00-\x7f]/.test(raw) || /\s/.test(raw)) return "partners";
    return "other";
  }
  const api = { CHANNELS, RULES, channelOf, norm };
  root.FriendsChannels = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
