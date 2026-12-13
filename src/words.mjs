export const groups = [
  ['Для начала', ['ПРИВЕТ', 'МАМА', 'ПАПА', 'ДРУГ', 'СЕКРЕТ', 'КЛЮЧ']],
  ['Звери и птицы', ['КОТ', 'ЛИСА', 'СОВА', 'ЁЖИК', 'ЗАЯЦ', 'МЕДВЕДЬ']],
  ['Природа', ['ЁЛКА', 'СНЕГ', 'ДОЖДЬ', 'ЦВЕТОК', 'ЛЕС', 'РАДУГА']],
  ['Космос', ['ЛУНА', 'ЗЕМЛЯ', 'СОЛНЦЕ', 'ЗВЕЗДА', 'РАКЕТА', 'КОМЕТА']],
  ['Приключения', ['КАРТА', 'ЗАМОК', 'СУНДУК', 'ШИФР', 'КЛАД', 'ПИСЬМО']],
]
export const words = groups.flatMap(([, examples]) => examples)

export function shuffledWords(random = Math.random) {
  let deck = []
  return (current) => {
    if (!deck.length) {
      deck = [...words]
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        const temp = deck[i]
        deck[i] = deck[j]
        deck[j] = temp
      }
    }
    const last = deck.length - 1
    if (deck[last] === current && last > 0) [deck[0], deck[last]] = [deck[last], deck[0]]
    return deck.pop()
  }
}
