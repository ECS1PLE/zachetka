# Histeria x ETU

React-тренажёр английского с 279 словами и выражениями. В «Тренировке» все слова идут одним проходом. После перезагрузки страницы или смены участника тренировку можно продолжить с сохранённого места. В режиме «Зачет» выбери от 1 до 279 слов. За правильный ответ начисляется 1 балл, за ошибку — 0.

При входе введи фамилию, имя и группу. Эти данные сохраняются на время сессии вкладки и выводятся в итогах зачёта. Чтобы войти под другим именем, нажми «Сменить участника».

Кнопка «Статистика» открывает графики ApexCharts с ответами в тренировке и результатами зачётов. Прогресс хранится в браузере отдельно для каждой пары «фамилия и имя» и «группа». При входе с другого устройства история начинается заново.

## Запуск на сервере

В каталоге проекта на сервере с Docker и Docker Compose выполни:

```bash
docker compose up -d --build
```

Приложение доступно на порту 8080 по адресу `http://<адрес-сервера>:8080`. Для другого порта укажи его при запуске, например `PORT=3000 docker compose up -d --build`.

## Локальная разработка

```bash
npm ci
npm run dev
```

Сборка для публикации находится в каталоге `dist` после выполнения `npm run build`.

<details>
<summary>Иллюстрация на экране входа</summary>

Файл `src/flashcards.webp` создан встроенным ImageGen.

> Use case: stylized-concept. Website hero artwork for a Russian English-vocabulary trainer. A stack of three real-looking blank smoked-glass flashcards suspended in air at a dynamic diagonal, rounded rectangular plates, each rim refracting warm coral red light, slight glass refraction and etched horizontal fine lines only, floating small particles, dark red spot lighting from behind. Main sculpture centered horizontally, primarily across middle and lower half, whole piece visible. Portrait 4:5 crop friendly. Background black cherry fading to near-black at the top and edges, elegant minimal premium product photography, very clear silhouettes, strong three-dimensional geometry, sparing atmospheric haze. No UI, no lettering, no typography, no watermark, no characters, no white background.

</details>
# zachetka
