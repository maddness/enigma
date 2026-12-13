import { clamp } from './shapes.mjs'
import { letter, spoken } from './cipher.mjs'
import { contactTimes } from './rotors.mjs'
import { icon } from './icons.mjs'

const teal = '#76eae1',
  gold = '#ffd079',
  neutral = '#eac78d'
const fixed = (n) => Math.round(n * 10) / 10
export function makeAnnotations(onDetail) {
  const area = document.getElementById('annotations')
  const points = document.getElementById('points')
  const svg = document.getElementById('leaders')
  let last = '',
    lastPoints = ''
  points.addEventListener('click', (e) => {
    const action = e.target.closest('button')?.dataset.detail
    if (action) onDetail(action)
  })
  return function annotate(s, v) {
    const { screen: wnd } = v
    const { w, h, top, bottom, left, right, phone, compact } = wnd
    const { level, frame, depth, view } = s
    const hiding = level < 0 || Math.abs(level - depth) > 0.052 || s.dragging
    area.style.visibility = hiding ? 'hidden' : 'visible'
    if (hiding) {
      if (last) {
        points.replaceChildren()
        svg.replaceChildren()
        last = lastPoints = ''
      }
      return
    }
    const html = [],
      lines = []
    const size = h / v.camSize
    const font = clamp(w * 0.0111, phone ? 12 : 14, 18)
    const simpleView = Math.abs(view.yaw) < 0.49 && Math.abs(view.pitch) < 0.38 && view.zoom < 1.17
    function add(p, css, text, action, style = '') {
      const tag = action ? 'button' : 'span'
      const attrs = action ? ' data-detail="' + action + '"' : ''
      html.push(
        '<' +
          tag +
          attrs +
          ' class="' +
          css +
          '" style="left:' +
          fixed(p.x) +
          'px;top:' +
          fixed(p.y) +
          'px;' +
          style +
          '">' +
          text +
          '</' +
          tag +
          '>',
      )
    }
    function pin(anchor, pt, text, detail, tone = 'neutral', minWidth = 92) {
      const color = tone === 'teal' ? teal : tone === 'gold' ? gold : neutral
      const x = clamp(pt.x, 8 + minWidth / 2, w - 8 - minWidth / 2)
      const pad = h <= 480 ? 15 : phone ? 18 : 23
      const y = clamp(pt.y, top + pad, bottom - pad)
      const dx = x - anchor.x,
        dy = y - anchor.y
      const kink = Math.abs(dx) > Math.abs(dy) * 1.36
      const path = kink
        ? 'L' + (anchor.x + Math.min(Math.abs(dx) * 0.56, Math.abs(dy)) * Math.sign(dx)) + ',' + y
        : 'L' + x + ',' + y
      lines.push(
        '<path d="M' +
          anchor.x +
          ' ' +
          anchor.y +
          path +
          'L' +
          x +
          ',' +
          y +
          '" stroke="' +
          color +
          '" opacity=".74"/><circle cx="' +
          anchor.x +
          '" cy="' +
          anchor.y +
          '" r="3" fill="' +
          color +
          '" stroke="#332b1c" stroke-width=".8"/>',
      )
      const detailAttr = 'data-detail="' + detail + '" data-tone="' + tone + '"'
      html.push(
        '<button ' +
          detailAttr +
          ' class="pin" style="left:' +
          fixed(x) +
          'px;top:' +
          fixed(y) +
          'px">' +
          text +
          '</button>',
      )
    }
    function keypad() {
      const show = v.amount > 0.4
      if (!show || !simpleView) return
      if (phone || w < 850 || v.key.x > w * 0.8 || v.bulb.x > w * 0.8) return
      const cx = v.pose.cx,
        cy = v.pose.cy
      const xp = Math.min(w - 100, cx + size * (level === 0 ? 5.85 : 5.76))
      let y1 = cy - size * 1.155
      let y2 = cy + size * 0.554
      if (xp > right - 66) {
        y2 = Math.min(y2, (top + bottom) * 0.49)
        y1 = y2 - 66
      }
      if (v.lit > 0.55)
        pin(
          { x: v.bulb.x + size * 0.251, y: v.bulb.y - size * 0.184 },
          { x: xp, y: y1 },
          'Лампа <strong>' + spoken(frame.output) + '</strong>',
          'lamp',
          'gold',
          96,
        )
      pin(
        { x: v.key.x + size * 0.318, y: v.key.y + size * 0.129 },
        { x: xp, y: y2 },
        'Клавиша <strong>' + spoken(frame.input) + '</strong>',
        'key',
        'teal',
        123,
      )
    }
    if (level === 0) keypad()
    if (level === 1 && simpleView) {
      const showPair = s.touring && s.part === 2 && (s.line === 1 || s.line === 2)
      if (showPair) {
        for (const pin of v.cordPins)
          lines.push(
            '<circle cx="' +
              fixed(pin.x) +
              '" cy="' +
              fixed(pin.y) +
              '" r="' +
              fixed(clamp(size * 0.174, 4, 14)) +
              '" fill="#ffb5624d" stroke="#ffe0a6" stroke-width="1.8"/>',
          )
      }
      const ant = v.centers[0],
        rt = v.rightTop
      if (phone) {
        const y = Math.max(top + 32, ant.y - 96)
        pin(ant, { x: w * 0.277, y }, 'Отражатель', 'reflect', 'gold', 103)
        pin(v.centers[2], { x: w * 0.728, y }, 'Роторы', 'rotors', 'teal', 80)
        if (v.patch.y < bottom - 32)
          pin(
            v.patch,
            { x: w * 0.397, y: Math.min(bottom - 24, v.patch.y + 89) },
            showPair ? 'Красный · С ↔ Ж' : 'Провода',
            'plugs',
            'neutral',
            90,
          )
      } else {
        const ly = clamp(ant.y - size * (h <= 480 ? 1.92 : 1.4), top + (h <= 480 ? 15 : 24), bottom - 40)
        pin(
          { x: ant.x - size * 0.267, y: ant.y - size * 0.421 },
          { x: Math.max(left + 39, ant.x - size * 2.761), y: ly },
          'Отражатель',
          'reflect',
          'gold',
          124,
        )
        pin(
          { x: rt.x - size * 0.5, y: rt.y - size * 0.11 },
          { x: Math.min(right - 45, rt.x + size * 2.428), y: rt.y - size * 0.777 },
          'Роторы',
          'rotors',
          'teal',
          94,
        )
        if (v.patch.x > left + 70)
          pin(
            v.patch,
            { x: Math.max(left + 45, v.patch.x - 3.761 * size), y: v.patch.y - 0.323 * size },
            showPair ? 'Красный · С ↔ Ж' : 'Провода',
            'plugs',
            'neutral',
            99,
          )
      }
    }
    const contact = (i, diameter) => {
      const p = v.pins[i]
      const after = v.signal + 1e-4 >= contactTimes[i]
      const active = after && v.signal < 1 && v.signal < (contactTimes[i + 1] || 1)
      if (!p || p.x < 14 || p.x > w - 14 || p.y < top + 8 || p.y > bottom - 6) return
      const type = i < 5 ? '' : ' return'
      const dest =
        i === 0
          ? 'key'
          : i === 9
            ? 'lamp'
            : i === 1 || i === 8
              ? 'plugs'
              : i === 5
                ? 'reflect'
                : 'rotor' + (i < 5 ? 5 - i : i - 5)
      add(
        p,
        'contact' + type + (after ? '' : ' pending') + (active ? ' live' : ''),
        frame.path[i],
        dest,
        '--sz:' + diameter + 'px',
      )
    }
    if (level === 2) {
      const titles = ['Отражатель', 'Ротор I', 'Ротор II', 'Ротор III']
      const distance = clamp(size * 0.548, 24, 44)
      for (let i = 0; i < 4; i++) {
        const c = v.centers[i]
        if (c.x < left + 4 || c.x > right || c.y < top || c.y > bottom) continue
        const title = phone ? (i === 0 ? 'Отражатель' : ['', 'I', 'II', 'III'][i]) : titles[i]
        const y = phone ? (i % 2 === 0 ? c.y - size * 2.253 : c.y + size * 2.28) : c.y - size * 2.26
        const nudge = phone ? (i === 0 ? -5 : 6) : 0
        if (simpleView || !phone) {
          pin(
            { x: c.x, y: c.y + Math.sign(y - c.y) * size * 1.328 },
            { x: c.x + nudge, y },
            title + (i > 0 ? ' · <strong>' + letter(v.actualPositions[i - 1]) + '</strong>' : ''),
            i === 0 ? 'reflect' : 'rotor' + i,
            i === 0 ? 'gold' : 'neutral',
            i === 0 ? 119 : 95,
          )
        }
      }
      contact(0, distance)
      contact(9, distance)
    }
    if (level === 3) {
      const labels = ['Отражатель', 'Ротор I', 'Ротор II', 'Ротор III', 'Панель']
      const pos = [...v.centers, v.board]
      const diameter = clamp(size * 0.492, phone ? 21 : 23, 44)
      if (phone) {
        const mobi = clamp(w * 0.212, 62, 107)
        for (let i = 0; i < 5; i++) {
          const p = pos[i]
          const title = labels[i].replace('Ротор ', '')
          if (p.y > top && p.y < bottom)
            add(
              {
                x: clamp((left + right) / 2 + mobi + (i === 0 ? 32 : i === 4 ? 15 : 0), 55, w - 53),
                y: p.y,
              },
              'caption',
              title,
            )
        }
        add({ x: w * 0.304, y: top + 14 }, 'direction aqua', 'Клавиша')
        add({ x: w * 0.71, y: top + 14 }, 'direction amber', 'Лампа')
      } else {
        const y = Math.max(top + 24, v.centers[1].y - size * 2.211)
        for (let i = 0; i < 5; i++) {
          const p = pos[i]

          if (p.x > left - 12 && p.x < right) add({ x: p.x, y }, 'caption', labels[i])
        }
        const centerX = (v.centers[1].x + v.centers[3].x) * 0.5
        const legendY = Math.min(bottom - 12, v.centers[2].y + size * 2.382)
        add(
          { x: centerX - font * 5.57, y: legendY },
          'direction aqua',
          icon('arrow', 21) + 'К отражателю',
        )
        add({ x: centerX + font * 5.74, y: legendY }, 'direction amber', 'К лампе' + icon('arrow', 21))
      }
      for (let i = 0; i < 10; i++) contact(i, i === 0 || i === 9 ? diameter * 1.25 : diameter)
    }
    if (v.pulsePath) {
      const curve = v.pulsePath
        .flat()
        .map((p) => fixed(p.x) + ' ' + fixed(p.y))
        .join('L')
      const r = clamp(size * 0.079, 2.4, 6.7)
      const duration = (level === 1 ? 4.2 : 3.8) / s.rate + 's'
      lines.push(
        '<g opacity=".95"><animateMotion path="M' +
          curve +
          '" dur="' +
          duration +
          '" repeatCount="indefinite"/>' +
          '<circle r="' +
          r * 2 +
          '" fill="#fff9ba" opacity=".24"/><circle r="' +
          r +
          '" fill="#ffffec"/></g>',
      )
    }
    const key = html.join('') + lines.join('')
    if (last !== key) {
      const markup = html.join('')
      if (markup !== lastPoints) {
        points.innerHTML = markup
        lastPoints = markup
      }
      svg.innerHTML = lines.join('')
      last = key
    }
  }
}
