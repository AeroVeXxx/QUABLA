export default [
  {
    "id": "harmonic",
    "slug": "harmonic",
    "title": "Гармонічний осцилятор",
    "discipline": "physics",
    "category": "Коливання та хвилі",
    "subcategory": "Гармонічні коливання",
    "level": 1,
    "summary": "Частота, фаза, енергія та вимушений відгук маси на пружині.",
    "keywords": [
      "harmonic oscillator",
      "резонанс",
      "пружина",
      "гармонічні коливання"
    ],
    "background": [
      "Другий закон Ньютона",
      "Тригонометрія",
      "Кінетична енергія"
    ],
    "prerequisites": [
      "ode"
    ],
    "relatedArticles": [
      "modes",
      "electrical-resonance",
      "verlet",
      "simulation-checks"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Частота малого гармонічного руху",
        "tex": "m\\ddot x+kx=0,\\qquad \\omega_0=\\sqrt{k/m}",
        "plain": "ω₀ = √(k/m)",
        "meaning": "Жорсткість збільшує частоту, а інертність зменшує її.",
        "symbols": [
          [
            "m",
            "Маса"
          ],
          [
            "k",
            "Жорсткість пружини"
          ],
          [
            "\\omega_0",
            "Власна кутова частота"
          ]
        ],
        "conditions": "Пружна сила лінійна, а тертям можна знехтувати."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Гармонічний рух виникає, коли відновлювальна сила дорівнює $-kx$. Зміщення відлічуємо від рівноваги. Знак мінус означає спрямованість сили до рівноваги.",
    "foundation": true
  },
  {
    "id": "wave-equation",
    "slug": "wave-equation",
    "title": "Хвильове рівняння і стоячі хвилі",
    "discipline": "physics",
    "category": "Коливання та хвилі",
    "subcategory": "Хвильові рівняння",
    "level": 3,
    "summary": "Як локальний натяг породжує хвилю і чому закріплена струна має дискретні моди.",
    "keywords": [
      "wave equation",
      "standing wave",
      "струна",
      "хвиля",
      "д’Аламбер"
    ],
    "background": [
      "Другий закон Ньютона",
      "Частинні похідні",
      "Граничні умови"
    ],
    "prerequisites": [
      "harmonic"
    ],
    "relatedArticles": [
      "fourier-series",
      "maxwell",
      "sampling",
      "diffusion"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Хвильове рівняння однорідної струни",
        "tex": "u_{tt}=c^2u_{xx},\\qquad c=\\sqrt{\\mathcal T/\\mu}",
        "plain": "uₜₜ = c²uₓₓ",
        "meaning": "Швидкість поширення визначають натяг і маса на одиницю довжини.",
        "symbols": [
          [
            "\\mathcal T",
            "Натяг"
          ],
          [
            "\\mu",
            "Лінійна густина"
          ],
          [
            "u",
            "Поперечне зміщення"
          ]
        ],
        "conditions": "Потрібні малі нахили, сталий натяг і однорідна струна."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Зміщення $u(x,t)$ вимірюємо поперек прямої струни. Натяг на кінцях елемента спрямований уздовж дотичних, і різниця їхніх вертикальних проєкцій пропорційна кривині.",
    "foundation": false
  },
  {
    "id": "diffusion",
    "slug": "diffusion",
    "title": "Дифузія й теплопровідність",
    "discipline": "physics",
    "category": "Термодинаміка",
    "subcategory": "Теплоперенесення",
    "level": 3,
    "summary": "Потік, баланс і згладжування температури в одновимірному тілі.",
    "keywords": [
      "diffusion",
      "heat equation",
      "теплопровідність",
      "закон Фур’є",
      "лапласіан"
    ],
    "background": [
      "Похідна за координатою",
      "Баланс енергії",
      "Граничні умови"
    ],
    "prerequisites": [],
    "relatedArticles": [
      "taylor",
      "diffusion-grid",
      "fourier-series",
      "wave-equation",
      "sparse-matrices"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Одновимірне рівняння теплопровідності",
        "tex": "u_t=\\alpha u_{xx},\\qquad \\alpha=\\frac{k}{\\rho c_p}",
        "plain": "uₜ = αuₓₓ",
        "meaning": "Кривина температурного поля визначає локальну швидкість зміни температури.",
        "symbols": [
          [
            "\\alpha",
            "Температуропровідність"
          ],
          [
            "\\rho c_p",
            "Об’ємна теплоємність"
          ],
          [
            "k",
            "Коефіцієнт теплопровідності"
          ]
        ],
        "conditions": "Виведення передбачає однорідний матеріал, сталі коефіцієнти та відсутність джерел."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Тепловий потік уздовж стрижня за законом Фур’є дорівнює $q=-k u_x$. Тепло рухається в бік зменшення температури. Для сталої площі перерізу баланс можна записати на одиницю площі.",
    "foundation": false
  },
  {
    "id": "thermal-fluctuations",
    "slug": "thermal-fluctuations",
    "title": "Розподіл Больцмана й теплові флуктуації",
    "discipline": "physics",
    "category": "Термодинаміка",
    "subcategory": "Статистична механіка",
    "level": 3,
    "summary": "Чому теплові стани мають нерівні ймовірності та як коливання енергії пов’язані з теплоємністю.",
    "keywords": [
      "Boltzmann distribution",
      "partition function",
      "ансамбль",
      "флуктуації",
      "теплоємність"
    ],
    "background": [
      "Дискретні розподіли",
      "Логарифми",
      "Похідна"
    ],
    "prerequisites": [
      "discrete-probability"
    ],
    "relatedArticles": [
      "monte-carlo",
      "prng",
      "diffusion"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Канонічна ймовірність мікростану",
        "tex": "p_i=\\frac{e^{-\\beta E_i}}{Z},\\quad Z=\\sum_j e^{-\\beta E_j},\\quad \\beta=(k_{\\mathrm B}T)^{-1}",
        "plain": "pᵢ = e⁻ᵝᴱⁱ / Z",
        "meaning": "Температура задає, наскільки сильно високі енергії пригнічуються.",
        "symbols": [
          [
            "E_i",
            "Енергія мікростану"
          ],
          [
            "Z",
            "Статистична сума"
          ],
          [
            "k_{\\mathrm B}",
            "Стала Больцмана"
          ]
        ],
        "conditions": "Канонічна модель припускає теплову рівновагу з великим резервуаром і збіжність статистичної суми."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "У канонічному описі система обмінюється енергією з резервуаром. Її енергія змінюється, але температура резервуара вважається сталою. Кожен мікростан має власну вагу.",
    "foundation": false
  },
  {
    "id": "electrical-resonance",
    "slug": "electrical-resonance",
    "title": "Резонанс у послідовному RLC-колі",
    "discipline": "physics",
    "category": "Електромагнетизм",
    "subcategory": "Електричні кола",
    "level": 2,
    "summary": "Як індуктивність і ємність компенсують реактивні частини імпедансу.",
    "keywords": [
      "RLC resonance",
      "impedance",
      "імпеданс",
      "ємність",
      "індуктивність"
    ],
    "background": [
      "Закон Кірхгофа",
      "Комплексні числа",
      "Гармонічні коливання"
    ],
    "prerequisites": [
      "harmonic",
      "complex"
    ],
    "relatedArticles": [
      "convolution",
      "signal-pipeline",
      "ode",
      "maxwell"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Імпеданс послідовного RLC-кола",
        "tex": "Z(\\omega)=R+i\\left(\\omega L-\\frac{1}{\\omega C}\\right),\\quad \\omega_0=\\frac1{\\sqrt{LC}}",
        "plain": "Z = R + i(ωL − 1/ωC)",
        "meaning": "У резонансі індуктивний та ємнісний внески взаємно компенсуються.",
        "symbols": [
          [
            "R",
            "Активний опір"
          ],
          [
            "L",
            "Індуктивність"
          ],
          [
            "C",
            "Ємність"
          ]
        ],
        "conditions": "Формула описує усталений синусоїдальний режим ідеалізованих послідовних елементів при додатній частоті."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Фазор представляє гармонічну напругу або струм комплексною амплітудою. Похідна множить її на $i\\omega$, інтеграл — на $1/(i\\omega)$. Так формули елементів стають лінійними множниками.",
    "foundation": false
  },
  {
    "id": "ray-optics",
    "slug": "ray-optics",
    "title": "Заломлення й геометрична оптика",
    "discipline": "physics",
    "category": "Оптика",
    "subcategory": "Геометрична оптика",
    "level": 2,
    "summary": "Від сталості дотичної компоненти до закону Снеліуса та повного внутрішнього відбиття.",
    "keywords": [
      "ray optics",
      "refraction",
      "Snell",
      "Снеліус",
      "заломлення",
      "повне внутрішнє відбиття"
    ],
    "background": [
      "Тригонометрія",
      "Швидкість хвилі",
      "Геометрія векторів"
    ],
    "prerequisites": [
      "wave-equation"
    ],
    "relatedArticles": [
      "ray-intersections",
      "ray-acceleration",
      "raster",
      "maxwell"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Закон Снеліуса",
        "tex": "n_1\\sin\\theta_1=n_2\\sin\\theta_2",
        "plain": "n₁ sin θ₁ = n₂ sin θ₂",
        "meaning": "Дотична компонента хвильового вектора неперервна на межі.",
        "symbols": [
          [
            "n_1,n_2",
            "Показники заломлення"
          ],
          [
            "\\theta_1,\\theta_2",
            "Кути до нормалі"
          ]
        ],
        "conditions": "Кути відлічують від нормалі до плоскої межі однорідних ізотропних середовищ."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Промінь є наближенням траєкторії поширення за малих довжин хвиль порівняно з розмірами оптичної системи. Показник заломлення задає фазову швидкість як $v=c/n$.",
    "foundation": false
  }
];
