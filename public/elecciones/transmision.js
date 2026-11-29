/* Transmisión de Cadena Electoral (Andersson, 28-nov): bloque con neón alrededor del logo que lleva al vivo de
   YouTube; antes de las 16:00 del 29N dice «Hoy, 16:00» con cuenta regresiva; desde las 16:00 dice «EN VIVO».
   Va en #transmision (portada) y convierte el logo de la banda en enlace en todas las páginas. */
(function () {
  var URL_VIVO = "https://www.youtube.com/live/u8YBXddv1NE";
  var INICIO = Date.parse("2026-11-29T16:00:00-05:00");   // hora de Ecuador
  var FIN = Date.parse("2026-11-30T08:00:00-05:00");      // 16 horas
  var YT = '<svg viewBox="0 0 26 18" aria-hidden="true"><rect width="26" height="18" rx="5" fill="currentColor"/><path d="M10.5 5v8l7-4z" style="fill:var(--tri)"/></svg>';

  function estado(t) {
    if (t >= FIN) return { k: "despues", est: "Transmisión completa", boton: "Ver la transmisión" };
    if (t >= INICIO) return { k: "vivo", est: '<span class="tx-punto"></span><span class="tx-neon">EN VIVO</span>', boton: "Ver en vivo" };
    var min = Math.max(0, Math.round((INICIO - t) / 60000)), h = Math.floor(min / 60), m = min % 60;
    var hoy = new Date(t).toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" }) === "2026-11-29";
    var falta = min < 1 ? "ya empieza" : "empieza en " + (h ? h + " h " : "") + (m ? m + " min" : "");
    return { k: "antes", est: (hoy ? "Hoy" : "Domingo 29") + " · 16:00" + (hoy || min < 1440 ? " · " + falta : ""), boton: "Ir a la transmisión" };
  }

  function pinta() {
    var e = estado(Date.now()), vivo = e.k === "vivo";
    var caja = document.getElementById("transmision");
    if (caja) {
      caja.innerHTML =
        '<a class="tx' + (vivo ? " al-aire" : "") + '" href="' + URL_VIVO + '" target="_blank" rel="noopener" aria-label="Ver la transmisión de Cadena Electoral en YouTube">' +
        '<span class="tx-logo"><img src="/elecciones/cadena_electoral.webp" alt="Cadena Electoral" width="270" height="78"></span>' +
        '<span class="tx-txt"><span class="tx-est">' + e.est + '</span>' +
        '<span class="tx-tit">16 horas de noche electoral</span>' +
        '<span class="tx-sub">Ocho medios, una sola transmisión. Resultados, análisis y la voz de cada plaza.</span></span>' +
        '<span class="tx-ir"><span class="tx-flechas" aria-hidden="true"><i></i><i></i><i></i></span><span class="tx-boton">' + YT + e.boton + '</span></span></a>';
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
      var chapa = logo.querySelector(".tx-chapa");
      if (vivo && !chapa) logo.insertAdjacentHTML("beforeend", '<span class="tx-chapa">EN VIVO</span>');
      if (!vivo && chapa) chapa.remove();
    }
  }
  pinta();
  setInterval(pinta, 30000);
})();
