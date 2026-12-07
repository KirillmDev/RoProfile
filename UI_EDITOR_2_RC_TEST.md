# RoProfile UI Editor 2.0 — сборка для приёмочного тестирования

Распакуйте архив ветки. Из его корня запустите `node scripts/preview-ui-editor.mjs` и откройте `http://127.0.0.1:8080/studio/ui-editor/?localApi=1`. В сборку входят страницы EN, RU и UK, Worker и тестовые RBXMX. Для поиска и миниатюр нужны соединение с Roblox и Node.js 22+. Ключи и вход в Roblox для поиска не нужны. Если нужен только офлайн-редактор, можно по-прежнему использовать `py -m http.server 8080 --directory docs`.

На странице нажмите Launch workspace («Открыть редактор»). Настройки редактора находятся в верхней панели. Отдельная кнопка Fullscreen включает полноэкранный режим браузера.

В Toolbox выберите Creator Store и введите `frame`. Для записи с Image ID можно применить текстуру к выбранному объекту, вставить ImageLabel или ImageButton либо перетащить запись на Canvas. У карточки без подтверждённого Image ID доступны миниатюра и ссылка на листинг.

## Реализовано

- Рабочая область во весь браузер, Editor Settings, Explorer с виртуальным StarterGui, Properties с поиском и разделителем, Toolbar, меню и обновлённые перемещаемые окна. Перенос веток и прямоугольное выделение проверены в Chromium.
- Сохранение проектов и веток, история, RPUI, RPBRANCH, RBXMX и повторный импорт собственного Luau. Проверка исходного Dashboard Offset → Scale и его RBXMX в Studio уже зафиксирована в файле прогресса.
- ImageLabel / ImageButton: ввод ID и rbxassetid, PNG-миниатюра с приблизительным предпросмотром, tint и прозрачностью, свойства ImageRectOffset, ImageRectSize, SliceCenter, SliceScale, TileSize и ResampleMode в модели и экспортерах. RPUI и Luau проверены на повторный импорт. RBXMX проверен на структуру вывода.
- Toolbox: ввод по ID, предпросмотр, открытие листинга, копирование ID, локальное избранное и недавние ресурсы, фильтрация каталога, применение к выбранному изображению, вставка и перенос подтверждённого Image ID на Canvas.
- RoProfile Assets Library: пустой `docs/assets/roprofile-assets.json`. Команда `node scripts/import-roprofile-assets.mjs links.txt new-catalog.json` формирует шаблон из списка ссылок. Заполните метаданные и отдельный подтверждённый `imageId` перед переносом записей в каталог сайта.
- Поиск Creator Store: ограниченный Worker-маршрут с анонимным GET. Проверены живые ответы Roblox, сортировка Relevance, Trending и UpdatedTime, подтверждённые авторы и следующая страница. Image ID берётся из `textureId`, когда Roblox его возвращает. Локальный сервер запускает те же маршруты Worker на 127.0.0.1.

## Требует проверки

- Chromium: полная визуальная сверка с концептом при 1920×1080 и 1366×768, совместная проверка всех панелей, тем и локалей и мобильные жесты.
- Studio: [чек-лист совместимости](scripts/fixtures/ROBLOX_STUDIO_CHECKLIST.md), включая Safe Insets, текст, ограничения, переливы, раскладку, Luau LocalScript. Для изображений сравните экспорт RBXMX и Luau при ненулевом ImageRectOffset, TileSize, SliceCenter и ResampleMode, затем откройте экспортируемый RBXMX в редакторе.
- Под нагрузкой: дерево с глубокой вложенностью, перетаскивание, живой предпросмотр, пакетные миниатюры и сохранение при перезагрузке.

## Незавершено

- Workspace и Explorer: окончательная визуальная сверка, расширенная клавиатурная навигация дерева, единое поведение блокировки/видимости и выделения, оставшиеся командные иконки и состояния меню.
- Canvas: групповые Resize/Rotate, пользовательские направляющие, привязка при Resize для повёрнутых объектов и constraints, команды порядка слоёв, сокращение перерисовок и дополнительные состояния предпросмотра.
- Properties и модель: оставшиеся свойства классов, типизированные смешанные значения, ограничения родителя и модификаторов, прокрутка и поведение Roblox GUI в сложных проектах.
- Responsive Toolkit: более точные Safe Insets, проверка точности преобразований для вложенных объектов, constraints и смешанных единиц.
- Обмен проектами: восстановление, сообщения о несовместимых версиях, более полный поддерживаемый импорт и проверка внешних Luau без исполнения.
- Шаблоны, FontFace, цвет и градиенты: миниатюры сложных шаблонов и их сверка в Studio, сведения о шрифтах и точные метрики, прозрачность в Color Picker и пипетка Canvas.
- Изображения: браузерный предпросмотр sprite rect, Tile и 9-slice требует оригинальных текстур. Для записей с `textureId=0` Roblox не подтвердил отдельный Image ID. Каталог RoProfile Assets пока пуст и готов к заполнению утверждёнными ассетами.

## Заблокировано текущей средой

- Публичный Asset Delivery вернул HTTP 401 для проверенного Image ID. Миниатюры и поиск прошли через публичные API. Независимые сетевые задержки Roblox иногда приводят к повторной попытке Worker.
- Нативный Roblox Studio недоступен в этой среде. Подтверждённые пользователем результаты Dashboard сохраняют силу в проверенном сценарии.

## Компоненты и перетаскивание

Создайте Frame и через плюс в Explorer добавьте UICorner и UIStroke. Добавьте UIGradient прямо в UIStroke. Выберите каждый компонент и измените его собственные свойства. Перенесите UIStroke на другой GUI-объект и проверьте его имя, Parent и вложенный градиент в RPUI, RBXMX и Luau. Проверьте в Studio отрисовку обводки, градиента и раскладок.

## Кандидат PR №63

- В меню View включите линейки. Потяните от верхней или левой линейки, чтобы поставить направляющую. Перетащите направляющую или сдвиньте её стрелками после фокусировки. Delete удаляет выбранную направляющую. Перезагрузите страницу и снова включите линейки. Проверьте, что направляющие восстановились и скрываются в Preview.
- В Assets Library откройте меню окна, разверните окно и восстановите его. Щёлкните правой кнопкой по заголовку и выберите сброс позиции. На 1366×768 с увеличенным масштабом интерфейса откройте окно ещё раз и проверьте, что нижняя часть доступна.
- Для ScrollingFrame задайте ненулевые CanvasPosition.X и CanvasPosition.Y при XY, затем выключите ScrollingEnabled. Проверьте экспорт и повторный импорт RBXMX. Roblox Studio нужен для сверки того, как движок применяет позицию и рисует полосы.
- Текущие статусы функций и ограничения перечислены в [Master Checklist](UI_EDITOR_MASTER_CHECKLIST.md).

## Follow-up candidate

Chromium covers batch component editing, undo, independent Canvas overlays, ImageButton states, export and the window matrix. For user acceptance, try the editor with one of your actual projects. In Roblox Studio, compare import and Preview for UIStroke joins, TextBox and text metrics, Safe Insets, scrolling and ImageButton textures available to your experience.

## Final candidate scope

See [CHANGELOG.md](CHANGELOG.md) for the complete PR #63 release notes. The native pass covers UIStroke, text, Safe Insets, ScrollingFrame inset, side and textures, and real Roblox asset states. Full ViewportFrame rendering and VideoFrame playback are deferred.

## User acceptance follow-up

In the local preview, Help → What's New opens the PR #63 candidate in the workspace language. Release History also contains the December 6 published update. On public hosts only published entries are eligible.

On desktop, scroll a floating tool and drag its diagonal bottom-right grip. The marker should remain in the window corner. On small touch layouts, tools open as dialogs. In Explorer, hover an editable row to check the centered Add Child icon. The toolbar uses a package icon for the Asset Library and an image icon for Roblox resources.
