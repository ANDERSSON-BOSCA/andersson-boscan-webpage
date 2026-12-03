/* Noche electoral · Boscán & La Moni. Lee window.ELECCIONES (web/datos.js) y dibuja cada bloque. Sin librerías. */
(function () {
  const D = window.ELECCIONES;
  const CLARO = new Set(["correismo", "psc"]);
  const col = b => D.colores[b] || D.colores.local;
  const tin = b => (CLARO.has(b) ? "#0A0A0A" : "#F4F2ED");
  const num = (x, d = 1) => (x == null ? "–" : Number(x).toFixed(d).replace(".", ","));
  const miles = n => Number(n).toLocaleString("es-EC").replace(/,/g, ".");
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ESTADO = { muy_temprano: "Muy temprano", va_primero: "Va primero", renido: "Reñido", tendencia: "Tendencia", sin_datos: "Sin datos" };
  const $ = (s, r = document) => r.querySelector(s);
  const estadoDe = p => (p.final ? "Ganó" : p.irreversible ? "Irreversible" : ESTADO[p.estado] || "");

  /* contador que sube */
  function contar(el) {
    const fin = parseFloat(el.dataset.num), dec = el.dataset.dec ? +el.dataset.dec : 1, suf = el.dataset.suf || "";
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = num(fin, dec) + suf; return; }
    const t0 = performance.now();
    const paso = t => { const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3);
      el.textContent = num(fin * e, dec) + suf; if (k < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  }
  const animar = r => r.querySelectorAll("[data-num]").forEach(contar);

  /* sello con la hora */
  let CONTEO = D.momento === "conteo";
  // 2-dic (Andersson): las elecciones terminaron; nada de «en vivo», «corte de las…» ni «hasta ahora»
  const CERRADO = !!D.cerrado;
  function sello(el) {
    if (D.momento === "espera") { el.innerHTML = `<div class="sello" role="img" aria-label="Urnas cerradas"><span class="ba">17:00 · urnas cerradas</span><span class="an">Esperando</span><span class="ba">Datos desde 19:00</span></div>`;
      el.querySelector(".an").style.fontSize = "2.6rem"; return; }
    if (!CONTEO) { el.innerHTML = `<div class="sello" role="img" aria-label="Hoy se vota"><span class="ba">Domingo 29 nov</span><span class="an">Hoy se vota</span><span class="ba">Urnas hasta las 17:00</span></div>`;
      el.querySelector(".an").style.fontSize = "2.6rem"; return; }
    if (CERRADO) { el.innerHTML = `<div class="sello" role="img" aria-label="Resultado final"><span class="ba">Seccionales 29N</span><span class="an">Final</span><span class="ba">Datos del CNE</span></div>`; return; }
    el.innerHTML = `<div class="sello" role="img" aria-label="Corte de las ${D.hora}"><span class="ba">Corte de las</span><span class="an">${D.hora}</span><span class="ba">Actas ${Math.round(D.actas_promedio)} %</span></div>`;
  }

  /* definidas y por definir */
  function definidas(el) {
    if (!CONTEO) { el.innerHTML = `<div class="definidas"><b>0</b><span class="ba" style="font-size:1.1rem">de ${D.plazas.length} plazas con resultados</span><div class="tira" aria-hidden="true"><span style="flex:1;background:repeating-linear-gradient(135deg,#DCD8CF 0 8px,#E9E5DC 8px 16px)"></span></div><span class="ba" style="font-size:1.1rem">0 % de actas · datos del CNE desde las 19:00</span></div>`; return; }
    const irr = D.plazas.filter(p => p.irreversible).length, tot = D.plazas.length;
    const tira = D.plazas.filter(p => p.irreversible).map(p => `<span style="flex:1;background:${col(p.cands[0]?.b)}"></span>`).join("") +
      `<span style="flex:${tot - irr};background:repeating-linear-gradient(135deg,#DCD8CF 0 8px,#E9E5DC 8px 16px)"></span>`;
    el.innerHTML = `<div class="definidas"><b>${irr}</b><span class="ba" style="font-size:1.1rem">de ${tot} ${CERRADO ? "definidas" : "con tendencia irreversible"}</span><div class="tira" aria-hidden="true">${tira}</div><span class="ba" style="font-size:1.1rem">${tot - irr} ${CERRADO ? "se deciden en el escrutinio" : "abiertas"}</span></div>`;
  }

  /* marcador por movimiento */
  let filtroBloque = null;
  function marcador(el, alAlternar) {
    // antes del conteo: todo el país en 2023 (221 alcaldías + 23 prefecturas); en el conteo: las 19 plazas que se leen del CNE
    const nac = m => (m.nac_a || 0) + (m.nac_p || 0), hayNac = D.marcador.some(m => m.nac_a != null);
    // 30-nov (Andersson): en el conteo, «¿Quién va ganando?» cuenta TODAS las plazas en juego (221 alcaldías + 23 prefecturas),
    // con la RC y sus alianzas. Sale de datos-mas2.js; lo de 2023 es el total nacional (nac_a + nac_p).
    const M2 = window.MAS2, TODAS = CONTEO && M2 && M2.alcaldias;
    let totPlazas = 0;
    if (TODAS) {
      const cu = {}, elecK = Object.fromEntries(D.mapa.map(m => [String(m.k), m.e || 0])), elecT = D.mapa.reduce((t, m) => t + (m.e || 0), 0) || 1;
      Object.entries(M2.alcaldias).forEach(([k, x]) => { if (!x.b || !elecK[k]) return; const c = cu[x.b] = cu[x.b] || { a: 0, p: 0, e: 0 }; c.a++; c.e += elecK[k]; totPlazas++; });
      Object.values(M2.prefecturas || {}).forEach(x => { if (!x.b) return; const c = cu[x.b] = cu[x.b] || { a: 0, p: 0, e: 0 }; c.p++; totPlazas++; });
      D.marcador.forEach(m => { const c = cu[m.b] || { a: 0, p: 0, e: 0 }; m.n = c.a + c.p; m.ciu = c.a; m.pre = c.p; m.padron = Math.round(1000 * c.e / elecT) / 10; m.antes = nac(m); });
    }
    const val = m => CONTEO ? m.n : hayNac ? nac(m) : m.antes;
    const filas = D.marcador.filter(m => CONTEO ? !m.solo_antes && (m.n || m.antes || m.b === "oficialismo") : (val(m) || m.b === "oficialismo")).sort((a, b) => val(b) - val(a)), tope = Math.max(1, ...filas.map(val));
    const colM = m => m.b === "creo" ? "#9A958B" : col(m.b);
    // barras horizontales de verdad: el largo de la barra es proporcional al valor (la que más gana, la más larga)
    el.innerHTML = `<div class="marcador">${filas.map(m => {
      const v = val(m), w = (100 * v / tope).toFixed(1), dif = m.n - m.antes, txt = dif ? (dif > 0 ? "+" : "") + dif : "=";
      const det = CONTEO && TODAS ? `${m.ciu} ${m.ciu === 1 ? "alcaldía" : "alcaldías"} · ${m.pre} ${m.pre === 1 ? "prefectura" : "prefecturas"} · ${num(m.padron)} % de los electores`
        : CONTEO ? `${m.ciu} ciudades · ${m.pre} prefecturas · ${num(m.padron)} % del padrón`
        : m.b === "oficialismo" && !v ? "primera vez en seccionales"
        : !hayNac ? "de las 19 plazas ganó en 2023"
        : `${m.nac_a} ${m.nac_a === 1 ? "alcaldía" : "alcaldías"}` + (m.nac_p ? ` · ${m.nac_p} ${m.nac_p === 1 ? "prefectura" : "prefecturas"}` : "") + (m.b === "creo" ? " · gobierno de Lasso" : "");
      return `<button class="fila" data-b="${m.b}" aria-pressed="false" aria-label="${esc(m.et)}: ${v} ${CONTEO ? "plazas" : "alcaldías y prefecturas"}">
        <span class="cara" style="background:${colM(m)}">${m.cara ? `<img src="${m.cara}" alt="">` : ""}</span>
        <span class="fila-der"><span class="fila-txt"><span class="ba">${esc(m.et)}</span><small>${det}</small>${CONTEO ? `<span class="dif" title="contra 2023">${txt}</span>` : ""}</span>
        <span class="pista"><i style="width:${w}%;background:${colM(m)}"></i><b class="an">${v}</b></span></span></button>`; }).join("")}</div>`;
    el.querySelectorAll(".fila").forEach(b => b.dataset.b !== "creo" && b.addEventListener("click", () => {
      filtroBloque = filtroBloque === b.dataset.b ? null : b.dataset.b;
      el.querySelectorAll(".fila").forEach(x => x.setAttribute("aria-pressed", x.dataset.b === filtroBloque));
      alAlternar && alAlternar(filtroBloque);
    }));
    animar(el);
  }

  // partido o alianza, corto: va SIEMPRE debajo del nombre (Andersson, 28-nov)
  const orgCorto = (o, n = 24) => { let t = String(o || "").split(",")[0].trim(); if (/^alianza /i.test(t)) t = t.slice(8); return t.length <= n ? t : t.slice(0, n - 1) + "…"; };
  /* tarjetas de las 19 plazas */
  const FILTROS = { todas: () => true, alcaldias: p => p.dig === "Alcaldía", prefecturas: p => p.dig === "Prefectura",
    renidas: p => p.estado === "renido", irreversibles: p => p.irreversible, cambian: p => p.cands[0] && p.cands[0].b !== p.b23 };
  function tarjetas(el, filtro = "todas") {
    el.innerHTML = `<div class="tarjetas">${D.plazas.map(p => {
      const c = p.cands[0] || { b: "local", pct: 0, ap: "" };
      if (!CONTEO) { const ok = FILTROS[filtro](p) && (!filtroBloque || p.b23 === filtroBloque);
        return `<button class="tarjeta previa${ok ? "" : " apagada"}" data-id="${p.id}" style="background:#FFFFFF;color:#0A0A0A;border-top:10px solid ${col(p.b23)}">
          <span class="dig ba">${p.dig}</span><span class="nom an">${esc(p.nombre)}</span>
          <span class="caras">${p.cands.slice(0, 3).map(k => k.foto ? `<img src="${k.foto}" alt="${esc(k.n)}" style="border-bottom:6px solid ${col(k.b)}">` : "").join("")}</span>
          <span class="ap" style="font-weight:600;font-size:.85rem">En 2023: ${esc(p.gano23)} · ${D.etiquetas[p.b23]}</span></button>`; }
      const fondo = col(c.b), t = tin(c.b);
      const ok = FILTROS[filtro](p) && (!filtroBloque || c.b === filtroBloque);
      const c2 = p.cands[1];
      if (p.estado === "renido" && c2) {   // reñido: los dos, mismo tamaño, fondo partido (Andersson, 28-nov)
        return `<button class="tarjeta renida${ok ? "" : " apagada"}" style="background:linear-gradient(100deg,${fondo} 50%,${col(c2.b)} 50%);color:#F4F2ED" data-id="${p.id}" aria-label="${esc(p.dig)} de ${esc(p.nombre)}, reñido: ${esc(c.ap)} ${num(c.pct)} %, ${esc(c2.ap)} ${num(c2.pct)} %">
          <span class="dos">${[c, c2].map(k => k.foto ? `<img src="${k.foto}" alt="">` : "<i></i>").join("")}</span>
          <span class="dig ba">${p.dig} · reñido</span><span class="nom an">${esc(p.nombre)}</span>
          <span class="par ba"><span>${esc(c.ap)} ${num(c.pct)}%<small>${esc(orgCorto(c.org, 16))}</small></span><span>${esc(c2.ap)} ${num(c2.pct)}%<small>${esc(orgCorto(c2.org, 16))}</small></span></span></button>`;
      }
      return `<button class="tarjeta${ok ? "" : " apagada"}" style="background:${fondo};color:${t}" data-id="${p.id}" aria-label="${esc(p.dig)} de ${esc(p.nombre)}: ${esc(c.ap)} ${num(c.pct)} %">
        ${c.foto ? `<img src="${c.foto}" alt="">` : ""}<span class="dig ba">${p.dig}</span><span class="nom an">${esc(p.nombre)}</span>
        <span class="pct an" data-num="${c.pct}" data-suf="%" style="-webkit-text-stroke:7px ${fondo}">${num(c.pct)}%</span>
        <span class="ap ba">${esc(c.ap)}<small class="org">${esc(orgCorto(c.org, 20))}</small></span><span class="estado">${estadoDe(p)}</span></button>`; }).join("")}</div>`;
    el.querySelectorAll(".tarjeta").forEach(b => b.addEventListener("click", () => abrir(b.dataset.id)));
    animar(el);
  }

  /* mapa por cantón */
  const MODOS = {
    ahora: { t: "Alcaldías", f: m => (D.ahora || {})[m.k] },
    // 30-nov (Andersson): en la portada van «Alcaldías, Prefecturas y Aquí cambian de manos»
    pref: { t: "Prefecturas", prov: true, f: c => ((window.MAS2 || {}).prefecturas || {})[c] && window.MAS2.prefecturas[c].b },
    b23: { t: "Alcaldías 2023", f: m => m.b23 },
    n25: { t: "Presidencial 2025", f: m => m.n25 },
    // CREO (2023) y ADN (hoy) son partidos distintos: donde ganó CREO y hoy va ADN también cambia de manos
    cambios: { t: "Aquí cambian de manos", f: m => (D.ahora[m.k] && m.b23 && (D.ahora[m.k] !== m.b23 || m.b23 === "oficialismo") ? D.ahora[m.k] : null) }
  };
  // en 2023 el gobierno era de Lasso (CREO): el morado de ese año no es ADN
  const ETQ = modo => modo === "b23" ? Object.assign({}, D.etiquetas, { oficialismo: "CREO (gobierno en 2023)", correismo: "RC (correísmo)" })
    : modo === "n25" ? { oficialismo: "Noboa", correismo: "Luisa González (correísmo)" } : D.etiquetas;
  // 30-nov (Andersson): «que se pueda ver en formato lista también, no solo en formato mapa»
  let verLista = false;
  // marca del conteo: «gano», «irreversible» o «renida» (menos de 3 puntos), de datos-mas2.js
  const MA = () => ((window.MAS2 || {}).alcaldias) || {}, MP = () => ((window.MAS2 || {}).prefecturas) || {};
  const ETM = { gano: "Ganó", irreversible: "Irreversible", renida: "Reñida" };
  const tag = (x, extra) => x && x.marca ? ` <span class="lm-m lm-${x.marca}" title="${x.marca === "renida" ? "Menos de 3 puntos entre los dos primeros" : x.marca === "gano" ? "Tendencia irreversible con 99,5 % de actas o más" : "La ventaja ya es mayor que lo que falta por contar"}">${ETM[x.marca]}${x.marca === "renida" && x.margen != null ? " · " + num(x.margen) + " pts" : ""}</span>` : "";
  const RAYAS = `<defs><pattern id="rayas" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="none"/><line x1="0" y1="0" x2="0" y2="7" stroke="#C8102E" stroke-width="3"/></pattern></defs>`;
  const LEY_R = `<span><i style="background:repeating-linear-gradient(45deg,#C8102E 0 2px,#fff 2px 5px);outline:1px solid #C8102E"></i>Reñida: menos de 3 puntos</span>`;
  const pill = (b, t) => b ? `<span class="pastilla" style="background:${col(b)};color:${tin(b)}">${esc(t || D.etiquetas[b])}</span>` : `<span class="pastilla" style="background:#DCD8CF;color:#0A0A0A">Sin datos</span>`;
  function listaHTML(modo) {
    const A = ((window.MAS2 || {}).alcaldias) || {}, P = ((window.MAS2 || {}).prefecturas) || {};
    let filas = [], cab = "";
    if (modo === "pref") {
      cab = "<th>Provincia</th><th>Va primero</th><th>Movimiento</th>";
      filas = (D.provincias || []).map((v, i) => [String(i + 1), v.n || ""]).filter(([c]) => c !== "20").sort((a, b) => a[1].localeCompare(b[1], "es"))
        .map(([c, n]) => { const x = P[c] || {}; return `<tr data-b="${x.b || ""}" data-m="${x.marca || ""}"><td>${esc(n)}${tag(x)}</td><td>${esc(x.lider || "–")}${x.lpct ? ` <small>${num(x.lpct)} %</small>` : ""}</td><td>${pill(x.b)}</td></tr>`; });
    } else if (modo === "cambios") {
      cab = "<th>Cantón</th><th>2023</th><th></th><th>Hoy va primero</th>";
      filas = D.mapa.filter(m => MODOS.cambios.f(m)).sort((a, b) => b.e - a.e)
        .map(m => `<tr data-b="${D.ahora[m.k] || ""}" data-m="${(MA()[m.k] || {}).marca || ""}"><td>${esc(m.n)} <small>${esc(m.p)}</small>${tag(MA()[m.k])}</td><td>${pill(m.b23, ETQ("b23")[m.b23])}</td><td class="an">→</td><td>${pill(D.ahora[m.k])}${(A[m.k] || {}).lider ? ` <small>${esc(A[m.k].lider)}</small>` : ""}</td></tr>`);
    } else {
      cab = "<th>Cantón</th><th>Va primero</th><th>Movimiento</th>";
      filas = D.mapa.slice().sort((a, b) => a.p.localeCompare(b.p, "es") || a.n.localeCompare(b.n, "es"))
        .map(m => { const x = A[m.k] || {}; return `<tr data-b="${D.ahora[m.k] || ""}" data-m="${x.marca || ""}"><td>${esc(m.n)} <small>${esc(m.p)}</small>${tag(x)}</td><td>${esc(x.lider || "–")}${x.lpct ? ` <small>${num(x.lpct)} %</small>` : ""}</td><td>${pill(D.ahora[m.k])}</td></tr>`; });
    }
    const fil = `<div class="chips lm-fil" role="group" aria-label="Filtrar por movimiento"><button class="chip" data-f="" aria-pressed="true">Todos</button><button class="chip" data-f="renida" aria-pressed="false" style="border-color:#C8102E;color:#C8102E">Solo reñidas</button>${Object.keys(D.colores).map(b => `<button class="chip" data-f="${b}" aria-pressed="false"><i style="display:inline-block;width:.7em;height:.7em;background:${col(b)};margin-right:5px"></i>${esc(D.etiquetas[b])}</button>`).join("")}</div>`;
    return fil + `<input class="lm-busca" type="search" placeholder="Buscar cantón, provincia o nombre" aria-label="Buscar en la lista">
      <div class="lm-caja"><table class="lista-mapa"><thead><tr>${cab}</tr></thead><tbody>${filas.join("")}</tbody></table></div>
      <p class="mas-fuente" style="margin-top:8px"><b class="lm-cuenta">${filas.length}</b> de ${filas.length} filas · quién va primero según el CNE; los ganadores los proclama el CNE.</p>`;
  }
  function conLista(el, modo) {
    const bot = document.createElement("button");
    bot.className = "chip lm-boton"; bot.type = "button";
    const caja = document.createElement("div"); caja.className = "lm"; caja.innerHTML = listaHTML(modo);
    el.prepend(bot); el.appendChild(caja);
    const pon = () => { bot.textContent = verLista ? "Ver como mapa" : "Ver como lista"; bot.setAttribute("aria-pressed", verLista);
      el.querySelectorAll(".mapa, .leyenda").forEach(x => (x.style.display = verLista ? "none" : "")); caja.style.display = verLista ? "" : "none"; };
    bot.onclick = () => { verLista = !verLista; pon(); };
    const q = $(".lm-busca", caja);
    let fb = "";
    const filtra = () => { const v = q.value.trim().toLowerCase(); let n = 0;
      caja.querySelectorAll("tbody tr").forEach(tr => { const ok = (!v || tr.textContent.toLowerCase().includes(v)) && (!fb || (fb === "renida" ? tr.dataset.m === "renida" : tr.dataset.b === fb)); tr.style.display = ok ? "" : "none"; n += ok; });
      const cu = $(".lm-cuenta", caja); if (cu) cu.textContent = n; };
    q.oninput = filtra;
    caja.querySelectorAll(".lm-fil .chip").forEach(b => b.onclick = () => { fb = b.dataset.f; caja.querySelectorAll(".lm-fil .chip").forEach(x => x.setAttribute("aria-pressed", x === b)); filtra(); });
    pon();
  }
  function mapaProv(el) {
    const P = (window.MAS2 || {}).prefecturas || {};
    const svg = `<svg viewBox="0 0 900 640" role="img" aria-label="Mapa de Ecuador por provincia: quién va primero para prefecto">${RAYAS}${(D.provincias || []).map((v, i) => {
      const c = String(i + 1), b = MODOS.pref.f(c);
      return `<path d="${v.d || v}" fill="${c === "20" ? "#ECE8E0" : b ? col(b) : "#DCD8CF"}" stroke="#fff" stroke-width="1.6" data-c="${c}"></path>`; }).join("")}${(D.provincias || []).map((v, i) => (MP()[String(i + 1)] || {}).marca === "renida" ? `<path d="${v.d || v}" fill="url(#rayas)" pointer-events="none"></path>` : "").join("")}</svg>`;
    el.innerHTML = `<div class="mapa">${svg}<div class="globo" role="status"></div></div>
      <div class="leyenda">${Object.keys(D.colores).map(b => `<span><i style="background:${col(b)}"></i>${D.etiquetas[b]}</span>`).join("")}<span><i style="background:#ECE8E0"></i>Galápagos no elige prefecto</span>${LEY_R}</div>`;
    const globo = $(".globo", el), caja = $(".mapa", el);
    el.querySelectorAll("path[data-c]").forEach(p => {
      const c = p.dataset.c, x = P[c], n = (D.provincias[+c - 1] || {}).n || "";
      const ver = ev => { globo.innerHTML = `<b>Prefectura de ${esc(n)}</b>` + (x && x.lider ? `Va primero: ${esc(x.lider)} (${esc(D.etiquetas[x.b] || "")})` : "Sin datos"); const r = caja.getBoundingClientRect(); let px = ev.clientX - r.left + 14; if (px > r.width - 230) px -= 250; globo.style.left = px + "px"; globo.style.top = (ev.clientY - r.top + 14) + "px"; globo.style.display = "block"; };
      p.addEventListener("mousemove", ver); p.addEventListener("click", ver); p.addEventListener("mouseleave", () => (globo.style.display = "none"));
    });    conLista(el, "pref");
  }
  function mapa(el, modo = "ahora", lado) {
    if (MODOS[modo] && MODOS[modo].prov) return mapaProv(el);
    const et = ETQ(modo);
    const svg = `<svg viewBox="0 0 900 640" role="img" aria-label="Mapa de Ecuador por cantón: ${MODOS[modo].t}">${RAYAS}${D.mapa.map(m => {
      const b = MODOS[modo].f(m), sinDato = modo === "cambios" ? (D.ahora[m.k] ? "#B9B3A8" : "#DCD8CF") : "#DCD8CF";
      return `<path d="${m.d}" fill="${b ? col(b) : sinDato}" data-k="${m.k}" class="${modo === "cambios" && b ? "cambia" : ""}"></path>`; }).join("")}${modo === "ahora" || modo === "cambios" ? D.mapa.map(m => (MA()[m.k] || {}).marca === "renida" && (modo === "ahora" || MODOS.cambios.f(m)) ? `<path d="${m.d}" fill="url(#rayas)" pointer-events="none"></path>` : "").join("") : ""}<g class="provs" aria-hidden="true">${(D.provincias || []).map(v => `<path d="${v.d || v}"></path>`).join("")}</g></svg>`;
    el.innerHTML = `<div class="mapa">${svg}<div class="globo" role="status"></div></div>
      <div class="leyenda">${Object.keys(D.colores).filter(b => modo !== "n25" || b === "oficialismo" || b === "correismo").map(b => `<span><i style="background:${col(b)}"></i>${et[b]}</span>`).join("")}<span><i style="background:#DCD8CF"></i>Sin datos aún</span>${modo === "ahora" || modo === "cambios" ? LEY_R : ""}</div>`;
    const globo = $(".globo", el), caja = $(".mapa", el), por = Object.fromEntries(D.mapa.map(m => [m.k, m]));
    const mostrar = (ev, m) => {
      const ah = D.ahora[m.k];
      globo.innerHTML = `<b>${esc(m.n)}</b>${esc(m.p)} · ${miles(m.e)} electores<br>Hoy: ${ah ? D.etiquetas[ah] : "sin datos"}<br>Alcaldía 2023: ${ETQ("b23")[m.b23] || "–"} · Noboa 2025: ${num(m.nob)} %`;
      const r = caja.getBoundingClientRect(); let x = ev.clientX - r.left + 14, y = ev.clientY - r.top + 14;
      if (x > r.width - 230) x -= 250; globo.style.left = x + "px"; globo.style.top = y + "px"; globo.style.display = "block";
    };
    el.querySelectorAll("path[data-k]").forEach(p => {
      const m = por[p.dataset.k];
      p.addEventListener("mousemove", ev => mostrar(ev, m));
      p.addEventListener("click", ev => { mostrar(ev, m); ficha(m); });
      p.addEventListener("mouseleave", () => (globo.style.display = "none"));
    });
    if (modo === "ahora" || modo === "cambios") conLista(el, modo);
    if (lado) {
      const cambian = D.mapa.filter(m => MODOS.cambios.f(m)).sort((a, b) => b.e - a.e);
      const con = D.mapa.filter(m => D.ahora[m.k]).length;
      lado.innerHTML = `<div class="cifra" data-num="${cambian.length}" data-dec="0">${cambian.length}</div>
        <p class="fr" style="font-size:1.3rem;margin:4px 0 0">de ${con} cantones con datos cambian de manos contra 2023. Toca uno en el mapa.</p>
        <ul class="lista-cambios">${cambian.slice(0, 7).map(m => `<li><span class="ba" style="font-size:1.25rem;flex:1">${esc(m.n)}</span>
          <span class="pastilla" style="background:${col(m.b23)};color:${tin(m.b23)}">${D.etiquetas[m.b23]}</span><span class="an">→</span>
          <span class="pastilla" style="background:${col(D.ahora[m.k])};color:${tin(D.ahora[m.k])}">${D.etiquetas[D.ahora[m.k]]}</span></li>`).join("")}</ul>`;
      animar(lado);
    }
  }

  /* busca tu cantón */
  let fichaEl = null;
  // 30-nov (Andersson): la ficha abría siempre en Durán; ahora se escoge el cantón (lista o toque en el mapa)
  function escoge(m) {
    const ops = D.mapa.slice().sort((a, b) => a.n.localeCompare(b.n, "es"));
    return `<div class="ficha-escoge"><label class="ba" style="font-size:.9rem;letter-spacing:.1em">${m ? "Ver otro cantón" : "Escoge un cantón"}</label>
      <select aria-label="Escoge un cantón"><option value="">— Elegir —</option>${ops.map(x => `<option value="${x.k}"${m && x.k === m.k ? " selected" : ""}>${esc(x.n)} (${esc(x.p)})</option>`).join("")}</select></div>`;
  }
  function atarEscoge() {
    const s = fichaEl && $("select", fichaEl); if (!s) return;
    s.addEventListener("change", () => { const m = D.mapa.find(x => String(x.k) === s.value); if (m) ficha(m); });
  }
  function fichaVacia() {
    if (!fichaEl) return;
    fichaEl.style.background = "#F4F2ED"; fichaEl.style.color = "#0A0A0A";
    fichaEl.innerHTML = `<div class="an" style="font-size:clamp(1.6rem,3vw,2.4rem)">¿Cómo va tu cantón?</div>
      <p class="fr" style="margin:6px 0 0">Toca un cantón en el mapa o escógelo en la lista.</p>${escoge(null)}`;
    atarEscoge();
  }
  function ficha(m) {
    if (!fichaEl || !m) return;
    const ah = D.ahora[m.k] || "local";
    fichaEl.style.background = col(ah); fichaEl.style.color = tin(ah);
    fichaEl.innerHTML = `<div class="ba" style="font-size:1rem;letter-spacing:.14em">Alcaldía de ${esc(m.n)} · ${esc(m.p)} · ${miles(m.e)} electores</div>
      <div class="an" style="font-size:clamp(2.2rem,4vw,3.6rem);margin-top:6px">${D.ahora[m.k] ? D.etiquetas[ah] + " va primero" : "Aún sin datos"}</div>
      <div class="datos"><div><div class="an">${(ETQ("b23")[m.b23] || "–").split(" (")[0]}</div><small>ganó la alcaldía en 2023</small></div>
      <div><div class="an">${num(m.nob)} %</div><small>Noboa, abril de 2025</small></div>
      <div><div class="an">${num(m.nulo23)} %</div><small>nulo para alcalde en 2023</small></div></div>${escoge(m)}`;
    atarEscoge();
  }
  function busca(el, fichaCaja) {
    fichaEl = fichaCaja;
    el.innerHTML = `<label class="ba" for="canton" style="font-size:1rem;letter-spacing:.12em">Escribe tu cantón</label>
      <input id="canton" list="cantones" placeholder="Ej. Durán" autocomplete="off"><datalist id="cantones">${D.mapa.map(m => `<option value="${esc(m.n)}">`).join("")}</datalist>`;
    const inp = $("input", el);
    inp.addEventListener("input", () => { const v = inp.value.trim().toLowerCase(); const m = D.mapa.find(x => x.n.toLowerCase() === v); if (m) ficha(m); });
    fichaVacia();
  }

  /* relato (redactor cada 30 minutos) */
  function relato(el, corto) {
    const R = D.relato;
    if (!R) { el.innerHTML = `<div class="principal"><div><div class="ba" style="font-size:1rem;letter-spacing:.14em">Corte de las ${esc(D.hora)} · ${num(D.actas_promedio)} % de actas</div><h1>El conteo avanza</h1><p class="bajada">El relato de la noche se escribe cada media hora. Mientras tanto, «al minuto», las plazas y el mapa se actualizan solos con cada corte del CNE.</p></div></div>`; return; }
    const pl = D.plazas.find(p => p.id === R.principal.plaza) || D.plazas[0], c = pl.cands[0] || {};
    const ceja = `<div class="ba" style="font-size:1rem;letter-spacing:.14em">${CERRADO && R.ceja ? esc(R.ceja) : CONTEO ? `Actualizado ${esc(R.hora)} · ${num(R.actas_promedio)} % de actas en promedio` : R.modo === "jornada" ? `La jornada · ${esc(R.hora)}` : "Antes de votar · lo que está en juego"}</div>`;
    // silencio electoral: antes del conteo, la principal no lleva la cara de ningún candidato
    const foto = !CONTEO ? `<div class="foto-principal hoy" aria-hidden="true"><div class="carton" style="background:#0A0A0A"></div><div class="cifra" style="color:#F4F2ED;-webkit-text-stroke:0;font-size:clamp(3rem,6vw,5.6rem);line-height:.95">Hoy<br>se vota</div></div>` : `<div class="foto-principal" style="--fondo:${col(c.b)}"><div class="carton" style="background:${col(c.b)}"></div>${c.foto ? `<img src="${c.foto}" alt="${esc(c.n)}">` : ""}
        ${CONTEO ? `<div class="cifra" data-num="${c.pct}" data-suf="%">${num(c.pct)}%</div>` : ""}</div>`;
    // reñido: los dos primeros al mismo tamaño, nunca solo el que va adelante (regla de Andersson, 28-nov)
    const c2 = pl.cands[1];
    const fotoPar = (CONTEO && R.principal.par && c2) ? `<div class="foto-principal foto-par"><div class="carton" style="background:linear-gradient(90deg,${col(c.b)} 50%,${col(c2.b)} 50%)"></div>${[c, c2].map((k, i) => `<figure class="par-${i}">${k.foto ? `<img src="${k.foto}" alt="${esc(k.n)}">` : ""}<figcaption><b>${esc(k.ap || k.n)}</b> ${num(k.pct)}%</figcaption></figure>`).join("")}</div>` : "";
    const sab = clavesGraf(R.sabemos.slice(0, corto ? 4 : 6), CERRADO ? "Las claves del resultado" : CONTEO ? "Qué se sabe hasta ahora" : R.modo === "jornada" ? "Cómo va la jornada" : "Las claves");
    const horario = corto ? `<p style="margin:18px 0 0"><a href="/elecciones/n/principal/" class="vivo" style="text-decoration:none">Leer la nota principal →</a></p>` : "";   // la cronología va aparte, a la derecha
    el.innerHTML = corto
      ? `<div class="principal"><div>${ceja}<h1><a href="/elecciones/n/principal/" class="tit-enlace">${esc(R.principal.titular)}</a></h1><p class="bajada">${esc(R.principal.bajada)}</p></div>${fotoPar || foto}</div>${sab}${horario}`
      : `<div class="principal"><div>${ceja}<h1>${esc(R.principal.titular)}</h1><p class="bajada">${esc(R.principal.bajada)}</p>
        ${R.principal.texto.map(t => `<p>${esc(t)}</p>`).join("")}${sab}${horario}</div>${fotoPar || foto}</div>`;
    animar(el);
  }
  function historias(el) {
    const R = D.relato; if (!R) return;
    el.innerHTML = `<div class="historias">${R.historias.map(h => { const p = D.plazas.find(x => x.id === h.plaza); const b = p?.cands[0]?.b;
      return `<article class="historia" id="nota-${R.historias.indexOf(h)}" style="--c:${b ? col(b) : "#0A0A0A"}"><h3>${esc(h.titular)}</h3>${String(h.texto).split(/\n+/).map(t => `<p style="margin-bottom:10px">${esc(t)}</p>`).join("")}</article>`; }).join("")}</div>`;
  }

  /* ficha lateral de una plaza, con la curva de la noche */
  function curva(p) {
    const H = p.hist; if (!H.length) return "";
    const nombres = p.cands.map(c => c.ap), W = 560, Hh = 260, x = a => 40 + (a / 100) * (W - 60), ys = v => Hh - 30 - (v / 70) * (Hh - 50);
    const lineas = p.cands.map(c => { const pts = H.filter(h => h.c[c.ap] != null).map(h => `${x(h.actas).toFixed(0)},${ys(h.c[c.ap]).toFixed(0)}`);
      return `<polyline points="${pts.join(" ")}" fill="none" stroke="${col(c.b)}" stroke-width="5" stroke-linejoin="round"/><text x="${W - 8}" y="${ys(c.pct) + 5}" text-anchor="end" font-family="Barlow Condensed" font-weight="900" font-size="16">${esc(c.ap)}</text>`; }).join("");
    const ejes = [0, 25, 50, 75, 100].map(a => `<line x1="${x(a)}" x2="${x(a)}" y1="14" y2="${Hh - 30}" stroke="#E3DFD6"/><text x="${x(a)}" y="${Hh - 10}" text-anchor="middle" font-size="12" fill="#6B665E">${a} %</text>`).join("");
    return `<div class="curva"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Cómo se movió ${esc(p.nombre)} a medida que entraban las actas">${ejes}<line x1="${x(70)}" x2="${x(70)}" y1="14" y2="${Hh - 30}" stroke="#0A0A0A" stroke-dasharray="4 4"/><text x="${x(70) + 4}" y="26" font-size="11" fill="#0A0A0A">70 %: desde 2023 nadie remontó</text>${lineas}</svg></div>`;
  }
  function abrir(id) {
    // cada ciudad y provincia tiene su página propia (Andersson, 28-nov: «que se me abran notas independientes»)
    (window.EMBED ? window.top : window).location.href = "/elecciones/n/" + encodeURIComponent(id) + "/"; return;
    const p = D.plazas.find(x => x.id === id); if (!p) return;
    const c = p.cands[0] || { b: "local" }; const panel = $("#panel"), velo = $("#velo");
    const falta = D.relato?.falta?.find(f => f.plaza === id)?.texto;
    panel.innerHTML = `<div class="cabeza" style="background:${col(c.b)};color:${tin(c.b)}"><button class="cerrar" aria-label="Cerrar">×</button>
      <div class="ba" style="font-size:1rem;letter-spacing:.14em">${p.dig} · ${miles(p.electores)} electores · ${num(p.pct_pais)} % del país</div>
      <div class="an" style="font-size:3.6rem;margin:8px 0 4px">${esc(p.nombre)}</div>
      <div class="ba" style="font-size:1.4rem">${CERRADO ? `${estadoDe(p)} · ${num(p.actas)} % de actas` : CONTEO ? `${estadoDe(p)} · ${num(p.actas)} % de actas · corte de las ${D.hora}` : "Hoy se vota · resultados desde las 19:00"}</div></div>
      <div class="cuerpo">${p.cands.map(k => `<div class="barra-cand">${k.foto ? `<img src="${k.foto}" alt="">` : "<span></span>"}
        <div><div class="ba" style="font-size:1.15rem">${esc(k.n)} <small style="font-weight:600;font-family:'IBM Plex Sans';text-transform:none">${esc(k.org)}</small></div>
        <div class="b"><span style="width:${k.pct || 0}%;background:${col(k.b)}"></span></div></div><div class="an" style="font-size:1.8rem">${k.pct == null ? "" : num(k.pct) + "%"}</div></div>`).join("")}
        ${CONTEO ? "" : `<p style="margin:10px 0 0">En 2023 ganó ${esc(p.gano23)} (${D.etiquetas[p.b23]}).</p>`}
        ${!CONTEO ? "" : `<p style="margin:10px 0 0"><b>Voto nulo:</b> ${num(p.nulo)} % de los que votaron. <b>En 2023 ganó</b> ${esc(p.gano23)} (${D.etiquetas[p.b23]}).</p>
        <h3 class="ba" style="font-size:1.5rem;margin:26px 0 8px">Cómo se movió la noche</h3>${curva(p)}
        <h3 class="ba" style="font-size:1.5rem;margin:26px 0 8px">Qué falta por contar</h3>
        <p style="line-height:1.55">${esc(falta || `Faltan ${num(100 - p.actas)} % de las actas. En las noches de 2023 y 2025, lo urbano llegó primero; lo rural y la Costa llegaron al final, y ahí subió el correísmo.`)}</p>`}</div>`;
    velo.style.display = "block"; requestAnimationFrame(() => panel.classList.add("abierto"));
    const cerrar = () => { panel.classList.remove("abierto"); velo.style.display = "none"; };
    $(".cerrar", panel).addEventListener("click", cerrar); velo.onclick = cerrar;
    document.addEventListener("keydown", function k(ev) { if (ev.key === "Escape") { cerrar(); document.removeEventListener("keydown", k); } });
    $(".cerrar", panel).focus();
  }

  /* chips (botones de filtro) */
  function chips(el, opciones, alElegir, inicial) {
    el.innerHTML = `<div class="chips" role="group">${opciones.map(([k, t]) => `<button class="chip" data-k="${k}" aria-pressed="${k === inicial}">${t}</button>`).join("")}</div>`;
    el.querySelectorAll(".chip").forEach(b => b.addEventListener("click", () => {
      el.querySelectorAll(".chip").forEach(x => x.setAttribute("aria-pressed", x === b)); alElegir(b.dataset.k); }));
  }

  /* al minuto: notas cortas automáticas del motor */
  function minuto(el) {
    if (!D.minuto || !D.minuto.length) { el.innerHTML = `<p class="fr" style="font-size:1.15rem;line-height:1.5">La jornada electoral, minuto a minuto: lo que pasa en las juntas y en las plazas durante el día y, desde las 19:00, cada resultado del CNE apenas se publica.</p>`; return; }
    el.innerHTML = `<ol class="minuto">${D.minuto.map(m => `<li><time>${esc(m.hora)}</time><span><i style="background:${m.b ? col(m.b) : "#0A0A0A"}"></i>${esc(m.texto)}</span></li>`).join("")}</ol>`;
  }
  /* notas: cada historia del relato es una nota corta que lleva a la cobertura */
  function notas(el, enlace, lista) {
    const R = D.relato; if (!R) { el.innerHTML = ""; return; }
    const hs = lista || R.historias;
    el.innerHTML = `<div class="notas">${hs.map(h => { const p = D.plazas.find(x => x.id === h.plaza); const c = p?.cands[0];
      const b = CONTEO ? c?.b : p?.b23; const primer = String(h.texto).split(/\n+/)[0]; const corto = primer.length > 170 ? primer.slice(0, primer.lastIndexOf(" ", 165)) + "…" : primer;
      return `<a class="nota" href="/elecciones/n/${encodeURIComponent(idNota(h))}/" style="--c:${b ? col(b) : "#0A0A0A"}">
        <span class="nota-vin">${h.img ? `<img class="collage" src="${h.img}" alt="" loading="lazy">` : ""}</span>
        <span class="ba et">${esc(p ? p.dig + " de " + p.nombre : "La jornada")}</span>
        <span class="tit">${esc(h.titular)}</span><span class="txt">${esc(corto)}</span><span class="ba leer">Leer la nota →</span></a>`; }).join("")}</div>`;
  }
  function claves(el) {
    el.innerHTML = `<div class="claves">${D.claves.map(k => `<div><span class="an">${esc(k.cifra)}</span><span>${esc(k.texto)}</span></div>`).join("")}</div>`;
  }

  /* el gran tema de la portada: titular a lo ancho, entradilla y texto que lo presenta */
  function tema(el, enlace, cuerpoEl) {   // con cuerpoEl: titular arriba, texto abajo (el gráfico va en medio)
    const R = D.relato;
    if (!R) { el.innerHTML = `<div class="tema"><div class="ba ceja">Corte de las ${esc(D.hora)} · ${num(D.actas_promedio)} % de actas</div><h1>El conteo avanza</h1>
      <p class="entradilla">El relato de la noche se escribe cada media hora. Mientras tanto, el mapa, las plazas y «al minuto» se actualizan solos con cada corte del CNE.</p></div>`; return; }
    const ceja = CERRADO && R.ceja ? esc(R.ceja) : CONTEO ? `Actualizado a las ${esc(R.hora)} · ${num(R.actas_promedio)} % de actas` : R.modo === "jornada" ? `La jornada · ${esc(R.hora)}` : "Domingo 29 de noviembre · antes de votar";
    const txt = R.principal.texto.slice(0, 3);
    const cabeza = `<div class="ba ceja">${ceja}</div><h1><a href="/elecciones/n/principal/" class="tit-enlace">${esc(R.principal.titular)}</a></h1>
      <p class="entradilla">${esc(R.principal.bajada)}</p>`;
    const cuerpo = `<div class="cuerpo-tema">${txt.map(t => `<p>${esc(t)}</p>`).join("")}</div>
      <p class="firma-tema">Boscán &amp; La Moni · Fuente: CNE${CERRADO ? "" : CONTEO ? ", resultados parciales" : " y bases oficiales 2014-2025"} · <a href="/elecciones/n/principal/"><b>Leer la nota completa →</b></a></p>`;
    if (cuerpoEl) { el.innerHTML = `<div class="tema">${cabeza}</div>`; cuerpoEl.innerHTML = `<div class="tema tema-cuerpo">${cuerpo}</div>`; }
    else el.innerHTML = `<div class="tema">${cabeza}${cuerpo}</div>`;
  }

  /* conoce a los candidatos: una plaza a la vez, con su historia y la de la plaza */
  function explorador(el, inicial = "guayaquil") {
    const X = D.extras.plazas;
    const pinta = id => {
      const p = D.plazas.find(x => x.id === id), x = X[id]; if (!x) return;
      const max = Math.max(...x.hist.map(h => h.pct || 0), 60);
      el.querySelector(".exp-cuerpo").innerHTML = `
        <div class="exp-cab"><span class="ba">${p.dig} de</span><span class="an">${esc(p.nombre)}</span><span>${miles(p.electores)} electores · ${num(p.pct_pais)} % del país</span></div>
        <div class="exp-cands">${x.cands.map(c => `<article class="cand" style="--c:${col(c.b)}">
          <div class="cand-foto">${c.foto ? `<img src="${c.foto}" alt="${esc(c.n)}">` : ""}</div>
          <div class="cand-txt"><h3>${esc(c.n)}</h3><p class="org"><i style="background:${col(c.b)}"></i>${esc(c.org)}</p>${c.cargo ? `<p class="cargo">${esc(c.cargo)}</p>` : ""}
          ${c.hist.length ? `<ul class="hist">${c.hist.map(h => `<li><b>${h.anio}</b> ${esc(h.dig)} de ${esc(h.terr)} · ${esc(h.siglas || "")} · ${h.pct == null ? "" : num(h.pct, 2) + " %"} ${h.electo ? "· <strong>ganó</strong>" : h.puesto ? `· ${h.puesto}.º` : ""}</li>`).join("")}</ul>` : `<p class="cargo">Primera vez en una papeleta seccional (2014-2023).</p>`}</div></article>`).join("")}</div>
        <h3 class="ba exp-sub">Así votó ${esc(p.nombre)}</h3>
        <div class="exp-hist">${x.hist.map(h => `<div class="anio"><span class="an">${h.anio}</span>
          <div class="barras"><div style="width:${100 * h.pct / max}%;background:${col(h.b)}"><span><b>${num(h.pct, 2)}\u00a0%</b> · ${esc(h.g)}</span></div>
          ${h.spct ? `<div class="seg" style="width:${100 * h.spct / max}%;background:${col(h.sb)}"><span><b>${num(h.spct, 2)}\u00a0%</b> · ${esc(h.s)}</span></div>` : ""}</div>
          <small>Nulo: ${num(h.nulo, 2)} %</small></div>`).join("")}</div>
        ${x.records.length ? `<h3 class="ba exp-sub">Récords en juego</h3><ul class="records">${x.records.map(r => `<li>${esc(r)}</li>`).join("")}</ul>` : ""}`;
      el.querySelectorAll(".exp-plazas button").forEach(b => b.setAttribute("aria-pressed", b.dataset.id === id));
    };
    el.innerHTML = `<div class="exp-plazas" role="group" aria-label="Elige una plaza">${D.plazas.map(p => `<button class="chip" data-id="${p.id}" aria-pressed="false">${esc(p.nombre)}</button>`).join("")}</div><div class="exp-cuerpo"></div>`;
    el.querySelectorAll(".exp-plazas button").forEach(b => b.addEventListener("click", () => pinta(b.dataset.id)));
    pinta(inicial);
  }

  /* ¿cuánto sabes? */
  function quiz(el) {
    const Q = D.extras.quiz; let i = 0, ok = 0;
    const pinta = () => {
      if (i >= Q.length) { el.innerHTML = `<div class="quiz"><div class="an" style="font-size:4rem">${ok} de ${Q.length}</div><p class="fr" style="font-size:1.3rem">${ok >= 6 ? "Sabes de elecciones más que muchos candidatos." : ok >= 3 ? "Nada mal. Esta noche se aprende el resto." : "Para eso estamos: quédate con nosotros esta noche."}</p><button class="chip" id="otra">Jugar otra vez</button></div>`;
        el.querySelector("#otra").onclick = () => { i = 0; ok = 0; pinta(); }; return; }
      const q = Q[i];
      el.innerHTML = `<div class="quiz"><div class="ba" style="letter-spacing:.14em">Pregunta ${i + 1} de ${Q.length} · ${ok} aciertos</div><h3>${esc(q.p)}</h3>
        <div class="opciones">${q.o.map((o, k) => `<button class="opcion" data-k="${k}">${esc(o)}</button>`).join("")}</div><p class="explica" hidden></p></div>`;
      el.querySelectorAll(".opcion").forEach(b => b.addEventListener("click", () => {
        if (el.querySelector(".opcion.listo")) return;
        const k = +b.dataset.k; if (k === q.r) ok++;
        el.querySelectorAll(".opcion").forEach(x => { x.classList.add("listo"); if (+x.dataset.k === q.r) x.classList.add("bien"); else if (x === b) x.classList.add("mal"); });
        const ex = el.querySelector(".explica"); ex.hidden = false; ex.innerHTML = `${k === q.r ? "<b>¡Bien!</b> " : "<b>No.</b> "}${esc(q.x)} <button class="chip" id="sig">${i + 1 < Q.length ? "Siguiente" : "Ver resultado"}</button>`;
        el.querySelector("#sig").onclick = () => { i++; pinta(); };
      }));
    };
    pinta();
  }

  /* cómo le fue a cada movimiento: 2014, 2019, 2023 */
  function series(el) {
    const S = D.extras.series, años = Object.keys(S), bl = ["correismo", "oficialismo", "psc", "pk", "local"];
    const pinta = medida => {
      const v = (a, b) => (S[a].b[b] || {})[medida] || 0, max = Math.max(...años.flatMap(a => bl.map(b => v(a, b))), 1);
      const suf = medida === "gente" ? " %" : "";
      el.querySelector(".ser-cuerpo").innerHTML = años.map(a => `<div class="ser-anio"><div class="an">${a}</div><small>Gobierno: ${esc(S[a].gobierno || "")}</small>
        ${bl.map(b => `<div class="ser-fila"><span class="ba">${b === "oficialismo" ? "Partido de gobierno" : D.etiquetas[b]}</span><div class="ser-barra"><i style="width:${100 * v(a, b) / max}%;background:${col(b)}"></i></div><b>${medida === "gente" ? num(v(a, b)) : v(a, b)}${suf}</b></div>`).join("")}</div>`).join("");
    };
    el.innerHTML = `<div class="chips" role="group">${[["alc", "Alcaldías ganadas"], ["pref", "Prefecturas"], ["gente", "% de electores que gobierna"]].map(([k, t], i) => `<button class="chip" data-k="${k}" aria-pressed="${i === 0}">${t}</button>`).join("")}</div>
      <div class="ser-cuerpo"></div><p class="fr" style="font-size:1rem;margin-top:10px">«Partido de gobierno»: Alianza PAIS en 2014 (Correa) y 2019 (Moreno), CREO en 2023 (Lasso). En 2014 el correísmo era el gobierno. Fuente: bases del CNE.</p>`;
    el.querySelectorAll(".chip").forEach(b => b.addEventListener("click", () => { el.querySelectorAll(".chip").forEach(x => x.setAttribute("aria-pressed", x === b)); pinta(b.dataset.k); }));
    pinta("alc");
  }

  /* cambiar de corte sin recargar (cámara rápida del ensayo y, mañana, actualización en vivo) */
  function actualizar(snap) { Object.assign(D, snap); CONTEO = D.momento === "conteo"; filtroBloque = null; }
  /* barra de cámara rápida: recorre la noche corte a corte (solo en el ensayo) */
  function camara(serie, pintar) {
    if (!serie || !serie.length) return;
    const bar = document.createElement("div"); bar.className = "camara";
    bar.innerHTML = `<span class="ba">Cámara rápida del ensayo</span><button class="chip" data-a="-1" aria-label="Corte anterior">◀</button>
      <input type="range" min="0" max="${serie.length - 1}" value="0" aria-label="Momento de la noche"><output class="an"></output>
      <button class="chip" data-a="1" aria-label="Corte siguiente">▶</button><button class="chip" data-a="play">Reproducir</button>`;
    document.body.appendChild(bar);
    const r = bar.querySelector("input"), o = bar.querySelector("output"); let t = null;
    const ir = i => { i = Math.max(0, Math.min(serie.length - 1, i)); r.value = i; actualizar(serie[i]); o.textContent = serie[i].etiqueta; pintar(); };
    r.addEventListener("input", () => ir(+r.value));
    bar.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.a === "play") { if (t) { clearInterval(t); t = null; b.textContent = "Reproducir"; return; }
        if (+r.value >= serie.length - 1) ir(0); b.textContent = "Pausa"; t = setInterval(() => { if (+r.value >= serie.length - 1) { clearInterval(t); t = null; b.textContent = "Reproducir"; } else ir(+r.value + 1); }, 1800); }
      else ir(+r.value + +b.dataset.a); }));
    const i0 = Math.max(0, serie.findIndex(s => s.momento === D.momento && s.hora === D.hora));
    r.value = i0; o.textContent = serie[i0].etiqueta;
    return ir;
  }


  /* movimiento: cinta que corre con las claves (o con «al minuto» en el conteo) y aparición al bajar */
  function corre(el) {
    if (!el) return;
    const pc = x => String(x).replace(".", ",");
    const mins = CONTEO && (D.plazas || []).some(p => p.cands && p.cands.length)
      ? D.plazas.filter(p => p.cands && p.cands.length > 1).sort((a, b) => b.electores - a.electores)
          .map(p => `${CERRADO ? "" : D.hora + " · "}${p.dig === "Prefectura" ? "Prefectura de " : ""}${p.nombre} con ${pc(p.actas)} % de actas: ${p.cands[0].n} ${pc(p.cands[0].pct)} %, ${p.cands[1].n} ${pc(p.cands[1].pct)} %.`)
      : (D.minuto || []).slice(0, 5).map(m => `${m.hora} · ${m.texto}`);
    const items = CONTEO ? mins : mins.concat((D.relato && D.relato.sabemos) || []);
    if (!items.length) { el.hidden = true; return; }
    const una = items.map(t => `<span>${esc(t)}</span>`).join("");
    el.innerHTML = `<div class="pista-c" style="--dur:${Math.max(40, items.length * 9)}s">${una}${una}</div>`;
  }
  let obs;
  function revelar(root) {
    const els = (root || document).querySelectorAll(".nota, .seccion, .tema-cuerpo, .tira > *");
    if (!("IntersectionObserver" in window)) return;
    obs = obs || new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visto"); obs.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((x, i) => { if (x.classList.contains("visto")) return; x.classList.add("revela"); x.style.transitionDelay = `${(i % 4) * 70}ms`; obs.observe(x); });
  }

  /* viñeta de una nota: el recorte de su plaza en el mapa, con su color */
  const idNota = h => h.id || h.plaza || "nota";
  function caja(ds) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    ds.forEach(d => (d.match(/-?\d+,-?\d+/g) || []).forEach(par => { const [x, y] = par.split(",").map(Number);
      if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }));
    const pad = Math.max(x1 - x0, y1 - y0) * .12 + 4;
    return `${x0 - pad} ${y0 - pad} ${x1 - x0 + 2 * pad} ${y1 - y0 + 2 * pad}`;
  }
  function vineta(h) {
    const p = D.plazas.find(x => x.id === h.plaza), provs = D.provincias || [];
    const b = p ? (CONTEO && p.cands[0] ? p.cands[0].b : p.b23) : null, c = b ? col(b) : "#0A0A0A";
    if (!p) return `<svg class="vin" viewBox="0 0 900 640" aria-hidden="true">${provs.map(v => `<path d="${v.d}" fill="#DCD8CF" stroke="#0A0A0A" stroke-width="1.2"/>`).join("")}</svg>`;
    const norm = t => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
    const pv = provs.filter(v => norm(v.n) === norm(p.prov) || (p.prov === "Santo Domingo" && norm(v.n).startsWith("SANTO DOMINGO")));
    const ks = new Set(p.ks || []), cs = D.mapa.filter(m => ks.has(m.k));
    const marco = pv.length ? pv.map(v => v.d) : cs.map(m => m.d);
    return `<svg class="vin" viewBox="${caja(marco)}" aria-hidden="true">
      ${pv.map(v => `<path d="${v.d}" fill="#EDEAE3"/>`).join("")}
      ${cs.map(m => `<path d="${m.d}" fill="${c}"/>`).join("")}
      ${pv.map(v => `<path d="${v.d}" fill="none" stroke="#0A0A0A" stroke-width="2" vector-effect="non-scaling-stroke"/>`).join("")}</svg>`;
  }
  /* publicaciones de X e Instagram insertas en una nota: {"red": "x"|"instagram", "url": "…"} */
  function insertas(lista) {
    return (lista || []).map(m => m.red === "instagram"
      ? `<blockquote class="instagram-media inserta" data-instgrm-permalink="${esc(m.url)}" data-instgrm-version="14"><a href="${esc(m.url)}">Ver esta publicación en Instagram</a></blockquote>`
      : `<blockquote class="twitter-tweet inserta" data-lang="es" data-dnt="true"><a href="${esc(m.url)}">Ver la publicación en X</a></blockquote>`).join("");
  }
  function cargarInsertas() {
    const pon = (src, listo) => { if (document.querySelector(`script[src="${src}"]`)) { listo(); return; } const s = document.createElement("script"); s.src = src; s.async = true; document.body.appendChild(s); };
    if (document.querySelector(".twitter-tweet")) pon("https://platform.twitter.com/widgets.js", () => window.twttr?.widgets?.load());
    if (document.querySelector(".instagram-media")) pon("https://www.instagram.com/embed.js", () => window.instgrm?.Embeds?.process());
  }
  function candidatosPlaza(p) {
    return `<div class="cands-plaza">${p.cands.map(k => `<div class="cand-fila" style="--c:${col(k.b)}">
      ${k.foto ? `<img src="${k.foto}" alt="">` : "<span></span>"}
      <div><div class="ba">${esc(k.n)}</div><small>${esc(k.org)}</small>${CONTEO ? `<div class="b"><span style="width:${k.pct || 0}%;background:${col(k.b)}"></span></div>` : ""}</div>
      <div class="an">${k.pct == null ? "" : num(k.pct) + "%"}</div></div>`).join("")}</div>`;
  }
  function notaPrincipal(el) {
    const R = D.relato; if (!R) return;
    const P = R.principal, hs = R.historias || [];
    document.title = P.titular + " · Seccionales 2026 · Boscán & La Moni";
    const ceja = CERRADO && R.ceja ? esc(R.ceja) : CONTEO ? `Actualizado a las ${esc(R.hora)} · ${num(R.actas_promedio)} % de actas` : R.modo === "jornada" ? `La jornada · ${esc(R.hora)}` : "Domingo 29 de noviembre · antes de votar";
    el.innerHTML = `<article class="nota-sola">
      <div class="ba ceja">${ceja}</div><h1>${esc(P.titular)}</h1>
      <p class="entradilla-nota">${esc(P.bajada)}</p>
      <figure class="vin-grande"><img class="collage" src="notas/nacional.webp" alt="" onerror="this.remove()"></figure>
      <div class="cuerpo-nota">${P.texto.map(t => `<p>${esc(t)}</p>`).join("")}</div>${insertas(P.embeds)}
      ${clavesGraf(R.sabemos, CERRADO ? "Las claves del resultado" : CONTEO ? "Qué se sabe hasta ahora" : R.modo === "jornada" ? "Cómo va la jornada" : "Las claves")}
      <p class="firma-tema">Boscán &amp; La Moni · Fuente: CNE${CERRADO ? "" : CONTEO ? ", resultados parciales" : " y bases oficiales 2014-2025"}</p>
    </article>
    <section class="seccion"><h2>Las notas de cada plaza</h2><div id="mas-notas"></div>
      <h2 style="margin-top:34px">Las 19 plazas</h2><div class="chips">${D.plazas.map(x => `<a class="chip" href="/elecciones/n/${x.id}/">${esc(x.nombre)}</a>`).join("")}</div>
      <p style="margin-top:24px"><a href="./" class="vivo" style="text-decoration:none;font-size:1rem;padding:14px 22px">Volver a la portada especial →</a></p></section>`;
    notas(document.getElementById("mas-notas"), "", hs);
    cargarInsertas();
  }
  function notaPagina(el, id) {
    if (id === "principal") return notaPrincipal(el);
    const R = D.relato || { historias: [] }, hs = R.historias;
    const pPorId = D.plazas.find(x => x.id === id);
    const h = hs.find(x => idNota(x) === id) || (pPorId ? hs.find(x => x.plaza === id) : null) || (pPorId ? null : hs[0]);
    const p = pPorId || D.plazas.find(x => x.id === h?.plaza);
    if (!h && !p) return;
    const b = p ? (CONTEO && p.cands[0] ? p.cands[0].b : p.b23) : null;
    const titular = h ? h.titular : `${p.dig} de ${p.nombre}`;
    document.title = titular + " · Seccionales 2026 · Boscán & La Moni";
    const img = h?.img || (p ? `notas/${p.id}.webp` : "notas/nacional.webp");
    const misma = p ? hs.filter(x => x !== h && x.plaza === p.id) : [];
    const otras = hs.filter(x => x !== h && !misma.includes(x));
    const falta = p && R.falta ? (R.falta.find(f => f.plaza === p.id) || {}).texto : "";
    el.innerHTML = `<article class="nota-sola" style="--c:${b ? col(b) : "#0A0A0A"}">
      <div class="ba ceja">${esc(p ? p.dig + " de " + p.nombre : "La jornada")} · Seccionales 2026${CONTEO && p ? ` · ${esc(estadoDe(p))} · ${num(p.actas)} % de actas` : ""}</div>
      <h1>${esc(titular)}</h1>
      <figure class="vin-grande"><img class="collage" src="${img}" alt="" onerror="this.remove()"><figcaption>${p ? `${esc(p.nombre)} · ${miles(p.electores)} electores · en 2023 ganó ${esc(p.gano23)} (${D.etiquetas[p.b23]})` : "Ecuador · 24 provincias"}</figcaption></figure>
      ${h ? `<div class="cuerpo-nota">${String(h.texto).split(/\n+/).map(t => `<p>${esc(t)}</p>`).join("")}</div>${insertas(h.embeds)}` : ""}
      ${p ? `<h2 class="sub-nota">${CERRADO ? "Así quedó" : CONTEO ? `Así va · corte de las ${esc(D.hora)}` : "Quiénes compiten"}</h2>${candidatosPlaza(p)}
        ${CONTEO && p.hist && p.hist.length ? `<h2 class="sub-nota">Cómo se movió la noche</h2>${curva(p)}` : ""}
        ${falta ? `<h2 class="sub-nota">${CONTEO ? "Qué falta por contar" : "Cómo se contó en 2023"}</h2><p class="cuerpo-nota-p">${esc(falta)}</p>` : ""}` : ""}
      <p class="firma-tema">Boscán &amp; La Moni · Fuente: CNE${CERRADO ? "" : CONTEO ? ", resultados parciales" : " y bases oficiales 2014-2025"}</p>
    </article>
    ${misma.length ? `<section class="seccion"><h2>Más de ${esc(p.nombre)}</h2><div id="misma-plaza"></div></section>` : ""}
    <section class="seccion"><h2>Más notas de la jornada</h2><div id="mas-notas"></div>
      <h2 style="margin-top:34px">Las 19 plazas</h2><div class="chips">${D.plazas.map(x => `<a class="chip" href="/elecciones/n/${x.id}/" aria-pressed="${p && x.id === p.id}">${esc(x.nombre)}</a>`).join("")}</div>
      <p style="margin-top:24px"><a href="./" class="vivo" style="text-decoration:none;font-size:1rem;padding:14px 22px">Volver a la portada especial →</a></p></section>`;
    if (misma.length) notas(document.getElementById("misma-plaza"), "nota.html", misma);
    notas(document.getElementById("mas-notas"), "nota.html", otras);
    cargarInsertas();
  }

  /* la noche, hora por hora: cronología deslizable (Andersson, 28-nov: «en rollo diseñado… que no sea parte de la nota») */
  // la jornada de HOY, hora por hora: arranca en cero y se llena sola con lo que entra al minuto
  // (Andersson, 28-nov: la de 2023 parecía «texto falso»; nada de relleno ni de otro año)
  function cronologia(el) {
    if (!el) return;
    const porHora = {};
    (D.minuto || []).forEach(m => { const h = String(m.hora || "").slice(0, 2); if (/^\d\d$/.test(h) && (!porHora[h] || m.hora > porHora[h].hora)) porHora[h] = m; });
    const horas = Object.keys(porHora).sort();
    if (!horas.length) { el.innerHTML = `<p class="fr" style="font-size:1.05rem;line-height:1.5">Las juntas abren a las 7:00 y cierran a las 17:00. El CNE publica resultados desde las 19:00. Aquí queda, hora por hora, lo más importante de la jornada.</p>`; return; }
    el.innerHTML = `<ol class="crono">${horas.map(h => { const m = porHora[h]; return `<li><time class="an">${esc(h)}:00</time><div><p>${esc(m.texto)}</p></div></li>`; }).join("")}</ol>`;
  }

  /* las claves como fichas gráficas: la cifra grande arriba, el texto corto abajo (Andersson, 28-nov: «pensar siempre gráficamente») */
  function clavesGraf(lista, titulo) {
    if (!lista || !lista.length) return "";
    const fichas = lista.map((t, i) => {
      const m = String(t).match(/\d[\d.,]*\s?%|\d{1,3}(?:\.\d{3})+(?:\s[a-záéíóúñ]+)?|\b\d{2,4}(?:\s(?!de\b|y\b|en\b)[a-záéíóúñ]{4,})?\b/);
      const cifra = m ? m[0] : "";
      const num = cifra.match(/^[\d.,]+\s?%?/)?.[0] || cifra, pal = cifra.slice(num.length).trim();   // «50» grande, «alcaldías» debajo
      const pega = x => esc(x).replace(/(\d) %/g, "$1\u00a0%");   // el número nunca se separa de su %
      const txt = m ? pega(t).replace(pega(m[0]), `<mark>${pega(m[0])}</mark>`) : pega(t);
      return `<div class="clave-ficha" style="--k:${["#8E1B1E", "#0A0A0A"][i % 2]}"><span class="an cifra">${cifra ? pega(num.trim()) : "→"}</span>${pal ? `<span class="ba palabra">${esc(pal)}</span>` : ""}<p>${txt}</p></div>`;
    }).join("");
    return `<section class="claves-graf"><h2 class="an">${esc(titulo)}</h2><div class="claves-rejilla">${fichas}</div></section>`;
  }
  window.NOCHE = { clavesGraf, cronologia, vineta, notaPagina, corre, revelar, tema, explorador, quiz, series, minuto, notas, claves, actualizar, camara, get CONTEO() { return CONTEO; }, D, sello, definidas, marcador, tarjetas, mapa, busca, relato, historias, chips, abrir, MODOS };
})();
