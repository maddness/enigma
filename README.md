# Энигма

[Открыть симулятор](https://enigma.fireroom.chatgpt.site/)

[![Открытая «Энигма» с русской клавиатурой и тремя роторами в положении ААА](workshop/art/live.webp)](https://enigma.fireroom.chatgpt.site/)

Браузерный 3D-симулятор «Энигмы» на JavaScript, Three.js и WebGL. Шифрует и расшифровывает текст на кириллице, показывает вращение роторов и путь сигнала от клавиши до лампы.

Учебная модель использует 34 контакта для 33 русских букв и пробела. Она несовместима с историческими ключами «Энигмы». Детали 3D-модели можно рассмотреть в [Backstage](https://enigma-backstage.fireroom.chatgpt.site/).

## Запуск

Для работы без интернета скачайте [dist/enigma.html](dist/enigma.html) и откройте файл в браузере.

Для сборки и тестов нужны Node.js 24 и npm.

```sh
npm ci
npm run build
npm test
```

[Справочник](docs/reference.md) · [Источники и лицензии](docs/reference.md#источники-и-материалы)
