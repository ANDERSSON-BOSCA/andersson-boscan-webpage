/* Idioma del especial (ES | EN), igual que el resto del sitio (src/composables/useIdioma.ts):
   inglés con ?lang=en, o si localStorage «bym_idioma» es "en" y no hay ?lang=es. ?lang= también se guarda.
   En inglés carga datos-en.js (textos traducidos) y lo funde sobre datos.js antes de pintar. En español no cambia nada. */
(function () {
  var KEY = "bym_idioma", q = new URLSearchParams(location.search).get("lang"), lang = "es";
  if (q === "en" || q === "es") { lang = q; try { localStorage.setItem(KEY, q); } catch (e) {} }
  else { try { if (localStorage.getItem(KEY) === "en") lang = "en"; } catch (e) {} }
  var EN = lang === "en";

  // FNV-1a de 32 bits (mismas claves que datos-en.js)
  function clave(s) { var h = 0x811c9dc5; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ("0000000" + h.toString(16)).slice(-8); }

  // enlaces internos: en inglés conservan ?lang=en; la portada del sitio y las investigaciones van a /periodismo/en/
  function enlace(u) {
    if (!EN || !u) return u;
    if (/^(#|mailto:|tel:|javascript:)/i.test(u)) return u;
    var url; try { url = new URL(u, document.baseURI); } catch (e) { return u; }
    if (url.origin !== location.origin) return u;
    if (url.pathname === "/" || url.pathname === "/periodismo" || url.pathname === "/periodismo/") return "/periodismo/en/";
    if (url.pathname.indexOf("/elecciones") !== 0) return u;
    url.searchParams.set("lang", "en");
    return url.pathname + url.search + url.hash;
  }

  function org(o) {   // partido o alianza: los nombres quedan; se traduce lo que los rodea
    if (!o) return o;
    return String(o)
      .replace(/^alianza /i, "Alliance ").replace(/^movimiento /, "Movement ")
      .replace(/\blistas (\d)/g, "Lists $1").replace(/\blista (\d)/g, "List $1")
      .replace(/candidat[oa] de la Revolución Ciudadana/, "Citizen Revolution candidate").replace(/candidat[oa] del correísmo/, "Correísmo candidate")
      .replace(/vehículo del correísmo/, "Correísmo vehicle").replace(/respaldo correísta/, "backed by Correísmo")
      .replace(/respaldo de la RC/, "backed by RC").replace(/respaldo del correísmo/, "backed by Correísmo").replace(/respaldo de Correa/, "backed by Correa")
      .replace(/aliado de la RC/, "RC ally").replace(/militante de la RC/, "RC member")
      .replace(/ y /g, " and ");
  }

  function fusionar(D) {   // pone los textos en inglés sobre los datos en español
    var X = window.ELECCIONES_EN; if (!X || !D || D.__en) return; D.__en = 1;
    var tx = function (t) { return (X.textos || {})[clave(t)] || t; };
    if (X.etiquetas) Object.assign(D.etiquetas, X.etiquetas);
    (D.marcador || []).forEach(function (m) { if (D.etiquetas[m.b]) m.et = D.etiquetas[m.b]; });
    var R = D.relato, E = X.relato;
    if (R && E) {
      ["hora", "ceja"].forEach(function (k) { if (E[k]) R[k] = E[k]; });
      if (E.principal) ["titular", "bajada", "texto"].forEach(function (k) { if (E.principal[k]) R.principal[k] = E.principal[k]; });
      if (E.sabemos && E.sabemos.length === (R.sabemos || []).length) R.sabemos = E.sabemos;
      (R.historias || []).forEach(function (h) { var e = (E.historias || {})[h.id || h.plaza]; if (e) { h.titular = e.titular || h.titular; h.texto = e.texto || h.texto; } });
      (R.falta || []).forEach(function (f) { f.texto = tx(f.texto); });
    }
    (D.minuto || []).forEach(function (m) { if (m.texto_es == null) m.texto_es = m.texto; m.texto = tx(m.texto); });
    if (X.claves && X.claves.length === (D.claves || []).length) D.claves = X.claves;
    var ex = D.extras || {};
    if (X.quiz && ex.quiz && X.quiz.length === ex.quiz.length) ex.quiz.forEach(function (q, i) { q.p = X.quiz[i].p; q.o = X.quiz[i].o; q.x = X.quiz[i].x; });
    if (ex.series && X.gobierno) Object.keys(ex.series).forEach(function (a, i) { if (X.gobierno[i]) ex.series[a].gobierno = X.gobierno[i]; });
    Object.keys(ex.plazas || {}).forEach(function (k) {
      var x = ex.plazas[k];
      (x.cands || []).forEach(function (c) { c.org = org(c.org); if (c.cargo) c.cargo = tx(c.cargo); });
      x.records = (x.records || []).map(tx);
    });
    (D.plazas || []).forEach(function (p) { (p.cands || []).forEach(function (c) { c.org = org(c.org); }); });
  }

  // textos fijos del HTML y de los guiones de cada página
  function traducirFijos(raiz) {
    var U = (window.ELECCIONES_EN || {}).ui; if (!U) return;
    var norm = function (s) { return s.replace(/\s+/g, " ").trim(); };
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, null), n, l = [];
    while ((n = w.nextNode())) l.push(n);
    l.forEach(function (t) {
      var p = t.parentNode; if (!p || p.nodeName === "SCRIPT" || p.nodeName === "STYLE") return;
      var k = norm(t.nodeValue); if (!k || !U[k]) return;
      var m = t.nodeValue.match(/^(\s*)[\s\S]*?(\s*)$/);
      t.nodeValue = m[1] + U[k] + m[2];
    });
    raiz.querySelectorAll("[aria-label],[alt],[placeholder],[title]").forEach(function (e) {
      ["aria-label", "alt", "placeholder", "title"].forEach(function (a) { var v = e.getAttribute(a); if (v && U[norm(v)]) e.setAttribute(a, U[norm(v)]); });
    });
  }

  function cabeza() {   // <html lang>, título y descripción
    var X = window.ELECCIONES_EN || {}, P = X.paginas || {};
    document.documentElement.lang = "en";
    var ruta = location.pathname.replace(/index\.html$/, "");
    var pg = window.I18N.tituloPuesto || ruta.indexOf("/elecciones/n/") === 0 ? null : P[ruta] || P["/elecciones/"];   // las notas ponen su propio título
    if (pg) { document.title = pg.t; }
    var md = document.querySelector('meta[name="description"]');
    if (md && pg) md.setAttribute("content", pg.d);
  }

  function selector() {   // ES | EN, en la banda (junto a la marca y el sello)
    var banda = document.querySelector(".banda .envoltura"); if (!banda || banda.querySelector(".idioma")) return;
    var caja = document.createElement("div");
    caja.className = "idioma"; caja.setAttribute("role", "group"); caja.setAttribute("aria-label", EN ? "Language" : "Idioma");
    var url = function (l) { var u = new URL(location.href); if (l === "en") u.searchParams.set("lang", "en"); else u.searchParams.set("lang", "es"); return u.pathname + u.search + u.hash; };
    caja.innerHTML = '<a href="' + url("es") + '" lang="es" hreflang="es" aria-current="' + (!EN) + '" title="Ver en español">ES</a><span aria-hidden="true">|</span>' +
      '<a href="' + url("en") + '" lang="en" hreflang="en" aria-current="' + EN + '" title="View in English">EN</a>';
    caja.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function (ev) {
        ev.preventDefault(); var l = a.getAttribute("lang");
        try { localStorage.setItem(KEY, l); } catch (e) {}
        var u = new URL(location.href); if (l === "en") u.searchParams.set("lang", "en"); else u.searchParams.delete("lang");
        location.href = u.pathname + u.search + u.hash;
      });
    });
    banda.appendChild(caja);
  }

  function enlaces(raiz) {
    if (!EN) return;
    (raiz || document).querySelectorAll("a[href]").forEach(function (a) {
      if (a.closest(".idioma")) return;
      var h = a.getAttribute("href"), n = enlace(h); if (n !== h) a.setAttribute("href", n);
    });
  }

  window.I18N = { en: EN, lang: lang, clave: clave, enlace: enlace, org: org, fusionar: fusionar, traducir: traducirFijos };

  if (EN) {
    document.documentElement.lang = "en";
    document.write('<script src="/elecciones/datos-en.js?v=1208"><\/script>');
    // los enlaces que se pintan después (notas, chips) también llevan ?lang=en
    document.addEventListener("click", function (ev) { var a = ev.target.closest && ev.target.closest("a[href]"); if (a && !a.closest(".idioma")) { var h = a.getAttribute("href"), n = enlace(h); if (n !== h) a.setAttribute("href", n); } }, true);
  }
  document.addEventListener("DOMContentLoaded", function () {
    selector();
    if (!EN) return;
    cabeza(); traducirFijos(document.body); enlaces();
    setTimeout(function () { traducirFijos(document.body); enlaces(); }, 1500);
    // la franja de la transmisión (transmision.js) se repinta sola cada 30 s: se vuelve a traducir
    if ("MutationObserver" in window) document.querySelectorAll("#transmision, .banda").forEach(function (el) {
      new MutationObserver(function () { traducirFijos(el); }).observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["aria-label", "title"] });
    });
  });
})();
