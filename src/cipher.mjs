// Educational Enigma with a Cyrillic alphabet. Positions run left to right.
// Space is a real 34th contact so that the reflector can pair all contacts.
// These permutations are specific to this exhibit, not historic Enigma keys.
export const SPACE = '·'
export const alphabet = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ' + SPACE
export const N = alphabet.length
export const keyboard = ['ЙЦУКЕНГШЩЗХЪ', 'ФЫВАПРОЛДЖЭ', 'ЁЯЧСМИТЬБЮ' + SPACE]
export const cords = ['СЖ', 'КГ', 'ЯИ']
export const pairsLabel = cords.map((p) => p[0] + ' ↔ ' + p[1]).join(', ')
export const startPosition = 'ААА'
export const wiring = [
  'Б·ЯЮЩЪВЖНХЕПДЦШГСЛОЁКАЬРМФУИЙЗЭТЧЫ',
  'РЫФТВЧХЩП·МУИЭНАЯЗЙЁЬСОЦЖШЕЪЛЮКДБГ',
  'УЪБЦШЮ·ЭТФЁЛЖСЕАПДГХЫЩРКОЧМЗЙВЯНЬИ',
]
export const reflector = '·НЙЛЁЖДЕЩКВИГХБТРПШОФУМЭЯСЗЫЪЮЦЬЧА'
const num = (ch) => alphabet.indexOf(ch)
export const mod = (n) => ((n % N) + N) % N
export const letter = (n) => alphabet[mod(n)]
export const windows = (pos) => pos.map(letter).join('')
export const normalize = (text) =>
  text
    .normalize('NFC')
    .toUpperCase()
    .replace(/\s/gu, SPACE)
    .replace(/[^А-ЯЁ·]/gu, '')
export const readable = (text) => text.replaceAll(SPACE, ' ')
export const spoken = (ch) => (ch === SPACE ? 'пробел' : ch)
export const keyFor = (ch) => {
  if (/^[А-ЯЁа-яё·]$/u.test(ch)) return ch.toUpperCase()
  // Accept the physical Russian key positions when the device layout is English.
  const key = "`qwertyuiop[]asdfghjkl;'zxcvbnm,.".indexOf(ch.toLowerCase())
  return key < 0 ? '' : 'ЁЙЦУКЕНГШЩЗХЪФЫВАПРОЛДЖЭЯЧСМИТЬБЮ'[key]
}

export function step([l, m, r]) {
  const middleNotch = m === num('Д')
  const rightNotch = r === num('Ф')
  return [mod(l + +middleNotch), mod(m + +(middleNotch || rightNotch)), mod(r + 1)]
}

export function throughRotor(i, c, offset, backwards = false) {
  const w = wiring[i]
  const pin = letter(num(c) + offset)
  const out = backwards ? w.indexOf(pin) : num(w[num(pin)])
  return letter(out - offset)
}

function plug(c, pairs) {
  const p = pairs.find((pair) => pair.includes(c))
  return p ? (p[0] === c ? p[1] : p[0]) : c
}

/**
 * Each entry retains all contacts for one press. Animation, stepping through a
 * word and decryption share this trace, including the two plugboard passes.
 */
export function trace(text, start = startPosition, pairs = []) {
  if (start.length !== 3 || Array.from(start + text).some((ch) => !alphabet.includes(ch)))
    throw new Error('Нужны русские буквы и знак пробела')
  if (
    pairs.some((p) => p.length !== 2 || Array.from(p).some((c) => !alphabet.includes(c))) ||
    new Set(pairs.join('')).size !== 2 * pairs.length
  )
    throw new Error('Каждая буква может участвовать только в одной паре')
  let pos = Array.from(start, num)
  return Array.from(text, (input) => {
    const before = pos
    pos = step(before)
    let c = plug(input, pairs)
    const path = [input, c]
    for (let i = 2; i >= 0; --i) path.push((c = throughRotor(i, c, pos[i])))
    path.push((c = reflector[num(c)]))
    for (let i = 0; i < 3; ++i) path.push((c = throughRotor(i, c, pos[i], true)))
    const output = plug(c, pairs)
    path.push(output)
    return { input, output, before, pos, path }
  })
}
export function encode(text, start, pairs) {
  return trace(text, start, pairs)
    .map((s) => s.output)
    .join('')
}
