/* Secciones extra del especial (Andersson, 29-nov, tras mirar la cobertura de las generales de España):
   participación · así votaron · postales de la jornada · comparador antes/después con barrita · guía de la noche.
   Todo sale de window.NOCHE.D (datos.js): si la redacción agrega entradas al minuto, esto se actualiza solo.
   Va en #mas-1 (bajo la nota principal) y #mas-2 (bajo las notas). No toca elecciones.js. */
(function () {
  var N = window.NOCHE; if (!N) return;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var num = function (x) { return String(x).replace(".", ","); };
  var D = function () { return N.D; };
  var hoy = function () { return (D().minuto || []).filter(function (m) { return m.fecha === "2026-11-29" || m.fecha === "2026-11-30"; }); };

  /* 1. PARTICIPACIÓN: lo que va diciendo el CNE hoy contra el final de las tres seccionales anteriores */
  var HIST = [["2014", 82.73], ["2019", 83.06], ["2023", 83.96]];   // 100 − ausentismo nacional (LIBRO-DE-DATOS §7)
  function participacion() {
    var cortes = [], visto = {};
    hoy().forEach(function (m) {
      var r = /las\s+(\d{1,2}:\d{2})\s+(?:había votado|votó|habían votado)\s+el\s+([\d.,]+)\s*%/.exec(m.texto);
      if (r && !visto[r[1]]) { visto[r[1]] = 1; cortes.push({ h: r[1], p: parseFloat(r[2].replace(",", ".")) }); }
    });
    cortes.sort(function (a, b) { return a.h < b.h ? -1 : 1; });
    if (!cortes.length) return "";
    var u = cortes[cortes.length - 1];
    return '<section class="seccion mas-part"><div class="mp-cab"><div><span class="ba mas-kick">Participación · dato del CNE</span>' +
      '<h2 class="an">A las ' + u.h + ' había votado el <em>' + num(u.p) + ' %</em></h2>' +
      '<p class="fr">Así avanza el día, y abajo cuánta gente terminó votando en las tres seccionales anteriores.</p></div></div>' +
      '<div class="mp-hoy"><span class="ba">Hoy</span><div class="mp-riel"><i style="width:' + u.p + '%"></i>' +
      cortes.map(function (c) { return '<b style="left:' + c.p + '%"><span>' + c.h + '</span><strong>' + num(c.p) + ' %</strong></b>'; }).join("") +
      '</div></div>' +
      HIST.map(function (a) { return '<div class="mp-fila"><span class="ba">' + a[0] + '</span><div class="mp-riel fin"><i style="width:' + a[1] + '%"></i></div><span class="an">' + num(a[1]) + ' %</span></div>'; }).join("") +
      '<p class="mas-fuente">Fuente: CNE. Los años anteriores son la participación final; lo de hoy, los reportes del CNE durante la jornada.</p></section>';
  }

  /* 2. ASÍ VOTARON: las entradas del minuto que cuentan un voto, con la cara del candidato si la tenemos */
  function caras(texto) {
    var out = [];
    (D().plazas || []).forEach(function (p) { (p.cands || []).forEach(function (c) {
      if (c.foto && out.length < 2 && texto.indexOf(c.n) > -1) out.push(c);
    }); });
    if (!out.length && texto.indexOf("Daniel Noboa") > -1) out.push({ n: "Daniel Noboa", foto: "fotos/lideres-noboa_1.webp", b: "oficialismo" });
    return out;
  }
  var NOMBRE = {};
  function plazaNombre(id) {
    if (!NOMBRE._) { NOMBRE._ = 1; (D().plazas || []).forEach(function (p) { NOMBRE[p.id] = p.nombre; }); }
    return NOMBRE[id] || (id === "nacional" ? "País" : id.charAt(0).toUpperCase() + id.slice(1).replace("-", " "));
  }
  function votaron() {
    var l = hoy().filter(function (m) { return /(^|[^a-záéíóúñ])vot(ó|aron)(?![a-záéíóúñ])/i.test(m.texto) && !/había votado|habían votado/.test(m.texto); })
      .sort(function (a, b) { return a.hora < b.hora ? -1 : 1; });
    if (l.length < 3) return "";
    return '<section class="seccion mas-vot"><h2>Así votaron</h2><p class="fr">Dónde y a qué hora votaron el presidente y los candidatos de las plazas grandes.</p>' +
      '<div class="mv-grilla" data-corto="1">' + l.map(function (m) {
        var c = caras(m.texto);
        return '<article class="mv"><div class="mv-caras">' + (c.length ? c.map(function (x) { return '<img src="/elecciones/' + x.foto + '" alt="' + esc(x.n) + '" loading="lazy" style="border-color:' + (D().colores[x.b] || "#8E877B") + '">'; }).join("") : '<span class="mv-sin"></span>') + '</div>' +
          '<div><span class="ba">' + m.hora + ' · ' + esc(plazaNombre(m.plaza)) + '</span><p>' + esc(m.texto) + '</p></div></article>';
      }).join("") + '</div>' + (l.length > 6 ? '<button class="mas-ver" type="button">Ver los ' + l.length + ' ↓</button>' : "") + '</section>';
  }

  /* 3. POSTALES: escenas del día que marcó la redacción ("postal": true en relato/minuto.json) */
  function postales() {
    var l = hoy().filter(function (m) { return m.postal; }).sort(function (a, b) { return a.hora < b.hora ? 1 : -1; });
    l = l.slice(0, l.length >= 8 ? 8 : l.length >= 4 ? 4 : l.length);
    if (l.length < 2) return "";
    return '<section class="seccion mas-post"><h2>Postales de la jornada</h2><p class="fr">Escenas del día que no caben en un resultado.</p><div class="mpo-tira">' +
      l.map(function (m, i) { return '<article class="mpo" style="--g:' + [-1.2, .9, -.6, 1.3, -.9, .6, -1.1, .8][i] + 'deg"><span class="ba">' + esc(plazaNombre(m.plaza)) + ' · ' + m.hora + '</span><p>' + esc(m.texto) + '</p></article>'; }).join("") +
      '</div></section>';
  }

  /* 4. COMPARADOR: dos mapas encimados y una barra que descubre uno u otro */
  var corte = 50;
  function svgMapa(f) {
    var d = D();
    return '<svg viewBox="0 0 900 640" aria-hidden="true">' + d.mapa.map(function (m) { var b = f(m); return '<path d="' + m.d + '" fill="' + (d.colores[b] || "#DCD8CF") + '"></path>'; }).join("") +
      '<g class="provs">' + (d.provincias || []).map(function (v) { return '<path d="' + (v.d || v) + '"></path>'; }).join("") + '</g></svg>';
  }
  function comparador() {
    var d = D(), conteo = N.CONTEO && Object.keys(d.ahora || {}).length > 0;
    var izq = { t: "Alcaldías 2023", s: "quién ganó cada cantón", f: function (m) { return m.b23; } };
    var der = conteo ? { t: "Esta noche", s: "quién va primero, según el CNE", f: function (m) { return d.ahora[m.k]; } }
                     : { t: "Presidencial 2025", s: "quién ganó cada cantón en abril", f: function (m) { return m.n25; } };
    // 30-nov (Andersson): en 2023 ADN no existía; el morado de 2023 es CREO. Una leyenda por lado.
    var usados = function (f) { var u = {}; d.mapa.forEach(function (m) { var b = f(m); if (b) u[b] = 1; }); return u; };
    var ley1 = function (f, otro) { var u = usados(f); return Object.keys(d.colores).filter(function (b) { return u[b]; }).map(function (b) {
      var t = (otro && b === "oficialismo") ? "CREO (gobierno de Lasso)" : d.etiquetas[b];
      return '<span><i style="background:' + d.colores[b] + '"></i>' + esc(t) + '</span>'; }).join(""); };
    var ley = '<span class="mc-ley-t ba">' + izq.t + ':</span>' + ley1(izq.f, true) + '<br><span class="mc-ley-t ba">' + der.t + ':</span>' + ley1(der.f, false);
    return '<section class="seccion mas-comp"><h2>Antes y después</h2><p class="fr">' + (conteo ? "Mueve la barra: a la izquierda, el país que dejaron las seccionales de 2023; a la derecha, el que se va pintando esta noche." :
      "Mueve la barra: a la izquierda, quién ganó cada alcaldía en 2023; a la derecha, a quién votó ese mismo cantón para presidente en 2025. Esta noche el lado derecho será el resultado de hoy.") + '</p>' +
      '<div class="mc-caja" style="--c:' + corte + '%"><div class="mc-capa mc-der">' + svgMapa(der.f) + '</div><div class="mc-capa mc-izq">' + svgMapa(izq.f) + '</div>' +
      '<span class="mc-et mc-et-i"><b class="ba">' + izq.t + '</b><small>' + izq.s + '</small></span><span class="mc-et mc-et-d"><b class="ba">' + der.t + '</b><small>' + der.s + '</small></span>' +
      '<div class="mc-barra" aria-hidden="true"><i>‹ ›</i></div>' +
      '<input class="mc-rango" type="range" min="0" max="100" value="' + corte + '" aria-label="Mover la barra para comparar los dos mapas"></div>' +
      '<div class="leyenda">' + ley + (conteo ? '<span><i style="background:#DCD8CF"></i>Sin datos aún</span>' : "") + '</div></section>';
  }

  /* 5. GUÍA DE LA NOCHE: el conteo de Quito 2023 (el primero no ganó) y a qué hora se supo */
  var Q = { x: ["20:00|primer corte", "22:00|40 % de actas", "22:55|57 %", "23:45|72 %", "00:20|84 %", "Lunes|99,8 %"],
    s: [{ n: "Pabel Muñoz", c: "#1AA3C8", v: [23.61, 24.81, 25.06, 25.20, 25.19, 25.21] },
        { n: "Jorge Yunda", c: "#8E877B", v: [20.58, 22.06, 22.47, 22.35, 22.27, 22.20] },
        { n: "Pedro José Freile", c: "#0A0A0A", v: [23.67, 22.02, 22.06, 22.01, 22.00, 21.92] }] };
  function guia() {
    var W = 640, H = 300, L = 44, R = 150, T = 18, B = 46, lo = 20, hi = 26;
    var X = function (i) { return L + i * (W - L - R) / (Q.x.length - 1); }, Y = function (v) { return T + (hi - v) * (H - T - B) / (hi - lo); };
    var g = "";
    [20, 22, 24, 26].forEach(function (v) { g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="mg-eje"/><text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end" class="mg-num">' + v + ' %</text>'; });
    Q.x.forEach(function (t, i) { var p = t.split("|"); g += '<text x="' + X(i) + '" y="' + (H - 24) + '" text-anchor="middle" class="mg-h">' + p[0] + '</text><text x="' + X(i) + '" y="' + (H - 9) + '" text-anchor="middle" class="mg-sub">' + p[1] + '</text>'; });
    var yFin = [0, 14, 30];   // separa las etiquetas del final para que no se pisen
    Q.s.forEach(function (s, k) {
      g += '<polyline fill="none" stroke="' + s.c + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" points="' + s.v.map(function (v, i) { return X(i) + "," + Y(v); }).join(" ") + '"/>';
      s.v.forEach(function (v, i) { g += '<circle cx="' + X(i) + '" cy="' + Y(v) + '" r="' + (i === 0 || i === s.v.length - 1 ? 6 : 4) + '" fill="' + s.c + '" stroke="#fff" stroke-width="2"/>'; });
      var u = s.v[s.v.length - 1], y = k === 0 ? Y(u) + 5 : Y(22.06) + yFin[k] - 4;
      g += '<text x="' + (W - R + 14) + '" y="' + y + '" class="mg-nom" fill="' + s.c + '">' + s.n + ' ' + num(u.toFixed(2)) + '</text>';
    });
    g += '<text x="' + (X(0) + 10) + '" y="' + (Y(23.67) - 12) + '" class="mg-nota">Freile abre primero</text>';
    var horas = [["18:00", "El CNE promete los primeros resultados entre las 18:00 y las 18:30."], ["22:00", "En 2023, a esta hora Quito iba en 40 % de actas y ya había cambiado de líder."],
      ["23:45", "En 2023, con 72 % de actas, las ciudades grandes ya tenían tendencia."], ["Lunes", "Lo rural y lo lejano llega tarde: el final se conoció al día siguiente."]];
    return '<section class="seccion mas-guia"><h2>El que empieza primero no siempre gana</h2><p class="fr">Quito, 2023: Pedro José Freile abrió el conteo adelante y terminó tercero. Por eso aquí nadie va «ganando» con pocas actas.</p>' +
      '<div class="mg-caja"><figure class="mg-graf"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Conteo de la alcaldía de Quito en 2023, corte a corte">' + g + '</svg>' +
      '<figcaption class="mas-fuente">Fuente: cortes del CNE recogidos por Expreso, El Comercio y El Telégrafo la noche del 5 de febrero de 2023.</figcaption></figure>' +
      '<div class="mg-horas"><span class="ba mas-kick">¿A qué hora se sabe?</span>' + horas.map(function (h) { return '<div class="mg-h1"><span class="an">' + h[0] + '</span><p>' + h[1] + '</p></div>'; }).join("") + '</div></div></section>';
  }


  /* 6. LA NOCHE EN MAPAS (Andersson, 29-nov 21:00: «ahora que empieza a ver resultados, con muchos mapas»).
     Los trazos de los cantones van una sola vez en <defs>; cada mapa los reusa con <use> y su propio color. */
  var BLOQ = ["oficialismo", "correismo", "psc", "pk", "local"];
  var GRIS = "#DCD8CF", TENUE = "#ECE8E0";
  function defsMapa() {
    var d = D();
    return '<svg class="mm-defs" width="0" height="0" aria-hidden="true" style="position:absolute"><defs>' +
      d.mapa.map(function (m) { return '<path id="mmc-' + m.k + '" d="' + m.d + '"/>'; }).join("") +
      '<path id="mm-provs" d="' + (d.provincias || []).map(function (v) { return v.d || v; }).join(" ") + '"/></defs></svg>';
  }
  function miniMapa(f, alt) {
    var d = D();
    return '<svg viewBox="0 0 900 640" role="img" aria-label="' + esc(alt) + '">' + d.mapa.map(function (m) { return '<use href="#mmc-' + m.k + '" fill="' + f(m) + '"/>'; }).join("") +
      '<use href="#mm-provs" class="mm-provs"/></svg>';
  }
  function mapas() {
    var d = D(), A = d.ahora || {};
    var con = d.mapa.filter(function (m) { return A[m.k]; });
    if (!N.CONTEO || !con.length) return "";
    var col = function (b) { return d.colores[b] || GRIS; };
    var fmt = function (n) { return n.toLocaleString("es-EC"); };
    var elec = function (l) { return l.reduce(function (s, m) { return s + (m.e || 0); }, 0); };
    var eTot = elec(con) || 1;
    // 1) dónde va primero cada uno
    var multi = BLOQ.map(function (b) {
      var suyos = con.filter(function (m) { return A[m.k] === b; });
      if (!suyos.length) return "";
      var pct = Math.round(100 * elec(suyos) / eTot);
      return '<figure class="mm-uno"><div class="mm-tit"><span class="mm-pun" style="background:' + col(b) + '"></span><b class="ba">' + esc(d.etiquetas[b]) + '</b></div>' +
        miniMapa(function (m) { return A[m.k] === b ? col(b) : (A[m.k] ? TENUE : "#F4F2ED"); }, "Cantones donde va primero " + d.etiquetas[b]) +
        '<figcaption><span class="an">' + suyos.length + '</span> cantones<br><small>' + pct + ' % de los electores ya contados</small></figcaption></figure>';
    }).join("");
    // 2) cambia de manos frente a 2023
    var camb = function (m) { return m.b23 && (A[m.k] !== m.b23 || m.b23 === "oficialismo"); };  // CREO 2023 y ADN hoy son partidos distintos
    var cambia = con.filter(camb);
    var mapaCambia = miniMapa(function (m) { return !A[m.k] ? "#F4F2ED" : (camb(m) ? col(A[m.k]) : "#CFC9BE"); }, "Cantones que cambian de manos frente a 2023");
    // 3) el voto de Noboa en abril, esta noche
    var nob = con.filter(function (m) { return m.n25 === "oficialismo"; }), nobAdn = nob.filter(function (m) { return A[m.k] === "oficialismo"; });
    var mapaNob = miniMapa(function (m) { if (!A[m.k] || m.n25 !== "oficialismo") return "#F4F2ED"; return A[m.k] === "oficialismo" ? col("oficialismo") : "#B9A6CF"; }, "Cantones donde ganó Noboa en 2025: dónde ADN va primero esta noche");
    var tarjeta = function (kick, tit, mapa, ley, pie) {
      return '<figure class="mm-grande"><span class="ba mas-kick">' + kick + '</span><h3 class="an">' + tit + '</h3>' + mapa +
        '<div class="mm-ley">' + ley + '</div><figcaption class="fr">' + pie + '</figcaption></figure>';
    };
    var li = function (c, t) { return '<span><i style="background:' + c + '"></i>' + t + '</span>'; };
    return defsMapa() + '<section class="seccion mas-mapas"><span class="ba mas-kick">Corte de las ' + esc(d.hora || "") + ' · ' + num(d.actas_promedio || 0) + ' % de actas en promedio</span>' +
      '<h2>La noche en mapas</h2><p class="fr">Cada cantón se pinta con quien va primero según el CNE. Con pocas actas el color puede cambiar: es una foto del conteo, no un resultado.</p>' +
      '<div class="mm-multi">' + multi + '</div>' +
      '<div class="mm-tres">' +
      tarjeta("Frente a 2023", fmt(cambia.length) + " cantones cambian de color", mapaCambia,
        li("#CFC9BE", "Se mantiene") + li("#F4F2ED;border:1px solid #CFC9BE", "Sin votos aún"),
        "Con color, quien va primero donde en 2023 ganó otro. En gris, donde repite el mismo partido o alianza. Donde ganó CREO en 2023 y hoy va ADN cuenta como cambio: son partidos distintos.") +
      tarjeta("El voto de Noboa", "ADN va primero en " + nobAdn.length + " de los " + nob.length, mapaNob,
        li(col("oficialismo"), "ADN va primero") + li("#B9A6CF", "Va primero otro"),
        "Solo los cantones donde Daniel Noboa ganó la presidencial de abril de 2025 y que ya tienen votos.") +
      '</div></section>';
  }

  function pintar() {
    var a = document.getElementById("mas-1"), b = document.getElementById("mas-2");
    if (a) a.innerHTML = participacion();
    // 30-nov (Andersson): «La noche en mapas» va también en la portada del sitio (embed)
    var mm = document.getElementById("mas-mapas"), hayMapas = false;
    if (mm) { var h = mapas(); mm.innerHTML = h ? h + comparador() : ""; hayMapas = !!h; }
    if (hayMapas) { var c0 = mm.querySelector(".mc-caja"), r0 = mm.querySelector(".mc-rango");
      if (r0) r0.oninput = function () { corte = +r0.value; c0.style.setProperty("--c", corte + "%"); }; }
    if (!b || window.EMBED) return;   // en la portada del sitio, del resto solo va la participación
    var abierto = b.querySelector(".mv-grilla") && !b.querySelector(".mv-grilla").dataset.corto;
    b.innerHTML = votaron() + postales() + (hayMapas ? "" : comparador()) + guia();
    var gr = b.querySelector(".mv-grilla"), ver = b.querySelector(".mas-ver");
    if (gr && abierto) { delete gr.dataset.corto; if (ver) ver.remove(); }
    if (ver) ver.onclick = function () { delete gr.dataset.corto; ver.remove(); };
    var raiz = hayMapas ? mm : b, caja = raiz.querySelector(".mc-caja"), r = raiz.querySelector(".mc-rango");
    if (r) r.oninput = function () { corte = +r.value; caja.style.setProperty("--c", corte + "%"); };
  }
  var firma = "";
  function revisar() {   // solo repinta si cambió algo (así no se pierde lo que el lector está tocando)
    var d = D(), f = (d.minuto || []).length + "|" + d.hora + "|" + d.momento + "|" + Object.keys(d.ahora || {}).length + "|" + Object.values(d.ahora || {}).join("");
    if (f !== firma) { firma = f; pintar(); }
  }
  revisar(); setInterval(revisar, 20000);
})();
