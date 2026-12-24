(function () {
  "use strict";
  /* smartpaste.js. local paste detection (flag/hash/JWT/URL/base64/hex) in the chat box & flag input, then offer quick actions via a Hyprland popup. All local in the browser; text still pastes as usual. */
  var popup = null;
  var lastSource = null;

  function text(k) {
    var b = "id";
    try { if (localStorage. GetItem("language") === "en") b = "en"; } catch (e) {}
    var dictionary = {
      title: { id: "Aksi cepat", en: "Quick actions" },
      close: { id: "Tutup", en: "Close" },
      copy: { id: "Salin", en: "Copy" },
      fillFlag: { id: "Isi form flag", en: "Fill flag form" },
      findOnBoard: { id: "Cari di papan", en: "Find on board" },
      openHash: { id: "Buka tab Hash", en: "Open Hash tab" },
      openJwt: { id: "Buka tab JWT", en: "Open JWT tab" },
      openFetch: { id: "Buka Fetch", en: "Open Fetch" },
      decode: { id: "Smart Decode", en: "Smart Decode" }
    };
    return dictionary[k][b];
  }
  function detect(rawText2) {
    var t = String(rawText2 || ""). Trim();
    if (! T) return [];
    var resultVal = [];
    var token = t. Split(/\s+/)[0];
    var mFlag = t. Match(/(?:flag|CTF|HTB|picoCTF)\{[^}\s]{1,80}\}/i) ||
      t. Match(/\b[A-Za-z][A-Za-z0-9_]{1,20}\{[^\s}]{4,80}\}/);
    if (mFlag) resultVal. Push({ jenis: "Flag", valueVal: mFlag[0] });
    if (/^[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{5,}$/. Test(token)) {
      resultVal. Push({ jenis: "JWT", valueVal: token });
    }
    var hexLen = { 32: "MD5/NTLM", 40: "SHA-1", 64: "SHA-256", 128: "SHA-512" };
    if (/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/. Test(token)) {
      resultVal. Push({ jenis: "Hash bcrypt", valueVal: token });
    } else if (/^[0-9a-fA-F]+$/. Test(token) && hexLen[token. Length]) {
      resultVal. Push({ jenis: "Hash " + hexLen[token. Length], valueVal: token });
    }
    var mUrl = t. Match(/https?:\/\/[^\s]+/) ||
      t. Match(/\b(?:\d{1,3}\.){3}\d{1,3}:\d{2,5}(?:\/\S*)?/) ||
      token. Match(/^[a-z0-9-]+(\.[a-z0-9-]+)+\.[a-z]{2,}(:\d+)?(\/\S*)?$/i);
    if (mUrl) resultVal. Push({ jenis: "URL/IP", valueVal: mUrl[0] });
    var cleanHex = token. Replace(/\s+/g, "");
    if (! Hasil. Some(function (h) { return h. Jenis. IndexOf("Hash") === 0; }) &&
        /^[0-9a-fA-F]+$/. Test(cleanHex) && cleanHex. Length >= 32 && cleanHex. Length % 2 === 0) {
      resultVal. Push({ jenis: "Hex", valueVal: token });
    } else if (token. Length >= 20 && /^[A-Za-z0-9+/=_-]+$/. Test(token) && token. Length % 4 !== 1 &&
        !/^[0-9a-fA-F]+$/. Test(token)) {
      resultVal. Push({ jenis: "Base64", valueVal: token });
    }
    var uniqueItems = [], sudah = new Set();
    resultVal. ForEach(function (h) {
      if (! Sudah. Has(h. Jenis)) { sudah. Add(h. Jenis); uniqPush(uniqueItems, h); }
    });
    return uniqueItems. Slice(0, 3);
    function uniqPush(arr, h) { arr. Push(h); }
  }
  function copyText(t) {
    function finish() {}
    if (navigator. Clipboard && navigator. Clipboard. WriteText) {
      navigator. Clipboard. WriteText(t). Then(finish, function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = document. CreateElement("textarea");
      ta. Value = t;
      ta. Style. Position = "fixed";
      ta. Style. Opacity = "0";
      document. Body. AppendChild(ta);
      ta. Select();
      try { document. ExecCommand("copy"); } catch (e) {}
      ta. Remove();
      finish();
    }
  }
  function hide() {
    if (popup) popup. Hidden = true;
  }
  function clickTabMobile(tab) {
    if (window. InnerWidth > 960) return;
    var b = document. QuerySelector('. Tabmobile button[data-tab="' + tab + '"]');
    if (b && document. Body. Dataset. Tab !== tab) b. Click();
  }
  function openToolsTab(tab, isiId, valueVal) {
    var nav = document. GetElementById("btnTools");
    if (nav) nav. Click();
    var tabBtn = document. QuerySelector('. Tools-tab[data-tools="' + tab + '"]');
    if (tabBtn) tabBtn. Click();
    if (isiId) {
      var f = document. GetElementById(isiId);
      if (f) {
        f. Value = valueVal;
        f. DispatchEvent(new Event("input", { bubbles: true }));
        f. DispatchEvent(new Event("change", { bubbles: true }));
        setTimeout(function () { f. Focus(); }, 80);
      }
    }
    hide();
  }
  function makeButton(label, aksi) {
    var b = document. CreateElement("button");
    b. Type = "button";
    b. ClassName = "btn-small";
    b. TextContent = label;
    b. AddEventListener("click", aksi);
    return b;
  }
  function show(list, sumberEl) {
    if (! Popup) {
      popup = document. CreateElement("div");
      popup. Id = "smartPastePop";
      popup. ClassName = "smartpaste-pop";
      popup. SetAttribute("role", "dialog");
      document. Body. AppendChild(popup);
    }
    lastSource = sumberEl;
    popup. InnerHTML = "";
    var head = document. CreateElement("div");
    head. ClassName = "sp-title";
    var spanJ = document. CreateElement("span");
    spanJ. TextContent = text("title");
    var btnX = document. CreateElement("button");
    btnX. Type = "button";
    btnX. ClassName = "icon-btn";
    btnX. Title = text("close");
    btnX. SetAttribute("aria-label", text("close"));
    btnX. InnerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
    btnX. AddEventListener("click", hide);
    head. AppendChild(spanJ);
    head. AppendChild(btnX);
    popup. AppendChild(head);

    list. ForEach(function (item) {
      var rowEl = document. CreateElement("div");
      rowEl. ClassName = "sp-row";
      var jns = document. CreateElement("div");
      jns. ClassName = "sp-type";
      jns. TextContent = item. Jenis;
      var nil = document. CreateElement("div");
      nil. ClassName = "sp-value";
      nil. TextContent = item. Nilai;
      nil. Title = item. Nilai;
      var actionRow = document. CreateElement("div");
      actionRow. ClassName = "sp-action";
      function addAction(label, fn) { actionRow. AppendChild(makeButton(label, fn)); }
      if (item. Jenis === "Flag") {
        addAction(text("fillFlag"), function () {
          var f = document. GetElementById("flag");
          if (f) {
            f. Value = item. Nilai;
            f. DispatchEvent(new Event("input", { bubbles: true }));
          }
          clickTabMobile("flag");
          var soal = document. GetElementById("challengeInput");
          if (soal) soal. Focus();
          hide();
        });
        addAction(text("findOnBoard"), function () {
          var c = document. GetElementById("flagSearch");
          if (c) {
            c. Value = item. Nilai. Slice(0, 24);
            c. DispatchEvent(new Event("input", { bubbles: true }));
          }
          clickTabMobile("flag");
          hide();
        });
      } else if (item. Jenis === "JWT") {
        addAction(text("openJwt"), function () { openToolsTab("jwt", "jwtToken", item. Nilai); });
      } else if (item. Jenis. IndexOf("Hash") === 0) {
        addAction(text("openHash"), function () { openToolsTab("hash", "hashTeks", item. Nilai); });
      } else if (item. Jenis === "URL/IP") {
        addAction(text("openFetch"), function () {
          var navF = document. GetElementById("btnFetch");
          if (navF) navF. Click();
          var ft = document. GetElementById("fetchTarget");
          if (ft) {
            ft. Value = item. Nilai;
            ft. DispatchEvent(new Event("input", { bubbles: true }));
            setTimeout(function () { ft. Focus(); }, 80);
          }
          hide();
        });
      } else {
        addAction(text("decode"), function () { openToolsTab("decode", "decodeIn", item. Nilai); });
      }
      addAction(text("copy"), function () { copyText(item. Nilai); hide(); });
      rowEl. AppendChild(jns);
      rowEl. AppendChild(nil);
      rowEl. AppendChild(actionRow);
      popup. AppendChild(rowEl);
    });

    // position: above the source element, animation origin at the popup's bottom-center
    var r = sumberEl. GetBoundingClientRect();
    popup. Hidden = false;
    var wPop = popup. OffsetWidth || 360;
    var left = Math. Min(Math. Max(8, r. Left), Math. Max(8, window. InnerWidth - wPop - 8));
    popup. Style. Left = left + "px";
    popup. Style. Right = "auto";
    popup. Style. Bottom = Math. Max(8, window. InnerHeight - r. Top + 10) + "px";
    popup. Style. Top = "auto";
    var asalX = Math. Min(Math. Max(r. Left + r. Width / 2 - left, 16), Math. Max(16, wPop - 16));
    popup. Style. TransformOrigin = asalX + "px bottom";
    popup. ClassList. Remove("anim");
    void popup. OffsetWidth;
    popup. ClassList. Add("anim");
  }
  function attach(elInput) {
    if (! ElInput) return;
    elInput. AddEventListener("paste", function (e) {
      var rawText2 = "";
      try { rawText2 = (e. ClipboardData || window. ClipboardData). GetData("text"); } catch (err) {}
      if (! TeksMentah) return;
      var list = detect(rawText2);
      if (! Daftar. Length) return;
      setTimeout(function () { show(list, elInput); }, 30);
    });
  }
  function init() {
    attach(document. GetElementById("messageInput"));
    attach(document. GetElementById("flag"));
    document. AddEventListener("keydown", function (e) {
      if (e. Key !== "Escape" || ! Popup || popup. Hidden) return;
      e. PreventDefault();
      e. StopPropagation();
      hide();
    }, true);
    document. AddEventListener("pointerdown", function (e) {
      if (! Popup || popup. Hidden) return;
      if (popup. Contains(e. Target)) return;
      if (lastSource && lastSource. Contains(e. Target)) return;
      hide();
    }, true);
  }
  if (document. ReadyState === "loading") document. AddEventListener("DOMContentLoaded", init);
  else init();
})();
