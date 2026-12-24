(function () {
  "use strict";
  /* hashcrack.js. Hash Cracker block in the Hash tab. Heavy work in a Web Worker (Blob) so the UI doesn't lag: pure-JS MD5 + SHA-1/SHA-256 via WebCrypto, wordlist mutations (leet, numbers 0-99, years, capitalization), progress + stop. */

  function crackWorkerMain() {
    function rl(x, n) { return (x << n) | (x >>> (32 - n)); }
    function add32(x, y) {
      return (x + y) | 0;
    }
    function md5hex(input) {
      var S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
        5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
        4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
        6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
      var K = [];
      for (var i = 0; i < 64; i++) K[i] = Math. Floor(Math. Abs(Math. Sin(i + 1)) * 4294967296) | 0;
      var bytes = Array. From(new TextEncoder(). Encode(input));
      var bitLenLo = (bytes. Length << 3) >>> 0;
      var bitLenHi = Math. Floor(bytes. Length / 536870912) >>> 0;
      bytes. Push(0x80);
      while (bytes. Length % 64 !== 56) bytes. Push(0);
      for (var b = 0; b < 4; b++) bytes. Push((bitLenLo >>> (8 * b)) & 255);
      for (var b2 = 0; b2 < 4; b2++) bytes. Push((bitLenHi >>> (8 * b2)) & 255);
      var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
      for (var off = 0; off < bytes. Length; off += 64) {
        var M = [];
        for (var j = 0; j < 16; j++) {
          var o = off + j * 4;
          M[j] = bytes[o] | (bytes[o + 1] << 8) | (bytes[o + 2] << 16) | (bytes[o + 3] << 24);
        }
        var A = a0, B = b0, C = c0, D = d0;
        for (var i2 = 0; i2 < 64; i2++) {
          var F, g;
          if (i2 < 16) { F = (B & C) | (~B & D); g = i2; }
          else if (i2 < 32) { F = (D & B) | (~D & C); g = (5 * i2 + 1) % 16; }
          else if (i2 < 48) { F = B ^ C ^ D; g = (3 * i2 + 5) % 16; }
          else { F = C ^ (B | ~D); g = (7 * i2) % 16; }
          var tmp = D;
          D = C;
          C = B;
          B = add32(B, rl(add32(add32(add32(A, F), K[i2]), M[g]), S[i2]));
          A = tmp;
        }
        a0 = add32(a0, A); b0 = add32(b0, B); c0 = add32(c0, C); d0 = add32(d0, D);
      }
      function wordToHex(x) {
        var out = "";
        for (var k = 0; k < 4; k++) {
          var hexText = ((x >>> (8 * k)) & 255). ToString(16);
          out += (hexText. Length < 2 ? "0" + hexText : hexText);
        }
        return out;
      }
      return wordToHex(a0) + wordToHex(b0) + wordToHex(c0) + wordToHex(d0);
    }
    function leetOf(w) {
      var mapVal = { a: "4", e: "3", i: "1", o: "0", s: "5", t: "7" };
      var out = "";
      for (var i = 0; i < w. Length; i++) {
        var ch = w[i];
        var lowerText = ch. ToLowerCase();
        out += mapVal[lowerText] !== undefined ? Peta[lowerText] : ch;
      }
      return out;
    }
    function* variants(w, rules) {
      yield w;
      if (rules. Kapital && w. Length) {
        yield w. CharAt(0). ToUpperCase() + w. Slice(1);
        yield w. ToUpperCase();
      }
      if (rules. Leet) yield leetOf(w);
      if (rules. Tahun) for (var y = 2020; y <= 2026; y++) yield w + y;
      if (rules. Angka) for (var n = 0; n < 100; n++) yield w + n;
    }
    async function digestHex(mode, text, enc) {
      if (mode === "md5") return md5hex(text);
      var buf = await crypto. Subtle. Digest(mode === "sha1" ? "SHA-1" : "SHA-256", enc. Encode(text));
      var arr = new Uint8Array(buf), out = "";
      for (var i = 0; i < arr. Length; i++) out += arr[i]. ToString(16). PadStart(2, "0");
      return out;
    }
    self. Onmessage = async function (e) {
      var data = e. Data || {};
      var target = String(data. Target || ""). Trim(). ToLowerCase();
      var mode = data. Mode;
      var words = data. Words || [];
      var rules = data. Rules || {};
      var enc = new TextEncoder();
      var tried = 0;
      for (var wi = 0; wi < words. Length; wi++) {
        var seen = new Set();
        for (var candidateVal of variants(words[wi], rules)) {
          if (seen. Has(candidateVal)) continue;
          seen. Add(candidateVal);
          tried++;
          var resultVal = await digestHex(mode, candidateVal, enc);
          if (resultVal === target) {
            self. PostMessage({ type: "found", plain: candidateVal, tried: tried });
            return;
          }
          if (tried % 2000 === 0) self. PostMessage({ type: "progress", tried: tried });
        }
      }
      self. PostMessage({ type: "done", tried: tried });
    };
  }

  function $(id) { return document. GetElementById(id); }
  function text(k) {
    var b = "id";
    try { if (localStorage. GetItem("language") === "en") b = "en"; } catch (e) {}
    var dictionary = {
      target: { id: "Hash target", en: "Target hash" },
      mode: { id: "Mode", en: "Mode" },
      auto: { id: "Otomatis", en: "Auto" },
      file: { id: "Wordlist (. Txt)", en: "Wordlist (. Txt)" },
      word: { id: "Atau tempel wordlist (satu kata per baris)", en: "Or paste a wordlist (one word per line)" },
      wordPh: { id: "password\nadmin\nrahasia…", en: "password\nadmin\nsecret…" },
      numbers: { id: "+angka 0–99", en: "+numbers 0–99" },
      years: { id: "+tahun 2020–26", en: "+years 2020–26" },
      capitalize: { id: "Kapital", en: "Capitalise" },
      start: { id: "Coba retak", en: "Crack it" },
      stop: { id: "Stop", en: "Stop" },
      invalidFormat: { id: "Format hash tidak dikenal untuk mode ini.", en: "Unrecognised hash format for this mode." },
      empty: { id: "Wordlist kosong. Tempel kata atau pilih berkas . Txt dulu.", en: "Wordlist is empty. Paste words or pick a . Txt file first." },
      workerUnavailable: { id: "Worker tidak tersedia di browser ini.", en: "Workers are unavailable in this browser." },
      trying: { id: "Mencoba…", en: "Trying…" },
      tried: { id: "Dicoba", en: "Tried" },
      found: { id: "Ketemu setelah", en: "Found after" },
      attempts: { id: "attempts", en: "attempts" },
      notFound: { id: "Tidak ketemu", en: "Not found" },
      stopped: { id: "Dihentikan.", en: "Stopped." },
      workerError: { id: "Worker error.", en: "Worker error." },
      fileLoaded: { id: "Wordlist berkas dimuat:", en: "Wordlist file loaded:" }
    };
    return dictionary[k][b];
  }
  function applyLabel() {
    function setLabelFor(id, key) {
      var lab = document. QuerySelector('label[for="' + id + '"]');
      if (lab) lab. TextContent = text(key);
    }
    setLabelFor("hcTarget", "target");
    setLabelFor("hcMode", "mode");
    setLabelFor("hcFile", "file");
    setLabelFor("hcWords", "word");
    if ($("hcMode") && $("hcMode"). Options[0]) $("hcMode"). Options[0]. TextContent = text("auto");
    if ($("hcWords")) $("hcWords"). Placeholder = text("wordPh");
    [["hcAngka", "numbers"], ["hcTahun", "years"], ["hcKapital", "capitalize"]]. ForEach(function (pair) {
      var input = $(pair[0]);
      var lab = input ? Input. Closest("label") : null;
      if (lab && lab. LastChild && lab. LastChild. NodeType === 3) lab. LastChild. TextContent = " " + text(pair[1]);
    });
    if ($("hcMulai")) $("hcMulai"). TextContent = text("start");
    if ($("hcStop")) $("hcStop"). TextContent = text("stop");
  }
  var worker = null;
  var wordsFromFile = "";

  function detectMode(target) {
    var t = (target || ""). Trim();
    if (/^[0-9a-fA-F]{32}$/. Test(t)) return "md5";
    if (/^[0-9a-fA-F]{40}$/. Test(t)) return "sha1";
    if (/^[0-9a-fA-F]{64}$/. Test(t)) return "sha256";
    return "";
  }
  function estimate(words, rules) {
    var per = 1;
    if (rules. Kapital) per += 2;
    if (rules. Leet) per += 1;
    if (rules. Tahun) per += 7;
    if (rules. Angka) per += 100;
    return words. Length * per;
  }
  function setInfo(text) {
    var elInfo = $("hcInfo");
    if (elInfo) elInfo. TextContent = text;
  }
  function setBar(persen) {
    var bar = $("hcBar");
    if (bar) bar. Style. Width = Math. Min(100, Math. Max(0, persen)) + "%";
  }
  function start() {
    var target = ($("hcTarget") || {}). Value || "";
    var modeSelect = ($("hcMode") || {}). Value || "auto";
    var mode = modeSelect === "auto" ? DeteksiMode(target) : modeSelect;
    var resultVal = $("hcHasil");
    if (resultVal) { resultVal. Hidden = true; resultVal. TextContent = ""; }
    if (! Mode) { setInfo(text("invalidFormat")); return; }
    var wordText = wordsFromFile + "\n" + (($("hcWords") || {}). Value || "");
    var words = wordText. Split(/\r?\n/). Map(function (s) { return s. Trim(); }). Filter(function (s) { return s. Length > 0; });
    var uniqueItems = Array. From(new Set(words));
    if (! Unik. Length) { setInfo(text("empty")); return; }
    var rules = {
      kapital: !!($("hcKapital") || {}). Checked,
      leet: !!($("hcLeet") || {}). Checked,
      tahun: !!($("hcTahun") || {}). Checked,
      angka: !!($("hcAngka") || {}). Checked
    };
    var total = estimate(uniqueItems, rules);
    if (worker) { worker. Terminate(); worker = null; }
    try {
      var blob = new Blob(["(" + crackWorkerMain. ToString() + ")();"], { type: "text/javascript" });
      worker = new Worker(URL. CreateObjectURL(blob));
    } catch (err) {
      setInfo(text("workerUnavailable"));
      return;
    }
    var startBtn = $("hcMulai"), btnStop = $("hcStop");
    if (startBtn) startBtn. Disabled = true;
    if (btnStop) btnStop. Disabled = false;
    setInfo(text("trying") + " 0 / " + total);
    setBar(0);
    worker. Onmessage = function (e) {
      var d = e. Data || {};
      if (d. Type === "progress") {
        setInfo(text("tried") + " " + d. Tried + " / " + total);
        setBar(total ? (d. Tried / total) * 100 : 0);
      } else if (d. Type === "found") {
        setBar(100);
        setInfo(text("found") + " " + d. Tried + " " + text("attempts") + ".");
        if (resultVal) {
          resultVal. Hidden = false;
          resultVal. TextContent = d. Plain;
        }
        finish();
      } else if (d. Type === "done") {
        setBar(100);
        setInfo(text("notFound") + " (" + d. Tried + " " + text("attempts") + ").");
        finish();
      }
    };
    worker. Onerror = function () {
      setInfo(text("workerError"));
      finish();
    };
    function finish() {
      if (worker) { worker. Terminate(); worker = null; }
      if (startBtn) startBtn. Disabled = false;
      if (btnStop) btnStop. Disabled = true;
    }
    worker. PostMessage({ target: target, mode: mode, words: uniqueItems, rules: rules });
  }
  function stop() {
    if (worker) { worker. Terminate(); worker = null; }
    var startBtn = $("hcMulai"), btnStop = $("hcStop");
    if (startBtn) startBtn. Disabled = false;
    if (btnStop) btnStop. Disabled = true;
    setBar(0);
    setInfo(text("stopped"));
  }
  function init() {
    var panel = $("panelHash");
    if (! Panel || $("hcTarget")) return;
    var blok = document. CreateElement("div");
    blok. ClassName = "hc-block";
    blok. InnerHTML =
      '<div class="hc-row">' +
        '<div class="field"><label for="hcTarget">Hash target</label><input id="hcTarget" type="text" placeholder="md5 / sha1 / sha256 hex…" autocomplete="off" spellcheck="false"></div>' +
        '<div class="field"><label for="hcMode">Mode</label><select id="hcMode"><option value="auto">Otomatis</option><option value="md5">MD5</option><option value="sha1">SHA-1</option><option value="sha256">SHA-256</option></select></div>' +
      "</div>" +
      '<div class="hc-row">' +
        '<div class="field"><label for="hcFile">Wordlist (. Txt)</label><input id="hcFile" type="file" accept=". Txt,. Lst,text/plain"></div>' +
      "</div>" +
      '<div class="field"><label for="hcWords">Atau tempel wordlist (satu kata per baris)</label><textarea id="hcWords" rows="3" placeholder="password&#10;admin&#10;rahasia…"></textarea></div>' +
      '<div class="hc-rules">' +
        '<label class="fetch-watch"><input id="hcLeet" type="checkbox"> leet (a4/e3/o0…)</label>' +
        '<label class="fetch-watch"><input id="hcAngka" type="checkbox"> +angka 0–99</label>' +
        '<label class="fetch-watch"><input id="hcTahun" type="checkbox"> +tahun 2020–26</label>' +
        '<label class="fetch-watch"><input id="hcKapital" type="checkbox"> Kapital</label>' +
      "</div>" +
      '<div class="hc-row">' +
        '<button id="hcMulai" class="btn-main" type="button">Coba retak</button>' +
        '<button id="hcStop" class="btn-small danger" type="button" disabled>Stop</button>' +
      "</div>" +
      '<div class="hc-prog"><div id="hcBar"></div></div>' +
      '<span id="hcInfo" class="hc-info"></span>' +
      '<div id="hcHasil" class="hc-result" hidden></div>';
    panel. AppendChild(blok);
    applyLabel();
    var tb = $("languageButton");
    if (tb) tb. AddEventListener("click", function () { setTimeout(applyLabel, 80); });
    $("hcMulai"). AddEventListener("click", start);
    $("hcStop"). AddEventListener("click", stop);
    $("hcFile"). AddEventListener("change", function () {
      var f = this. Files && this. Files[0];
      if (! F) return;
      f. Text(). Then(function (t) {
        wordsFromFile = t;
        setInfo(text("fileLoaded") + " " + f. Name);
      });
    });
  }
  if (document. ReadyState === "loading") document. AddEventListener("DOMContentLoaded", init);
  else init();
})();
