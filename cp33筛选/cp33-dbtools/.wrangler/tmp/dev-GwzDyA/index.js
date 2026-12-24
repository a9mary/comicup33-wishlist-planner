var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// ../cp33/dist/server/index.js
var home = '<!doctype html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>CP33 \u5236\u54C1\u7B5B\u9009 \xB7 \u5FC3\u613F\u5355\u4E0E\u901B\u644A\u8DEF\u7EBF</title>\n<meta name="description" content="\u67E5\u627E CP33 \u540C\u4EBA\u5236\u54C1\uFF0C\u6309\u539F\u4F5C\u3001\u7C7B\u578B\u3001\u9996\u53D1\u548C\u552E\u5356\u72B6\u6001\u7B5B\u9009\uFF0C\u6536\u85CF\u5FC3\u613F\u5355\uFF0C\u89C4\u5212\u81EA\u5DF1\u7684\u901B\u644A\u8DEF\u7EBF\u3002">\n<meta name="referrer" content="no-referrer">\n<link rel="icon" href="logo.svg"><link rel="stylesheet" href="site.css?v=6"><link rel="stylesheet" href="details.css?v=3">\n<link rel="stylesheet" href="ip.css">\n<link rel="stylesheet" href="mobile.css" media="(max-width:760px)">\n<link rel="stylesheet" href="tools.css?v=10">\n<link rel="stylesheet" href="team.css?v=11">\n<script src="catalog.js?v=ec37f2bcc957" defer><\/script>\n</head>\n<body>\n<p class="sourceNote">\u5236\u54C1\u56FE\u7247\u5168\u90E8\u6765\u81EA CPP \u7F51\u7AD9\uFF0C\u672C\u7AD9\u6CA1\u6709\u672C\u5730\u50A8\u5B58\u3002</p>\n<header><div class="wrap head">\n<button class="brand" id="home"><img src="logo.svg" width="45" height="45" alt=""><em>CP33</em> \u5236\u54C1\u7B5B\u9009</button>\n<nav><button id="coop" aria-haspopup="dialog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 5q6 3 0 6m2 3q4 1 4 6"/></svg>\u534F\u4F5C</button><button id="wish" class="pink"></button></nav>\n</div></header>\n<div id="teamStrip" hidden><div class="wrap"><button id="teamInfo">\u534F\u4F5C\u4E2D</button><span role="status" id="teamStatus"></span><button id="teamRetry">\u5237\u65B0</button></div></div>\n<div id="catalog">\n<section class="hero">\n<div class="scene wrap">\n<img class="ticket" src="ticket.svg" alt=""><img class="rabbit" src="rabbit.svg" alt="">\n<div class="find">\n<form id="search"><span data-icon="search"></span><input type="search" id="q" placeholder="\u641C\u7D22\u6807\u9898\u3001IP\u3001\u6807\u7B7E\u3001\u793E\u56E2\u3001\u4F5C\u8005\u6216\u644A\u4F4D" aria-label="\u641C\u7D22\u5236\u54C1" autocomplete="off"><button class="primary" type="submit">\u641C\u7D22</button></form>\n<div id="cats"></div>\n</div></div></section>\n<main class="wrap">\n<div id="subtypes" hidden></div>\n<div id="queryInfo" hidden></div>\n<section class="ipPanel" aria-label="IP \u504F\u597D">\n <div class="ipRow">\n  <button id="pref" data-icon="sliders" aria-haspopup="dialog">\u8BBE\u7F6E IP \u504F\u597D</button>\n  <span id="ipHint">\u9009\u62E9\u60F3\u5173\u6CE8\u6216\u5C4F\u853D\u7684\u4F5C\u54C1</span>\n  <div class="ipToggles">\n   <label><input type="checkbox" id="only" role="switch" aria-label="\u53EA\u770B\u5173\u6CE8">\u53EA\u770B\u5173\u6CE8<b id="followCount">0</b></label>\n   <label><input type="checkbox" id="hide" role="switch" aria-label="\u9690\u85CF\u5C4F\u853D">\u9690\u85CF\u5C4F\u853D<b id="blockCount">0</b></label>\n  </div>\n </div>\n <div id="ipTags" hidden></div>\n</section>\n<div class="filters">\n<div class="selectors">\n<label class="select"><span data-icon="spark"></span><select id="first" aria-label="\u9996\u53D1\u7B5B\u9009"><option value="">\u5168\u90E8\u9996\u53D1\u72B6\u6001</option><option value="1">\u53EA\u770B\u9996\u53D1</option><option value="0">\u6392\u9664\u9996\u53D1</option></select></label>\n<label class="select"><span data-icon="bag"></span><select id="status" aria-label="\u552E\u5356\u72B6\u6001"><option value="">\u5168\u90E8\u552E\u5356\u72B6\u6001</option></select></label>\n</div>\n<div class="switches"><label><input type="checkbox" role="switch" id="rich">\u53EA\u770B\u6709\u8BE6\u60C5</label>\n<button data-icon="reset" id="reset">\u91CD\u7F6E</button></div>\n</div>\n<div class="results"><h1 id="heading">\u5168\u90E8\u5236\u54C1</h1><span id="total" aria-live="polite"></span>\n<button id="statsBtn" aria-label="\u67E5\u770B IP \u548C\u7C7B\u578B\u7EDF\u8BA1">\u7EDF\u8BA1</button>\n<button id="exportBtn" aria-label="\u5BFC\u51FA\u5168\u90E8\u7B5B\u9009\u7ED3\u679C">\u5BFC\u51FA</button>\n<label class="select sort"><span data-icon="sort"></span><select aria-label="\u5236\u54C1\u6392\u5E8F" id="sort"><option value="hot">\u70ED\u5EA6\u4F18\u5148</option><option value="bRank">\u644A\u4F4D\u987A\u5E8F</option><option value="tRank">\u6807\u9898\u987A\u5E8F</option></select></label></div>\n<div id="items" class="grid"></div>\n<div id="pages"></div>\n</main></div>\n<main class="wrap" id="mine" hidden></main>\n<footer>\xA9 mary-go-round<span>\xB7</span> \u6570\u636E\u6765\u81EA CPP\uFF0C\u552E\u5356\u4FE1\u606F\u4EE5\u539F\u8BE6\u60C5\u9875\u4E3A\u51C6</footer>\n<dialog id="teamBox" aria-labelledby="teamHeading">\n <div class="bar"><h2 id="teamHeading">\u5FC3\u613F\u5355\u534F\u4F5C</h2><button data-close data-icon="close" aria-label="\u5173\u95ED\u534F\u4F5C\u7A97\u53E3"></button></div>\n <section id="teamExisting" hidden>\n  <h3 id="teamTitle"></h3>\n  <p id="teamProgress"></p>\n  <div id="teamShare">\n   <label for="teamCode">\u534F\u4F5C\u7801</label>\n   <div class="codeLine"><input id="teamCode" readonly><button id="copyCode" class="pink">\u590D\u5236</button></div>\n   <p>\u4EC5\u53D1\u7ED9\u540C\u884C\u7684\u670B\u53CB\u3002\u6301\u7801\u4EBA\u90FD\u80FD\u589E\u5220\u5236\u54C1\u3001\u6253\u661F\u3001\u76D6\u6233\u3001\u8C03\u6574\u8DEF\u7EBF\u548C\u6807\u5DF2\u901B\u3002</p>\n  </div>\n  <div class="actions"><button class="primary" id="switchTeam"></button><button id="addPersonal" class="outline">\u8FFD\u52A0\u4E2A\u4EBA\u6E05\u5355</button></div>\n  <button id="forgetTeam"></button>\n </section>\n <section id="teamStart">\n  <h3>\u53D1\u8D77\u534F\u4F5C</h3>\n  <p id="teamIntro"></p>\n  <button id="createTeam" class="primary">\u751F\u6210\u534F\u4F5C\u7801</button>\n  <h3>\u52A0\u5165\u670B\u53CB\u7684\u6E05\u5355</h3>\n  <form id="joinTeam" class="codeLine"><input id="inviteCode" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="72" placeholder="\u7C98\u8D34\u670B\u53CB\u7684\u534F\u4F5C\u7801" aria-label="\u534F\u4F5C\u7801" required><button class="pink">\u52A0\u5165</button></form>\n </section>\n <section id="teamConfirm" hidden><p id="teamQuestion"></p><div class="actions"><button id="teamCancel" class="outline">\u53D6\u6D88</button><button class="primary" id="teamOK">\u786E\u8BA4</button></div></section>\n <div role="status" id="teamMsg"></div>\n <p class="teamNote">\u4E2A\u4EBA\u6E05\u5355\u4E0E IP \u504F\u597D\u4FDD\u7559\u5728\u672C\u673A\u3002\u5171\u4EAB\u526F\u672C\u4FDD\u5B58\u5728\u670D\u52A1\u5668\uFF0C30 \u5929\u6CA1\u6709\u7F16\u8F91\u540E\u5931\u6548\u3002\u73B0\u573A\u7F51\u7EDC\u5DEE\u65F6\u8BF7\u7559\u610F\u540C\u6B65\u72B6\u6001\u3002</p>\n</dialog>\n<dialog id="stampBox" aria-labelledby="stampHeading">\n <div class="bar"><h2 id="stampHeading">\u7ED9\u5236\u54C1\u76D6\u6233</h2><button data-close data-icon="close" aria-label="\u5173\u95ED\u76D6\u6233"></button></div>\n <p id="stampItem"></p><p id="stampBooth" class="muted"></p>\n <div class="stampOptions">\n  <button data-mark="bought"><span class="seal bought">\u4E70\u5230\u4E86</span></button>\n  <button data-mark="soldout"><span class="seal soldout">\u7F3A\u8D27</span></button>\n </div>\n <button id="clearStamp" data-mark="">\u64A4\u9500\u76D6\u6233</button>\n <p class="muted">\u76D6\u6233\u540E\u79FB\u5230\u6E05\u5355\u5E95\u90E8\uFF0C\u644A\u4F4D\u7684\u5DF2\u901B\u72B6\u6001\u4E0D\u53D8\u3002</p>\n</dialog>\n<dialog id="summaryBox" aria-label="\u7ED3\u679C\u7EDF\u8BA1">\n<div class="bar"><h2>\u7ED3\u679C\u7EDF\u8BA1</h2><button data-close data-icon="close" aria-label="\u5173\u95ED\u7EDF\u8BA1"></button></div>\n<p class="muted" id="scope"></p>\n<div class="splitTabs"><button id="ipTab">\u6309\u539F\u4F5C IP</button><button id="kindTab">\u6309\u7C7B\u578B</button></div>\n<input id="statsQ" type="search" placeholder="\u67E5\u627E\u539F\u4F5C IP" aria-label="\u5728\u7EDF\u8BA1\u4E2D\u67E5\u627E IP">\n<div id="distribution"></div>\n</dialog>\n<dialog id="exportBox" aria-label="\u5BFC\u51FA\u7B5B\u9009\u7ED3\u679C">\n<div class="bar"><h2>\u5BFC\u51FA\u7B5B\u9009\u7ED3\u679C</h2><button data-close data-icon="close" aria-label="\u5173\u95ED\u5BFC\u51FA"></button></div>\n<p id="exportScope"></p><p class="muted">CSV \u8868\u683C\u53EF\u7528 Excel \u6216 WPS \u6253\u5F00\u3002\u9996\u6B21\u5BFC\u51FA\u53EF\u80FD\u9700\u8981\u4E0B\u8F7D\u5B8C\u6574\u76EE\u5F55\uFF0C\u5EFA\u8BAE\u5728\u7F51\u7EDC\u7A33\u5B9A\u65F6\u64CD\u4F5C\u3002</p>\n<div class="bar"><span id="exportStatus" role="status"></span><button class="primary" id="csvBtn">\u5BFC\u51FA CSV</button></div>\n</dialog>\n<dialog id="fileBox" aria-label="\u6E05\u5355\u4E0E\u5907\u4EFD">\n<div class="bar"><h2>\u6E05\u5355\u4E0E\u5907\u4EFD</h2><button data-close data-icon="close" aria-label="\u5173\u95ED\u6E05\u5355\u4E0E\u5907\u4EFD"></button></div>\n<p class="muted">\u51FA\u53D1\u524D\u4FDD\u5B58 Excel \u6587\u4EF6\uFF0C\u73B0\u573A\u53EF\u4EE5\u79BB\u7EBF\u67E5\u770B\u3002\u4E24\u5F20\u5DE5\u4F5C\u8868\u5305\u542B\u5B8C\u6574\u5FC3\u613F\u5355\u548C\u901B\u644A\u8DEF\u7EBF\uFF0C\u5305\u62EC\u5DF2\u901B\u644A\u4F4D\u3002</p>\n<button class="primary" id="xlsxBtn">\u5BFC\u51FA Excel \u8868\u683C</button>\n<h3>\u6362\u8BBE\u5907\u4F7F\u7528</h3>\n<p class="muted">\u5BFC\u51FA JSON \u5907\u4EFD\uFF0C\u5728\u53E6\u4E00\u53F0\u8BBE\u5907\u4E0A\u5BFC\u5165\uFF0C\u53EF\u6062\u590D\u5FC3\u613F\u5355\u3001\u661F\u7EA7\u3001\u76D6\u6233\u3001\u8DEF\u7EBF\u987A\u5E8F\u548C\u5DF2\u901B\u8FDB\u5EA6\u3002</p>\n<div class="actions"><button class="outline" id="backupBtn">\u5BFC\u51FA\u5907\u4EFD</button><button class="pink" id="importBtn">\u5BFC\u5165\u5907\u4EFD</button></div>\n<input id="backupFile" hidden type="file" accept=".json,application/json">\n<p role="status" id="fileStatus"></p><button id="mergeBtn" hidden class="primary">\u786E\u8BA4\u5408\u5E76</button>\n</dialog>\n<dialog id="prefs">\n<div class="bar"><h2>IP \u504F\u597D</h2><button data-icon="close" aria-label="\u5173\u95ED" data-close></button></div>\n<div id="modes"></div><input id="themeQ" type="search" placeholder="\u641C\u7D22\u539F\u4F5C IP\uFF0C\u5982 \u7F57\u5C0F\u9ED1" aria-label="\u641C\u7D22\u539F\u4F5C IP">\n<p class="muted">\u4EF6\u6570\u6309\u539F\u540D\u7EDF\u8BA1\u3002\u7B5B\u9009\u65F6\u5FFD\u7565\u5927\u5C0F\u5199\u3001\u7A7A\u683C\u548C\u6807\u70B9\uFF0C\u5305\u542B\u6240\u9009\u540D\u79F0\u7684 IP \u90FD\u4F1A\u5339\u914D\u3002</p>\n<div class="subbar"><label><input type="checkbox" id="selectedOnly">\u53EA\u770B\u5DF2\u9009</label><button id="clearMode">\u6E05\u7A7A\u5F53\u524D\u5217\u8868</button></div>\n<div id="themes"></div>\n<div class="savebar"><button id="saveOnly">\u4EC5\u4FDD\u5B58</button><button class="primary" id="save">\u4FDD\u5B58\u5E76\u5E94\u7528</button></div>\n</dialog>\n<dialog id="detail"></dialog>\n<dialog id="viewer" aria-label="\u5236\u54C1\u5927\u56FE">\n <div class="bar"><span id="imageCount"></span><div class="actions"><button id="fitPic">\u9002\u5E94\u5C4F\u5E55</button><button data-close aria-label="\u5173\u95ED\u5927\u56FE">\u5173\u95ED</button></div></div>\n <div id="imageStage"></div>\n <div class="imageTools">\n  <button id="previousPic">\u4E0A\u4E00\u5F20</button>\n  <div class="scaleTools">\n   <button id="smallerPic" aria-label="\u7F29\u5C0F">\u2212</button>\n   <input type="range" id="scalePic" min="25" max="800" step="1" value="100" aria-label="\u56FE\u7247\u7F29\u653E\u6BD4\u4F8B">\n   <button id="largerPic" aria-label="\u653E\u5927">+</button>\n   <span id="scaleValue">100%</span>\n  </div>\n  <button id="nextPic">\u4E0B\u4E00\u5F20</button>\n </div>\n</dialog>\n<div id="toast" role="status" hidden></div>\n</body></html>';
var alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
var randomKey = /* @__PURE__ */ __name(() => Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => alphabet[b & 31]).join(""), "randomKey");
async function digest(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
__name(digest, "digest");
var lifetime = 30 * 86400;
var maxSize = 14e5;
var json = /* @__PURE__ */ __name((body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } }), "json");
var invalid = /* @__PURE__ */ __name(() => json({ error: "invalid" }, 400), "invalid");
var isKey = /* @__PURE__ */ __name((k) => typeof k === "string" && /^[A-HJ-NP-Z2-9]{20}$/.test(k), "isKey");
var list = /* @__PURE__ */ __name((v) => Array.isArray(v) && v.length <= 2500 && v.every((x) => typeof x === "string" && x.length <= 128), "list");
var keys = ["id", "title", "type", "theme", "tags", "circle", "authors", "cover", "hot", "status", "booth", "boothName", "first", "cat", "bRank", "tRank", "hall", "row", "rating"];
var stringKeys = /* @__PURE__ */ new Set(["title", "type", "theme", "tags", "circle", "authors", "cover", "status", "booth", "boothName", "row"]);
var kinds = [[], ["\u6F2B\u753B", "\u56FE\u96C6", "\u6D77\u62A5\u96C6"], ["\u5C0F\u8BF4"], ["\u56FE\u6587\u5FD7"], ["\u5361\u7247", "\u4E9A\u514B\u529B", "\u5FBD\u7AE0", "\u8272\u7EB8", "\u7EB8\u80F6\u5E26", "COS", "\u624B\u529E", "\u5176\u4ED6"], ["\u97F3\u4E50", "GAME", "\u5176\u4ED6\u4F5C\u54C1\u96C6"]];
function validate(s) {
  if (!s || !list(s.visited) || !list(s.order) || !s.wishes || typeof s.wishes !== "object" || Array.isArray(s.wishes)) return false;
  const rows = Object.entries(s.wishes);
  if (rows.length > 2500 || Object.keys(s).some((k) => !["order", "visited", "wishes"].includes(k))) return false;
  for (const [id, d] of rows) {
    if (!d || String(d.id) !== id || d.id < 1 || d.rating < 1 || d.rating > 5 || d.first > 1 || d.hall > 9 && d.hall !== 99 || !kinds[d.cat]?.includes?.(d.type)) return false;
    for (const k of keys) {
      const v = d[k];
      if (stringKeys.has(k) ? typeof v !== "string" || v.length > 1024 : !Number.isSafeInteger(v) || k !== "hot" && v < 0) return false;
    }
    if (Object.keys(d).some((k) => k !== "stamp" && !keys.includes(k)) || !/^[A-Z甲乙丙丁戊己庚辛壬癸]{0,6}$/.test(d.row)) return false;
    if (d.stamp !== void 0 && !["bought", "soldout"].includes(d.stamp)) return false;
  }
  return true;
}
__name(validate, "validate");
async function collaborate(req, db) {
  if (req.method !== "POST") return json({ error: "POST required" }, 405);
  if (!req.headers.get("content-type")?.startsWith("application/json") || req.headers.get("sec-fetch-site") === "cross-site") return invalid();
  if (+req.headers.get("content-length") > maxSize) return json({ error: "size" }, 413);
  let input;
  try {
    const bytes = await req.arrayBuffer();
    if (bytes.byteLength > maxSize) return json({ error: "size" }, 413);
    input = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return invalid();
  }
  if (!input || typeof input !== "object") return invalid();
  const { action, revision, state } = input, now = Math.floor(Date.now() / 1e3);
  if (!["create", "read", "write", "close"].includes(action)) return invalid();
  if (action === "create" || action === "write") {
    if (Object.keys(state?.wishes || {}).length > 2500) return json({ error: "size" }, 413);
    if (!validate(state)) return invalid();
  }
  const code = action === "create" ? randomKey() : input.code;
  if (!isKey(code)) return invalid();
  const room = await digest(code);
  const missing = /* @__PURE__ */ __name(() => json({ error: "missing" }, 404), "missing");
  if (action === "create") {
    const owner = randomKey();
    await db.batch([
      db.prepare("DELETE FROM shared_lists WHERE room IN (SELECT room FROM shared_lists WHERE expires<=? LIMIT 16)").bind(now),
      db.prepare("INSERT INTO shared_lists(room,owner,revision,contents,expires) VALUES(?,?,1,?,?)").bind(room, await digest(owner), JSON.stringify(state), now + lifetime)
    ]);
    return json({ code, owner, revision: 1 });
  }
  if (action === "close") {
    if (!isKey(input.owner)) return missing();
    const closed = await db.prepare("DELETE FROM shared_lists WHERE room=? AND owner=?").bind(room, await digest(input.owner)).run();
    return closed.meta.changes ? json({ closed: true }) : missing();
  }
  if (!Number.isSafeInteger(revision) || revision < 0) return invalid();
  if (action === "write") {
    const update = await db.prepare("UPDATE shared_lists SET contents=?,revision=revision+1,expires=? WHERE room=? AND revision=? AND expires>?").bind(JSON.stringify(state), now + lifetime, room, revision, now).run();
    if (update.meta.changes) return json({ revision: revision + 1 });
  }
  const record = await db.prepare("SELECT revision,CASE WHEN revision<>? THEN contents END AS contents FROM shared_lists WHERE room=? AND expires>?").bind(revision, room, now).first();
  if (!record) return missing();
  return json({ revision: record.revision, ...record.contents ? { state: JSON.parse(record.contents) } : {} }, action === "write" ? 409 : 200);
}
__name(collaborate, "collaborate");
var server_default = {
  async fetch(req, env) {
    const path = new URL(req.url).pathname;
    if (path === "/api/list") {
      try {
        return await collaborate(req, env.DB);
      } catch {
        return json({ error: "unavailable" }, 503);
      }
    }
    if (path === "/" || path === "/index.html") return new Response(home, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
    return env.ASSETS ? env.ASSETS.fetch(req) : new Response("Not found", { status: 404 });
  }
};

// node_modules/.pnpm/wrangler@4.92.0/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// node_modules/.pnpm/wrangler@4.92.0/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    return Response.json(error, {
      status: 500,
      headers: { "MF-Experimental-Error-Stack": "true" }
    });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-peP6eb/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = server_default;

// node_modules/.pnpm/wrangler@4.92.0/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-peP6eb/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
