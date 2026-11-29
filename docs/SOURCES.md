# Джерела й ліцензії

Правило: ліцензію читаємо на сторінці самого джерела; «лише некомерційне» не беремо. Для кожного місця — ще й права на саму споруду (`CLAUDE.md`, правило 5). Підпис, якого вимагає ліцензія, стоїть у «Про програму» (`src/ui/menu-dialog.ts`) і в картці місця (`src/ui/card-dialog.ts`).

## Використано

| Що | Джерело | Ліцензія | Прочитано |
|---|---|---|---|
| Мапа Землі на глобусі (`src/textures/earth-day.jpg`, 2048 × 1024, стиснуто) | Solar System Scope, https://www.solarsystemscope.com/textures/ — файл `2k_earth_daymap.jpg` | CC BY 4.0: «Distributed under Attribution 4.0 International license: You may use, adapt, and share these textures for any purpose, even commercially.» | 28.11.2026 |
| Розміри, нахили, висоти й рік пірамід Гізи (`src/data/places.json`) | Вікіпедія англійською — статті Great Pyramid of Giza, Pyramid of Khafre, Pyramid of Menkaure (версії — у `places.json` і `docs/PLACES.md`), з працями, на які вони посилаються | факти; тексти Вікіпедії — CC BY-SA 4.0 | 28.11.2026 |
| Місця пірамід (координати) | Вікідані: Q37200, Q208358, Q238623 | CC0 (у Sky прочитано на сторінці Вікіданих 24.11.2026) | 28.11.2026 |
| Тексти карток (наші, за статтями; речення статей — `docs/PLACES.md`) | Вікіпедія, умови користування, розділ 7: https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use | CC BY-SA 4.0 — тексти карток теж під нею; «these licenses do allow commercial uses» | 28.11.2026 |
| Назви угорською й українською | заголовки статей Вікіпедії (міжмовні посилання англійських статей) і мітки Вікіданих | факти | 28.11.2026 |
| Фото в картці Гізи (`src/photos/photo-giza-iss.jpg`, зменшено до 1200 × 800) | NASA Earth Observatory, знімок ISS032-E-9123, 25.07.2012, екіпаж 32-ї експедиції МКС: https://science.nasa.gov/earth/earth-observatory/pyramids-at-giza-egypt-79253/ — запис і автор: `src/data/photos.json` | правила NASA, https://www.nasa.gov/nasa-brand-center/images-and-media/ : «generally are not subject to copyright in the United States»; дозволено для «computer graphical simulations and Internet Web pages»; «NASA should be acknowledged as the source»; для комерційного — «must not explicitly or implicitly convey NASA's endorsement». Людей у кадрі не видно (знімок з орбіти). | 28.11.2026 |
| Фото Сфінкса в картці Гізи (`src/photos/photo-giza-sphinx-side.jpg`, `photo-giza-sphinx-head.jpg`) | власні фото way1ong.eu, надіслав Дмитро 29.11.2026; що з ними зроблено — `src/data/photos.json` | наші; підпис «Фото: way1ong.eu» (рішення 29.11) | 29.11.2026 |
| Розмір Землі (метри довкола місця, `src/data/earth.json`) | NASA Planetary Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/ (оновлено 13.11.2026) | правила NASA, як вище | у Sky 24.11.2026 |
| 3D | three.js 0.187.0 (npm) | MIT | у пакеті |

## Не беремо

| Що | Чому |
|---|---|
| Sketchfab «The Great Pyramid of Giza» (`ianicolo`, CC BY) | зібрано з чужих відео з YouTube; одна піраміда; 360 321 грань — заважко для телефона |
| Моделі Giza Project (Гарвард) | ліцензії немає — лише з дозволу |
| Рельєф Copernicus DEM GLO-30 (у першу версію) | з 28.07.2026 — лише після реєстрації; на сітці 30 м пірамід не видно |
| Фото з Вікісховища для картки Гізи (у першу версію) | 28.11 сервер файлів Вікісховища відповідав «забагато запитів»; ліцензії кандидатів прочитано (`docs/research/GIZA.md`), можна взяти пізніше |

## Права на споруди

| Місце | Що перевірено | Джерело | Прочитано |
|---|---|---|---|
| Піраміди Гізи | Закон Єгипту № 117/1983 зі змінами 3/2010, ст. 36: права Ради старожитностей — на копії, які робить сама Рада, і на її фото. Власна цифрова модель за опублікованими розмірами — не копія Ради; фото Ради не беремо. Пізніші зміни (2018, 2020) не прочитано | база законів ЮНЕСКО, https://media.unesco.org/sites/default/files/webform/mhm001/egypt_law3_2010_entof.pdf | 28.11.2026 |

## Перевірити

- Обміри Петрі (1883, суспільне надбання; скани — digi.ub.uni-heidelberg.de) — звірити розміри пірамід, де стаття не посилається на працю.
- Пізніші зміни закону Єгипту (2018, 2020) і правила виконання закону.
