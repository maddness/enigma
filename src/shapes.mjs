import * as T from 'three'
import cabinetURL from '../textures/case.webp'
import scratchesURL from '../textures/patina.webp'

export const textures = {}
export async function surfaceMaps(extra = {}) {
  const sources = { cabinet: cabinetURL, patina: scratchesURL, ...extra }
  await Promise.all(
    Object.entries(sources).map(async ([name, url]) => {
      const tex = await new T.TextureLoader().loadAsync(url)
      tex.anisotropy = 4
      tex.wrapS = tex.wrapT = T.RepeatWrapping
      if (name === 'cabinet' || name === 'desk') tex.colorSpace = T.SRGBColorSpace
      textures[name] = tex
    }),
  )
  for (const m of palette.values()) {
    if (m.metalness > 0.14) weather(m)
  }
}
function weather(m) {
  m.roughnessMap = textures.patina
  m.roughness = Math.min(1, m.roughness * 1.48)
  m.bumpMap = textures.patina
  m.bumpScale = 0.00077
  return m
}
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const pi = Math.PI
export const tau = pi * 2
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
import { clamp, smooth } from './math.mjs'
export { clamp, mix, smooth, ease } from './math.mjs'
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}
const palette = new Map()
export function mat(color, rough = 0.52, metal = 0) {
  if (color?.isMaterial) return color
  const key = [color, rough, metal].join('|')
  if (!palette.has(key)) {
    const m = new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal })
    palette.set(key, textures.patina && metal > 0.14 ? weather(m) : m)
  }
  return palette.get(key)
}
export const paint = (color, extra = {}) => new T.MeshBasicMaterial({ color, ...extra })
export const gold = mat(0xe4a04a, 0.3, 0.73)
export const brass = mat(0xffcd6c, 0.27, 0.68)
export const bronze = mat(0x86502a, 0.35, 0.6)
export const iron = mat(0x212835, 0.35, 0.5)
export const ebony = mat(0x151a25, 0.31, 0.25)
export const steel = mat(0xc8d1de, 0.3, 0.74)
export const cream = mat(0xffebbe, 0.42, 0.13)
export const black = mat(0x0b0c12, 0.7)
export function mesh(parent, geo, m, x = 0, y = 0, z = 0) {
  const el = new T.Mesh(geo, mat(m))
  el.position.set(x, y, z)
  parent?.add(el)
  return el
}
const geos = new Map()
function geo(key, make) {
  if (!geos.has(key)) geos.set(key, make())
  return geos.get(key)
}
export function box(g, m, x, y, z, w, h, d, r = 0, n = 2) {
  return mesh(
    g,
    geo(['b', w, h, d, r, n].join(), () =>
      r ? new RoundedBoxGeometry(w, h, d, n, r) : new T.BoxGeometry(w, h, d),
    ),
    m,
    x,
    y,
    z,
  )
}
export function ball(g, m, x, y, z, w, h = w, d = w, n = 24) {
  const b = mesh(
    g,
    geo('s' + n, () => new T.SphereGeometry(1, n, Math.ceil(n * 0.7))),
    m,
    x,
    y,
    z,
  )
  b.scale.set(w, h, d)
  return b
}
export function cylinder(g, m, x, y, z, r, h, axis = 'y', n = 32, rBottom = r) {
  const geoC = geo(['c', r, h, n, rBottom].join(), () => new T.CylinderGeometry(r, rBottom, h, n))
  const el = mesh(g, geoC, m, x, y, z)
  if (axis === 'z') el.rotation.x = pi / 2
  if (axis === 'x') el.rotation.z = -pi / 2
  return el
}
export function ring(g, m, x, y, z, r, t, axis = 'y', n = 40, nt = 8) {
  const el = mesh(
    g,
    geo(['r', r, t, n, nt].join(), () => new T.TorusGeometry(r, t, nt, n)),
    m,
    x,
    y,
    z,
  )
  if (axis === 'y') el.rotation.x = -pi / 2
  if (axis === 'x') el.rotation.y = pi / 2
  return el
}
export function rod(g, m, a, b, r, n = 16, rTop = r) {
  const u = Array.isArray(a) ? V(...a) : a
  const v = Array.isArray(b) ? V(...b) : b
  const dir = v.clone().sub(u)
  const middle = u.clone().lerp(v, 0.5)
  const el = cylinder(g, m, ...middle.toArray(), rTop, dir.length(), 'y', n, r)
  el.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize())
  return el
}
export function pipe(g, m, points, r, n = 24, radial = 10) {
  const curve = points.getPoint
    ? points
    : new T.CatmullRomCurve3(points.map((p) => (Array.isArray(p) ? V(...p) : p)))
  return mesh(g, new T.TubeGeometry(curve, n, r, radial, false), m)
}
export function plane(g, m, x, y, z, w, h, top = false) {
  const p = mesh(
    g,
    geo(['p', w, h].join(), () => new T.PlaneGeometry(w, h)),
    m,
    x,
    y,
    z,
  )
  if (top) p.rotation.x = -pi / 2
  return p
}
export function disc(g, m, x, y, z, r, top = false, n = 40) {
  const p = mesh(
    g,
    geo(['d', r, n].join(), () => new T.CircleGeometry(r, n)),
    m,
    x,
    y,
    z,
  )
  if (top) p.rotation.x = -pi / 2
  return p
}

export function texture(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  draw(ctx, w, h)
  const tx = new T.CanvasTexture(canvas)
  tx.colorSpace = T.SRGBColorSpace
  tx.anisotropy = 4
  return tx
}
export function printed(map, lit = true, alpha = false) {
  const params = { map, transparent: alpha }
  return lit
    ? new T.MeshStandardMaterial({ ...params, roughness: 0.48, metalness: 0.03 })
    : new T.MeshBasicMaterial(params)
}
const letters = new Map()
export function glyph(letter, bg, fg, size = 98) {
  const key = [letter, bg, fg, size].join()
  if (!letters.has(key)) {
    const t = texture(160, 160, (c, w, h) => {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '800 ' + size + 'px Arial, sans-serif'
      c.fillStyle = fg
      c.fillText(letter, w / 2, h / 2 + size * 0.04, 122)
    })
    letters.set(key, printed(t, false))
  }
  return letters.get(key)
}
export function seed(initial) {
  let s = initial
  return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296
}

export function wood(color = 0xffffff, vertical = false) {
  const tx = textures.cabinet.clone()
  tx.center.set(0.5, 0.5)
  tx.repeat.set(1, vertical ? 0.2 : 0.53)
  if (vertical) tx.rotation = pi / 2
  tx.needsUpdate = true
  return new T.MeshStandardMaterial({
    color: new T.Color(color).multiplyScalar(1.38),
    map: tx,
    roughness: 0.66,
    roughnessMap: textures.patina,
    bumpMap: tx,
    bumpScale: 0.012,
    metalness: 0.024,
  })
}
let vignette
export function shadow(g, x, y, z, w, d, opacity = 0.3, color = 0x2d3350, shape = 2) {
  if (!vignette) vignette = new Map()
  if (!vignette.has(shape)) {
    const t = texture(256, 256, (c, w, h) => {
      const data = c.createImageData(w, h)
      for (let i = 0; i < w; i++)
        for (let j = 0; j < h; j++) {
          const n = (j * w + i) * 4
          const r =
            (Math.abs((i * 2) / w - 1) ** shape + Math.abs((j * 2) / h - 1) ** shape) ** (1 / shape)
          data.data[n] = data.data[n + 1] = data.data[n + 2] = 255
          data.data[n + 3] = Math.round(
            255 * Math.exp(-4.2 * r ** (shape > 2 ? 4 : 2)) * (1 - smooth(0.86, 1, r)),
          )
        }
      c.putImageData(data, 0, 0)
    })
    vignette.set(shape, t)
  }
  const p = plane(
    g,
    paint(color, { map: vignette.get(shape), transparent: true, opacity, depthWrite: false }),
    x,
    y,
    z,
    w,
    d,
    true,
  )
  p.renderOrder = -2
  return p
}
let glowMap
export function glow(g, tone, size, opacity = 0.8) {
  if (!glowMap)
    glowMap = texture(128, 128, (c) => {
      const f = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      for (const [x, a] of [
        [0, 1],
        [0.12, 0.92],
        [0.32, 0.42],
        [0.55, 0.14],
        [0.8, 0.04],
        [1, 0],
      ])
        f.addColorStop(x, 'rgba(255,255,255,' + a + ')')
      c.fillStyle = f
      c.fillRect(0, 0, 128, 128)
    })
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap,
      color: tone,
      transparent: true,
      opacity,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  sprite.scale.setScalar(size)
  sprite.renderOrder = 5
  g.add(sprite)
  return sprite
}

// Flatten rigid subassemblies while keeping pivots (keys, face, wheels) free.
export function batch(root) {
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert()
  const byMaterial = new Map()
  root.traverse((obj) => {
    if (!obj.isMesh || obj.material.transparent || obj.isInstancedMesh || obj.userData.dynamic) return
    if (!byMaterial.has(obj.material)) byMaterial.set(obj.material, [])
    byMaterial.get(obj.material).push(obj)
  })
  for (const [material, objects] of byMaterial) {
    if (objects.length < 2) continue
    const geos = objects.map((obj) => {
      const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone()
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, obj.matrixWorld))
      obj.removeFromParent()
      return g
    })
    const merged = mergeGeometries(geos)
    mesh(root, merged, material)
    geos.forEach((g) => g.dispose())
  }
  return root
}

// A softbox studio drawn analytically into an equirectangular light probe.
export function studio(scene, renderer) {
  const w = 256,
    h = 128
  const data = new Uint16Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = ((x + 0.5) / w - 0.5) * tau,
        b = ((y + 0.5) / h - 0.5) * pi
      const up = Math.sin(b)
      const light = (lon, lat, width, height, p = 2) =>
        Math.exp(
          -(Math.abs(Math.atan2(Math.sin(a - lon), Math.cos(a - lon)) / width) ** p) -
            Math.abs((b - lat) / height) ** p,
        )
      const base = 0.055 + 0.21 * smooth(-0.3, 0.5, up) + 0.14 * smooth(0.6, 1, up)
      const key = light(2.4, 0.72, 0.56, 0.58, 4) * 2.1
      const fill = light(0.22, 0.3, 0.28, 0.7, 6) * 1.2
      const back = light(-1.26, 0.68, 1.3, 0.22, 6) * 2.7
      const soft = light(-2.87, 0.2, 0.29, 0.8, 4) * 0.68
      const intensity = base + key + fill + back + soft
      const index = (y * w + x) * 4
      for (const [i, v] of [
        intensity + key * 0.1,
        intensity,
        intensity + fill * 0.2 + back * 0.1,
        1,
      ].entries())
        data[index + i] = T.DataUtils.toHalfFloat(v)
    }
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType)
  tex.mapping = T.EquirectangularReflectionMapping
  tex.needsUpdate = true
  scene.environment = tex
  scene.environmentIntensity = 0.237
  const sun = new T.DirectionalLight(0xffdeac, 1.47)
  sun.position.set(-7, 10, 1.3)
  const rim = new T.DirectionalLight(0x88beff, 0.95)
  rim.position.set(6, 5, -4)
  const soft = new T.DirectionalLight(0xffcf99, 0.358)
  soft.position.set(4, 4, 7)
  const hemi = new T.HemisphereLight(0xefdaaf, 0xab8b77, 0.218)
  scene.add(sun, rim, soft, hemi)
  return sun
}
