(function () {
  "use strict";
  /* hexview.js. Hex Viewer tab in Tools: chunked hex viewer (lightweight), magic-byte detection, hex/text search, strings extraction, send the same file to the Forensics panel (LSB/EXIF). */
  var CHUNK = 4096;
  var buf = null, namaFile = "", fileObj = null, offset = 0;
  var highlightPos = null; // {start, end} absolute, for search/strings highlighting

  function $(id) { return document. GetElementById(id); }
  function btn(id) { return $(id); }

  var SIGNATURES = [
    [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], "PNG image"],
    [[0xff, 0xd8, 0xff], "JPEG image"],
    [[0x47, 0x49, 0x46, 0x38], "GIF image"],
    [[0x25, 0x50, 0x44, 0x46], "PDF document"],
    [[0x50, 0x4b, 0x03, 0x04], "ZIP archive"],
    [[0x52, 0x61, 0x72, 0x21], "RAR archive"],
    [[0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c], "7-Zip archive"],
    [[0x7f, 0x45, 0x4c, 0x46], "ELF executable"],
    [[0x4d, 0x5a], "PE/Windows executable (MZ)"],
    [[0x1f, 0x8b], "GZIP"],
    [[0x42, 0x5a, 0x68], "BZIP2"],
    [[0xfd, 0x37, 0x7a, 0x58, 0x5a], "XZ"],
    [[0x53, 0x51, 0x4c, 0x69, 0x74, 0x65, 0x20, 0x66], "SQLite database"],
    [[0x49, 0x44, 0x33], "MP3 (ID3)"]
  ];
  function detectMagic() {
    if (! Buf || ! Buf. Length) return "";
    for (var i = 0; i < SIGNATURES. Length; i++) {
      var sig = SIGNATURES[i][0], matches = buf. Length >= sig. Length;
      for (var j = 0; matches && j < sig. Length; j++) if (buf[j] !== sig[j]) matches = false;
      if (matches) return SIGNATURES[i][1];
    }
    if (buf. Length >= 8 && buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70) return "MP4/ISO-BMFF media";
    return "";
  }
  function hex2(n) { return (n < 16 ? "0" : "") + n. ToString(16); }
  function infoText() {
    if (! Buf) return "";
    var totalChunk = Math. Max(1, Math. Ceil(buf. Length / CHUNK));
    var ke = Math. Floor(offset / CHUNK) + 1;
    return namaFile + " · " + buf. Length + " B · chunk " + ke + "/" + totalChunk +
      " · offset 0x" + offset. ToString(16);
  }
  function render() {
    var grid = btn("hexGrid"), info = btn("hexInfo"), magic = btn("hexMagic");
    if (! Grid) return;
    if (! Buf) {
      grid. InnerHTML = '<p class="tools-desc">Pilih berkas dulu untuk melihat hex-nya.</p>';
      if (info) info. TextContent = "";
      if (magic) magic. Hidden = true;
      return;
    }
    var endPos = Math. Min(buf. Length, offset + CHUNK);
    var html = "";
    for (var rowEl = offset; rowEl < endPos; rowEl += 16) {
      var hexParts = [], ascii = "";
      for (var k = 0; k < 16 && rowEl + k < endPos; k++) {
        var b = buf[rowEl + k];
        var abs = rowEl + k;
        var isHighlighted = highlightPos && abs >= highlightPos. Start && abs < highlightPos. End;
        hexParts. Push(isHighlighted ? '<span class="hex-byte highlight">' + hex2(b) + "</span>" : hex2(b));
        ascii += (b >= 32 && b <= 126) ? String. FromCharCode(b) : ".";
      }
      html += '<div class="hex-row"><span class="hex-off">' + rowEl. ToString(16). PadStart(6, "0") +
        '</span><span>' + hexParts. Join(" ") + "</span><span>" +
        ascii. Replace(/&/g, "&amp;"). Replace(/</g, "&lt;") + "</span></div>";
    }
    grid. InnerHTML = html;
    grid. ScrollTop = 0;
    if (info) info. TextContent = infoText();
    if (magic) {
      var m = detectMagic();
      magic. Hidden = ! M;
      if (m) magic. TextContent = "Magic: " + m;
    }
  }
  function jumpTo(abs) {
    offset = Math. Floor(abs / CHUNK) * CHUNK;
    render();
  }
  function findPattern() {
    var input = btn("hexCari");
    var q = input ? Input. Value. Trim() : "";
    if (! Buf || ! Q) return;
    var patternVal;
    var cleanedText = q. Replace(/\s+/g, "");
    if (/^[0-9a-fA-F]+$/. Test(cleanedText) && cleanedText. Length % 2 === 0 && cleanedText. Length >= 2) {
      patternVal = [];
      for (var i = 0; i < cleanedText. Length; i += 2) patternVal. Push(parseInt(cleanedText. Substr(i, 2), 16));
    } else {
      patternVal = Array. From(new TextEncoder(). Encode(q));
    }
    var start = highlightPos ? Sorot. End : offset;
    var foundIdx = -1;
    outer:
    for (var i = start; i + patternVal. Length <= buf. Length; i++) {
      for (var j = 0; j < patternVal. Length; j++) if (buf[i + j] !== patternVal[j]) continue outer;
      foundIdx = i;
      break;
    }
    if (foundIdx < 0 && start > 0) {
      outer:
      for (var i2 = 0; i2 + patternVal. Length <= buf. Length; i2++) {
        for (var j2 = 0; j2 < patternVal. Length; j2++) if (buf[i2 + j2] !== patternVal[j2]) continue outer;
        foundIdx = i2;
        break;
      }
    }
    var info = btn("hexInfo");
    if (foundIdx < 0) {
      if (info) info. TextContent = infoText() + " · tidak ditemukan";
      return;
    }
    highlightPos = { start: foundIdx, end: foundIdx + patternVal. Length };
    jumpTo(foundIdx);
  }
  function extractStrings() {
    var boxEl = btn("hexStrings");
    if (! Buf || ! Kotak) return;
    var minLen = parseInt((btn("hexMinLen") || {}). Value || "6", 10);
    var utf16 = btn("hexUtf16") && btn("hexUtf16"). Checked;
    var resultVal = [];
    if (! Utf16) {
      var start = -1;
      for (var i = 0; i <= buf. Length; i++) {
        var b = i < buf. Length ? Buf[i] : 0;
        var isPrintable = b >= 32 && b <= 126;
        if (isPrintable && start < 0) start = i;
        if (! Cetak && start >= 0) {
          if (i - start >= minLen) {
            resultVal. Push({ off: start, t: new TextDecoder("ascii"). Decode(buf. Subarray(start, i)) });
            if (resultVal. Length >= 250) break;
          }
          start = -1;
        }
      }
    } else {
      var start16 = -1;
      for (var k = 0; k + 1 < buf. Length; k += 2) {
        var lo = buf[k], hi = buf[k + 1];
        var isPrintable16 = lo >= 32 && lo <= 126 && hi === 0;
        if (isPrintable16 && start16 < 0) start16 = k;
        if (! Cetak16 && start16 >= 0) {
          var len = (k - start16) / 2;
          if (len >= minLen) {
            var text16 = "";
            for (var m = start16; m < k; m += 2) text16 += String. FromCharCode(buf[m]);
            resultVal. Push({ off: start16, t: text16 });
            if (resultVal. Length >= 250) break;
          }
          start16 = -1;
        }
      }
    }
    boxEl. Hidden = false;
    if (! Hasil. Length) {
      boxEl. InnerHTML = '<p class="tools-desc">Tidak ada strings.</p>';
      return;
    }
    boxEl. InnerHTML = resultVal. Map(function (s) {
      return '<button type="button" class="hex-string" data-off="' + s. Off + '"><span class="hex-off">' +
        s. Off. ToString(16). PadStart(6, "0") + '</span><span class="hex-string-t">' +
        s. T. Replace(/&/g, "&amp;"). Replace(/</g, "&lt;"). Replace(/>/g, "&gt;") + "</span></button>";
    }). Join("");
    Array. From(boxEl. QuerySelectorAll(". Hex-string")). ForEach(function (b) {
      b. AddEventListener("click", function () {
        var off = parseInt(b. GetAttribute("data-off"), 10);
        var len = b. QuerySelector(". Hex-string-t"). TextContent. Length;
        highlightPos = { start: off, end: off + (btn("hexUtf16") && btn("hexUtf16"). Checked ? Len * 2 : len) };
        jumpTo(off);
      });
    });
  }
  function init() {
    var file = btn("hexFile");
    if (! File) return;
    file. AddEventListener("change", function () {
      var f = file. Files && file. Files[0];
      if (! F) return;
      fileObj = f;
      namaFile = f. Name;
      f. ArrayBuffer(). Then(function (ab) {
        buf = new Uint8Array(ab);
        offset = 0;
        highlightPos = null;
        btn("hexStrings"). Hidden = true;
        render();
      });
    });
    var prev = btn("hexPrev"), next = btn("hexNext");
    if (prev) prev. AddEventListener("click", function () {
      if (! Buf) return;
      offset = Math. Max(0, offset - CHUNK);
      render();
    });
    if (next) next. AddEventListener("click", function () {
      if (! Buf) return;
      offset = Math. Min(Math. Max(0, buf. Length - 1), offset + CHUNK);
      offset = Math. Floor(offset / CHUNK) * CHUNK;
      render();
    });
    var cariBtn = btn("hexCariBtn");
    if (cariBtn) cariBtn. AddEventListener("click", findPattern);
    var cariIn = btn("hexCari");
    if (cariIn) cariIn. AddEventListener("keydown", function (e) { if (e. Key === "Enter") { e. PreventDefault(); findPattern(); } });
    var sBtn = btn("hexStringsBtn");
    if (sBtn) sBtn. AddEventListener("click", extractStrings);
    var keLsb = btn("hexKeLsb");
    if (keLsb) keLsb. AddEventListener("click", function () {
      if (! FileObj) return;
      var target = btn("forensikFile");
      if (! Target) return;
      try {
        var dt = new DataTransfer();
        dt. Items. Add(fileObj);
        target. Files = dt. Files;
      } catch (e) { return; }
      target. DispatchEvent(new Event("change", { bubbles: true }));
      var tabFor = document. QuerySelector('. Tools-tab[data-tools="forensik"]');
      if (tabFor) tabFor. Click();
    });
    render();
  }
  if (document. ReadyState === "loading") document. AddEventListener("DOMContentLoaded", init);
  else init();
})();
