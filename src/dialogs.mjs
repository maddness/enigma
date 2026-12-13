import { normalize, letter, alphabet, encode, cords, pairsLabel } from './cipher.mjs'
import { groups, words, shuffledWords } from './words.mjs'
import { detail, helpText } from './copy.mjs'
import { icon } from './icons.mjs'
import posterURL from '../textures/imitation-game-ru.webp'

const $ = (id) => document.getElementById(id)
const LIMIT = 80
const buttons = (content) => '<div class="buttons">' + content + '</div>'
const primary = (text, action = 'OK') =>
  '<button class="brass" data-choice="' + action + '">' + text + '</button>'
const secondary = (text, action) =>
  '<button class="alt" data-choice="' + action + '">' + text + '</button>'

export function makeDialogs(state, actions) {
  const modal = $('modal'),
    body = $('dialogBody')
  let resume = false
  function shut(cont = true) {
    if (!modal.open) return
    modal.close()
    modal.classList.remove('editor', 'filmCard')
    if (window.speechSynthesis?.speaking) window.speechSynthesis.cancel()
    if (cont && resume) actions.resume()
    resume = false
  }
  $('closeDialog').onclick = () => shut()
  modal.addEventListener('cancel', (e) => {
    e.preventDefault()
    shut()
  })
  modal.addEventListener('click', (e) => {
    if (e.target === modal) shut()
  })
  function open(heading, content, pick) {
    modal.classList.remove('editor', 'filmCard')
    if (!modal.open) {
      resume = state.playing
      actions.pause()
    }
    $('modalHeading').textContent = heading
    body.innerHTML = content
    body.onclick = (e) => {
      const c = e.target.closest('button')?.dataset.choice
      if (c) pick(c)
    }
    if (!modal.open) modal.showModal()
    modal.scrollTop = 0
  }
  function showDetail(section) {
    const [title, content] = detail(state, section)
    const voice = window.speechSynthesis
      ?.getVoices()
      .find((v) => v.localService && v.lang.toLowerCase().startsWith('ru'))
    const listen = voice ? secondary(icon('voice', 18) + 'Слушать', 'listen') : ''
    const extra =
      section === 'plugs'
        ? secondary('Настроить', 'config')
        : section === 'key'
          ? secondary('Попробовать ААААА', 'test')
          : ''
    open(
      title,
      '<div id="reading">' + content + '</div>' + buttons(listen + extra + primary('Понятно')),
      (choice) => {
        if (choice === 'listen') {
          const speech = window.speechSynthesis
          if (speech.speaking) {
            speech.cancel()
            return
          }
          const line = new SpeechSynthesisUtterance($('reading').innerText)
          line.voice = voice
          line.lang = 'ru-RU'
          line.rate = 0.91
          speech.speak(line)
        } else if (choice === 'config') settings()
        else if (choice === 'test') {
          shut(false)
          actions.setText('ААААА', true)
        } else shut()
      },
    )
  }
  const pickWord = shuffledWords()
  function edit() {
    const enc = state.mode === 'enc'
    const preset = (word) => (enc ? word : encode(word, state.start, state.plugged ? cords : []))
    const opts = groups
      .map(
        ([name, items]) =>
          '<section class="wordGroup"><h3>' +
          name +
          '</h3><div class="examples">' +
          items
            .map((word) => '<button type="button" data-word="' + word + '">' + word + '</button>')
            .join('') +
          '</div></section>',
      )
      .join('')
    open(
      enc ? 'Своё сообщение' : 'Введите шифр',
      '<form id="messageForm" novalidate><label for="message">' +
        (enc
          ? 'Напишите по-русски или выберите слово'
          : 'Введите шифр или выберите слово для расшифровки') +
        '</label>' +
        '<input id="message" type="text" lang="ru" maxlength="180" spellcheck="false" autocapitalize="characters" autocomplete="off" aria-describedby="transcribed"/>' +
        '<div class="sub" id="transcribed" aria-live="polite"></div>' +
        '<div class="exampleHeader"><strong>' +
        words.length +
        ' слов</strong><button type="button" id="chooseRandom">' +
        icon('dice', 18) +
        'Наугад</button></div>' +
        '<div class="vocabulary">' +
        opts +
        '</div>' +
        '<p class="sub">До 80 знаков. Точка «·» означает пробел. Цифры и знаки препинания пропускаются.</p>' +
        buttons(
          '<button class="alt" type="button" data-choice="cancel">Отмена</button><button type="submit" class="brass" id="confirm">' +
            icon('play', 18) +
            (enc ? 'Зашифровать' : 'Расшифровать') +
            '</button>',
        ) +
        '</form>',
      (opt) => {
        if (opt === 'cancel') shut()
      },
    )
    modal.classList.add('editor')
    const input = $('message')
    const buttonsList = [...body.querySelectorAll('[data-word]')]
    const options = new Map(words.map((w) => [preset(w), w]))
    input.value = state.userText || state.text
    function update() {
      const letters = normalize(input.value)
      const wrong = /[a-z]/i.test(input.value)
      const valid = !!letters && letters.length <= LIMIT && !wrong
      $('confirm').disabled = !valid
      const chunks = options.get(letters)
      for (const opt of buttonsList) opt.setAttribute('aria-pressed', opt.dataset.word === chunks)
      const hint = wrong
        ? 'Переключите клавиатуру на русский язык.'
        : !letters
          ? 'Введите хотя бы одну букву.'
          : letters.length > LIMIT
            ? 'Получилось ' + letters.length + ' знаков. Сократите текст до 80.'
            : enc
              ? 'На клавишах — ' + letters
              : 'Начальное положение колёс — ' + state.start
      $('transcribed').textContent = hint
      $('transcribed').classList.toggle('error', !valid)
      return valid
    }
    function choose(word) {
      input.value = preset(word)
      update()
    }
    input.oninput = update
    update()
    for (const el of buttonsList) el.onclick = () => choose(el.dataset.word)
    $('chooseRandom').onclick = () => choose(pickWord(options.get(normalize(input.value))))
    $('messageForm').onsubmit = (e) => {
      e.preventDefault()
      if (!update()) return
      shut(false)
      actions.setText(input.value)
    }
    if (!matchMedia('(pointer:coarse)').matches) {
      input.focus()
      input.select()
    } else input.setSelectionRange(0, input.value.length)
  }
  function settings() {
    const pos = Array.from(state.start, (c) => alphabet.indexOf(c))
    open(
      'Настройки машины',
      '<p>Выберите три буквы в окошках. Чтобы прочесть шифр, начните с тех же букв.</p>' +
        '<div class="windowGroup">' +
        pos
          .map(
            (n, i) =>
              '<div class="windowDial"><span>' +
              ['I', 'II', 'III'][i] +
              '</span><button aria-label="Следующая буква ротора ' +
              (i + 1) +
              '" data-dial="' +
              i +
              '" data-jump="1">' +
              icon('up', 19) +
              '</button><strong aria-live="polite">' +
              letter(n) +
              '</strong><button aria-label="Предыдущая буква ротора ' +
              (i + 1) +
              '" data-dial="' +
              i +
              '" data-jump="-1">' +
              icon('down', 19) +
              '</button></div>',
          )
          .join('') +
        '</div>' +
        '<label class="toggle"><input id="plugs" type="checkbox" ' +
        (state.plugged ? 'checked' : '') +
        '/><span>Провода на панели<br><span class="sub">' +
        pairsLabel +
        '</span></span></label>' +
        '<label class="toggle"><input id="lessMotion" type="checkbox" ' +
        (state.reduce ? 'checked' : '') +
        '/><span>Меньше движения камеры</span></label>' +
        '<p class="sub">33 буквы и пробел · 34 контакта · 17 пар в отражателе</p>' +
        buttons(secondary('Сбросить', 'reset') + primary('Применить', 'save')),
      (choice) => {
        if (choice === 'reset') {
          pos.fill(0)
          $('plugs').checked = true
          $('lessMotion').checked = matchMedia('(prefers-reduced-motion: reduce)').matches
          refresh()
        }
        if (choice === 'save') {
          shut(false)
          actions.configure(pos.map(letter).join(''), $('plugs').checked, $('lessMotion').checked)
        }
      },
    )
    const refresh = () =>
      body.querySelectorAll('.windowDial strong').forEach((el, i) => (el.textContent = letter(pos[i])))
    for (const el of body.querySelectorAll('[data-dial]'))
      el.onclick = () => {
        const i = +el.dataset.dial
        pos[i] += Number(el.dataset.jump)
        refresh()
      }
  }
  function film() {
    open(
      'Игра в имитацию',
      '<figure class="printPreview"><img width="512" height="768" alt="Русская афиша фильма «Игра в имитацию» с портретом Бенедикта Камбербэтча" src="' +
        posterURL +
        '"><figcaption>Бенедикт Камбербэтч в роли Алана Тьюринга · 2014</figcaption><a href="https://www.kinopoisk.ru/film/635772/" target="_blank" rel="noopener noreferrer">Афиша на Кинопоиске</a></figure>',
      () => shut(),
    )
    modal.classList.add('filmCard')
  }
  function help() {
    open(
      'Как пользоваться',
      helpText() +
        buttons(
          secondary('Афиша фильма', 'film') + secondary('Настройки', 'settings') + primary('Понятно'),
        ),
      (response) => {
        if (response === 'film') film()
        else if (response === 'settings') settings()
        else shut()
      },
    )
  }
  function manualCopy(text) {
    open(
      'Результат',
      '<label>Скопируйте выделенный текст<input id="copyText" type="text" readonly></label>' +
        buttons(primary('Закрыть')),
      () => shut(),
    )
    $('copyText').value = text
    $('copyText').focus()
    $('copyText').select()
  }
  return { edit, settings, help, film, showDetail, manualCopy, shut }
}
