import { makeView } from '../src/view.mjs'
import { trace, cords } from '../src/cipher.mjs'
const canvas = document.getElementById('model')
const frame = trace('П', 'ААА', cords)[0]
makeView(canvas).then((view) => {
  window.capture = (depth, options) => {
    const data = view.render({
      depth,
      level: Math.round(depth),
      view: { zoom: 1, pitch: 0, yaw: 0 },
      frame,
      progress: 0,
      time: 0,
      reduce: true,
      plugged: true,
      bake: true,
      ...options,
    })
    return canvas.toDataURL('image/webp', options.quality || 0.91)
  }
  document.body.dataset.ready = 'true'
})
