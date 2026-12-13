import test from 'node:test'
import assert from 'node:assert/strict'
import {
  alphabet,
  keyboard,
  encode,
  trace,
  letter,
  throughRotor,
  wiring,
  reflector,
  windows,
  cords,
  N,
  SPACE,
  readable,
  normalize,
  startPosition,
  keyFor,
} from '../src/cipher.mjs'
import { groups, words, shuffledWords } from '../src/words.mjs'

test('Все русские буквы и пробел есть на клавиатуре и каждом роторе', () => {
  assert.equal(N, 34)
  assert.equal(alphabet, 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ·')
  for (const row of [keyboard.join(''), ...wiring, reflector]) {
    assert.equal(row.length, N)
    assert.equal([...row].sort().join(''), [...alphabet].sort().join(''))
  }
  Array.from(alphabet).forEach((ch, i) => {
    assert.notEqual(ch, reflector[i])
    assert.equal(reflector[alphabet.indexOf(reflector[i])], ch)
    assert.equal(letter(i + 2 * N), ch)
    assert.equal(letter(i - N), ch)
  })
})

test('У каждого колеса 34 обратимых соединения в каждой из 34 позиций', () => {
  for (let i = 0; i < 3; i++)
    for (let d = 0; d < N; d++)
      for (const c of alphabet) {
        const out = throughRotor(i, c, d)
        assert.equal(throughRotor(i, out, d, true), c)
      }
})

test('Контрольные пары учебной версии и полный путь первой буквы', () => {
  assert.equal(encode('ПРИВЕТ', startPosition, cords), 'ЮДЁАУБ')
  assert.equal(encode('ЮДЁАУБ', startPosition, cords), 'ПРИВЕТ')
  assert.equal(encode('МАМА', startPosition, cords), 'ФШЦВ')
  assert.equal(encode('ЁЖИК', 'БА·', cords), 'ЩЫ·Ж')
  assert.equal(encode('ПРИВЕТ'), 'ЮДЕАУБ')
  assert.equal(encode('ААААА', startPosition, cords), 'ЪШЛВЩ')
  assert.equal(trace('П', startPosition, cords)[0].path.join(''), 'ППГТЁДЛЫЮЮ')
})

test('Шаг перед подачей тока и двойной шаг среднего ротора', () => {
  assert.deepEqual(
    trace('ААААА', 'АГУ').map((s) => windows(s.pos)),
    ['АГФ', 'АДХ', 'БЕЦ', 'БЕЧ', 'БЕШ'],
  )
  assert.deepEqual(
    trace('АА', 'ЯЯЯ').map((s) => windows(s.pos)),
    ['ЯЯ·', 'ЯЯА'],
  )
})

test('Сообщение возвращается через те же контакты в обратном порядке', () => {
  const text = alphabet.repeat(32)
  for (const start of ['ААА', 'ЁЖЗ', 'АГУ', 'ЯЯЯ', 'ЪЬ·'])
    for (const plugs of [cords, []]) {
      const fwd = trace(text, start, plugs)
      const back = trace(fwd.map((f) => f.output).join(''), start, plugs)
      back.forEach((frame, i) => {
        assert.notEqual(frame.input, frame.output)
        assert.deepEqual(frame.path, [...fwd[i].path].reverse())
      })
    }
})

test('30 различных русских примеров распределены на пять тем и читаются обратно', () => {
  assert.equal(groups.length, 5)
  assert.equal(words.length, 30)
  assert.equal(new Set(words).size, 30)
  for (const word of words) {
    assert.match(word, /^[А-ЯЁ]+$/u)
    for (const start of [startPosition, 'ЮЛЯ', 'ТИР'])
      for (const plugs of [cords, []]) {
        const cipher = encode(word, start, plugs)
        assert.equal(encode(cipher, start, plugs), word)
        if (start === startPosition && plugs === cords) assert.ok(!cipher.includes(SPACE))
      }
  }
})

test('Кубик перебирает все 30 примеров до повтора', () => {
  const choose = shuffledWords(() => 0.23)
  let current = 'ПРИВЕТ'
  for (let round = 0; round < 4; round++) {
    const seen = new Set()
    for (let i = 0; i < 30; i++) {
      const next = choose(current)
      assert.notEqual(next, current)
      assert.ok(words.includes(next))
      seen.add(next)
      current = next
    }
    assert.equal(seen.size, 30)
  }
})

test('Пробел, Ё, твёрдый и мягкий знаки не теряются', () => {
  const raw = 'съешь ещё этих мягких французских булок'
  const plain = normalize(raw)
  assert.equal(
    readable(encode(encode(plain, startPosition, cords), startPosition, cords)),
    raw.toUpperCase(),
  )
  assert.equal(normalize('Привет, Ёж!'), 'ПРИВЕТ·ЁЖ')
  assert.equal(normalize('ёлка'), 'ЁЛКА')
  assert.equal(normalize('е\u0308лка'), 'ЁЛКА')
  assert.equal(normalize('А  Б'), 'А··Б')
  assert.equal(keyFor('ё'), 'Ё')
  assert.equal([...'ghbdtn'].map(keyFor).join(''), 'ПРИВЕТ')
  assert.throws(() => trace('X'))
  assert.throws(() => trace('А', 'АА'))
  assert.throws(() => trace('А', 'ААА', ['ЕА', 'ЁЕ']))
})
