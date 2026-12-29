// Año del pie
document.getElementById('year').textContent = new Date().getFullYear()

// Menú en móvil
const menuBtn = document.getElementById('menu-btn')
const links = document.getElementById('links')
menuBtn.addEventListener('click', () => {
  const open = links.classList.toggle('open')
  menuBtn.setAttribute('aria-expanded', String(open))
})
links.addEventListener('click', (e) => {
  if (e.target.tagName === 'A') {
    links.classList.remove('open')
    menuBtn.setAttribute('aria-expanded', 'false')
  }
})

// Aparición suave al bajar
const items = document.querySelectorAll('.reveal')
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in')
        io.unobserve(entry.target)
      }
    })
  }, { threshold: 0.12 })
  items.forEach((el) => io.observe(el))
} else {
  items.forEach((el) => el.classList.add('in'))
}

// Estrellas que parpadean lentamente sobre el espacio del fondo (portada)
;(() => {
  const scene = document.querySelector('.scene')
  if (!scene) return
  // Medidas del fondo original: 3840 px de ancho; el espacio ocupa los primeros 3800 px de alto
  // y se convierte en cielo en los últimos 700 (ahí las estrellas se apagan)
  const IMG_W = 3840
  const SPACE_END = 3800 - 700
  const MIN_BG_W = 1500 // igual que "max(100%, 1500px)" en estilo.css

  const canvas = document.createElement('canvas')
  canvas.className = 'stars'
  canvas.setAttribute('aria-hidden', 'true')
  scene.prepend(canvas)
  const ctx = canvas.getContext('2d')

  // Estrellas en coordenadas del fondo original (siempre las mismas)
  let seed = 20261225
  const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
  const colors = ['#ffffff', '#dfe9ff', '#fff4d8', '#e6dcff']
  const stars = Array.from({ length: 320 }, () => {
    const y = rand() * (SPACE_END + 300)
    return {
      x: rand() * IMG_W,
      y,
      fade: Math.max(0, Math.min(1, 1 - (y - (SPACE_END - 300)) / 600)),
      size: [4, 4, 6, 6, 8, 10][Math.floor(rand() * 6)],
      base: 0.45 + rand() * 0.55,
      speed: 0.25 + rand() * 0.7, // lento
      phase: rand() * Math.PI * 2,
      color: colors[Math.floor(rand() * colors.length)]
    }
  })

  let scale = 1
  let offsetX = 0
  let height = 0
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = scene.clientWidth
    const bgW = Math.max(w, MIN_BG_W)
    scale = bgW / IMG_W
    offsetX = (w - bgW) / 2
    height = Math.min(scene.clientHeight, (SPACE_END + 300) * scale)
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(height * dpr)
    canvas.style.width = `${w}px`
    canvas.style.height = `${height}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  const draw = (t) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (const s of stars) {
      if (s.fade <= 0) continue
      const twinkle = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase)
      const a = s.base * s.fade * (0.15 + 0.85 * twinkle)
      const x = offsetX + s.x * scale
      const y = s.y * scale
      const size = Math.max(1.5, s.size * scale)
      ctx.globalAlpha = a
      ctx.fillStyle = s.color
      ctx.fillRect(Math.round(x), Math.round(y), size, size)
      if (s.size >= 8 && twinkle > 0.75) {
        // destello en cruz cuando brilla más
        ctx.globalAlpha = a * 0.45
        ctx.fillRect(Math.round(x - size), Math.round(y), size, size)
        ctx.fillRect(Math.round(x + size), Math.round(y), size, size)
        ctx.fillRect(Math.round(x), Math.round(y - size), size, size)
        ctx.fillRect(Math.round(x), Math.round(y + size), size, size)
      }
    }
    ctx.globalAlpha = 1
  }

  resize()
  window.addEventListener('resize', resize)

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (still) return draw(1)

  // Se anima solo mientras se ve, a unos 30 cuadros por segundo
  let visible = true
  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(canvas)
  let last = 0
  const loop = (now) => {
    requestAnimationFrame(loop)
    if (!visible || document.hidden || now - last < 33) return
    last = now
    draw(now / 1000)
  }
  requestAnimationFrame(loop)
})()

// Peces en bloques que nadan por el océano del fondo (unos a la derecha y otros a la izquierda)
;(() => {
  const scene = document.querySelector('.scene')
  if (!scene) return
  const IMG_W = 3840
  const MIN_BG_W = 1500
  // Zona del agua en el fondo original: desde la superficie hasta encima del fondo marino
  const WATER_TOP = 7060
  const WATER_BOTTOM = 8900

  const canvas = document.createElement('canvas')
  canvas.className = 'fish'
  canvas.setAttribute('aria-hidden', 'true')
  scene.prepend(canvas)
  const ctx = canvas.getContext('2d')

  // Forma del pez mirando a la derecha: X = cuerpo, P = dibujo, E = ojo, T = cola
  const SHAPE = [
    'T....XXX....',
    'TT.XXXPXXX..',
    'TTXXXXPXXXX.',
    '.TXXXXPXXEXX',
    'TTXXXXPXXXX.',
    'TT.XXXPXXX..',
    'T....XXX....'
  ]
  // Segunda posición de la cola (aletea)
  const SHAPE_B = SHAPE.map((row, i) => (i === 0 || i === 6 ? '.' + row.slice(1) : i === 3 ? 'T' + row.slice(1) : row))
  const PALETTES = [
    { body: '#f3d34a', pattern: '#7b3fd1', tail: '#e0b93a' }, // amarillo y morado
    { body: '#ff8a2a', pattern: '#ffffff', tail: '#f07a1c' }, // payaso
    { body: '#3fa9f5', pattern: '#f7e25b', tail: '#2c8fda' }, // azul y amarillo
    { body: '#ff5a6e', pattern: '#ffe3e8', tail: '#e64a5f' }, // rojo
    { body: '#38d6c4', pattern: '#1f6f8b', tail: '#2fbcab' }, // turquesa
    { body: '#f7f7f7', pattern: '#ff7a1a', tail: '#e6e6e6' } // blanco y naranja
  ]

  let seed = 1225
  const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
  const fish = Array.from({ length: 16 }, () => {
    const dir = rand() < 0.65 ? 1 : -1 // la mayoría de izquierda a derecha
    return {
      x: rand() * IMG_W,
      y: WATER_TOP + 60 + rand() * (WATER_BOTTOM - WATER_TOP - 160),
      dir,
      size: 100 + rand() * 80, // ancho del pez en px del fondo original
      speed: 60 + rand() * 90, // px del fondo por segundo
      bob: 6 + rand() * 14,
      phase: rand() * Math.PI * 2,
      flap: 2 + rand() * 2,
      pal: PALETTES[Math.floor(rand() * PALETTES.length)]
    }
  })

  let scale = 1
  let offsetX = 0
  let top = 0
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = scene.clientWidth
    const bgW = Math.max(w, MIN_BG_W)
    scale = bgW / IMG_W
    offsetX = (w - bgW) / 2
    top = WATER_TOP * scale
    const height = Math.max(0, Math.min(scene.clientHeight - top, (WATER_BOTTOM - WATER_TOP) * scale))
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(height * dpr)
    canvas.style.width = `${w}px`
    canvas.style.height = `${height}px`
    canvas.style.top = `${top}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  const drawFish = (f, t) => {
    const shape = Math.floor(t * f.flap) % 2 ? SHAPE_B : SHAPE
    const px = Math.max(1.5, (f.size / 12) * scale)
    const w = 12 * px
    const x0 = offsetX + f.x * scale
    const y0 = (f.y - WATER_TOP) * scale + Math.sin(t * 0.9 + f.phase) * f.bob * scale
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < 12; c++) {
        const ch = shape[r][c]
        if (ch === '.') continue
        ctx.fillStyle = ch === 'E' ? '#1b1b25' : ch === 'P' ? f.pal.pattern : ch === 'T' ? f.pal.tail : f.pal.body
        // mirando a la izquierda: se dibuja al revés
        const cx = f.dir === 1 ? c : 11 - c
        ctx.fillRect(Math.round(x0 + cx * px), Math.round(y0 + r * px), Math.ceil(px), Math.ceil(px))
      }
    }
    // sombra suave debajo del cuerpo
    ctx.fillStyle = 'rgba(0, 30, 60, 0.18)'
    ctx.fillRect(Math.round(x0 + 3 * px), Math.round(y0 + 7 * px), Math.round(w - 6 * px), Math.ceil(px * 0.6))
  }

  let lastTime = 0
  const draw = (t) => {
    const dt = lastTime ? Math.min(0.1, t - lastTime) : 0
    lastTime = t
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (const f of fish) {
      f.x += f.speed * f.dir * dt
      // al salir por un lado, vuelve a entrar por el otro a otra altura
      if (f.dir === 1 && f.x > IMG_W + 200) f.x = -f.size - 200 - rand() * 400
      if (f.dir === -1 && f.x < -f.size - 200) f.x = IMG_W + 200 + rand() * 400
      drawFish(f, t)
    }
  }

  resize()
  window.addEventListener('resize', resize)

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return draw(1)

  let visible = true
  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(canvas)
  let last = 0
  const loop = (now) => {
    requestAnimationFrame(loop)
    if (!visible || document.hidden) {
      lastTime = 0
      return
    }
    if (now - last < 33) return
    last = now
    draw(now / 1000)
  }
  requestAnimationFrame(loop)
})()

// Nubes en bloques que se mueven lentamente por el cielo (dos capas a distinta velocidad)
;(() => {
  const scene = document.querySelector('.scene')
  if (!scene) return
  const IMG_W = 3840
  const MIN_BG_W = 1500
  const SKY_TOP = 3800 // donde empieza el cielo en el fondo original
  const SKY_H = 3190 // alto del cielo (hasta la superficie del agua)

  const layers = ['lejos', 'cerca'].map((name) => {
    const box = document.createElement('div')
    box.className = `clouds clouds-${name}`
    box.setAttribute('aria-hidden', 'true')
    const track = document.createElement('div')
    track.className = 'clouds-track'
    track.style.backgroundImage = `url("nubes_${name}.png")`
    box.append(track)
    scene.prepend(box)
    return { box, track }
  })

  const resize = () => {
    const w = scene.clientWidth
    const bgW = Math.max(w, MIN_BG_W)
    const scale = bgW / IMG_W
    for (const { box, track } of layers) {
      box.style.top = `${SKY_TOP * scale}px`
      box.style.height = `${SKY_H * scale}px`
      track.style.left = `${(w - bgW) / 2}px`
      track.style.width = `${bgW * 2}px`
      track.style.backgroundSize = `${bgW}px 100%`
      track.style.setProperty('--bgw', `${bgW}px`)
    }
  }
  resize()
  window.addEventListener('resize', resize)
})()

// Botones de descarga del launcher: apuntan directo al instalador de la última versión.
// Si GitHub no responde, conservan su enlace normal a la página de descargas.
;(function () {
  var links = document.querySelectorAll('[data-dl]')
  if (!links.length || !window.fetch) return
  var KEY = 'ih-launcher-descargas'
  var BASE = 'https://github.com/iHStudio/ih-studio-launcher/releases/download/'

  function apply(files) {
    links.forEach(function (a) {
      var url = files[a.getAttribute('data-dl')]
      if (!url || url.indexOf(BASE) !== 0) return
      a.href = url
      a.removeAttribute('target')
    })
  }

  try {
    var saved = JSON.parse(localStorage.getItem(KEY))
    if (saved && Date.now() - saved.time < 10 * 60 * 1000) return apply(saved.files)
  } catch (e) {}

  fetch('https://api.github.com/repos/iHStudio/ih-studio-launcher/releases/latest')
    .then(function (r) {
      if (!r.ok) throw new Error(r.status)
      return r.json()
    })
    .then(function (release) {
      var files = {}
      release.assets.forEach(function (f) {
        var m = /\.(exe|dmg|AppImage|deb)$/.exec(f.name)
        if (m) files[m[1]] = f.browser_download_url
      })
      apply(files)
      try {
        localStorage.setItem(KEY, JSON.stringify({ time: Date.now(), files: files }))
      } catch (e) {}
    })
    .catch(function () {})
})()
