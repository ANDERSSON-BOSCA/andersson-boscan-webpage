/* Secciones extra del especial (Andersson, 29-nov, tras mirar la cobertura de las generales de España):
   participación · así votaron · postales de la jornada · comparador antes/después con barrita · guía de la noche.
   Todo sale de window.NOCHE.D (datos.js): si la redacción agrega entradas al minuto, esto se actualiza solo.
   Va en #mas-1 (bajo la nota principal) y #mas-2 (bajo las notas). No toca elecciones.js. */
(function () {
  var N = window.NOCHE; if (!N) return;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var EN = !!N.EN, tx = function (es, en) { return EN ? en : es; }, PC = EN ? "%" : " %";
  var num = function (x) { return EN ? String(x) : String(x).replace(".", ","); };
  var tes = function (m) { return m.texto_es != null ? m.texto_es : m.texto; };   // los filtros leen el texto original en español
  var D = function () { return N.D; };
  var hoy = function () { return (D().minuto || []).filter(function (m) { return m.fecha === "2026-11-29" || m.fecha === "2026-11-30"; }); };

  /* 1. PARTICIPACIÓN: lo que va diciendo el CNE hoy contra el final de las tres seccionales anteriores */
  var HIST = [["2014", 82.73], ["2019", 83.06], ["2023", 83.96]];   // 100 − ausentismo nacional (LIBRO-DE-DATOS §7)
  function participacion() {
    var cortes = [], visto = {};
    hoy().forEach(function (m) {
      var r = /las\s+(\d{1,2}:\d{2})\s+(?:había votado|votó|habían votado)\s+el\s+([\d.,]+)\s*%/.exec(tes(m));
      if (r && !visto[r[1]]) { visto[r[1]] = 1; cortes.push({ h: r[1], p: parseFloat(r[2].replace(",", ".")) }); }
    });
    cortes.sort(function (a, b) { return a.h < b.h ? -1 : 1; });
    var M2 = window.MAS2;
    if (M2 && M2.part_nac) {
      var fin = M2.part_nac;
      return '<section class="seccion mas-part"><div class="mp-cab"><div><span class="ba mas-kick">' + tx('Participación · dato del CNE', 'Turnout · CNE data') + '</span>' +
        (EN ? '<h2 class="an"><em>' + num(fin) + '%</em> of voters cast a ballot</h2>' : '<h2 class="an">Votó el <em>' + num(fin) + ' %</em> de los electores</h2>') +
        '<p class="fr">' + (EN ? 'Based on the CNE count as of ' + M2.hora + ', nearly complete. Below, turnout in the three previous local elections.' : 'Con el conteo del CNE de las ' + M2.hora + ', casi completo. Abajo, cuánta gente votó en las tres seccionales anteriores.') + '</p></div></div>' +
        '<div class="mp-fila"><span class="ba">2026</span><div class="mp-riel fin"><i style="width:' + fin + '%"></i></div><span class="an">' + num(fin) + PC + '</span></div>' +
        HIST.slice().reverse().map(function (a) { return '<div class="mp-fila"><span class="ba">' + a[0] + '</span><div class="mp-riel fin"><i style="width:' + a[1] + '%"></i></div><span class="an">' + num(a[1]) + PC + '</span></div>'; }).join("") +
        '<p class="mas-fuente">' + (EN ? 'Source: CNE. 2014, 2019 and 2023: final turnout. 2026: voters over registered voters in the 221 mayoral races, CNE media count as of ' + M2.hora + '.' : 'Fuente: CNE. 2014, 2019 y 2023: participación final. 2026: votantes sobre electores en las 221 alcaldías, conteo para medios de las ' + M2.hora + '.') + '</p></section>';
    }
    if (!cortes.length) return "";
    var u = cortes[cortes.length - 1];
    return '<section class="seccion mas-part"><div class="mp-cab"><div><span class="ba mas-kick">' + tx('Participación · dato del CNE', 'Turnout · CNE data') + '</span>' +
      (EN ? '<h2 class="an">By ' + u.h + ', <em>' + num(u.p) + '%</em> had voted</h2>' : '<h2 class="an">A las ' + u.h + ' había votado el <em>' + num(u.p) + ' %</em></h2>') +
      '<p class="fr">' + tx('Así avanza el día, y abajo cuánta gente terminó votando en las tres seccionales anteriores.', 'How the day is going, and below, final turnout in the three previous local elections.') + '</p></div></div>' +
      '<div class="mp-hoy"><span class="ba">' + tx('Hoy', 'Today') + '</span><div class="mp-riel"><i style="width:' + u.p + '%"></i>' +
      cortes.map(function (c) { return '<b style="left:' + c.p + '%"><span>' + c.h + '</span><strong>' + num(c.p) + PC + '</strong></b>'; }).join("") +
      '</div></div>' +
      HIST.map(function (a) { return '<div class="mp-fila"><span class="ba">' + a[0] + '</span><div class="mp-riel fin"><i style="width:' + a[1] + '%"></i></div><span class="an">' + num(a[1]) + PC + '</span></div>'; }).join("") +
      '<p class="mas-fuente">' + tx('Fuente: CNE. Los años anteriores son la participación final; lo de hoy, los reportes del CNE durante la jornada.', 'Source: CNE. Previous years show final turnout; today, CNE reports during the day.') + '</p></section>';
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
    return NOMBRE[id] || (id === "nacional" ? tx("País", "Nationwide") : id.charAt(0).toUpperCase() + id.slice(1).replace("-", " "));
  }
  function votaron() {
    var l = hoy().filter(function (m) { return /(^|[^a-záéíóúñ])vot(ó|aron)(?![a-záéíóúñ])/i.test(tes(m)) && !/había votado|habían votado/.test(tes(m)); })
      .sort(function (a, b) { return a.hora < b.hora ? -1 : 1; });
    if (l.length < 3) return "";
    return '<section class="seccion mas-vot"><h2>' + tx('Así votaron', 'How they voted') + '</h2><p class="fr">' + tx('Dónde y a qué hora votaron el presidente y los candidatos de las plazas grandes.', 'Where and when the president and the candidates in the big races cast their ballots.') + '</p>' +
      '<div class="mv-grilla" data-corto="1">' + l.map(function (m) {
        var c = caras(m.texto);
        return '<article class="mv"><div class="mv-caras">' + (c.length ? c.map(function (x) { return '<img src="/elecciones/' + x.foto + '" alt="' + esc(x.n) + '" loading="lazy" style="border-color:' + (D().colores[x.b] || "#8E877B") + '">'; }).join("") : '<span class="mv-sin"></span>') + '</div>' +
          '<div><span class="ba">' + m.hora + ' · ' + esc(plazaNombre(m.plaza)) + '</span><p>' + esc(m.texto) + '</p></div></article>';
      }).join("") + '</div>' + (l.length > 6 ? '<button class="mas-ver" type="button">' + tx('Ver los ', 'See all ') + l.length + ' ↓</button>' : "") + '</section>';
  }

  /* 3. POSTALES: escenas del día que marcó la redacción ("postal": true en relato/minuto.json) */
  function postales() {
    var l = hoy().filter(function (m) { return m.postal; }).sort(function (a, b) { return a.hora < b.hora ? 1 : -1; });
    l = l.slice(0, l.length >= 8 ? 8 : l.length >= 4 ? 4 : l.length);
    if (l.length < 2) return "";
    return '<section class="seccion mas-post"><h2>' + tx('Postales de la jornada', 'Scenes from election day') + '</h2><p class="fr">' + tx('Escenas del día que no caben en un resultado.', 'Moments from the day that don\'t fit in a result.') + '</p><div class="mpo-tira">' +
      l.map(function (m, i) { return '<article class="mpo" style="--g:' + [-1.2, .9, -.6, 1.3, -.9, .6, -1.1, .8][i] + 'deg"><span class="ba">' + esc(plazaNombre(m.plaza)) + ' · ' + m.hora + '</span><p>' + esc(m.texto) + '</p></article>'; }).join("") +
      '</div></section>';
  }

  /* 4. COMPARADOR: dos mapas encimados y una barra que descubre uno u otro */
  var corte = 50;
  var CREO = "#1F3F8F";   // 30-nov (Andersson): CREO 2023 en azul oscuro, no en el morado de ADN
  function svgMapa(f, es23) {
    var d = D();
    return '<svg viewBox="0 0 900 640" aria-hidden="true">' + d.mapa.map(function (m) { var b = f(m); return '<path d="' + m.d + '" fill="' + ((es23 && b === "oficialismo") ? CREO : (d.colores[b] || "#DCD8CF")) + '"></path>'; }).join("") +
      '<g class="provs">' + (d.provincias || []).map(function (v) { return '<path d="' + (v.d || v) + '"></path>'; }).join("") + '</g></svg>';
  }
  function comparador() {
    var d = D(), conteo = N.CONTEO && Object.keys(d.ahora || {}).length > 0;
    var izq = { t: tx("Alcaldías 2023", "Mayors 2023"), s: tx("quién ganó cada cantón", "who won each canton"), f: function (m) { return m.b23; } };
    var der = conteo ? { t: tx("Hoy", "Now"), s: tx("quién va primero, según el CNE", "who leads, according to the CNE"), f: function (m) { return d.ahora[m.k]; } }
                     : { t: tx("Presidencial 2025", "2025 presidential"), s: tx("quién ganó cada cantón en abril", "who won each canton in April"), f: function (m) { return m.n25; } };
    // 30-nov (Andersson): en 2023 ADN no existía; el morado de 2023 es CREO. Una leyenda por lado.
    var usados = function (f) { var u = {}; d.mapa.forEach(function (m) { var b = f(m); if (b) u[b] = 1; }); return u; };
    var ley1 = function (f, otro) { var u = usados(f); return Object.keys(d.colores).filter(function (b) { return u[b]; }).map(function (b) {
      var t = (otro && b === "oficialismo") ? tx("CREO (gobierno de Lasso)", "CREO (Lasso's party)") : d.etiquetas[b];
      return '<span><i style="background:' + ((otro && b === "oficialismo") ? CREO : d.colores[b]) + '"></i>' + esc(t) + '</span>'; }).join(""); };
    var ley = '<span class="mc-ley-t ba">' + izq.t + ':</span>' + ley1(izq.f, true) + '<br><span class="mc-ley-t ba">' + der.t + ':</span>' + ley1(der.f, false);
    return '<section class="seccion mas-comp"><h2>' + tx('Antes y después', 'Before and after') + '</h2><p class="fr">' + (conteo ? tx("Mueve la barra: a la izquierda, el país que dejaron las seccionales de 2023; a la derecha, quién va primero hoy.", "Drag the bar: on the left, the map the 2023 local elections left behind; on the right, who leads now.") :
      tx("Mueve la barra: a la izquierda, quién ganó cada alcaldía en 2023; a la derecha, a quién votó ese mismo cantón para presidente en 2025. Esta noche el lado derecho será el resultado de hoy.", "Drag the bar: on the left, who won each mayor's office in 2023; on the right, how the same canton voted for president in 2025. Tonight the right side will show today's result.")) + '</p>' +
      '<div class="mc-caja" style="--c:' + corte + '%"><div class="mc-capa mc-der">' + svgMapa(der.f) + '</div><div class="mc-capa mc-izq">' + svgMapa(izq.f, true) + '</div>' +
      '<span class="mc-et mc-et-i"><b class="ba">' + izq.t + '</b><small>' + izq.s + '</small></span><span class="mc-et mc-et-d"><b class="ba">' + der.t + '</b><small>' + der.s + '</small></span>' +
      '<div class="mc-barra" aria-hidden="true"><i>‹ ›</i></div>' +
      '<input class="mc-rango" type="range" min="0" max="100" value="' + corte + '" aria-label="' + tx('Mover la barra para comparar los dos mapas', 'Drag the bar to compare the two maps') + '"></div>' +
      '<div class="leyenda">' + ley + (conteo ? '<span><i style="background:#DCD8CF"></i>' + tx('Sin datos aún', 'No data yet') + '</span>' : "") + '</div></section>';
  }

  /* 5. GUÍA DE LA NOCHE: el conteo de Quito 2023 (el primero no ganó) y a qué hora se supo */
  var Q = { x: EN ? ["20:00|first update", "22:00|40% counted", "22:55|57%", "23:45|72%", "00:20|84%", "Monday|99.8%"] : ["20:00|primer corte", "22:00|40 % de actas", "22:55|57 %", "23:45|72 %", "00:20|84 %", "Lunes|99,8 %"],
    s: [{ n: "Pabel Muñoz", c: "#1AA3C8", v: [23.61, 24.81, 25.06, 25.20, 25.19, 25.21] },
        { n: "Jorge Yunda", c: "#8E877B", v: [20.58, 22.06, 22.47, 22.35, 22.27, 22.20] },
        { n: "Pedro José Freile", c: "#0A0A0A", v: [23.67, 22.02, 22.06, 22.01, 22.00, 21.92] }] };
  function guia() {
    var W = 640, H = 300, L = 44, R = 150, T = 18, B = 46, lo = 20, hi = 26;
    var X = function (i) { return L + i * (W - L - R) / (Q.x.length - 1); }, Y = function (v) { return T + (hi - v) * (H - T - B) / (hi - lo); };
    var g = "";
    [20, 22, 24, 26].forEach(function (v) { g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="mg-eje"/><text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end" class="mg-num">' + v + PC + '</text>'; });
    Q.x.forEach(function (t, i) { var p = t.split("|"); g += '<text x="' + X(i) + '" y="' + (H - 24) + '" text-anchor="middle" class="mg-h">' + p[0] + '</text><text x="' + X(i) + '" y="' + (H - 9) + '" text-anchor="middle" class="mg-sub">' + p[1] + '</text>'; });
    var yFin = [0, 14, 30];   // separa las etiquetas del final para que no se pisen
    Q.s.forEach(function (s, k) {
      g += '<polyline fill="none" stroke="' + s.c + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" points="' + s.v.map(function (v, i) { return X(i) + "," + Y(v); }).join(" ") + '"/>';
      s.v.forEach(function (v, i) { g += '<circle cx="' + X(i) + '" cy="' + Y(v) + '" r="' + (i === 0 || i === s.v.length - 1 ? 6 : 4) + '" fill="' + s.c + '" stroke="#fff" stroke-width="2"/>'; });
      var u = s.v[s.v.length - 1], y = k === 0 ? Y(u) + 5 : Y(22.06) + yFin[k] - 4;
      g += '<text x="' + (W - R + 14) + '" y="' + y + '" class="mg-nom" fill="' + s.c + '">' + s.n + ' ' + num(u.toFixed(2)) + '</text>';
    });
    g += '<text x="' + (X(0) + 10) + '" y="' + (Y(23.67) - 12) + '" class="mg-nota">' + tx('Freile abre primero', 'Freile starts ahead') + '</text>';
    var horas = EN ? [["18:00", "The CNE promises first results between 6 and 6:30 p.m."], ["22:00", "In 2023, by this time Quito was at 40% of tally sheets and had already changed leaders."],
      ["23:45", "In 2023, with 72% of tally sheets, the big cities already showed a clear trend."], ["Monday", "Rural and remote areas come in late: the final result was known the next day."]]
      : [["18:00", "El CNE promete los primeros resultados entre las 18:00 y las 18:30."], ["22:00", "En 2023, a esta hora Quito iba en 40 % de actas y ya había cambiado de líder."],
      ["23:45", "En 2023, con 72 % de actas, las ciudades grandes ya tenían tendencia."], ["Lunes", "Lo rural y lo lejano llega tarde: el final se conoció al día siguiente."]];
    return '<section class="seccion mas-guia"><h2>' + tx('El que empieza primero no siempre gana', 'An early lead is no guarantee') + '</h2><p class="fr">' + tx('Quito, 2023: Pedro José Freile abrió el conteo adelante y terminó tercero. Por eso aquí nadie va «ganando» con pocas actas.', 'Quito, 2023: Pedro José Freile led the early count and finished third. That is why no one is “winning” here with few tally sheets in.') + '</p>' +
      '<div class="mg-caja"><figure class="mg-graf"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + tx('Conteo de la alcaldía de Quito en 2023, corte a corte', 'Quito mayoral count in 2023, update by update') + '">' + g + '</svg>' +
      '<figcaption class="mas-fuente">' + tx('Fuente: cortes del CNE recogidos por Expreso, El Comercio y El Telégrafo la noche del 5 de febrero de 2023.', 'Source: CNE updates compiled by Expreso, El Comercio and El Telégrafo on the night of Feb. 5, 2023.') + '</figcaption></figure>' +
      '<div class="mg-horas"><span class="ba mas-kick">' + tx('¿A qué hora se sabe?', 'When will we know?') + '</span>' + horas.map(function (h) { return '<div class="mg-h1"><span class="an">' + h[0] + '</span><p>' + h[1] + '</p></div>'; }).join("") + '</div></div></section>';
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
    var fmt = function (n) { return n.toLocaleString(EN ? "en-US" : "es-EC"); };
    var elec = function (l) { return l.reduce(function (s, m) { return s + (m.e || 0); }, 0); };
    var eTot = elec(con) || 1;
    // 1) dónde va primero cada uno
    var multi = BLOQ.map(function (b) {
      var suyos = con.filter(function (m) { return A[m.k] === b; });
      if (!suyos.length) return "";
      var pct = Math.round(100 * elec(suyos) / eTot);
      return '<figure class="mm-uno"><div class="mm-tit"><span class="mm-pun" style="background:' + col(b) + '"></span><b class="ba">' + esc(d.etiquetas[b]) + '</b></div>' +
        miniMapa(function (m) { return A[m.k] === b ? col(b) : (A[m.k] ? TENUE : "#F4F2ED"); }, tx("Cantones donde va primero ", "Cantons where the leader is ") + d.etiquetas[b]) +
        '<figcaption><span class="an">' + suyos.length + '</span> ' + tx('cantones', 'cantons') + '<br><small>' + pct + PC + tx(' de los electores ya contados', ' of voters already counted') + '</small></figcaption></figure>';
    }).join("");
    // 2) cambia de manos frente a 2023
    var camb = function (m) { return m.b23 && (A[m.k] !== m.b23 || m.b23 === "oficialismo"); };  // CREO 2023 y ADN hoy son partidos distintos
    var cambia = con.filter(camb);
    var mapaCambia = miniMapa(function (m) { return !A[m.k] ? "#F4F2ED" : (camb(m) ? col(A[m.k]) : "#CFC9BE"); }, tx("Cantones que cambian de manos frente a 2023", "Cantons changing hands vs. 2023"));
    // 3) el voto de Noboa en abril, esta noche
    var nob = con.filter(function (m) { return m.n25 === "oficialismo"; }), nobAdn = nob.filter(function (m) { return A[m.k] === "oficialismo"; });
    var mapaNob = miniMapa(function (m) { if (!A[m.k] || m.n25 !== "oficialismo") return "#F4F2ED"; return A[m.k] === "oficialismo" ? col("oficialismo") : "#B9A6CF"; }, tx("Cantones donde ganó Noboa en 2025: dónde ADN va primero esta noche", "Cantons Noboa won in 2025: where ADN leads tonight"));
    var tarjeta = function (kick, tit, mapa, ley, pie) {
      return '<figure class="mm-grande"><span class="ba mas-kick">' + kick + '</span><h3 class="an">' + tit + '</h3>' + mapa +
        '<div class="mm-ley">' + ley + '</div><figcaption class="fr">' + pie + '</figcaption></figure>';
    };
    var li = function (c, t) { return '<span><i style="background:' + c + '"></i>' + t + '</span>'; };
    return defsMapa() + '<section class="seccion mas-mapas"><span class="ba mas-kick">' + (d.cerrado ? tx('Resultados del CNE · ', 'CNE results · ') + num(d.actas_promedio || 0) + tx(' % de actas en promedio', '% of tally sheets on average') : tx('Corte de las ', 'Update at ') + esc(d.hora || "") + ' · ' + num(d.actas_promedio || 0) + tx(' % de actas en promedio', '% of tally sheets on average')) + '</span>' +
      '<h2>' + tx('La noche en mapas', 'The night in maps') + '</h2><p class="fr">' + (d.cerrado ? tx('Cada cantón se pinta con quien quedó primero según el CNE. La proclamación de cada autoridad la hace el CNE.', 'Each canton is colored by whoever finished first according to the CNE. The CNE officially declares each winner.') : tx('Cada cantón se pinta con quien va primero según el CNE. Con pocas actas el color puede cambiar: es una foto del conteo, no un resultado.', 'Each canton is colored by whoever leads according to the CNE. With few tally sheets in, the color can change: it is a snapshot of the count, not a result.')) + '</p>' +
      '<div class="mm-multi">' + multi + '</div>' +
      '<div class="mm-tres">' +
      tarjeta(tx("Frente a 2023", "Compared with 2023"), fmt(cambia.length) + tx(" cantones cambian de color", " cantons change color"), mapaCambia,
        li("#CFC9BE", tx("Se mantiene", "Unchanged")) + li("#F4F2ED;border:1px solid #CFC9BE", tx("Sin votos aún", "No votes yet")),
        tx("Con color, quien va primero donde en 2023 ganó otro. En gris, donde repite el mismo partido o alianza. Donde ganó CREO en 2023 y hoy va ADN cuenta como cambio: son partidos distintos.", "In color, the leader where someone else won in 2023. In gray, where the same party or alliance repeats. Where CREO won in 2023 and ADN leads now counts as a change: they are different parties.")) +
      tarjeta(tx("El voto de Noboa", "The Noboa vote"), EN ? "ADN leads in " + nobAdn.length + " of " + nob.length : "ADN va primero en " + nobAdn.length + " de los " + nob.length, mapaNob,
        li(col("oficialismo"), tx("ADN va primero", "ADN leads")) + li("#B9A6CF", tx("Va primero otro", "Someone else leads")),
        tx("Solo los cantones donde Daniel Noboa ganó la presidencial de abril de 2025 y que ya tienen votos.", "Only cantons where Daniel Noboa won the April 2025 presidential runoff and that already have votes.")) +
      '</div></section>';
  }

  /* 7. AL ESTILO SÁNCHEZ ERAZO (Andersson, 30-nov 01:20: «róbate mucho de lo que hace y adáptalo»).
     Datos: datos-mas2.js (web/datos_mas2.py, del txt del CNE para medios + histórico 2014-2023). */
  function M2() { return window.MAS2; }
  var ORDEN_B = ["oficialismo", "correismo", "psc", "pk", "local"];
  function barras(cuenta, total, et) {
    var d = D();
    return ORDEN_B.filter(function (b) { return cuenta[b]; }).sort(function (a, b) { return (b === "local" ? -1 : cuenta[b]) - (a === "local" ? -1 : cuenta[a]); }).map(function (b) {
      var p = Math.round(100 * cuenta[b] / total);
      return '<div class="se-fila"><span class="se-nom ba">' + esc((et || d.etiquetas)[b]) + '</span><span class="se-barra"><i style="width:' + p + '%;background:' + d.colores[b] + (b === "local" ? ";background-image:repeating-linear-gradient(135deg,transparent 0 4px,rgba(255,255,255,.45) 4px 7px)" : "") + '"></i></span>' +
        '<b class="an se-pct">' + p + PC + '</b><small class="se-de">' + cuenta[b] + tx(' de ', ' of ') + total + '</small></div>';
    }).join("");
  }
  function mapaProv(f) {
    var d = D();
    return '<svg viewBox="0 0 900 640" role="img" aria-label="' + tx('Mapa de prefecturas', 'Map of prefectures') + '">' + (d.provincias || []).map(function (v, i) {
      return '<path d="' + (v.d || v) + '" fill="' + f(String(i + 1)) + '" stroke="#fff" stroke-width="1.5"><title>' + esc(v.n || "") + '</title></path>'; }).join("") + '</svg>';
  }
  function reparto() {
    var m2 = M2(), d = D(); if (!m2) return "";
    var P = m2.prefecturas, cp = {}, np = 0, ca = {}, na = 0, ct = {}, nt = 0;
    Object.keys(P).forEach(function (k) { if (P[k].b) { cp[P[k].b] = (cp[P[k].b] || 0) + 1; np++; } });
    Object.keys(m2.alcaldias).forEach(function (k) { var a = m2.alcaldias[k]; if (!a.b) return; ct[a.b] = (ct[a.b] || 0) + 1; nt++; if (a.cap) { ca[a.b] = (ca[a.b] || 0) + 1; na++; } });
    var mapaP = mapaProv(function (c) { return P[c] && P[c].b ? d.colores[P[c].b] : "#ECE8E0"; });
    if (EN) return '<section class="seccion se-rep"><span class="ba mas-kick">CNE count · ' + esc(m2.hora) + '</span><h2>Who leads, by the numbers</h2>' +
      '<p class="fr">' + esc(d.etiquetas.oficialismo) + ' leads in <b>' + (cp.oficialismo || 0) + ' of ' + np + ' prefectures</b> and in <b>' + (ca.oficialismo || 0) + ' of ' + na + ' provincial-capital mayoral races</b>. Correísmo leads in ' + (cp.correismo || 0) + (cp.correismo === 1 ? ' prefecture and ' : ' prefectures and ') + (ca.correismo || 0) + (ca.correismo === 1 ? ' capital.' : ' capitals.') + ' No one has won yet: this is who is ahead.</p>' +
      '<div class="se-dos"><figure class="se-mapa">' + mapaP + '<figcaption class="mas-fuente">Prefectures: colored by the leader in each province. Galápagos does not elect a prefect.</figcaption></figure><div>' +
      '<h3 class="ba se-sub">Prefectures · of ' + np + '</h3>' + barras(cp, np) +
      '<h3 class="ba se-sub">Provincial-capital mayors · of ' + na + '</h3>' + barras(ca, na) +
      '<h3 class="ba se-sub">All mayoral races · of ' + nt + '</h3>' + barras(ct, nt) +
      '<p class="mas-fuente">“' + esc(d.etiquetas.local) + '” groups the alliances and movements of each province or canton. Source: CNE, results for media.</p></div></div></section>';
    return '<section class="seccion se-rep"><span class="ba mas-kick">Conteo del CNE · ' + esc(m2.hora) + '</span><h2>Quién va primero, contado</h2>' +
      '<p class="fr">' + esc(d.etiquetas.oficialismo) + ' va primero en <b>' + (cp.oficialismo || 0) + ' de las ' + np + ' prefecturas</b> y en <b>' + (ca.oficialismo || 0) + ' de las ' + na + ' alcaldías de capitales</b>. El correísmo, en ' + (cp.correismo || 0) + (cp.correismo === 1 ? ' prefectura y ' : ' prefecturas y ') + (ca.correismo || 0) + (ca.correismo === 1 ? ' capital.' : ' capitales.') + ' Nadie gana todavía: es quién va primero.</p>' +
      '<div class="se-dos"><figure class="se-mapa">' + mapaP + '<figcaption class="mas-fuente">Prefecturas: el color de quien va primero en cada provincia. Galápagos no elige prefecto.</figcaption></figure><div>' +
      '<h3 class="ba se-sub">Prefecturas · de ' + np + '</h3>' + barras(cp, np) +
      '<h3 class="ba se-sub">Alcaldías de capitales · de ' + na + '</h3>' + barras(ca, na) +
      '<h3 class="ba se-sub">Todas las alcaldías · de ' + nt + '</h3>' + barras(ct, nt) +
      '<p class="mas-fuente">«Locales» junta alianzas y movimientos de cada provincia o cantón. Fuente: CNE, resultados para medios.</p></div></div></section>';
  }
  function antesHoy() {
    var d = D(), A = d.ahora || {}; if (!Object.keys(A).length) return "";
    var con = d.mapa.filter(function (m) { return A[m.k]; });
    var n25 = function (b) { return con.filter(function (m) { return m.n25 === b; }).length; };
    var hoy = function (b) { return con.filter(function (m) { return A[m.k] === b; }).length; };
    var filas = [["oficialismo", "Noboa → ADN"], ["correismo", tx("Luisa González → correísmo", "Luisa González → Correísmo")], ["psc", "PSC"], ["pk", "Pachakutik"], ["local", tx("Movimientos locales", "Local movements")]].map(function (x) {
      var a = n25(x[0]), h = hoy(x[0]); if (!a && !h) return "";
      return '<div class="se-fila se-ah"><span class="se-nom ba"><i class="se-pun" style="background:' + d.colores[x[0]] + '"></i>' + x[1] + '</span><b class="an se-num">' + a + '</b><span class="an se-fle">→</span><b class="an se-num">' + h + '</b></div>';
    }).join("");
    var izq = mapaMini(function (m) { return m.n25 ? d.colores[m.n25] : "#ECE8E0"; }), der = mapaMini(function (m) { return A[m.k] ? d.colores[A[m.k]] : "#ECE8E0"; });
    return '<section class="seccion se-ah-s"><span class="ba mas-kick">' + tx('Abril de 2025 frente a hoy', 'April 2025 vs. now') + '</span><h2>' + tx('Dónde ganó Noboa y quién va primero hoy', 'Where Noboa won and who leads now') + '</h2>' +
      '<p class="fr">' + (EN ? 'In the April presidential runoff, Noboa won <b>' + n25("oficialismo") + '</b> of these ' + con.length + ' cantons. Now ADN leads the mayoral race in <b>' + hoy("oficialismo") + '</b>. Presidential votes do not carry over to mayoral races on their own.'
        : 'En la presidencial de abril, Noboa ganó en <b>' + n25("oficialismo") + '</b> de estos ' + con.length + ' cantones. Hoy ADN va primero para alcalde en <b>' + hoy("oficialismo") + '</b>. El voto por presidente no se pasa solo a la alcaldía.') + '</p>' +
      '<div class="se-tres"><figure><span class="ba se-sub">' + tx('Presidencial 2025', '2025 presidential') + '</span>' + izq + '</figure><div class="se-tabla"><div class="se-fila se-cab"><span></span><small class="ba">2025</small><span></span><small class="ba">' + tx('Hoy', 'Now') + '</small></div>' + filas + '</div>' +
      '<figure><span class="ba se-sub">' + tx('Alcaldías hoy', 'Mayors now') + '</span>' + der + '</figure></div>' +
      '<p class="mas-fuente">' + tx('Cantones donde ganó cada uno en abril de 2025 → cantones donde va primero hoy. Fuente: CNE.', 'Cantons each won in April 2025 → cantons where each leads now. Source: CNE.') + '</p></section>';
  }
  function mapaMini(f) {
    var d = D();
    return '<svg viewBox="0 0 900 640" aria-hidden="true">' + d.mapa.map(function (m) { return '<use href="#mmc-' + m.k + '" fill="' + f(m) + '"/>'; }).join("") + '<use href="#mm-provs" class="mm-provs"/></svg>';
  }
  function nulo() {
    var m2 = M2(); if (!m2) return "";
    var P = Object.keys(m2.prefecturas).map(function (k) { return m2.prefecturas[k]; }).filter(function (p) { return p.nulo["2026"] != null; })
      .sort(function (a, b) { return b.e - a.e; });
    if (!P.length) return "";
    var AN = ["2014", "2019", "2023", "2026"], W = 260, H = 110, L = 26, R = 46, T = 10, B = 20, hi = 24;
    var X = function (i) { return L + i * (W - L - R) / 3; }, Y = function (v) { return T + (hi - Math.min(v, hi)) * (H - T - B) / hi; };
    var linea = function (p) { return AN.map(function (a, i) { return p.nulo[a] == null ? "" : X(i) + "," + Y(p.nulo[a]); }).join(" "); };
    var fondo = P.map(function (p) { return '<polyline points="' + linea(p) + '" class="sn-gris"/>'; }).join("");
    var sube = P.filter(function (p) { return p.nulo["2026"] > p.nulo["2023"]; }).length;
    var porN = P.slice().sort(function (a, b) { return b.nulo["2026"] - a.nulo["2026"]; }), alto = porN[0], bajo = porN[porN.length - 1];
    var panel = function (p) {
      var u = p.nulo["2026"], d23 = u - p.nulo["2023"];
      return '<figure class="sn-p"><figcaption><b class="ba">' + esc(p.n) + '</b><span class="an" style="color:' + (d23 > 0 ? "#8E1B1E" : "#0A0A0A") + '">' + num(u.toFixed(1)) + PC + '</span><small>' + (d23 > 0 ? "▲ " : "▼ ") + num(Math.abs(d23).toFixed(1)) + tx(' frente a 2023', ' vs. 2023') + '</small></figcaption>' +
        '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + tx('Voto nulo para prefecto en ', 'Null vote for prefect in ') + esc(p.n) + tx(', 2014 a 2026', ', 2014 to 2026') + '">' +
        [0, 10, 20].map(function (v) { return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="sn-eje"/><text x="' + (L - 4) + '" y="' + (Y(v) + 3) + '" text-anchor="end" class="sn-t">' + v + '</text>'; }).join("") +
        AN.map(function (a, i) { return '<text x="' + X(i) + '" y="' + (H - 4) + '" text-anchor="middle" class="sn-t">' + a + '</text>'; }).join("") +
        fondo + '<polyline points="' + linea(p) + '" class="sn-l"/>' + AN.map(function (a, i) { return p.nulo[a] == null ? "" : '<circle cx="' + X(i) + '" cy="' + Y(p.nulo[a]) + '" r="' + (i === 3 ? 4.5 : 3) + '" class="sn-c"/>'; }).join("") + '</svg></figure>';
    };
    if (EN) return '<section class="seccion se-nulo"><span class="ba mas-kick">Null vote for prefect · 2014 to 2026</span><h2>Where the most ballots were spoiled</h2>' +
      '<p class="fr">The null vote rose in <b>' + sube + ' of ' + P.length + '</b> provinces compared with 2023. The highest is in <b>' + esc(alto.n) + '</b>, at ' + num(alto.nulo["2026"].toFixed(1)) + '%; the lowest, in ' + esc(bajo.n) + ', at ' + num(bajo.nulo["2026"].toFixed(1)) + '%.</p>' +
      '<p class="mas-fuente">As % of ballots cast · from the province with the most voters to the fewest · in gray, the other provinces</p>' +
      '<div class="sn-grilla">' + P.map(panel).join("") + '</div>' +
      '<p class="mas-fuente">Source: CNE. 2014, 2019 and 2023: official results. 2026: CNE media count as of ' + esc(m2.hora) + ', still partial.</p></section>';
    return '<section class="seccion se-nulo"><span class="ba mas-kick">Voto nulo para prefecto · 2014 a 2026</span><h2>Dónde se anuló más el voto</h2>' +
      '<p class="fr">El voto nulo sube en <b>' + sube + ' de las ' + P.length + '</b> provincias frente a 2023. El más alto es el de <b>' + esc(alto.n) + '</b>, con ' + num(alto.nulo["2026"].toFixed(1)) + ' %; el más bajo, el de ' + esc(bajo.n) + ', con ' + num(bajo.nulo["2026"].toFixed(1)) + ' %.</p>' +
      '<p class="mas-fuente">En % de los votos emitidos · de la provincia con más electores a la de menos · en gris, las demás provincias</p>' +
      '<div class="sn-grilla">' + P.map(panel).join("") + '</div>' +
      '<p class="mas-fuente">Fuente: CNE. 2014, 2019 y 2023: resultados oficiales. 2026: conteo para medios de las ' + esc(m2.hora) + ', todavía parcial.</p></section>';
  }

  function pintar() {
    var a = document.getElementById("mas-1"), b = document.getElementById("mas-2");
    if (a) a.innerHTML = participacion();
    // 30-nov (Andersson): «La noche en mapas» va también en la portada del sitio (embed)
    var mm = document.getElementById("mas-mapas"), hayMapas = false;
    if (mm) { var h = mapas(); mm.innerHTML = h ? reparto() + h + antesHoy() + comparador() + nulo() : ""; hayMapas = !!h; }
    if (hayMapas) { var c0 = mm.querySelector(".mc-caja"), r0 = mm.querySelector(".mc-rango");
      if (r0) r0.oninput = function () { corte = +r0.value; c0.style.setProperty("--c", corte + "%"); }; }
    if (!b || window.EMBED) return;   // en la portada del sitio, del resto solo va la participación
    var abierto = b.querySelector(".mv-grilla") && !b.querySelector(".mv-grilla").dataset.corto;
    b.innerHTML = votaron() + postales() + (hayMapas ? "" : comparador()) + (N.CONTEO ? "" : guia());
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
