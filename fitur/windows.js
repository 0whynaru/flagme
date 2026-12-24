(function () {
  "use strict";
  /* windows.js. Desktop window manager for Timer/Tools/Web Fetch: floating non-modal dialogs, draggable anywhere, edge snap, double-click maximize, minimize flies to the taskbar pill, taskbar chips can delete (close) their window. Hyprland animations in windows.css. Loaded as a separate <script> after the main script; main functions exposed on window (openWindow, closeWindow, etc.). */
  var KFG = {
    dlgTimer: { nav: "btnTimer", icon: "fa-clock" },
    dlgTools: { nav: "btnTools", icon: "fa-wrench" },
    dlgFetch: { nav: "btnFetch", icon: "fa-globe" },
    dlgLanMap: { nav: null, icon: "fa-globe" },
    dlgGuide: { nav: null, icon: "fa-compass" }
  };
  var IDS = Object. Keys(KFG);
  var state = {};
  var pill = null;
  var pillHits = -1;
  var pillTimer = null;
  var pillPendingWidth = 0;
  var timerRunning = false;
  var activeDesktop = 1;
  try {
    var d0 = parseInt(localStorage. GetItem("activeDesktop") || "1", 10);
    if (d0 >= 1 && d0 <= 3) activeDesktop = d0;
  } catch (e) {}
  var desktopToken = 0;
  var segButtons = [];
  var activeId = null;
  var zCounter = 200;

  function el(id) { return document. GetElementById(id); }
  function reducedMotion() { return window. MatchMedia("(prefers-reduced-motion: reduce)"). Matches; }
  function text(k) {
    var b = "id";
    try { if (localStorage. GetItem("language") === "en") b = "en"; } catch (e) {}
    var dictionary = {
      min: { id: "Minimalkan", en: "Minimize" },
      closeWindow: { id: "Tutup", en: "Close" },
      pin: { id: "Semat di atas", en: "Pin on top" },
      unpin: { id: "Lepas sematan", en: "Unpin" },
      snapLeft: { id: "Snap kiri", en: "Snap left" },
      snapRight: { id: "Snap kanan", en: "Snap right" },
      snapMax: { id: "Penuh", en: "Maximise" },
      deleteChip: { id: "Tutup window ini dari taskbar", en: "Close this window from taskbar" }
    };
    var entry = dictionary[k];
    return entry ? entry[b] : k;
  }
  function windowState(id) {
    if (! State[id]) {
      state[id] = {
        siap: false, minimized: false, maks: false, snap: null, previous: null, pin: false, scratch: false, pinBtn: null, desktop: null, desktopSembunyi: false,
        token: 0, timerSeq: null, timerAnim: null, chip: null, chipUtama: null, bar: null, snapKandidat: null
      };
    }
    return state[id];
  }
  function labelChip(id) {
    var st = windowState(id);
    if (! St. ChipLabel) return;
    var nav = el(KFG[id]. Nav);
    var label = nav ? Nav. TextContent. Trim(). Replace(/\s+/g, " ") : "";
    if (! Label) {
      var dlg = el(id);
      var h2 = dlg ? Dlg. QuerySelector("h2") : null;
      label = h2 ? H2. TextContent. Trim() : id;
    }
    st. ChipLabel. TextContent = label;
  }
  function rectBox(dlg) {
    var r = dlg. GetBoundingClientRect();
    return { x: Math. Round(r. Left), y: Math. Round(r. Top), w: Math. Round(r. Width), h: Math. Round(r. Height) };
  }
  function clamp(g) {
    var vw = window. InnerWidth, vh = window. InnerHeight;
    var w = Math. Min(g. W || vw - 16, vw - 16);
    var x = Math. Min(Math. Max(g. X, 8), Math. Max(8, vw - Math. Min(w, vw) + 8));
    x = Math. Min(x, Math. Max(8, vw - 70));
    var y = Math. Min(Math. Max(g. Y, 8), Math. Max(8, vh - 48));
    return { x: Math. Round(x), y: Math. Round(y), w: Math. Round(w), h: g. H ? Math. Round(Math. Min(g. H, vh - 16)) : 0 };
  }
  function applyGeom(dlg, g) {
    var j = clamp(g);
    dlg. Style. Left = j. X + "px";
    dlg. Style. Top = j. Y + "px";
    if (j. W) dlg. Style. Width = j. W + "px";
    if (j. H) dlg. Style. Height = j. H + "px";
  }
  function savePosition(id) {
    var st = windowState(id), dlg = el(id);
    if (! Dlg || st. Maks || st. Snap) return;
    try { localStorage. SetItem("windowPos-" + id, JSON. Stringify(rectBox(dlg))); } catch (e) {}
  }
  function loadPosition(id) {
    try {
      var g = JSON. Parse(localStorage. GetItem("windowPos-" + id) || "null");
      if (g && isFinite(g. X) && isFinite(g. Y)) return g;
    } catch (e) {}
    return null;
  }
  function geomSnap(mode) {
    var vw = window. InnerWidth, vh = window. InnerHeight;
    var bawah = document. Body. ClassList. Contains("has-window") ? 88 : 24;
    var h = Math. Max(200, vh - bawah - 8);
    if (mode === "maks") return { x: 8, y: 8, w: vw - 16, h: h };
    var w = Math. Floor((vw - 24) / 2);
    if (mode === "kanan") return { x: vw - 8 - w, y: 8, w: w, h: h };
    return { x: 8, y: 8, w: w, h: h };
  }
  function animGeom(id, fn) {
    var dlg = el(id), st = windowState(id);
    if (reducedMotion()) { fn(); return; }
    dlg. ClassList. Add("window-geom");
    void dlg. OffsetWidth;
    fn();
    clearTimeout(st. TimerAnim);
    st. TimerAnim = setTimeout(function () { dlg. ClassList. Remove("window-geom"); }, 390);
  }
  function playAnimation(id, cls, ms) {
    if (reducedMotion()) return;
    var dlg = el(id), st = windowState(id);
    var token = st. Token;
    dlg. ClassList. Remove(cls);
    void dlg. OffsetWidth;
    dlg. ClassList. Add(cls);
    clearTimeout(st. TimerAnim);
    st. TimerAnim = setTimeout(function () { if (st. Token === token) dlg. ClassList. Remove(cls); }, ms);
  }
  function animChip(id, cls, ms) {
    if (reducedMotion()) return;
    var st = windowState(id);
    if (! St. Chip) return;
    var token = st. Token;
    st. Chip. ClassList. Remove(cls);
    void st. Chip. OffsetWidth;
    st. Chip. ClassList. Add(cls);
    setTimeout(function () { if (st. Token === token) st. Chip. ClassList. Remove(cls); }, ms);
  }
  function originFromChip(id, dlg) {
    var st = windowState(id);
    if (! St. ChipUtama) return;
    try {
      var c = st. ChipUtama. GetBoundingClientRect();
      var r = dlg. GetBoundingClientRect();
      if (! C. Width || ! R. Width) return;
      var ox = Math. Min(Math. Max(c. Left + c. Width / 2 - r. Left, 8), r. Width - 8);
      var oy = Math. Min(Math. Max(c. Top + c. Height / 2 - r. Top, 8), r. Height - 8);
      dlg. Style. TransformOrigin = ox + "px " + oy + "px";
    } catch (e) {}
  }
  function updateTaskbar() {
    var initialWidth = pillPendingWidth || ((! Reduced() && pill) ? Pill. GetBoundingClientRect(). Width : 0);
    pillPendingWidth = 0;
    var ada = false, countVal = 0;
    IDS. ForEach(function (id) {
      var st = windowState(id), dlg = el(id);
      if (! St. Chip || ! Dlg) return;
      var isShown = !! Dlg. Open || !! St. ChipKeluar || (id === "dlgTimer" && timerRunning);
      st. Chip. ClassList. Toggle("chip-hidden", ! Tampil);
      st. Chip. ClassList. Toggle("chip-active", isShown && ! St. Minimized && ! St. Scratch && activeId === id);
      st. Chip. ClassList. Toggle("chip-min", isShown && st. Minimized && ! St. Scratch);
      st. Chip. ClassList. Toggle("chip-scratch", isShown && !! St. Scratch);
      st. Chip. ClassList. Toggle("chip-pin", isShown && !! St. Pin);
      var diDesktopLain = isShown && !! St. Desktop && st. Desktop !== activeDesktop;
      st. Chip. ClassList. Toggle("chip-desktopLain", diDesktopLain);
      var badge = st. Chip. QuerySelector(". Chip-desktop-badge");
      if (badge) badge. TextContent = st. Desktop || "";
      if (isShown) { ada = true; countVal++; }
    });
    var focusIt = document. Body. ClassList. Contains("focus-chat");
    if (pill) pill. ClassList. Toggle("pill-hidden", ! Ada || focusIt);
    document. Body. ClassList. Toggle("has-window", ada && ! Fokus);
    updateSegment();
    /* pill width transitions smoothly as chips are added/removed (no jumping) */
    if (pill && initialWidth > 0 && pillHits >= 0 && countVal !== pillHits) {
      clearTimeout(pillTimer);
      pill. Style. Width = "";
      var lebarTarget = pill. OffsetWidth;
      pill. Style. Width = initialWidth + "px";
      void pill. OffsetWidth;
      pill. Style. Width = lebarTarget + "px";
      pillTimer = setTimeout(function () { pill. Style. Width = ""; }, 380);
    }
    pillHits = countVal;
  }
  function pickActiveTop() {
    var bestVal = null, zTertinggi = -1;
    IDS. ForEach(function (id) {
      var st = windowState(id), dlg = el(id);
      if (dlg && dlg. Open && ! St. Minimized && ! St. DesktopSembunyi && !(st. Desktop && st. Desktop !== activeDesktop)) {
        var z = parseInt(dlg. Style. ZIndex || "0", 10) || 0;
        if (z > zTertinggi) { zTertinggi = z; bestVal = id; }
      }
    });
    activeId = bestVal;
    IDS. ForEach(function (id) {
      var dlg = el(id);
      if (dlg) dlg. ClassList. Toggle("window-active", id === bestVal);
    });
    updateTaskbar();
  }
  function renormaliseZ() {
    var normal = [];
    IDS. ForEach(function (id) {
      var d = el(id), st = windowState(id);
      if (d && d. Open && ! St. Pin) normal. Push({ id: id, z: parseInt(d. Style. ZIndex || "0", 10) || 0 });
    });
    normal. Sort(function (a, b) { return a. Z - b. Z; });
    normal. ForEach(function (n, i) { el(n. Id). Style. ZIndex = 200 + i * 10; });
    zCounter = 200 + normal. Length * 10;
  }
  function focusWindow(id, pop) {
    var dlg = el(id), st = windowState(id);
    if (! Dlg || ! Dlg. Open || st. Minimized || st. Scratch || st. DesktopSembunyi) return;
    if (st. Pin) {
      dlg. Style. ZIndex = 5000;
    } else {
      if (zCounter > 4400) renormaliseZ();
      zCounter += 2;
      dlg. Style. ZIndex = zCounter;
    }
    var wasActive = activeId === id;
    activeId = id;
    IDS. ForEach(function (x) {
      var d = el(x);
      if (d) d. ClassList. Toggle("window-active", x === id);
    });
    if (pop && ! WasActive && ! Dlg. ClassList. Contains("window-close") && ! Dlg. ClassList. Contains("window-minim")) {
      playAnimation(id, "window-focus-pop", 200);
    }
    updateTaskbar();
  }
  function chipCenter(id) {
    var st = windowState(id);
    if (! St. ChipUtama) return null;
    var c = st. ChipUtama. GetBoundingClientRect();
    return c. Width ? { x: c. Left + c. Width / 2, y: c. Top + c. Height / 2 } : null;
  }
  function finalClose(id) {
    var dlg = el(id), st = windowState(id);
    dlg. ClassList. Remove("window-close", "window-minim", "window-hidden", "window-scratch-out", "window-scratch-in");
    st. Minimized = false; st. Maks = false; st. Snap = null; st. Sebelum = null; st. SnapKandidat = null; st. DesktopSembunyi = false;
    st. Scratch = false; st. Pin = false;
    if (st. PinBtn) {
      st. PinBtn. ClassList. Remove("window-pin-active");
      st. PinBtn. Title = text("pin");
      st. PinBtn. SetAttribute("aria-label", text("pin"));
    }
    if (dlg. Open) dlg. Close();
    if (activeId === id) { activeId = null; pickActiveTop(); }
    updateTaskbar();
  }
  function closeWindow(id) {
    var dlg = el(id), st = windowState(id);
    if (! Dlg) return;
    if (! Dlg. Open) { updateTaskbar(); return; }
    st. Token++;
    var token = st. Token;
    clearTimeout(st. TimerSeq); clearTimeout(st. TimerAnim);
    dlg. ClassList. Remove("window-open", "window-focus-pop", "window-mendarat");
    if (st. Minimized || reducedMotion()) { st. Minimized = false; finalClose(id); return; }
    originFromChip(id, dlg);
    dlg. ClassList. Add("window-close");
    st. TimerSeq = setTimeout(function () {
      if (st. Token !== token) return;
      st. ChipKeluar = true;
      if (st. Chip) st. Chip. ClassList. Add("chip-exit");
      finalClose(id);
      var token2 = st. Token;
      setTimeout(function () {
        if (st. Token !== token2) return;
        st. ChipKeluar = false;
        if (st. Chip) st. Chip. ClassList. Remove("chip-exit");
        updateTaskbar();
      }, 195);
    }, 215);
  }
  function minimiseWindow(id) {
    var dlg = el(id), st = windowState(id);
    if (! Dlg || ! Dlg. Open || st. Minimized) return;
    st. Scratch = false;
    st. Token++;
    var token = st. Token;
    clearTimeout(st. TimerSeq); clearTimeout(st. TimerAnim);
    dlg. ClassList. Remove("window-open", "window-focus-pop", "window-mendarat", "window-close");
    if (reducedMotion()) {
      st. Minimized = true;
      dlg. ClassList. Add("window-hidden");
      if (activeId === id) { activeId = null; pickActiveTop(); } else updateTaskbar();
      return;
    }
    var centerVal = chipCenter(id);
    var r = dlg. GetBoundingClientRect();
    dlg. Style. TransformOrigin = "center";
    if (centerVal) {
      dlg. Style. SetProperty("--tx", Math. Round(centerVal. X - (r. Left + r. Width / 2)) + "px");
      dlg. Style. SetProperty("--ty", Math. Round(centerVal. Y - (r. Top + r. Height / 2)) + "px");
    }
    dlg. ClassList. Add("window-minim");
    st. TimerSeq = setTimeout(function () {
      if (st. Token !== token) return;
      dlg. ClassList. Remove("window-minim");
      dlg. ClassList. Add("window-hidden");
      st. Minimized = true;
      if (activeId === id) { activeId = null; pickActiveTop(); } else updateTaskbar();
    }, 295);
  }
  function hideScratch(id) {
    var dlg = el(id), st = windowState(id);
    if (! Dlg || ! Dlg. Open || st. Minimized || st. Scratch) return;
    st. Token++;
    var token = st. Token;
    clearTimeout(st. TimerSeq); clearTimeout(st. TimerAnim);
    dlg. ClassList. Remove("window-open", "window-focus-pop", "window-mendarat", "window-close", "window-minim", "window-scratch-in");
    if (reducedMotion()) {
      st. Scratch = true;
      dlg. ClassList. Add("window-hidden");
      if (activeId === id) { activeId = null; pickActiveTop(); } else updateTaskbar();
      return;
    }
    dlg. Style. TransformOrigin = "center bottom";
    dlg. ClassList. Add("window-scratch-out");
    st. TimerSeq = setTimeout(function () {
      if (st. Token !== token) return;
      dlg. ClassList. Remove("window-scratch-out");
      dlg. ClassList. Add("window-hidden");
      st. Scratch = true;
      if (activeId === id) { activeId = null; pickActiveTop(); } else updateTaskbar();
    }, 235);
  }
  function restoreScratch(id) {
    var dlg = el(id), st = windowState(id);
    if (! Dlg) return;
    if (st. Desktop && st. Desktop !== activeDesktop) switchDesktop(st. Desktop);
    if (! Dlg. Open) { st. Scratch = false; st. Minimized = false; openWindow(id); return; }
    st. Token++;
    clearTimeout(st. TimerSeq); clearTimeout(st. TimerAnim);
    st. Scratch = false; st. Minimized = false;
    dlg. ClassList. Remove("window-hidden", "window-scratch-out");
    originFromChip(id, dlg);
    playAnimation(id, "window-scratch-in", 330);
    focusWindow(id, false);
  }
  function togglePin(id) {
    var dlg = el(id), st = windowState(id);
    if (! Dlg || ! Dlg. Open) return;
    st. Pin = ! St. Pin;
    if (st. PinBtn) {
      st. PinBtn. ClassList. Toggle("window-pin-active", st. Pin);
      var tt = st. Pin ? Teks("unpin") : text("pin");
      st. PinBtn. Title = tt;
      st. PinBtn. SetAttribute("aria-label", tt);
    }
    if (st. Pin) dlg. Style. ZIndex = 5000;
    else focusWindow(id, false);
    updateTaskbar();
  }
  function restoreWindow(id) {
    var dlg = el(id), st = windowState(id);
    if (! Dlg) return;
    if (st. Scratch) { restoreScratch(id); return; }
    if (! Dlg. Open) { openWindow(id); return; }
    if (! St. Minimized) { focusWindow(id, true); return; }
    st. Token++;
    clearTimeout(st. TimerSeq); clearTimeout(st. TimerAnim);
    st. Minimized = false;
    dlg. ClassList. Remove("window-hidden");
    originFromChip(id, dlg);
    animChip(id, "chip-restored", 380);
    playAnimation(id, "window-open", 350);
    focusWindow(id, false);
  }
  function positionInitial(id, dlg) {
    var maksH = Math. Round(window. InnerHeight * 0.78);
    var storedVal = loadPosition(id);
    if (storedVal) {
      if (storedVal. H > maksH) storedVal. H = maksH;
      applyGeom(dlg, storedVal);
      return;
    }
    var isOpen = IDS. Filter(function (x) { var d = el(x); return d && d. Open; }). Length;
    var w = dlg. OffsetWidth || Math. Min(window. InnerWidth - 16, 640);
    var h = dlg. OffsetHeight || 300;
    if (h > maksH) { dlg. Style. Height = maksH + "px"; h = maksH; }
    var x = (window. InnerWidth - w) / 2 + (isOpen - 1) * 34;
    var y = Math. Max(12, (window. InnerHeight - h) / 2 - 34 + (isOpen - 1) * 26);
    dlg. Style. Left = Math. Round(x) + "px";
    dlg. Style. Top = Math. Round(y) + "px";
  }
  function openWindow(id) {
    var dlg = el(id), st = windowState(id);
    if (! Dlg || document. Body. ClassList. Contains("focus-chat")) return;
    prepare(id);
    if (! St. Desktop) {
      st. Desktop = activeDesktop;
      saveDesktop(id);
    } else if (st. Desktop !== activeDesktop) {
      switchDesktop(st. Desktop);
    }
    if (st. Scratch) { restoreScratch(id); return; }
    if (st. Minimized) { restoreWindow(id); return; }
    st. Token++;
    clearTimeout(st. TimerSeq); clearTimeout(st. TimerAnim);
    dlg. ClassList. Remove("window-close", "window-minim");
    /* capture the pill width BEFORE the chip opens/show() triggers updateTaskbar via focusin */
    if (pill && ! Reduced()) pillPendingWidth = pill. GetBoundingClientRect(). Width;
    /* compute chip state BEFORE show(): show() triggers focusin, which immediately focuses the window -> updates the taskbar, so the hidden class may vanish first */
    var chipHidden = st. Chip ? St. Chip. ClassList. Contains("chip-hidden") : false;
    st. ChipKeluar = false;
    if (st. Chip) {
      st. Chip. ClassList. Remove("chip-hidden", "chip-exit");
      st. Chip. Style. Transform = "";
    }
    if (! Dlg. Open) {
      dlg. Show();
      positionInitial(id, dlg);
    }
    dlg. ClassList. Remove("window-hidden");
    if (chipHidden) animChip(id, "chip-enter", 320);
    labelChip(id);
    originFromChip(id, dlg);
    playAnimation(id, "window-open", 360);
    focusWindow(id, false);
  }
  function windowNav(id) {
    var dlg = el(id), st = windowState(id);
    if (! Dlg || document. Body. ClassList. Contains("focus-chat")) return false;
    window.__windowNavTime = Date. Now();
    if (st. Desktop && st. Desktop !== activeDesktop) switchDesktop(st. Desktop);
    if (st. Scratch) { restoreScratch(id); return true; }
    if (st. Minimized) { restoreWindow(id); return true; }
    if (dlg. Open && activeId === id) {
      if (id === "dlgTools") hideScratch(id);
      else minimiseWindow(id);
      return true;
    }
    if (dlg. Open) { focusWindow(id, true); return true; }
    return false;
  }
  function applySnap(id, mode) {
    var dlg = el(id), st = windowState(id);
    if (! St. Snap && ! St. Maks) {
      st. Sebelum = rectBox(dlg);
      try { localStorage. SetItem("windowPos-" + id, JSON. Stringify(st. Sebelum)); } catch (e) {}
    }
    animGeom(id, function () { applyGeom(dlg, geomSnap(mode)); });
    if (mode === "maks") { st. Maks = true; st. Snap = null; }
    else { st. Maks = false; st. Snap = mode; }
  }
  function toggleMax(id) {
    var dlg = el(id), st = windowState(id);
    if (! Dlg || ! Dlg. Open || st. Minimized) return;
    if (st. Maks) {
      var prev = st. Sebelum || loadPosition(id);
      st. Maks = false; st. Snap = null;
      animGeom(id, function () {
        if (prev) applyGeom(dlg, prev);
        else { dlg. Style. Width = ""; dlg. Style. Height = ""; }
      });
      setTimeout(function () { savePosition(id); }, 400);
    } else {
      applySnap(id, "maks");
    }
    focusWindow(id, false);
  }
  function restoreSizeForDrag(id, clientX, clientY) {
    var dlg = el(id), st = windowState(id);
    if (! St. Maks && ! St. Snap) return;
    var previousVal = st. Sebelum || loadPosition(id);
    st. Maks = false; st. Snap = null;
    if (! Sebelum) return;
    var r = dlg. GetBoundingClientRect();
    var ratioVal = Math. Min(1, Math. Max(0, (clientX - r. Left) / Math. Max(1, r. Width)));
    dlg. ClassList. Remove("window-geom");
    if (previousVal. W) dlg. Style. Width = previousVal. W + "px";
    if (previousVal. H) dlg. Style. Height = previousVal. H + "px";
    dlg. Style. Left = Math. Round(clientX - (previousVal. W || r. Width) * ratioVal) + "px";
    dlg. Style. Top = Math. Max(8, Math. Round(clientY - 16)) + "px";
  }
  function detectSnap(x, y) {
    if (y <= 10) return "maks";
    if (x <= 10) return "kiri";
    if (x >= window. InnerWidth - 10) return "kanan";
    return null;
  }
  var snapGhost = null;
  function showGhost(mode) {
    if (! SnapGhost) {
      snapGhost = document. CreateElement("div");
      snapGhost. Id = "snapPreview";
      snapGhost. SetAttribute("aria-hidden", "true");
      document. Body. AppendChild(snapGhost);
    }
    snapGhost. TextContent = mode === "maks" ? Teks("snapMax") : mode === "kanan" ? Teks("snapRight") : text("snapLeft");
    var g = geomSnap(mode);
    snapGhost. Style. Left = g. X + "px";
    snapGhost. Style. Top = g. Y + "px";
    snapGhost. Style. Width = g. W + "px";
    snapGhost. Style. Height = g. H + "px";
    snapGhost. ClassList. Add("shown");
  }
  function hideGhost() {
    if (snapGhost) snapGhost. ClassList. Remove("shown");
  }
  function attachDrag(id, bar) {
    var dlg = el(id), st = windowState(id);
    function onDragStart(e) {
      if (e. Target. Closest("button")) return;
      if (e. PointerType === "mouse" && e. Button !== 0) return;
      if (document. Body. ClassList. Contains("focus-chat")) return;
      var modeResize = e. AltKey && e. ShiftKey;
      restoreSizeForDrag(id, e. ClientX, e. ClientY);
      var r = dlg. GetBoundingClientRect();
      var offX = e. ClientX - r. Left, offY = e. ClientY - r. Top;
      var startX = e. ClientX, mulaiY = e. ClientY, mulaiW = r. Width, mulaiH = r. Height;
      var capturedEl = bar. Contains(e. Target) ? Bar : dlg;
      try { capturedEl. SetPointerCapture(e. PointerId); } catch (err) {}
      if (! ModeResize) {
        dlg. ClassList. Add("window-discret");
        bar. ClassList. Add("discret");
      }
      function motion(ev) {
        ev. PreventDefault();
        if (modeResize) {
          var dx = ev. ClientX - startX, dy = ev. ClientY - mulaiY;
          var baseVal = dlg. GetBoundingClientRect();
          if (Math. Abs(dx) >= Math. Abs(dy)) {
            var newW = Math. Min(Math. Max(280, mulaiW + dx), window. InnerWidth - baseVal. Left - 8);
            dlg. Style. Width = Math. Round(newW) + "px";
          } else {
            var newH = Math. Min(Math. Max(180, mulaiH + dy), window. InnerHeight - baseVal. Top - 8);
            dlg. Style. Height = Math. Round(newH) + "px";
          }
          return;
        }
        var x = Math. Min(Math. Max(ev. ClientX - offX, 8), Math. Max(8, window. InnerWidth - 70));
        var y = Math. Min(Math. Max(ev. ClientY - offY, 8), Math. Max(8, window. InnerHeight - 48));
        dlg. Style. Left = Math. Round(x) + "px";
        dlg. Style. Top = Math. Round(y) + "px";
        st. SnapKandidat = window. InnerWidth > 960 ? DeteksiSnap(ev. ClientX, ev. ClientY) : null;
        dlg. ClassList. Toggle("window-snapkandidat", !! St. SnapKandidat);
        if (st. SnapKandidat) showGhost(st. SnapKandidat);
        else hideGhost();
      }
      function release() {
        capturedEl. RemoveEventListener("pointermove", motion);
        capturedEl. RemoveEventListener("pointerup", release);
        capturedEl. RemoveEventListener("pointercancel", release);
        dlg. ClassList. Remove("window-discret", "window-snapkandidat");
        bar. ClassList. Remove("discret");
        hideGhost();
        if (modeResize) {
          playAnimation(id, "window-mendarat", 240);
          savePosition(id);
          return;
        }
        if (st. SnapKandidat) {
          var m = st. SnapKandidat;
          st. SnapKandidat = null;
          applySnap(id, m);
        } else {
          playAnimation(id, "window-mendarat", 240);
          savePosition(id);
        }
      }
      capturedEl. AddEventListener("pointermove", motion);
      capturedEl. AddEventListener("pointerup", release);
      capturedEl. AddEventListener("pointercancel", release);
    }
    bar. AddEventListener("pointerdown", onDragStart);
    /* Alt+drag on the window body = move (Hyprland bindm); Alt+Shift+drag = resize */
    dlg. AddEventListener("pointerdown", function (e) {
      if (! E. AltKey) return;
      if (bar. Contains(e. Target)) return;
      onDragStart(e);
    });
    bar. AddEventListener("dblclick", function (e) {
      if (e. Target. Closest("button")) return;
      toggleMax(id);
    });
  }
  function attachResize(id, handleEl) {
    var dlg = el(id), st = windowState(id);
    handleEl. AddEventListener("pointerdown", function (e) {
      if (e. PointerType === "mouse" && e. Button !== 0) return;
      e. PreventDefault();
      restoreSizeForDrag(id, e. ClientX, e. ClientY);
      var r = dlg. GetBoundingClientRect();
      var startX = e. ClientX, mulaiY = e. ClientY, mulaiW = r. Width, mulaiH = r. Height;
      try { handleEl. SetPointerCapture(e. PointerId); } catch (err) {}
      dlg. ClassList. Add("window-discret");
      function motion(ev) {
        ev. PreventDefault();
        var baseVal = dlg. GetBoundingClientRect();
        var newW = Math. Min(Math. Max(280, mulaiW + (ev. ClientX - startX)), window. InnerWidth - baseVal. Left - 8);
        var newH = Math. Min(Math. Max(180, mulaiH + (ev. ClientY - mulaiY)), window. InnerHeight - baseVal. Top - 8);
        dlg. Style. Width = Math. Round(newW) + "px";
        dlg. Style. Height = Math. Round(newH) + "px";
      }
      function release() {
        handleEl. RemoveEventListener("pointermove", motion);
        handleEl. RemoveEventListener("pointerup", release);
        handleEl. RemoveEventListener("pointercancel", release);
        dlg. ClassList. Remove("window-discret");
        playAnimation(id, "window-mendarat", 240);
        savePosition(id);
      }
      handleEl. AddEventListener("pointermove", motion);
      handleEl. AddEventListener("pointerup", release);
      handleEl. AddEventListener("pointercancel", release);
    });
  }
  function makeButton(iconEl, judul, aksi) {
    var b = document. CreateElement("button");
    b. Type = "button";
    b. ClassName = "icon-btn window-btn";
    b. Title = judul;
    b. SetAttribute("aria-label", judul);
    b. InnerHTML = '<i class="fa-solid ' + iconEl + '" aria-hidden="true"></i>';
    b. AddEventListener("click", aksi);
    return b;
  }
  function makeButtonMin(judul, aksi) {
    var b = document. CreateElement("button");
    b. Type = "button";
    b. ClassName = "icon-btn window-btn";
    b. Title = judul;
    b. SetAttribute("aria-label", judul);
    b. InnerHTML = '<span class="window-min-bar" aria-hidden="true"></span>';
    b. AddEventListener("click", aksi);
    return b;
  }
  function prepare(id) {
    var st = windowState(id);
    if (st. Siap) return;
    var dlg = el(id);
    if (! Dlg) return;
    st. Siap = true;
    try {
      var dd = parseInt(localStorage. GetItem("windowDesktop-" + id) || "0", 10);
      if (dd >= 1 && dd <= 3) st. Desktop = dd;
    } catch (e) {}
    dlg. ClassList. Add("window");
    var bar = null;
    if (id === "dlgTools") {
      bar = dlg. QuerySelector(". Tools-headrow");
      if (bar) {
        var xTools = dlg. QuerySelector("#closeToolsBtn");
        if (xTools) {
          bar. InsertBefore(makeButtonMin(text("min"), function () { minimiseWindow(id); }), xTools);
          st. PinBtn = makeButton("fa-thumbtack", text("pin"), function () { togglePin(id); });
          bar. InsertBefore(st. PinBtn, xTools);
        }
      }
    }
    if (! Bar) {
      var isi = dlg. QuerySelector(". Dialog-content");
      var h2 = isi ? Isi. QuerySelector("h2") : null;
      bar = document. CreateElement("div");
      if (isi && h2) {
        isi. InsertBefore(bar, h2);
        bar. AppendChild(h2);
      } else if (isi) {
        isi. InsertBefore(bar, isi. FirstChild);
      }
      var bMin = makeButtonMin(text("min"), function () { minimiseWindow(id); });
      st. PinBtn = makeButton("fa-thumbtack", text("pin"), function () { togglePin(id); });
      var closeBtnPart = makeButton("fa-xmark", text("closeWindow"), function () { closeWindow(id); });
      closeBtnPart. ClassList. Add("window-btn-close");
      bar. AppendChild(bMin);
      bar. AppendChild(st. PinBtn);
      bar. AppendChild(closeBtnPart);
    }
    bar. ClassList. Add("window-bar");
    st. Bar = bar;
    attachDrag(id, bar);
    var handleEl = document. CreateElement("div");
    handleEl. ClassName = "window-resize";
    handleEl. SetAttribute("aria-hidden", "true");
    dlg. AppendChild(handleEl);
    attachResize(id, handleEl);
    dlg. AddEventListener("pointerdown", function () {
      if (dlg. Open && ! St. Minimized) focusWindow(id, true);
    });
    dlg. AddEventListener("focusin", function () {
      if (dlg. Open && ! St. Minimized) focusWindow(id, false);
    });
    // chip taskbar
    var chip = document. CreateElement("div");
    chip. ClassName = "chip-window chip-hidden";
    chip. InnerHTML =
      '<button type="button" class="chip-main"><i class="fa-solid ' + KFG[id]. Ikon + '" aria-hidden="true"></i><span class="chip-label"></span><span class="chip-pin-icon"><i class="fa-solid fa-thumbtack" aria-hidden="true"></i></span><span class="chip-desktop-badge"></span><span class="chip-dot" aria-hidden="true"></span></button>' +
      '<button type="button" class="chip-x"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>';
    st. Chip = chip;
    st. ChipUtama = chip. QuerySelector(". Chip-main");
    st. ChipLabel = chip. QuerySelector(". Chip-label");
    labelChip(id);
    st. ChipUtama. AddEventListener("click", function () {
      if (! Dlg. Open) { openWindow(id); return; }
      if (st. Desktop && st. Desktop !== activeDesktop) switchDesktop(st. Desktop);
      if (st. Scratch) restoreScratch(id);
      else if (st. Minimized) restoreWindow(id);
      else if (activeId === id) minimiseWindow(id);
      else focusWindow(id, true);
    });
    var chipX = chip. QuerySelector(". Chip-x");
    chipX. Title = text("deleteChip");
    chipX. SetAttribute("aria-label", text("deleteChip"));
    chipX. AddEventListener("click", function (e) {
      e. StopPropagation();
      closeWindow(id);
    });
    if (pill) pill. AppendChild(chip);
  }
  function attachMagnify() {
    if (! Pill || reducedMotion()) return;
    var raf = null, lastX = null;
    function magnify(x) {
      var pillRect = pill. GetBoundingClientRect();
      IDS. ForEach(function (id) {
        var st = windowState(id);
        if (! St. Chip || st. Chip. ClassList. Contains("chip-hidden")) return;
        var centerPos = pillRect. Left + st. Chip. OffsetLeft + st. Chip. OffsetWidth / 2;
        var d = Math. Abs(x - centerPos);
        var f = Math. Exp(-Math. Pow(d / 72, 2));
        st. Chip. Style. Transform = "translateY(" + (-5 * f). ToFixed(1) + "px) scale(" + (1 + 0.26 * f). ToFixed(3) + ")";
      });
    }
    pill. AddEventListener("pointermove", function (e) {
      if (e. PointerType !== "mouse") return;
      lastX = e. ClientX;
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = null; if (lastX !== null) magnify(lastX); });
    });
    pill. AddEventListener("pointerleave", function () {
      lastX = null;
      IDS. ForEach(function (id) {
        var st = windowState(id);
        if (st. Chip) st. Chip. Style. Transform = "";
      });
    });
  }
  function saveDesktop(id) {
    var st = windowState(id);
    if (st. Desktop) {
      try { localStorage. SetItem("windowDesktop-" + id, String(st. Desktop)); } catch (e) {}
    }
  }
  function updateSegment() {
    segButtons. ForEach(function (b, i) {
      b. ClassList. Toggle("seg-active", i + 1 === activeDesktop);
    });
  }
  function switchDesktop(n) {
    if (n < 1 || n > 3 || n === activeDesktop) { updateSegment(); return; }
    var maju = n > activeDesktop;
    var tokenD = ++desktopToken;
    var exitFlag = [], hasEntered = [];
    IDS. ForEach(function (id) {
      var dlg = el(id), st = windowState(id);
      if (! Dlg || ! Dlg. Open) return;
      if (st. Desktop === n) hasEntered. Push(id);
      else exitFlag. Push(id);
    });
    activeDesktop = n;
    try { localStorage. SetItem("activeDesktop", String(n)); } catch (e) {}
    exitFlag. ForEach(function (id) {
      var dlg = el(id), st = windowState(id);
      dlg. Style. SetProperty("--arah", (maju ? -28 : 28) + "px");
      dlg. ClassList. Remove("window-desktop-enter");
      if (reducedMotion()) {
        dlg. ClassList. Add("window-hidden");
        st. DesktopSembunyi = true;
      } else {
        dlg. ClassList. Add("window-desktop-exit");
        setTimeout(function () {
          if (desktopToken !== tokenD) return;
          dlg. ClassList. Remove("window-desktop-exit");
          if (st. Desktop !== activeDesktop) {
            dlg. ClassList. Add("window-hidden");
            st. DesktopSembunyi = true;
          }
        }, 235);
      }
    });
    hasEntered. ForEach(function (id) {
      var dlg = el(id), st = windowState(id);
      var wasHidden = st. DesktopSembunyi;
      st. DesktopSembunyi = false;
      if (st. Minimized || st. Scratch) return;
      if (! WasSembunyi && ! Dlg. ClassList. Contains("window-hidden")) return;
      dlg. ClassList. Remove("window-hidden");
      if (reducedMotion()) return;
      dlg. Style. SetProperty("--arah2", (maju ? 28 : -28) + "px");
      dlg. ClassList. Remove("window-desktop-enter");
      void dlg. OffsetWidth;
      dlg. ClassList. Add("window-desktop-enter");
      setTimeout(function () {
        if (desktopToken === tokenD) dlg. ClassList. Remove("window-desktop-enter");
      }, 330);
    });
    if (activeId && windowState(activeId). Desktop !== n) {
      activeId = null;
      pickActiveTop();
    }
    updateSegment();
    updateTaskbar();
  }
  function updateChipTimer() {
    var nav = el("btnTimer"), tt = el("timerText"), st = windowState("dlgTimer");
    if (! Nav || ! St. Chip) return;
    var run = nav. ClassList. Contains("active");
    var kritis = nav. ClassList. Contains("critical");
    var berubah = run !== timerRunning;
    timerRunning = run;
    st. Chip. ClassList. Toggle("chip-timer-running", run);
    st. Chip. ClassList. Toggle("chip-critical", run && kritis);
    if (st. ChipLabel && tt) {
      if (run) st. ChipLabel. TextContent = tt. TextContent. Trim();
      else if (berubah) labelChip("dlgTimer");
    }
    if (berubah) updateTaskbar();
  }
  function makePill() {
    pill = document. CreateElement("div");
    pill. Id = "pillTaskbar";
    pill. ClassName = "pill-taskbar pill-hidden";
    pill. SetAttribute("aria-label", "Taskbar");
    var seg = document. CreateElement("div");
    seg. ClassName = "pill-seg";
    seg. SetAttribute("aria-label", "Virtual desktop");
    for (var i = 1; i <= 3; i++) {
      (function (n) {
        var b = document. CreateElement("button");
        b. Type = "button";
        b. ClassName = "seg-btn";
        b. TextContent = n;
        b. Title = "Desktop " + n;
        b. SetAttribute("aria-label", "Desktop " + n);
        b. AddEventListener("click", function () { switchDesktop(n); });
        seg. AppendChild(b);
        segButtons. Push(b);
      })(i);
    }
    pill. AppendChild(seg);
    document. Body. AppendChild(pill);
    updateSegment();
  }
  function init() {
    makePill();
    IDS. ForEach(prepare);
    attachMagnify();
    updateChipTimer();
    setInterval(updateChipTimer, 1000);
    updateTaskbar();
    var tb = el("languageButton");
    if (tb) tb. AddEventListener("click", function () { setTimeout(function () { IDS. ForEach(labelChip); }, 80); });
    new MutationObserver(function () {
      if (document. Body. ClassList. Contains("focus-chat")) {
        IDS. ForEach(function (id) {
          var dlg = el(id), st = windowState(id);
          if (dlg && dlg. Open && ! St. Minimized) {
            st. Token++;
            clearTimeout(st. TimerSeq); clearTimeout(st. TimerAnim);
            dlg. ClassList. Remove("window-open", "window-close", "window-minim", "window-focus-pop", "window-mendarat", "window-active");
            dlg. ClassList. Add("window-hidden");
            st. Minimized = true;
          }
        });
        activeId = null;
      }
      updateTaskbar();
    }). Observe(document. Body, { attributes: true, attributeFilter: ["class"] });
    document. AddEventListener("keydown", function (e) {
      if (e. Key !== "Escape" || document. Body. ClassList. Contains("focus-chat")) return;
      var adaModal = false;
      document. QuerySelectorAll("dialog"). ForEach(function (d) {
        try { if (d. Matches(":modal")) adaModal = true; } catch (err) {}
      });
      if (adaModal) return;
      var bestVal = null, zTertinggi = -1;
      IDS. ForEach(function (id) {
        var dlg = el(id), st = windowState(id);
        if (dlg && dlg. Open && ! St. Minimized && ! St. DesktopSembunyi && ! Dlg. ClassList. Contains("window-close")) {
          var z = parseInt(dlg. Style. ZIndex || "0", 10) || 0;
          if (z > zTertinggi) { zTertinggi = z; bestVal = id; }
        }
      });
      if (bestVal) {
        e. PreventDefault();
        e. StopPropagation();
        closeWindow(bestVal);
      }
    }, true);
    document. AddEventListener("keydown", function (e) {
      if (e. AltKey && (e. Key === "1" || e. Key === "2" || e. Key === "3")) {
        e. PreventDefault();
        switchDesktop(parseInt(e. Key, 10));
        return;
      }
      if (! E. AltKey || ! E. Key || e. Key. ToLowerCase() !== "t") return;
      var adaModal2 = false;
      document. QuerySelectorAll("dialog"). ForEach(function (d) {
        try { if (d. Matches(":modal")) adaModal2 = true; } catch (err) {}
      });
      if (adaModal2 || document. Body. ClassList. Contains("focus-chat")) return;
      e. PreventDefault();
      var stT = windowState("dlgTools"), dlgT = el("dlgTools");
      window.__windowNavTime = Date. Now();
      if (stT. Scratch) restoreScratch("dlgTools");
      else if (dlgT && dlgT. Open && ! StT. Minimized) hideScratch("dlgTools");
      else openWindow("dlgTools");
    });
    window. AddEventListener("resize", function () {
      IDS. ForEach(function (id) {
        var dlg = el(id), st = windowState(id);
        if (! Dlg || ! Dlg. Open || st. Minimized) return;
        if (st. Maks) applyGeom(dlg, geomSnap("maks"));
        else if (st. Snap) applyGeom(dlg, geomSnap(st. Snap));
        else {
          var r = rectBox(dlg);
          var j = clamp(r);
          dlg. Style. Left = j. X + "px";
          dlg. Style. Top = j. Y + "px";
        }
      });
    });
  }
  window. BukaJendela = openWindow;
  window. TutupJendela = closeWindow;
  window. MinimalkanJendela = minimiseWindow;
  window. PulihkanJendela = restoreWindow;
  window. FokuskanJendela = focusWindow;
  window. JendelaNav = windowNav;
  window. SembunyikanScratch = hideScratch;
  window. PulihkanScratch = restoreScratch;
  window. TogglePin = togglePin;
  window. PindahDesktop = switchDesktop;
  if (document. ReadyState === "loading") document. AddEventListener("DOMContentLoaded", init);
  else init();
})();
