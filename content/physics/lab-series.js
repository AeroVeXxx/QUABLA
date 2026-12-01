export default [
  {
    "id": "nonlinear-pendulum",
    "slug": "nonlinear-pendulum",
    "title": "Нелінійний маятник і малі кути",
    "discipline": "physics",
    "category": "Коливання та хвилі",
    "subcategory": "Гармонічні коливання",
    "level": 2,
    "summary": "Від моменту сили до рівняння з синусом і помітної різниці між двома моделями.",
    "keywords": [
      "nonlinear pendulum",
      "simple pendulum",
      "small angle",
      "маятник",
      "момент сили"
    ],
    "background": [
      "Другий закон Ньютона",
      "Момент сили",
      "Кут у радіанах"
    ],
    "prerequisites": [
      "phase-space",
      "harmonic"
    ],
    "relatedArticles": [
      "elliptic-period",
      "pendulum-energy",
      "fixed-timestep",
      "verlet"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Рівняння маятника зі швидкісним затуханням",
        "tex": "\\ddot\\theta+\\gamma\\dot\\theta+\\frac{g}{L}\\sin\\theta=0",
        "plain": "θ̈ + γθ̇ + (g/L) sin θ = 0",
        "meaning": "Момент тяжіння залежить від синуса кута, а втрати — від кутової швидкості.",
        "symbols": [
          [
            "\\theta",
            "Кут від нижньої вертикалі"
          ],
          [
            "L",
            "Відстань від підвісу до точкової маси"
          ],
          [
            "\\gamma",
            "Коефіцієнт затухання з одиницею с⁻¹"
          ]
        ],
        "conditions": "Модель припускає точкову масу, жорсткий невагомий підвіс, нерухому вісь і лінійний момент опору."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Відлічуємо $\\theta$ від вертикалі вниз. У лабораторній моделі початкова кутова швидкість дорівнює нулю, тож система починає з крайньої точки коливання.",
    "foundation": false
  },
  {
    "id": "pendulum-energy",
    "slug": "pendulum-energy",
    "title": "Енергія маятника і затухання",
    "discipline": "physics",
    "category": "Коливання та хвилі",
    "subcategory": "Вимушені коливання",
    "level": 3,
    "summary": "Як знак похідної енергії пояснює затухання та відрізняє фізичні втрати від числових.",
    "keywords": [
      "pendulum energy",
      "damping",
      "energy dissipation",
      "затухання",
      "фазова траєкторія"
    ],
    "background": [
      "Кінетична енергія обертання",
      "Потенціальна енергія",
      "Правило ланцюга"
    ],
    "prerequisites": [
      "nonlinear-pendulum"
    ],
    "relatedArticles": [
      "elliptic-period",
      "fixed-timestep",
      "verlet",
      "phase-space",
      "simulation-checks"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Втрати механічної енергії маятника",
        "tex": "E=\\tfrac12 mL^2\\omega^2+mgL(1-\\cos\\theta),\\qquad \\dot E=-\\gamma mL^2\\omega^2",
        "plain": "Ė = −γmL²ω²",
        "meaning": "Швидкісне тертя прибирає найбільше енергії там, де швидкість найбільша.",
        "symbols": [
          [
            "E",
            "Механічна енергія"
          ],
          [
            "\\omega",
            "Кутова швидкість"
          ],
          [
            "\\gamma",
            "Коефіцієнт затухання"
          ]
        ],
        "conditions": "Формула відповідає лінійному моменту опору без зовнішнього збудження."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Нуль потенціальної енергії вибираємо в нижньому положенні. Підняття маси на $L(1-\\cos\\theta)$ дає потенціальну частину, швидкість центра мас $L\\omega$ — кінетичну.",
    "foundation": false
  },
  {
    "id": "heat-boundaries",
    "slug": "heat-boundaries",
    "title": "Крайові умови теплопровідності",
    "discipline": "physics",
    "category": "Термодинаміка",
    "subcategory": "Теплоперенесення",
    "level": 3,
    "summary": "Чому ізольований стрижень зберігає середню температуру, а стрижень із заданими кінцями — обмінюється теплом.",
    "keywords": [
      "Dirichlet",
      "Neumann",
      "heat boundary",
      "крайові умови",
      "теплоізоляція",
      "тепловий потік"
    ],
    "background": [
      "Рівняння теплопровідності",
      "Похідна на межі",
      "Інтегрування"
    ],
    "prerequisites": [
      "diffusion"
    ],
    "relatedArticles": [
      "diffusion-timescale",
      "heat-stability",
      "crank-nicolson",
      "diffusion-grid"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Баланс середньої температури",
        "tex": "\\frac{d}{dt}\\frac1L\\int_0^L u(x,t)\\,dx=\\frac{\\alpha}{L}\\bigl[u_x(L,t)-u_x(0,t)\\bigr]",
        "plain": "dū/dt = (α/L)[uₓ(L) − uₓ(0)]",
        "meaning": "Середня температура визначається чистим тепловим потоком через обидва кінці.",
        "symbols": [
          [
            "u",
            "Температурний профіль"
          ],
          [
            "L",
            "Довжина стрижня"
          ],
          [
            "\\alpha",
            "Температуропровідність"
          ]
        ],
        "conditions": "Формула припускає однорідний матеріал і відсутність внутрішніх джерел тепла."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Умова Діріхле задає значення температури на межі. Умова Неймана задає похідну за нормаллю, а отже потік. Для ідеально теплоізольованого кінця ця похідна нульова.",
    "foundation": false
  }
];
