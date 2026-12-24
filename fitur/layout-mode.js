(function () {
  "use strict";
  /* layout-mode.js. Main-layout toggle in Hyprland tiling style: split Chat|Flag <-> full Chat <-> full Board, with FLIP animation (Web Animations API) and smart gaps. On phones it maps to the Chat/Flag tabs + panel-header swipe. Loaded after the main script. */
  function el(id) { return document. GetElementById(id); }
  function reducedMotion() { return window. MatchMedia("(prefers-reduced-motion: reduce)"). Matches; }
  function text(k) {
    var b = "id";
    try { if (localStorage. GetItem("language") === "en") b = "en"; } catch (e) {}
    var dictionary = {
      title: { id: "Ganti layout (belah / chat / papan)", en: "Switch layout (split / chat / board)" }
    };
    return dictionary[k][b];
  }
  var mode = "split";
  try {
    var s = localStorage. GetItem("mainLayout");
    if (s === "chat" || s === "papan") mode = s;
  } catch (e) {}
  var buttonEl = [];

  function rectBox(e) {
    if (! E) return null;
    var r = e. GetBoundingClientRect();
    return r. Width ? { x: r. Left, y: r. Top, w: r. Width, h: r. Height } : null;
  }
  function updateButton() {
    buttonEl. ForEach(function (b) {
      b. SetAttribute("aria-pressed", mode !== "split" ? "true" : "false");
      b. Title = text("title");
      b. SetAttribute("aria-label", text("title"));
    });
  }
  function makeButtonAt(head) {
    if (! Head || head. QuerySelector(". Layout-btn")) return;
    var b = document. CreateElement("button");
    b. Type = "button";
    b. ClassName = "icon-btn layout-btn";
    b. InnerHTML = '<span class="layout-icon" aria-hidden="true"><i></i><i></i></span>';
    b. AddEventListener("click", function () {
      mode = mode === "split" ? "chat" : mode === "chat" ? "papan" : "split";
      apply(mode, true);
    });
    head. AppendChild(b);
    buttonEl. Push(b);
    updateButton();
  }
  function animPanel(pnl, isFirstRun) {
    if (! Pnl || ! Pnl. Animate || reducedMotion()) return;
    var l = pnl. GetBoundingClientRect();
    if (! L. Width) return;
    if (! Pertama || ! Pertama. W) {
      pnl. Animate(
        [{ opacity: 0, transform: "translateY(8px) scale(.99)" }, { opacity: 1, transform: "none" }],
        { duration: 300, easing: "cubic-bezier(.22,1,.36,1)" }
      );
      return;
    }
    var dx = isFirstRun. X - l. Left, dy = isFirstRun. Y - l. Top;
    var sx = isFirstRun. W / l. Width, sy = isFirstRun. H / l. Height;
    pnl. Style. TransformOrigin = "left top";
    var anim = pnl. Animate(
      [{ transform: "translate(" + dx + "px," + dy + "px) scale(" + sx + "," + sy + ")" }, { transform: "none" }],
      { duration: 360, easing: "cubic-bezier(.22,1,.36,1)" }
    );
    if (anim && anim. Finished) {
      anim. Finished. Then(function () { pnl. Style. TransformOrigin = ""; }). Catch(function () { pnl. Style. TransformOrigin = ""; });
    } else {
      setTimeout(function () { pnl. Style. TransformOrigin = ""; }, 400);
    }
  }
  function apply(m, anim) {
    mode = m;
    try { localStorage. SetItem("mainLayout", m); } catch (e) {}
    if (window. InnerWidth <= 960) {
      document. Body. Dataset. Layout = "";
      var tab = m === "papan" ? "flag" : "chat";
      var btnTab = document. QuerySelector('. Tabmobile button[data-tab="' + tab + '"]');
      if (btnTab && document. Body. Dataset. Tab !== tab) btnTab. Click();
      updateButton();
      return;
    }
    var chat = document. QuerySelector(". Chat-panel");
    var flag = document. QuerySelector(". Flag-panel");
    var isFirstRun = null;
    if (anim && ! Reduced()) isFirstRun = { chat: rectBox(chat), flag: rectBox(flag) };
    document. Body. Dataset. Layout = m === "split" ? "" : m;
    updateButton();
    if (isFirstRun) {
      animPanel(chat, isFirstRun. Chat);
      animPanel(flag, isFirstRun. Flag);
    }
  }
  function attachSwipe(head) {
    if (! Head) return;
    var sx = 0, sy = 0;
    head. AddEventListener("touchstart", function (e) {
      var t = e. ChangedTouches[0];
      sx = t. ClientX; sy = t. ClientY;
    }, { passive: true });
    head. AddEventListener("touchend", function (e) {
      var t = e. ChangedTouches[0];
      var dx = t. ClientX - sx, dy = t. ClientY - sy;
      if (Math. Abs(dx) < 56 || Math. Abs(dx) < Math. Abs(dy) * 1.4) return;
      var tab = dx < 0 ? "flag" : "chat";
      var btn = document. QuerySelector('. Tabmobile button[data-tab="' + tab + '"]');
      if (btn) btn. Click();
    }, { passive: true });
  }
  function init() {
    makeButtonAt(document. QuerySelector(". Chat-panel . Head-kanan"));
    makeButtonAt(document. QuerySelector(". Flag-panel . Head-kanan"));
    attachSwipe(document. QuerySelector(". Chat-panel . Panel-head"));
    attachSwipe(document. QuerySelector(". Flag-panel . Panel-head"));
    var tb = el("languageButton");
    if (tb) tb. AddEventListener("click", function () { setTimeout(updateButton, 80); });
    if (mode !== "split") apply(mode, false);
    else updateButton();
    var lastWidth = window. InnerWidth;
    window. AddEventListener("resize", function () {
      var nowTs = window. InnerWidth;
      if ((lastWidth <= 960) !== (nowTs <= 960)) apply(mode, false);
      lastWidth = nowTs;
    });
  }
  if (document. ReadyState === "loading") document. AddEventListener("DOMContentLoaded", init);
  else init();
})();
