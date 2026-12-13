import { makeView } from './view.mjs'
import { makeTour } from './tour.mjs'
import { makeAudio } from './audio.mjs'
import { makeDialogs } from './dialogs.mjs'
import { makeAnnotations } from './annotations.mjs'
import {
  trace,
  normalize,
  readable,
  spoken,
  keyFor,
  cords,
  N,
  SPACE,
  encode,
  startPosition,
} from './cipher.mjs'
import { shuffledWords, words } from './words.mjs'
import { icon, emblem } from './icons.mjs'
import { story } from './copy.mjs'
import { clamp, smooth, mix, ease, seed } from './shapes.mjs'

const $ = (id) => document.getElementById(id)
const all = (selector) => Array.from(document.querySelectorAll(selector))
const canvas = $('model')
const exhibit = $('exhibit')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const audio = makeAudio()
const randomWord = shuffledWords()
const neutral = () => ({ yaw: 0, pitch: 0, zoom: 1 })
const state = {
  level: 0,
  depth: reduced ? 0 : -1,
  mode: 'enc',
  text: words[0],
  start: startPosition,
  plugged: true,
  index: 0,
  frames: [],
  progress: 1,
  rate: 1,
  playing: false,
  done: false,
  single: true,
  time: 0,
  reduce: reduced,
  view: neutral(),
  hover: null,
  dragging: false,
  userText: '',
  manual: false,
  get frame() {
    return this.frames[this.index]
  },
  get result() {
    return this.frames.map((f) => f.output).join('')
  },
}
const s = state
let view,
  tour,
  dialogs,
  anim,
  zoomAnim,
  frameHandle,
  prevTime,
  needsPaint = true,
  noticeTimer,
  delivery,
  rewinding
let first = true,
  wasMoving = false,
  announceKey = ''
let currentWord = '',
  tileStatus = '',
  info = ''
const annotate = makeAnnotations((action) => dialogs.showDetail(action))
const DURATIONS = [1.57, 3.8, 4.38, 4.76]
function planFrame() {
  if (!frameHandle && view && !document.hidden) frameHandle = requestAnimationFrame(tick)
}
function drawSoon() {
  needsPaint = true
  planFrame()
}
function notify(text, ms = 2100) {
  clearTimeout(noticeTimer)
  $('notice').textContent = text
  $('notice').hidden = false
  noticeTimer = setTimeout(() => ($('notice').hidden = true), ms)
}
function setIcon(button, name, label) {
  button.querySelector('i').innerHTML = icon(name)
  button.title = label
  button.setAttribute('aria-label', label)
}
function setSound() {
  const enabled = s.touring ? tour.audible : audio.enabled
  const label = s.touring
    ? enabled
      ? 'Выключить озвучку'
      : 'Включить озвучку'
    : enabled
      ? 'Выключить звук'
      : 'Включить звук'
  setIcon($('sound'), enabled ? 'sound' : 'mute', label)
  $('sound').setAttribute('aria-pressed', enabled)
}
function updateButtons() {
  setSound()
  for (const el of all('button[data-mode]')) el.setAttribute('aria-pressed', el.dataset.mode === s.mode)
  for (const el of all('button[data-level]')) {
    const active = +el.dataset.level === s.level
    if (active) el.setAttribute('aria-current', 'step')
    else el.removeAttribute('aria-current')
    const label = el.querySelector('span+span').textContent
    el.title = label
    el.setAttribute('aria-label', label)
  }
  $('openCase').hidden = s.level !== -1 || s.touring
  const guided = !!s.touring
  $('tourStep').hidden = !guided
  $('tour').setAttribute('aria-pressed', guided)
  $('tour').querySelector('span').textContent = guided ? 'Завершить' : 'Экскурсия'
  setIcon(
    $('tour'),
    guided ? 'close' : 'headphones',
    guided ? 'Завершить экскурсию' : 'Экскурсия с озвучкой',
  )
  setIcon($('next'), 'step', guided ? 'Следующая часть' : 'Следующая буква')
  setIcon($('replay'), 'reset', guided ? 'С начала экскурсии' : 'Начать сначала')
  exhibit.classList.toggle('guided', guided)
  const pause = s.playing && !s.single
  const name = pause
    ? 'Пауза'
    : s.done
      ? 'Повторить'
      : !s.single && s.progress < 1
        ? 'Продолжить'
        : 'Запустить'
  setIcon($('play'), pause ? 'pause' : 'play', name)
  $('play').querySelector('span').textContent = name
  $('inputName').textContent = s.mode === 'enc' ? 'Сообщение' : 'Шифр'
  $('outputName').textContent = s.mode === 'enc' ? 'Шифр' : 'Сообщение'
  exhibit.style.setProperty('--tempo', String(1 / s.rate))
  $('rate').querySelector('span').textContent = String(s.rate).replace('.', ',') + '×'
  for (const el of all('[data-rate]')) el.setAttribute('aria-pressed', +el.dataset.rate === s.rate)
  exhibit.dataset.scene = s.level
  exhibit.dataset.operation = s.mode
  exhibit.dataset.playing = s.playing
  $('dust').hidden = s.reduce
}
function syncTiles() {
  const key = s.text + '>' + s.result
  if (currentWord !== key) {
    for (const [id, word] of [
      ['letters', s.text],
      ['encoded', s.result],
    ]) {
      const row = $(id)
      row.classList.toggle('short', word.length <= 7)
      row.classList.toggle('seven', word.length >= 7)
      row.style.setProperty('--slots', Math.max(4, Math.min(7, word.length)))
      row.replaceChildren(
        ...Array.from(word, (ch, i) => {
          const btn = document.createElement('button')
          btn.textContent = ch
          btn.dataset.index = i
          if (ch === SPACE) btn.title = 'Пробел'
          btn.setAttribute(
            'aria-label',
            'Буква ' + (i + 1) + ' из ' + word.length + ' — ' + spoken(ch) + '. Показать путь',
          )
          btn.onclick = () => {
            stopTour()
            s.manual = false
            playFrom(i, true)
          }
          return btn
        }),
      )
    }
    currentWord = key
    tileStatus = ''
    if (view) view.resize()
  }
  const status = s.index + '|' + (s.progress < 0.81) + '|' + s.done
  if (status !== tileStatus) {
    for (const row of [$('letters'), $('encoded')]) {
      for (const btn of row.children) {
        const i = +btn.dataset.index,
          active = i === s.index
        btn.classList.toggle('future', i > s.index)
        btn.setAttribute('aria-current', active ? 'true' : 'false')
        if (row.id === 'encoded') {
          const waiting = active && s.progress < 0.81
          btn.classList.toggle('waiting', waiting)
          const txt = waiting ? '–' : s.frames[i].output
          if (btn.textContent !== txt) btn.textContent = txt
        }
      }
      const focus = row.children[s.index]
      const x = focus.offsetLeft - row.firstElementChild.offsetLeft
      if (
        row.scrollWidth > row.clientWidth + 1 &&
        (x < row.scrollLeft || x + focus.offsetWidth > row.scrollLeft + row.clientWidth - 1)
      ) {
        row.scrollLeft = Math.max(0, x + focus.offsetWidth / 2 - row.clientWidth / 2)
      }
    }
    const counter = $('count')
    counter.hidden = s.text.length <= 7
    counter.textContent = s.index + 1 + ' / ' + s.text.length
    tileStatus = status
  }
  const compareLetters =
    s.touring && ((s.part === 0 && s.line >= 4) || (s.part === 5 && s.line >= 2 && s.line <= 4))
  const explainMode =
    s.touring && ((s.part === 0 && s.line === 2) || (s.part === 6 && s.mode === 'dec' && s.line < 2))
  exhibit.classList.toggle('explain-mode', !!explainMode)
  exhibit.classList.toggle('compare-em', !!compareLetters)
  exhibit.classList.toggle('compare-lamps', !!compareLetters && s.part === 5 && s.progress >= 0.81)
  const label =
    s.rewind && !s.touring
      ? 'Возвращаем колёса на <b class="amber">' + s.start + '</b>, чтобы прочитать шифр.'
      : story(s)
  if (info !== label) {
    $('hint').innerHTML = label
    info = label
  }
  if (s.progress >= 0.81 && !s.touring) {
    const text =
      'Буква ' +
      (s.index + 1) +
      ' из ' +
      s.frames.length +
      '. Клавиша ' +
      spoken(s.frame.input) +
      '. Лампа ' +
      spoken(s.frame.output) +
      '.'
    if (announceKey !== text || s.done) {
      $('announce').textContent = text + (s.done ? ' Результат — ' + s.result : '')
      announceKey = text
    }
  }
}
function refresh() {
  updateButtons()
  syncTiles()
  drawSoon()
}
function cancelRewind() {
  rewinding = null
  s.rewind = null
}
function recompute() {
  cancelRewind()
  s.frames = trace(s.text, s.start, s.plugged ? cords : [])
  s.index = 0
  s.done = false
  s.progress = 1
  syncTiles()
}
function stopTour() {
  if (tour?.active) tour.exit()
}
function pause() {
  if (tour?.active) {
    tour.pause()
    return
  }
  s.playing = false
  if (anim) anim.after = null
  refresh()
}
function resume() {
  if (tour?.active) {
    tour.resume()
    return
  }
  if (s.progress >= 1) s.progress = 0
  s.playing = true
  s.done = false
  refresh()
}
function startAnimation(target, after, instant = false) {
  const dist = Math.abs(target - s.depth)
  s.level = target
  s.hover = null
  s.dragging = false
  canvas.classList.remove('drag', 'hot')
  s.view = neutral()
  zoomAnim = null
  if (dist < 0.005 || s.reduce || instant) {
    s.depth = target
    anim = null
    after?.()
  } else {
    if (target === -1 || s.depth < -0.5) audio.open(s.rate)
    else audio.rotate()
    anim = { start: s.depth, target, t: 0, duration: Math.min(2.16, 0.54 + 0.53 * dist), after }
  }
  refresh()
}
function goTo(target, { initial = false, quiet = false } = {}) {
  if (!view) return
  stopTour()
  cancelRewind()
  target = clamp(target, -1, 3)
  const continueWord = s.playing && !s.single
  s.playing = false
  s.progress = 1
  s.done = false
  startAnimation(target, () => {
    if (target === -1 || quiet || (s.reduce && !continueWord)) {
      refresh()
      return
    }
    playFrom(s.index, !continueWord)
  })
  if (anim && target === 0 && anim.start === -1 && view.cache && state.plugged) {
    s.progress = 0
    anim.duration = 2
    anim.intro = true
    view.cache.startFilm(s.rate)
  } else {
    view.cache?.stopFilm()
    if (initial && anim) {
      s.progress = 0
      anim.duration = 1.89
      anim.t = -0.19
    }
  }
  if ((innerWidth <= 760 || innerHeight < 545) && !initial) {
    const btn = document.querySelector('button[data-level="' + target + '"]')
    if (!s.reduce && target !== 3) notify(btn.getAttribute('aria-label'), 800)
  }
}
function playFrom(index, single = false) {
  if (!view) return
  cancelRewind()
  if (s.level === -1 || s.depth < -0.03) {
    s.playing = false
    startAnimation(0, () => playFrom(index, single))
    return
  }
  if (anim) anim.after = null
  s.index = clamp(index, 0, s.frames.length - 1)
  s.progress = 0
  s.single = single
  s.playing = true
  s.done = false
  refresh()
}
function togglePlay() {
  if (!view) return
  if (tour.active) {
    tour.toggle()
    return
  }
  s.manual = false
  if (s.playing && !s.single) {
    pause()
    return
  }
  if (!s.single && !s.done && s.progress < 1) {
    resume()
    return
  }
  if (s.playing && s.single && s.progress < 0.47 && !anim) {
    s.single = false
    refresh()
    return
  }
  playFrom(s.done || s.index === s.frames.length - 1 ? 0 : s.index)
}
function chooseMode(mode) {
  stopTour()
  if (s.mode === mode || !view) return
  const result = s.result
  const from = [...s.frame.pos]
  s.mode = mode
  s.text = result
  s.manual = false
  s.userText = ''
  recompute()
  delivery = s.reduce ? null : { t: 0 }
  playFrom(0)
  if (mode === 'dec' && !s.reduce && s.level >= 0) {
    const to = s.frames[0].before
    rewinding = { t: 0, from: from.map((value, i) => (value < to[i] ? value + N : value)), to }
    s.rewind = rewinding.from
    audio.rotate()
  }
}
function setText(raw, forceEncrypt = false) {
  stopTour()
  if (forceEncrypt) s.mode = 'enc'
  const text = normalize(raw).slice(0, 80)
  if (!text) return
  s.text = text
  s.manual = false
  s.userText = raw
  recompute()
  delivery = s.reduce ? null : { t: 0 }
  playFrom(0)
}
function addLetter(letter) {
  stopTour()
  const word = (s.manual ? s.text : '') + letter
  if (word.length > 80) {
    notify('До 80 букв. Нажмите на карандаш, чтобы начать новое слово.')
    return
  }
  s.manual = true
  s.userText = ''
  s.text = word
  recompute()
  playFrom(word.length - 1, true)
}
function configure(start, plugged, reduce) {
  stopTour()
  s.start = start
  s.plugged = plugged
  s.reduce = reduce
  s.manual = false
  delivery = null
  s.delivery = undefined
  anim = null
  s.depth = s.level
  view.cache?.stopFilm()
  recompute()
  if (s.level === -1) refresh()
  else playFrom(0, true)
}
function tick(timestamp) {
  frameHandle = null
  const dt = prevTime ? Math.min(view.software ? 0.265 : 0.102, (timestamp - prevTime) / 1000) : 0
  prevTime = timestamp
  // Timelines below are expressed in seconds at 1×. Apply the rate once.
  const sceneDt = dt * s.rate
  s.time += sceneDt
  if (tour?.active) {
    if (s.playing) {
      tour.apply()
      needsPaint = true
    }
  } else if (anim) {
    const a = anim
    a.t += sceneDt
    if (a.intro && view.cache?.running && !view.cache.video.paused) a.t = view.cache.video.currentTime
    const t = clamp(a.t / a.duration)
    s.depth = mix(a.start, a.target, ease(t))
    if (t === 1) {
      anim = null
      s.depth = a.target
      a.after?.()
    }
    needsPaint = true
  } else if (rewinding && s.playing) {
    const a = rewinding
    a.t += sceneDt
    s.rewind = a.from.map((v, i) => mix(v, a.to[i], smooth(0, 0.921, a.t)))
    if (a.t >= 1.13) cancelRewind()
    needsPaint = true
  } else if (s.playing) {
    const before = s.progress
    const duration = s.manual && s.level === 0 ? 0.81 : DURATIONS[Math.max(0, s.level)]
    s.progress = Math.min(1, s.progress + sceneDt / duration)
    if (before < 0.087 && s.progress >= 0.087) audio.click()
    if (before < 0.218 && s.progress >= 0.218) audio.rotate()
    if (before < 0.81 && s.progress >= 0.81) audio.light()
    if (s.progress === 1) {
      if (s.single || s.index === s.frames.length - 1) {
        s.playing = false
        s.done = !s.single
        updateButtons()
      } else {
        s.index++
        s.progress = 0
      }
    }
    needsPaint = true
  }
  if (zoomAnim) {
    zoomAnim.t += sceneDt
    const f = smooth(0, 0.35, zoomAnim.t)
    for (const k of ['zoom', 'pitch', 'yaw']) s.view[k] = mix(zoomAnim.start[k], zoomAnim.target[k], f)
    if (f === 1) zoomAnim = null
    needsPaint = true
  }
  if (delivery) {
    delivery.t += sceneDt
    s.delivery = 1 - smooth(0.02, 1.05, delivery.t)
    if (s.delivery === 0) {
      delivery = null
      s.delivery = undefined
    }
    needsPaint = true
  }
  const moving = !!(s.dragging || s.playing || zoomAnim || anim || delivery)
  if (first || (wasMoving && !moving)) needsPaint = true
  if (needsPaint) {
    s.moving = moving && !first
    if (!s.touring) s.intro = !!anim?.intro
    syncTiles()
    const result = view.render(s)
    annotate(s, result)
    needsPaint = false
    if (first) {
      first = false
      document.body.dataset.ready = 'true'
      if (!s.reduce) goTo(0, { initial: true })
    }
  }
  wasMoving = moving
  if (moving || needsPaint || anim || s.playing || zoomAnim) planFrame()
  else prevTime = 0
}
function zoom(target) {
  if (!view) return
  const next = typeof target === 'number' ? { ...s.view, zoom: clamp(target, 0.72, 1.93) } : target
  if (s.reduce) s.view = next
  else zoomAnim = { start: { ...s.view }, target: next, t: 0 }
  drawSoon()
}
function gestures() {
  const contacts = new Map()
  let previous,
    pressed,
    moved,
    pinch,
    wheel = 0,
    lastWheel = 0
  const distance = () => {
    const [a, b] = contacts.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!view || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    contacts.set(e.pointerId, { x: e.clientX, y: e.clientY })
    zoomAnim = null
    previous = { x: e.clientX, y: e.clientY }
    if (contacts.size === 2) {
      pinch = { distance: distance(), zoom: s.view.zoom }
      moved = true
    } else if (contacts.size === 1) {
      moved = false
      pressed = { ...previous }
    }
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!view) return
    if (contacts.has(e.pointerId)) {
      contacts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (contacts.size === 2 && pinch) {
        s.view.zoom = clamp((pinch.zoom * distance()) / Math.max(1, pinch.distance), 0.72, 1.93)
        moved = true
      } else {
        const dx = e.clientX - previous.x,
          dy = e.clientY - previous.y
        if (pressed && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 4) moved = true
        previous = { x: e.clientX, y: e.clientY }
        if (moved) {
          if (view.orbit) {
            s.view.yaw = clamp(s.view.yaw - dx * 0.006, -1.23, 1.29)
            s.view.pitch = clamp(s.view.pitch + dy * 0.004, -0.51, 0.61)
          }
        }
      }
      if (moved) {
        s.dragging = true
        s.hover = null
        canvas.classList.add('drag')
        drawSoon()
      }
    } else if (e.pointerType === 'mouse' && !anim && !s.playing) {
      const hit = view.at(e.clientX, e.clientY, s.level)
      canvas.classList.toggle('hot', !!hit)
      const letter = hit?.length === 1 ? hit : null
      if (letter !== s.hover && !view.software) {
        s.hover = letter
        drawSoon()
      }
    }
  })
  function end(e, click = false) {
    if (!contacts.has(e.pointerId)) return
    contacts.delete(e.pointerId)
    if (!contacts.size) {
      s.dragging = false
      canvas.classList.remove('drag')
      if (moved) {
        if (s.level === -1 && s.view.zoom > 1.21) goTo(0)
        else drawSoon()
      }
      if (!moved && click && !anim) {
        const hit = view.at(e.clientX, e.clientY, s.level)
        if (tour.active && hit !== 'film') {
          tour.toggle()
          return
        }
        if (hit?.length === 1) addLetter(hit)
        else if (hit === 'open') goTo(0)
        else if (hit === 'close') goTo(-1)
        else if (hit === 'edit') dialogs.edit()
        else if (hit === 'film') dialogs.film()
        else if (hit === 'inside') goTo(1)
        else if (hit && s.level === 1) goTo(2)
        else if (hit) dialogs.showDetail(hit)
      }
      pinch = null
    } else previous = Array.from(contacts.values())[0]
  }
  canvas.onpointerup = (e) => end(e, true)
  canvas.onpointercancel = (e) => end(e)
  canvas.onlostpointercapture = (e) => end(e)
  canvas.onpointerleave = () => {
    if (s.hover) {
      s.hover = null
      drawSoon()
    }
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!view || e.ctrlKey) return
      e.preventDefault()
      if (anim) return
      const t = performance.now()
      if (t - lastWheel > 360) wheel = 0
      lastWheel = t
      wheel += e.deltaY * (e.deltaMode === 1 ? 18 : 1)
      if (Math.abs(wheel) < 60) return
      const dir = wheel < 0 ? 1 : -1
      wheel = 0
      if (s.level + dir >= -1 && s.level + dir <= 3) goTo(s.level + dir)
      else zoom(s.view.zoom + dir * 0.16)
    },
    { passive: false },
  )
}
function closeRate() {
  $('rates').hidden = true
  $('rate').setAttribute('aria-expanded', 'false')
}
function bindUI() {
  all('[data-icon]').forEach((i) => (i.innerHTML = icon(i.dataset.icon)))
  $('seal').innerHTML = emblem()
  const rnd = seed(989)
  for (let i = 0; i < 48; i++) {
    const dot = document.createElement('b')
    dot.style.cssText =
      'top:' +
      rnd() * 98 +
      '%;left:' +
      rnd() * 99 +
      '%;--t:' +
      (16 * rnd() + 7) +
      's;--delay:-' +
      rnd() * 26 +
      's;--s:' +
      (rnd() ** 3 * 1.86 + 0.58) +
      'px'
    $('dust').appendChild(dot)
  }
  for (const el of all('button[data-mode]')) el.onclick = () => chooseMode(el.dataset.mode)
  for (const el of all('button[data-level]')) el.onclick = () => goTo(+el.dataset.level)
  $('openCase').onclick = () => goTo(0)
  $('play').onclick = togglePlay
  $('replay').onclick = () => {
    if (tour?.active) return tour.seek(0)
    s.manual = false
    playFrom(0, false)
  }
  $('next').onclick = () => {
    if (tour?.active) return tour.step(1)
    s.manual = false
    playFrom((s.index + 1) % s.frames.length, true)
  }
  $('edit').onclick = () => {
    stopTour()
    dialogs.edit()
  }
  $('random').onclick = () => {
    stopTour()
    const word = randomWord(s.mode === 'enc' ? s.text : s.result)
    const input = s.mode === 'enc' ? word : encode(word, s.start, s.plugged ? cords : [])
    setText(input)
  }
  $('settings').onclick = () => {
    stopTour()
    dialogs.settings()
  }
  $('tour').onclick = () => {
    if (!tour) return
    if (tour.active) {
      tour.exit()
      return
    }
    cancelRewind()
    anim = null
    delivery = null
    s.delivery = undefined
    zoomAnim = null
    view.cache?.stopFilm()
    tour.start()
  }
  $('filmPrint').onclick = dialogs.film
  $('help').onclick = dialogs.help
  $('explanation').onclick = () => dialogs.showDetail()
  $('copy').onclick = async () => {
    const value = s.mode === 'dec' ? readable(s.result) : s.result
    try {
      await navigator.clipboard.writeText(value)
      $('copy').querySelector('i').innerHTML = icon('done')
      notify('Скопировано')
      setTimeout(() => ($('copy').querySelector('i').innerHTML = icon('copy')), 1350)
    } catch {
      dialogs.manualCopy(value)
    }
  }
  $('rate').onclick = () => {
    $('rates').hidden = !$('rates').hidden
    $('rate').setAttribute('aria-expanded', !$('rates').hidden)
  }
  all('[data-rate]').forEach(
    (b) =>
      (b.onclick = () => {
        s.rate = +b.dataset.rate
        if (view?.cache) view.cache.video.playbackRate = s.rate
        if (tour?.active) tour.changeRate(s.rate)
        refresh()
        closeRate()
        $('rate').focus()
      }),
  )
  $('resetView').onclick = () => zoom(neutral())
  $('zoomIn').onclick = () =>
    s.level === -1 ? goTo(0) : zoom((zoomAnim?.target.zoom ?? s.view.zoom) * 1.19)
  $('zoomOut').onclick = () => zoom((zoomAnim?.target.zoom ?? s.view.zoom) / 1.19)
  $('sound').onclick = () => {
    const enabled = tour?.active ? tour.toggleVoice() : audio.toggle()
    if (enabled === null) {
      notify('Этот браузер не воспроизводит звук.')
      return
    }
    setSound()
  }
  if (!document.fullscreenEnabled) $('full').hidden = true
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await exhibit.requestFullscreen()
    } catch {
      notify('Браузер не разрешил полноэкранный режим.')
    }
  }
  document.addEventListener('fullscreenchange', () =>
    setIcon(
      $('full'),
      document.fullscreenElement ? 'exit' : 'fullscreen',
      document.fullscreenElement ? 'Выйти из полноэкранного режима' : 'На весь экран',
    ),
  )
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.speed')) closeRate()
  })
  document.addEventListener('keydown', (e) => {
    if (!view || $('modal').open || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
    const key = e.key
    if (key === 'Escape') {
      if (tour.active) {
        tour.exit()
        return
      }
      closeRate()
      zoom(neutral())
      return
    }
    if (key === ' ' && s.manual) {
      e.preventDefault()
      addLetter(SPACE)
      return
    }
    if (key === ' ' && document.activeElement?.tagName === 'BUTTON') return
    if (key === ' ') {
      e.preventDefault()
      togglePlay()
    } else if (key === 'ArrowRight' || key === 'ArrowLeft') {
      e.preventDefault()
      if (tour.active) {
        tour.step(key === 'ArrowRight' ? 1 : -1)
        return
      }
      s.manual = false
      playFrom((s.index + (key === 'ArrowRight' ? 1 : -1) + s.frames.length) % s.frames.length, true)
    } else if (key === 'ArrowUp' || key === 'ArrowDown') {
      e.preventDefault()
      goTo(s.level + (key === 'ArrowUp' ? -1 : 1))
    } else if (/^[1-5]$/.test(key)) goTo(+key - 2)
    else if (key.length === 1 && keyFor(key)) {
      e.preventDefault()
      addLetter(keyFor(key))
    } else if (key === 'Backspace' && s.manual) {
      e.preventDefault()
      if (s.text.length > 1) {
        s.text = s.text.slice(0, -1)
        recompute()
        playFrom(s.text.length - 1, true)
      } else {
        s.manual = false
        dialogs.edit()
      }
    }
  })
  gestures()
  const resize = () => {
    if (view) {
      view.resize()
      drawSoon()
    }
  }
  new ResizeObserver(resize).observe(exhibit)
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (tour?.active) tour.pause()
      cancelAnimationFrame(frameHandle)
      frameHandle = null
      prevTime = 0
    } else drawSoon()
  })
}
async function boot() {
  dialogs = makeDialogs(s, { pause, resume, setText, configure })
  bindUI()
  recompute()
  updateButtons()
  await document.fonts.ready
  view = await makeView(canvas)
  tour = makeTour(s, refresh, notify, view.cache)
  if (!view.orbit) {
    canvas.setAttribute('aria-label', 'Модель Энигмы. Выбирайте уровень приближения кнопками слева.')
    exhibit.classList.add('still-views')
    $('resetView').title = 'Сбросить приближение'
    notify('WebGL недоступен. Работают пять ракурсов, увеличение и шифрование.', 4600)
  }
  view.resize()
  drawSoon()
}
boot().catch((err) => {
  console.error(err.message)
  $('loading').querySelector('span:last-child').textContent =
    'Для этой модели требуется WebGL 2. Проверьте аппаратное ускорение в браузере.'
})
