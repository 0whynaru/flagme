(function () {
  "use strict";
  /* lanmap.js. LAN Map window: team-presence visualization from the server state payload (presence: name/ip/last-seen/device). Purely from existing poll data. No network scanning. Nodes are reconciled per name so periodic updates don't replay animations already shown. */
  var timer = null;
  var nodeMap = {};
  var lineMap = {};

  function el(id) { return document.getElementById(id); }
  function text(k) {
    var b = "id";
    try { if (localStorage.getItem("language") === "en") b = "en"; } catch (e) {}
    var dictionary = {
      title: { id: "Peta LAN", en: "LAN Map" },
      desc: { id: "Perangkat yang sedang terhubung ke server tim (dari koneksi aktif, bukan hasil pemindaian).", en: "Devices currently connected to the team server (from active connections, not a scan)." },
      host: { id: "HOST", en: "HOST" },
      empty: { id: "Belum ada perangkat terdeteksi.", en: "No devices detected yet." }
    };
    return dictionary[k][b];
  }
  function makeDialog() {
    if (el("dlgLanMap")) return;
    var dlg = document.createElement("dialog");
    dlg.id = "dlgLanMap";
    var isi = document.createElement("div");
    isi.className = "dialog-content";
    var h2 = document.createElement("h2");
    h2.textContent = text("title");
    var p = document.createElement("p");
    p.className = "tools-desc";
    p.textContent = text("desc");
    var placeLabel = document.createElement("div");
    placeLabel.id = "lanmapTempat";
    placeLabel.className = "lanmap-place";
    isi.appendChild(h2);
    isi.appendChild(p);
    isi.appendChild(placeLabel);
    dlg.appendChild(isi);
    document.body.appendChild(dlg);
  }
  function colorFromName(nama) {
    var h = 0;
    for (var i = 0; i < nama.length; i++) h = (h * 31 + nama.charCodeAt(i)) >>> 0;
    var palet = ["var(--btn)", "var(--st-baru)", "var(--st-disubmit)", "var(--st-benar)", "var(--st-salah)"];
    return palet[h % palet.length];
  }
  function renderPresence(list) {
    var placeLabel = el("lanmapTempat");
    if (!placeLabel) return;
    if (!placeLabel.querySelector(".lanmap-host")) {
      var host = document.createElement("div");
      host.className = "lanmap-host";
      host.textContent = text("host");
      placeLabel.appendChild(host);
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "lanmap-line");
      svg.setAttribute("viewBox", "0 0 100 100");
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");
      placeLabel.insertBefore(svg, placeLabel.firstChild);
    }
    var svg = placeLabel.querySelector(".lanmap-line");
    var nowTs = Date.now() / 1000;
    var seenGroups = {};
    var groupOrder = [];
    (list || []).forEach(function (p) {
      var subnet = (p.ip || "").split(".").slice(0, 3).join(".") || "?";
      if (!seenGroups[subnet]) { seenGroups[subnet] = groupOrder.length; groupOrder.push(subnet); }
    });
    var hasName = new Set();
    (list || []).forEach(function (p, idx) {
      var nama = p.nama || "?";
      hasName.add(nama);
      var subnet = (p.ip || "").split(".").slice(0, 3).join(".") || "?";
      var groupVal = seenGroups[subnet];
      var sudut = (idx / Math.max(1, list.length)) * Math.PI * 2 - Math.PI / 2 + groupVal * 0.35;
      var radius = 30 + groupVal * 7;
      var x = 50 + 42 * Math.cos(sudut) * (radius / 30) * 0.72;
      var y = 50 + 38 * Math.sin(sudut) * (radius / 30) * 0.72;
      x = Math.min(92, Math.max(8, x));
      y = Math.min(88, Math.max(12, y));
      var refreshData = (nowTs - (p.terakhir || 0)) < 15;
      var node = nodeMap[nama];
      if (!node) {
        node = document.createElement("div");
        node.className = "lanmap-node enter";
        var av = document.createElement("span");
        av.className = "lanmap-avatar";
        av.textContent = (nama.charAt(0) || "?").toUpperCase();
        av.style.background = colorFromName(nama);
        av.style.color = "#0b1200";
        var lab = document.createElement("span");
        lab.className = "lanmap-label";
        var ipEl = document.createElement("span");
        ipEl.className = "lanmap-ip";
        node.appendChild(av);
        node.appendChild(lab);
        node.appendChild(ipEl);
        node._av = av; node._lab = lab; node._ip = ipEl;
        nodeMap[nama] = node;
        placeLabel.appendChild(node);
        setTimeout(function () { node.classList.remove("enter"); }, 380);
      }
      node.style.left = x + "%";
      node.style.top = y + "%";
      node.classList.toggle("fresh", refreshData);
      node.title = nama + " · " + (p.ip || "-") + " · " + (p.perangkat || "");
      node._lab.textContent = nama;
      node._ip.textContent = p.ip || "";
      var line = lineMap[nama];
      if (!line) {
        line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", "50");
        line.setAttribute("y1", "50");
        lineMap[nama] = line;
        svg.appendChild(line);
      }
      line.setAttribute("x2", x);
      line.setAttribute("y2", y);
      line.style.opacity = refreshData ? "1" : "0.45";
    });
    Object.keys(nodeMap).forEach(function (nama) {
      if (!hasName.has(nama)) {
        nodeMap[nama].remove();
        if (lineMap[nama]) lineMap[nama].remove();
        delete nodeMap[nama];
        delete lineMap[nama];
      }
    });
    if (!(list || []).length) {
      var isEmpty = document.createElement("p");
      isEmpty.className = "tools-desc lanmap-empty";
      isEmpty.textContent = text("empty");
      isEmpty.style.position = "absolute";
      isEmpty.style.left = "50%";
      isEmpty.style.top = "62%";
      isEmpty.style.transform = "translateX(-50%)";
      placeLabel.appendChild(isEmpty);
    }
  }
  function fetchPresence() {
    var accessCode = "";
    var nama = "";
    try {
      accessCode = sessionStorage.getItem("fmSession") || "";
      nama = localStorage.getItem("name") || "";
    } catch (e) {}
    return fetch("/api/state?nama=" + encodeURIComponent(nama), { headers: { "X-Kode": accessCode } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d) renderPresence(d.presensi || []); })
      .catch(function () {});
  }
  function startPolling() {
    if (timer) return;
    fetchPresence();
    timer = setInterval(function () {
      var dlg = el("dlgLanMap");
      if (!dlg || !dlg.open) {
        clearInterval(timer);
        timer = null;
        return;
      }
      fetchPresence();
    }, 3000);
  }
  function refreshLanguage() {
    var dlg = el("dlgLanMap");
    if (!dlg) return;
    var h2 = dlg.querySelector("h2");
    if (h2) h2.textContent = text("title");
    var p = dlg.querySelector(".tools-desc:not(.lanmap-empty)");
    if (p) p.textContent = text("desc");
    var host = dlg.querySelector(".lanmap-host");
    if (host) host.textContent = text("host");
    var isEmpty = dlg.querySelector(".lanmap-empty");
    if (isEmpty) isEmpty.textContent = text("empty");
    if (dlg.open) fetchPresence();
  }
  function init() {
    makeDialog();
    var tb = el("languageButton");
    if (tb) tb.addEventListener("click", function () { setTimeout(refreshLanguage, 80); });
    function openMap() {
      if (window.openWindow) window.openWindow("dlgLanMap");
      startPolling();
    }
    var ops = document.querySelector(".ops-online");
    if (ops) {
      ops.title = text("title");
      ops.addEventListener("click", openMap);
    }
    var numberVal = el("online");
    if (numberVal) {
      numberVal.title = text("title");
      numberVal.style.cursor = "pointer";
      numberVal.addEventListener("click", openMap);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
