(function () {
  "use strict";
  /* tools-state.js. Tools input persistence to localStorage per device: field values in #dlgTools are saved while typing and restored (+input/change events so recomputation runs) after reload. Local only, never sent to the server. File/password fields are excluded. */
  var PREFIX = "toolsState-";
  var FIELD_LIMIT = 50000;

  function dlgTools() { return document. GetElementById("dlgTools"); }
  function save(field) {
    if (! Field || ! Field. Id) return;
    var key = PREFIX + field. Id;
    try {
      if (field. Type === "checkbox" || field. Type === "radio") {
        localStorage. SetItem(key, field. Checked ? "1" : "0");
      } else {
        var v = String(field. Value || "");
        if (v. Length > FIELD_LIMIT) v = v. Slice(0, FIELD_LIMIT);
        localStorage. SetItem(key, v);
      }
    } catch (e) {}
  }
  function load() {
    var dlg = dlgTools();
    if (! Dlg) return;
    var fields = dlg. QuerySelectorAll("input[id], textarea[id], select[id]");
    var wasRestored = [];
    fields. ForEach(function (f) {
      var typeVal = (f. Type || ""). ToLowerCase();
      if (typeVal === "file" || typeVal === "hidden" || typeVal === "password" || typeVal === "button" || typeVal === "submit") return;
      var v = null;
      try { v = localStorage. GetItem(PREFIX + f. Id); } catch (e) {}
      if (v === null) return;
      if (typeVal === "checkbox" || typeVal === "radio") {
        f. Checked = v === "1";
      } else if (f. TagName === "SELECT") {
        var ada = Array. From(f. Options). Some(function (o) { return o. Value === v; });
        if (ada) f. Value = v;
        else return;
      } else {
        f. Value = v;
      }
      wasRestored. Push(f);
    });
    wasRestored. ForEach(function (f) {
      f. DispatchEvent(new Event("input", { bubbles: true }));
      f. DispatchEvent(new Event("change", { bubbles: true }));
    });
  }
  function init() {
    var dlg = dlgTools();
    if (! Dlg) return;
    load();
    dlg. AddEventListener("input", function (e) {
      var t = e. Target;
      if (t && t. Id && (t. TagName === "INPUT" || t. TagName === "TEXTAREA" || t. TagName === "SELECT")) save(t);
    });
    dlg. AddEventListener("change", function (e) {
      var t = e. Target;
      if (t && t. Id && (t. TagName === "INPUT" || t. TagName === "TEXTAREA" || t. TagName === "SELECT")) save(t);
    });
  }
  if (document. ReadyState === "loading") document. AddEventListener("DOMContentLoaded", init);
  else init();
})();
