# Тексти карток місць і їхні джерела

Тексти карток — наші власні, трьома мовами, у словниках (`places.<id>.about`, `places.<id>.model`). Кожне твердження — з речення статті Вікіпедії англійською; нижче — ці речення дослівно (CC BY-SA 4.0), щоб будь-яке твердження можна було звірити. Тексти карток теж поширюються за CC BY-SA 4.0 (умови Вікіпедії, розділ 7, прочитано 28.11.2026: https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use).

## Піраміди Гізи (`giza`)

Статті (версії, за якими писано; прочитано 28.11.2026):
- Giza pyramid complex — https://en.wikipedia.org/w/index.php?title=Giza_pyramid_complex&oldid=1386460840 (18.11.2026)
- Great Pyramid of Giza — https://en.wikipedia.org/w/index.php?title=Great_Pyramid_of_Giza&oldid=1384664775 (9.11.2026)
- Pyramid of Khafre — https://en.wikipedia.org/w/index.php?title=Pyramid_of_Khafre&oldid=1378501426 (4.10.2026)
- Pyramid of Menkaure — https://en.wikipedia.org/w/index.php?title=Pyramid_of_Menkaure&oldid=1386465061 (18.11.2026)

| Наше твердження | Речення статті |
|---|---|
| Піраміди Хеопса, Хефрена й Мікерина та Великий Сфінкс постали за Четвертої династії Стародавнього царства Єгипту. | Giza pyramid complex: «The Giza pyramid complex (also called the Giza necropolis) in Egypt is home to the Great Pyramid, the pyramid of Khafre, and the pyramid of Menkaure, along with their associated pyramid complexes and the Great Sphinx. All were built during the Fourth Dynasty of the Old Kingdom of ancient Egypt…» |
| Велика піраміда — гробниця фараона Хеопса. | Great Pyramid of Giza: «The Great Pyramid served as the tomb of Egyptian Pharaoh Khufu ("Cheops"), who ruled during the Fourth Dynasty of the Old Kingdom.» |
| Її звели близько 2600 р. до н. е. приблизно за 26 років. | Great Pyramid of Giza: «It was built c. 2600 BC over a period of about 26 years.» (стаття посилається на Ramsey 2010 і Tallet 2017) |
| Понад 3700 років вона була найвищою спорудою, зробленою людьми. | Great Pyramid of Giza: «Initially standing at 146.6 m, the Great Pyramid was the world's tallest human-made structure for more than 3,700 years.» |
| Це найстаріше з семи чудес світу і єдине, що здебільшого вціліло. | Great Pyramid of Giza: «It is the oldest of the Seven Wonders of the Ancient World, and the only wonder that has remained largely intact.» |
| Гладке біле облицювання з вапняку згодом здебільшого розібрали, тож нині видно кладку під ним. | Great Pyramid of Giza: «Over time, most of the smooth white limestone casing was removed, which lowered the pyramid's height to the current 138.5 m; what is seen today is the underlying core structure.» |
| Піраміда Хефрена — єдина з трьох, де облицювання досі лишилося нагорі. | Pyramid of Khafre: «It is the only pyramid out of the three that still has cladding at the top.» |
| Піраміда Мікерина — найменша. | Pyramid of Menkaure: «The pyramid of Menkaure … is the smallest of the three main pyramids of the Giza pyramid complex…» |

Числа в картці (сторони основи, висоти, нахили, рік) — з `src/data/places.json`: кожне з назвою статті й працею, на яку стаття посилається (або без неї, коли стаття не посилається). Розвідка — `docs/research/GIZA.md`.

Назви угорською й українською — заголовки статей Вікіпедії цими мовами (прочитано 28.11.2026 через міжмовні посилання англійських статей і мітки Вікіданих): «Gízai piramisok» / «Піраміди Гізи»; «Gízai nagy piramis» / «Піраміда Хеопса»; «Hafré-piramis» / «Піраміда Хефрена»; «Menkauré-piramis» / «Піраміда Мікерина»; фараони — «Hufu», «Hafré», «Menkauré»; «IV. dinasztia», «Egyiptomi óbirodalom» / «Четверта династія», «Стародавнє царство»; «A világ hét csodája» / «Сім чудес світу»; «Egyiptom» / «Єгипет».

## Що модель показує не за даними (`places.giza.model`)

Вигляд — стиль Б (рішення 29.11): піраміди такими, як стоять нині, у теплому світлі пізнього дня.

- Піраміди — кладкою уступами: уступи намальовано по `PLANET.scene.stepM` метрів (`src/config.ts`) — умовно, не за кількістю рядів каменю.
- Піраміда Хеопса — нинішньої висоти: Great Pyramid of Giza: «Over time, most of the smooth white limestone casing was removed, which lowered the pyramid's height to the current 138.5 m; what is seen today is the underlying core structure.» Тож нагорі вона пласка.
- Піраміда Хефрена — нинішньої висоти (136,4 м, стаття), з облицюванням нагорі: Pyramid of Khafre: «It is the only pyramid out of the three that still has cladding at the top.» Як далеко облицювання сягає, стаття не каже: модель вкриває ним верхні `PLANET.scene.casingShare` нинішньої висоти — умовно.
- Піраміда Мікерина — такої висоти, як збудували (65 м, стаття): нинішньої висоти в статті немає.
- Сторони — уздовж сторін світу: Pyramid of Khafre: «Modern survey work using Total Station measurements shows that Khafre's pyramid is aligned very close to the cardinal directions, with minimal deviations from true north.» (стаття посилається на Nell 2013). Так само поставлено й дві інші піраміди; котра сторона основи піраміди Мікерина (102,2 × 104,6 м) іде зі сходу на захід, стаття не каже — модель бере першу.
- Місця пірамід — координати Вікіданих (Q37200, Q208358, Q238623); вони наближені.
- Оздоба: пустеля (рівна довкола пірамід, далі — дюни, `src/core/terrain.ts`), брижі на піску, небо, сонце (його місце в небі — `src/config.ts`), серпанок, кольори, затемнення країв картинки.
- Не показано: храми, менші піраміди, гробниці, Сфінкс (чернетка — `src/places/giza/sphinx.ts`, чекає рішення Дмитра).
