import track from '../audio/guide.mp3'
import spacedTrack from '../audio/guide-spaced.mp3'
import timing from '../audio/timing.json'
import { trace, cords } from './cipher.mjs'
import { clamp, smooth, mix, ease } from './math.mjs'

import script from '../audio/cues.json'

// Keep the captions in sync with the recorded narration.
const sentences = script.map((chapter) => chapter.map(([line]) => line))
const beginnings = timing.map((_, i) => timing.slice(0, i).reduce((a, t) => a + t.at(-1), 0))
const text = 'МАМА',
  encrypted = trace(text, 'ААА', cords)
const cipher = encrypted.map((f) => f.output).join('')
const decrypted = trace(cipher, 'ААА', cords)

function interpolate(t, knots) {
  for (let i = 1; i < knots.length; i++) {
    const [a, start] = knots[i - 1],
      [b, end] = knots[i]
    if (t <= b) return mix(start, end, clamp((t - a) / (b - a)))
  }
  return knots.at(-1)[1]
}
// The spoken introduction and the explanation of the mode change are short
// at either rate. Mechanical demonstrations retain the full 2× viewing time.
const endOfIntro = timing[0][3]
const handoffStart = beginnings[6] + timing[6][0]
const handoffEnd = beginnings[6] + timing[6][2]
const lastCue = beginnings.at(-1) + timing.at(-1).at(-1)
const toSpaced = (t) =>
  t * 2 - Math.min(t, endOfIntro) - clamp(t - handoffStart, 0, handoffEnd - handoffStart)
const spacedKnots = [0, endOfIntro, handoffStart, handoffEnd, lastCue].map((t) => [toSpaced(t), t])
export function tourPose(sec, reduce, rate = 1) {
  const part = Math.max(0, beginnings.filter((t) => sec >= t).length - 1)
  const t = sec - beginnings[part]
  const line = Math.max(0, timing[part].filter((n) => t >= n).length - 1)
  const subtitle = sentences[part][Math.min(line, sentences[part].length - 1)]
  const cues = timing[part]
  const move = (a, b, begin, duration) => mix(a, b, ease(clamp((t - begin) / duration)))
  const inverse = part === 6 && t >= cues[0] + 1.6
  let rewind = null,
    depth = 0,
    index = 0,
    progress = 0
  // Cue offsets refer to speech at 1×. The half-speed recording uses the
  // same positions, doubled, with natural breathing space after each line.
  switch (part) {
    case 0:
      depth = move(-1, 0, 0.37, 2.024 * (rate === 0.5 ? 2 : 1))
      break
    case 1:
      progress = clamp((t - cues[2] - 0.32) / 1.16)
      break
    case 2:
      depth = move(0, 1, 0.04, 1.76)
      progress = interpolate(t, [
        [0, 1],
        [0.18, 1],
        [1.37, 0.177],
        [cues[3], 0.204],
        [cues[3] + 1.05, 0.223],
        [cues.at(-1), 0.333],
      ])
      break
    case 3:
      depth = move(1, 2, 0.08, 1.67)
      progress = interpolate(t, [
        [0, 0.333],
        [0.6, 0.33],
        [1.57, 0],
        [cues[2] + 0.32, 0],
        [cues[2] + 1.41, 0.108],
        [cues[3] - 0.22, 0.228],
        [cues.at(-1), 0.229],
      ])
      break
    case 4:
      depth = move(2, 3, 0, 1.31)
      progress = interpolate(t, [
        [0, 0.229],
        [cues[1], 0.243],
        [cues[2], 0.47],
        [cues[2] + 1.31, 0.514],
        [cues[3], 0.565],
        [cues[3] + 2.01, 0.818],
        [cues[3] + 2.53, 1],
      ])
      break
    case 5: {
      depth = move(3, 0, 0.03, 2.02)
      index = t < cues[1] ? 0 : t < cues[2] ? 1 : t < cues[5] ? 2 : 3
      if (index === 0) progress = 1
      if (index === 1) progress = clamp((t - cues[1] - 0.08) / 1.12)
      if (index === 2)
        progress = interpolate(t, [
          [cues[2], 0],
          [cues[2] + 0.64, 0.146],
          [cues[2] + 1.08, 0.219],
          [cues[3], 0.23],
          [cues[3] + 0.893, 0.83],
          [cues[3] + 1.24, 1],
        ])
      if (index === 3) progress = clamp((t - cues[5] - 0.055) / 1.202)
      break
    }
    case 6:
      if (!inverse) {
        index = 3
        progress = 1
      } else {
        if (!reduce && t < cues[4])
          rewind = encrypted.at(-1).pos.map((v) => v * (1 - smooth(cues[3] + 0.08, cues[4] - 0.31, t)))
        const rest = t - cues[7]
        index = rest < 1.15 ? 0 : rest < 1.86 ? 1 : rest < 2.77 ? 2 : 3
        const start = [cues[4] + 0.224, cues[7] + 1.15, cues[7] + 1.86, cues[7] + 2.77][index]
        progress = clamp((t - start) / [1.33, 0.68, 0.79, 0.92][index])
      }
      break
  }
  const level = Math.round(depth)
  if (reduce) depth = level
  return {
    part,
    line,
    subtitle,
    level,
    depth,
    index,
    progress,
    rewind,
    mode: inverse ? 'dec' : 'enc',
    frames: inverse ? decrypted : encrypted,
    text: inverse ? cipher : text,
  }
}

export function makeTour(s, refresh, notify, cache) {
  // The slow soundtrack contains the original speech with a longer pause
  // after each cue. The mechanism and captions share the same logical clock.
  const normal = new Audio(track)
  const spaced = new Audio(spacedTrack)
  normal.preload = spaced.preload = 'metadata'
  const narration = (rate) => (rate === 0.5 ? spaced : normal)
  let voice = narration(s.rate)
  const timeScale = () => (voice === spaced ? 2 : 1)
  const sceneTime = () =>
    voice === spaced ? interpolate(voice.currentTime, spacedKnots) : voice.currentTime
  const toMedia = (t) => (voice === spaced ? toSpaced(t) : t)
  let saved = null,
    current = -1,
    lastText = '',
    done = false
  const getPause = () => voice.paused || done
  function fail() {
    notify('Озвучка недоступна в этом браузере. В справке есть текстовое объяснение.', 4200)
    exit()
  }
  function apply() {
    if (!saved) return
    const next = tourPose(sceneTime(), s.reduce, s.rate)
    const previous = s.depth,
      previousLevel = s.level
    const prevMode = s.mode
    if (next.part === 0 && previous === -1 && next.depth > -1 && next.depth < 0) {
      cache?.startFilm(s.rate)
    }
    if (next.part !== 0 && cache?.running) cache.stopFilm()
    Object.assign(s, next, {
      playing: !getPause(),
      single: false,
      done,
      manual: false,
      intro: next.part === 0 && next.depth < 0,
    })
    if (current !== next.part || prevMode !== next.mode || previousLevel !== next.level) {
      current = next.part
      document.getElementById('tourStep').textContent = current + 1 + ' / 7'
      refresh()
    }
    if (lastText !== s.subtitle) {
      document.getElementById('announce').textContent = s.subtitle.replace(/<[^>]+>/g, '')
      lastText = s.subtitle
    }
  }
  function run() {
    if (done) {
      voice.currentTime = 0
      done = false
      current = -1
    }
    voice.playbackRate = s.rate * timeScale()
    voice
      .play()
      .then(() => {
        apply()
        refresh()
      })
      .catch((e) => {
        if (e.name !== 'AbortError') fail()
      })
    if (cache?.running) cache.video.play().catch(() => {})
    s.playing = true
    s.done = false
    refresh()
  }
  function changeRate(rate) {
    const next = narration(rate)
    if (next === voice) {
      voice.playbackRate = rate * timeScale()
      return
    }
    const position = sceneTime()
    const playing = !getPause()
    voice.pause()
    next.muted = voice.muted
    voice = next
    voice.currentTime = toMedia(position)
    voice.playbackRate = rate * timeScale()
    if (playing) run()
  }
  function start() {
    if (saved) return
    voice = narration(s.rate)
    saved = {}
    for (const k of [
      'mode',
      'text',
      'start',
      'plugged',
      'index',
      'frames',
      'level',
      'depth',
      'progress',
      'userText',
      'manual',
      'view',
      'done',
      'single',
    ])
      saved[k] = s[k]
    saved.depth = saved.level
    Object.assign(s, {
      touring: true,
      level: -1,
      depth: -1,
      start: 'ААА',
      plugged: true,
      userText: '',
      manual: false,
      view: { yaw: 0, pitch: 0, zoom: 1 },
    })
    done = false
    current = -1
    voice.muted = false
    voice.currentTime = 0
    run()
    apply()
  }
  function exit() {
    if (!saved) return
    voice.pause()
    cache?.stopFilm()
    Object.assign(s, saved, { touring: false, subtitle: '', playing: false, intro: false, rewind: null })
    saved = null
    current = -1
    done = false
    refresh()
  }
  function pause() {
    voice.pause()
    if (cache?.running) cache.video.pause()
    s.playing = false
    refresh()
  }
  function seek(part) {
    cache?.stopFilm()
    if (part > 6) {
      voice.currentTime = voice.duration - 0.05
      done = false
      run()
      return
    }
    voice.currentTime = toMedia(beginnings[clamp(part, 0, 6)] + 0.001)
    done = false
    apply()
    run()
  }
  normal.onended = spaced.onended = (event) => {
    if (event.target !== voice) return
    if (!saved) return
    done = true
    s.playing = false
    s.done = true
    s.index = 3
    s.progress = 1
    s.subtitle = 'Шифр прочитан. Получилось слово «<b class="amber">МАМА</b>».'
    refresh()
  }
  return {
    apply,
    exit,
    start,
    pause,
    resume: run,
    seek,
    toggle: () => (getPause() ? run() : pause()),
    changeRate,
    toggleVoice: () => {
      voice.muted = !voice.muted
      return !voice.muted
    },
    get audible() {
      return !voice.muted
    },
    step: (delta) => seek(current + delta),
    get active() {
      return !!saved
    },
    get done() {
      return done
    },
  }
}
