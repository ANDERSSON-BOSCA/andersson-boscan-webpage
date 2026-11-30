/* Transmisión de Cadena Electoral (Andersson, 28-nov): franja fina con neón alrededor del logo que lleva al vivo de
   YouTube; antes de las 16:00 del 29N dice «Hoy, 16:00» con cuenta regresiva; desde las 16:00 dice «EN VIVO».
   Va en #transmision (portada) y convierte el logo de la banda en enlace en todas las páginas. */
(function () {
  var URL_VIVO = "https://www.youtube.com/live/yD-lF-qVnvY";
  var INICIO = Date.parse("2026-11-29T16:00:00-05:00");   // hora de Ecuador
  var FIN = Date.parse("2026-11-30T08:00:00-05:00");      // 16 horas
  var YT = '<svg viewBox="0 0 26 18" aria-hidden="true"><rect width="26" height="18" rx="5" fill="currentColor"/><path d="M10.5 5v8l7-4z" fill="#fff"/></svg>';

  function estado(t) {
    if (t >= FIN) return { k: "despues", est: "Transmisión completa", boton: "Ver en YouTube" };
    if (t >= INICIO) return { k: "vivo", est: '<span class="tx-punto"></span>En vivo', boton: "Ver en YouTube" };
    var min = Math.max(0, Math.round((INICIO - t) / 60000)), h = Math.floor(min / 60), m = min % 60;
    var hoy = new Date(t).toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" }) === "2026-11-29";
    var falta = min < 1 ? "ya empieza" : "empieza en " + (h ? h + " h " : "") + (m ? m + " min" : "");
    return { k: "antes", est: (hoy ? "Hoy" : "Domingo") + " · 16:00" + (hoy ? " · " + falta : ""), boton: "Ver en YouTube" };
  }

  var abierto = null, cerrado = false;
  function pinta() {
    var e = estado(Date.now()), vivo = e.k === "vivo" || /[?&]tv=vivo/.test(location.search);
    if (vivo) e = { k: "vivo", est: '<span class="tx-punto"></span>En vivo', boton: "" };
    var caja = document.getElementById("transmision");
    if (caja && !caja.dataset.listo) {
      caja.dataset.listo = 1;
      caja.innerHTML =
        '<div class="tx"><button class="tx-abre" type="button" aria-expanded="false">' +
        '<span class="tx-logo"><img src="/elecciones/cadena_electoral.webp" alt="Cadena Electoral" width="118" height="34"></span>' +
        '<span class="tx-txt"><span class="tx-est"></span><span class="tx-tit">16 horas de noche electoral</span></span>' +
        '<span class="tx-boton">' + YT + '<span class="tx-accion"></span><b>▾</b></span></button></div>' +
        '<div class="tx-sala" hidden><div class="tx-marco"><div class="tx-video"></div>' +
        '<div class="tx-pie"><span class="tx-pie-t"><i></i>Cadena Electoral</span><a href="' + URL_VIVO + '" target="_blank" rel="noopener">Abrir en YouTube ↗</a><button class="tx-cierra" type="button" aria-label="Cerrar el video">✕</button></div></div></div>';
      var sala = caja.querySelector(".tx-sala"), btn = caja.querySelector(".tx-abre");
      function abre(si) {
        abierto = si; sala.hidden = !si; btn.setAttribute("aria-expanded", si);
        var v = caja.querySelector(".tx-video");
        if (si && !v.firstChild) v.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/yD-lF-qVnvY?rel=0&playsinline=1" title="Cadena Electoral en vivo" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>';
        if (!si) { v.innerHTML = ""; sala.classList.remove("mini"); }
        pinta();
      }
      btn.onclick = function () { cerrado = !!abierto; abre(!abierto); };
      caja.querySelector(".tx-cierra").onclick = function () { cerrado = true; abre(false); };
      // al bajar por la página, el video se queda chico en la esquina
      if ("IntersectionObserver" in window) new IntersectionObserver(function (x) {
        var m = !!abierto && !x[0].isIntersecting && x[0].boundingClientRect.top < 0;
        if (m && !sala.classList.contains("mini")) sala.style.minHeight = sala.offsetHeight + "px";
        if (!m) sala.style.minHeight = "";
        sala.classList.toggle("mini", m);
      }, { threshold: 0 }).observe(caja);
      caja._abre = abre;
    }
    if (caja) {
      caja.querySelector(".tx").classList.toggle("al-aire", vivo);
      caja.querySelector(".tx-est").innerHTML = e.est;
      caja.querySelector(".tx-accion").textContent = abierto ? "Ocultar" : "Ver aquí";
      caja.querySelector(".tx-boton b").textContent = abierto ? "▴" : "▾";
      if (vivo && abierto === null && !cerrado) caja._abre(true);   // a las 16:00 se abre solo, sin sonido hasta que le den play
    }
    var logo = document.querySelector(".banda .con-cadena");
    if (logo) {
      if (logo.tagName !== "A") {
        var a = document.createElement("a");
        a.className = "con-cadena"; a.href = URL_VIVO; a.target = "_blank"; a.rel = "noopener";
        a.setAttribute("aria-label", "Ver la transmisión de Cadena Electoral en YouTube");
        a.innerHTML = logo.innerHTML; logo.replaceWith(a); logo = a;
      }
      logo.classList.toggle("al-aire", vivo);
    }
  }
  pinta();
  setInterval(pinta, 30000);
})();
