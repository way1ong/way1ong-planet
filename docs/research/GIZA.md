# Розвідка джерел: глобус і піраміди Гізи (28.11.2026)

Крок 3 плану. Усе нижче прочитано 28.11.2026 на сторінках самих джерел (адреси — біля кожного рядка). Коду ще немає.

## Порада коротко

1. **Глобус** — мапи Землі Solar System Scope (CC BY 4.0), розмір 2048 × 1024: день, ніч, хмари.
2. **Піраміди — власна модель за розмірами**, а не готова. Піраміди — прості тіла: основа, висота й нахил. Сцена буде легкою (кілька кілобайтів чисел), а права чисті.
3. **Сфінкс** — відкритої моделі немає. Пропоную спрощену форму з позначкою «наближено» (правило 5 і 6) або відкласти до наступної версії — вирішує Дмитро.
4. **Рельєф** — у першій версії рівна пустеля з позначкою «спрощено». Копернікус для цього вже вимагає реєстрації (нижче).
5. **Права на споруду** — закон Єгипту (ст. 36) стосується копій, які робить сама Рада старожитностей, і її фото. Власна цифрова модель за опублікованими розмірами під це прямо не підпадає. Залишки сумніву — нижче, сказано чесно.

## 1. Мапа Землі для глобуса

Сторінка https://www.solarsystemscope.com/textures/ :
- Ліцензія: «Distributed under Attribution 4.0 International license: You may use, adapt, and share these textures for any purpose, even commercially.»
- Про Землю: «Earth textures are the most precise part of the pack: They are a result of merging and adjusting large amount of geo-data, space photos and images from NASA's Blue Marble».
- Файли Землі: `2k_earth_daymap.jpg`, `2k_earth_nightmap.jpg`, `2k_earth_clouds.jpg`, `2k_earth_normal_map.tif`, `2k_earth_specular_map.tif` і такі самі `8k_…`.
- Завантажено й виміряно: денна — 2048 × 1024, 463 087 байт; нічна — 2048 × 1024, 255 287 байт; хмари — 2048 × 1024, 965 676 байт. Стиснемо при збірці (у Sky денна мапа того ж розміру — 185 914 байт).
- Ту саму ліцензію Sky прочитав 24.11.2026 і має підпис у «Про програму».

## 2. Модель пірамід: готова чи своя

### Готові моделі
- Sketchfab, «The Great Pyramid of Giza», автор `ianicolo`, https://sketchfab.com/3d-models/the-great-pyramid-of-giza-4a251113722f4d969b6cf2ca5f35c502 (дані з `sketchfab.com/i/models/…`): ліцензія «CC Attribution — Author must be credited. Commercial use is allowed.»; 360 321 граней, 180 953 вершини; опис — «from youtube videos photogrammetry». **Не беремо:** зібрано з чужих відео (права авторів відео ліцензія завантажувача не знімає), лише одна піраміда, і для телефона заважка.
- Моделі проєкту Giza Project (Гарвард) — ліцензії не знайдено, лише без дозволу; платні магазини моделей — не відкриті ліцензії. Відкритої моделі всього плато чи Сфінкса не знайдено.

### Своя модель — розміри
Вікіпедія англійською (версії статей нижче) і Вікідані. У Вікіданих числа здебільшого без джерела, тож головне — Вікіпедія з її посиланнями на книжки; перед кроком 4 звірити з обмірами Петрі (1883, суспільне надбання).

| Що | Вікіпедія | Вікідані |
|---|---|---|
| Піраміда Хеопса: висота | первісна 146,6 м (280 ліктів), нині 138,5 м | 146,7 м (первісна) і 137,5 м — обидва з «Guinness World Records 2019», с. 160 |
| Хеопса: основа, нахил | 230,33 м (440 ліктів); 51°50'40" (Lehner 1997, с. 108) | — |
| Хеопса: координати | — | 29.97915, 31.13422 (з англійської Вікіпедії) |
| Хефрена: висота нині | 136,4 м | 143,5 м (без джерела) |
| Хефрена: основа, нахил | 215,25 м (Verner 2001, с. 463); 53°10' (Verner 2001, с. 463; Lehner 2008, с. 17) | основа 215,16 м (без джерела) |
| Хефрена: координати | 29°58'34" пн. ш., 31°07'51" сх. д. | 29.976, 31.130972 |
| Мікеріна: висота | 65 м (125 ліктів), первісна | 65,55 м і 61 м (без джерела) |
| Мікеріна: основа, нахил | 102,2 × 104,6 м (200 ліктів); 51°20'25" | 102,2 × 104,6 м |
| Мікеріна: координати | 29°58'21" пн. ш., 31°07'42" сх. д. | 29.9725, 31.128333 |
| Сфінкс: довжина, ширина, висота | 73 м, 19 м, 20 м | 73,5 м, 19 м, 20,2 м |
| Сфінкс: координати | 29.97526, 31.13758 | 29.97527, 31.13768 |

Джерела розходяться (висота Хеопса нині: 138,5 і 137,5 м; Мікеріна: 65, 65,55 і 61 м). У програмі — одне число з одним джерелом, а картка каже «за даними …».

Версії статей: Great Pyramid of Giza — 1384664775 (9.11.2026); Pyramid of Khafre — 1378501426 (4.10.2026); Pyramid of Menkaure — 1386465061 (18.11.2026); Great Sphinx of Giza — 1386631626 (19.11.2026); Giza pyramid complex — 1386460840 (18.11.2026). Вікідані: Q37200 (ред. 2563087850), Q208358 (2521620067), Q238623 (2517582680), Q130958 (2568972412).

### Рельєф
- Copernicus DEM GLO-30, ліцензія https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf : безкоштовно, «worldwide and without limitation in time», дозволено відтворення, поширення, зміну; обов'язковий напис «produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved» і речення про відсутність відповідальності.
- Але з 28.07.2026 доступ до GLO-30 — лише для «authorised user categories» після реєстрації (новина 17.07.2026, https://dataspace.copernicus.eu/node/4044). Крок 30 м — піраміди на ньому не видно, лише схил плато.
- Тому в першій версії рельєфу за даними немає: рівна пустеля з позначкою «спрощено». Повернутись, коли знадобиться.
- OpenStreetMap (https://www.openstreetmap.org/copyright): ODbL, «You are free to copy, distribute, transmit and adapt our data, as long as you credit OpenStreetMap and its contributors». Для першої версії не потрібен.

## 3. Права на саму споруду (Єгипет)

Закон № 117 від 1983 р. зі змінами законом № 3 від 2010 р., англійський переклад у базі законів ЮНЕСКО: https://media.unesco.org/sites/default/files/webform/mhm001/egypt_law3_2010_entof.pdf

- **Стаття 36:** «All rights of intellectual property and trademark and the exploitation of such for the Council's benefit provided by Act No. 82 of 2002 are applicable to archaeological replica produced by the Council and photos of archaeological objects and sites owned by the Council.»
- Стаття про покарання: «Whoever counterfeits one of the ancient antiquities with the aim of deception or fraud.»
- У передмові (це не текст закону, а слова Захі Хаваса): «only the Supreme Council of Antiquities is allowed to reproduce antiquities at a I: 1 scale» (так у розпізнаному тексті PDF; мабуть, «1:1»).

Що з цього випливає (це тлумачення, не текст закону):
- Права Ради — на **копії, які робить сама Рада**, і на **її фото**. Власна цифрова модель за опублікованими розмірами — не копія Ради і не її фото; програма зроблена в ЄС.
- Фото Ради не беремо. Модель називаємо «спрощена реконструкція за опублікованими розмірами», а не «точна копія».
- Не прочитано: пізніші зміни закону (2018, 2020) і правила виконання закону (на них посилається ст. 36). Ризик оцінюю як низький, але не нульовий; юриста Дмитро не залучає (як і для сайту).

## 4. Тексти для картки

- Вікіпедія, умови користування, розділ 7 (https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use): тексти — CC BY-SA 4.0 і GFDL; «these licenses do allow commercial uses»; змінений текст — під CC BY-SA 4.0. Як в історіях сузір'їв Sky: власні короткі тексти за статтями, з адресою й версією, ліцензія текстів — CC BY-SA 4.0.
- Сторінку Світової спадщини ЮНЕСКО (whc.unesco.org) не відкрито — сайт відмовляє автоматичним запитам. Для фактів вона не потрібна: є Вікіпедія з посиланнями на книжки.

## 5. Фото для картки

З Вікісховища (ліцензія й автор — з самої сторінки файлу):

| Файл | Розмір | Ліцензія | Автор, дата |
|---|---|---|---|
| File:All Gizah Pyramids.jpg | 4372 × 2906 | CC BY-SA 2.0 | Ricardo Liberato, 19.06.2006 |
| File:Spelterini Pyramids.jpg | 1800 × 1320 | суспільне надбання | Eduard Spelterini, 21.11.1904 (з повітряної кулі) |
| File:Kheops-Pyramid.jpg | 1581 × 971 | CC BY 2.5 | Nina, 03.2005 |
| File:Great Sphinx of Giza - 20080716a.jpg | 3880 × 2580 | CC BY-SA 3.0 | Barcex, 16.07.2008 |

NASA: знімок з космічної станції ISS032-E-009123, сторінка https://science.nasa.gov/earth/earth-observatory/pyramids-at-giza-egypt-79253/ . Правила NASA (https://www.nasa.gov/nasa-brand-center/images-and-media/): «generally are not subject to copyright in the United States», дозволено для «computer graphical simulations and Internet Web pages»; «NASA should be acknowledged as the source»; для комерційного — «must not explicitly or implicitly convey NASA's endorsement».

Перед тим як брати фото — подивитись, чи немає людей у кадрі (як у Sky).
