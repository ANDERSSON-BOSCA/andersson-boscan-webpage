// Cuenta cada página vista para el panel privado /metricas (api/visita.ts).
// Sin cookies ni datos personales. En la SPA también cuenta las navegaciones internas.
(function () {
  if (location.hostname !== 'boscanymoni.com' || navigator.webdriver) return
  // Vercel Web Analytics (se ve en el panel de Vercel; sigue solo la navegación de la SPA).
  var va = document.createElement('script')
  va.src = '/_vercel/insights/script.js'
  va.defer = true
  document.head.appendChild(va)
  var ultima = ''
  function contar() {
    if (location.pathname === ultima) return
    var r = ultima ? location.origin : document.referrer // tras la primera, la visita viene de adentro
    ultima = location.pathname
    navigator.sendBeacon('/api/visita', JSON.stringify({ p: location.pathname, r: r }))
  }
  contar()
  var push = history.pushState
  history.pushState = function () {
    push.apply(this, arguments)
    contar()
  }
  addEventListener('popstate', contar)
})()
