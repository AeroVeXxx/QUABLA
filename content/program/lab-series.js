export default [
  {
    "id": "fixed-timestep",
    "slug": "fixed-timestep",
    "title": "Фіксований крок симуляції у браузері",
    "discipline": "program",
    "category": "Програмна архітектура",
    "subcategory": "Чисельне моделювання",
    "level": 3,
    "summary": "Як відокремити час інтегратора від частоти кадрів і зробити відтворення плавним.",
    "keywords": [
      "fixed timestep",
      "requestAnimationFrame",
      "accumulator",
      "interpolation",
      "фіксований крок",
      "частота кадрів"
    ],
    "background": [
      "Числовий крок",
      "Вектор стану",
      "Відмітки часу в JavaScript"
    ],
    "prerequisites": [
      "rk4",
      "ode"
    ],
    "relatedArticles": [
      "phase-space",
      "nonlinear-pendulum",
      "pendulum-energy",
      "verlet",
      "diffusion-grid"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Інтерполяція між дискретними станами",
        "tex": "s_{\\rm view}=(1-\\eta)s_{n-1}+\\eta s_n,\\qquad \\eta=\\frac{\\text{залишок часу}}{h}",
        "plain": "sᵥ = (1−η)sₙ₋₁ + ηsₙ",
        "meaning": "Один кадр може потребувати кількох кроків моделі або лише нового положення індикатора.",
        "symbols": [
          [
            "h",
            "Фіксований чисельний крок"
          ],
          [
            "\\eta",
            "Частка ще не використаного часового кроку"
          ],
          [
            "s_n",
            "Останній обчислений стан"
          ]
        ],
        "conditions": "Лінійна інтерполяція підходить для неперервних координат на малому інтервалі. Кути через межу періоду слід попередньо розгорнути."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Чисельна модель просувається кроками $h$ в одиницях модельного часу. Браузер видає часові позначки кадрів, інтервали між якими можуть бути нерівними. Сумування тривалостей відокремлює ці дві шкали.",
    "foundation": false
  },
  {
    "id": "tridiagonal-js",
    "slug": "tridiagonal-js",
    "title": "Тридіагональний розв’язувач у JavaScript",
    "discipline": "program",
    "category": "Програмна архітектура",
    "subcategory": "Чисельне моделювання",
    "level": 3,
    "summary": "Прямий і зворотний проходи алгоритму Томаса та застосування до кроку дифузії.",
    "keywords": [
      "Thomas algorithm",
      "tridiagonal solver",
      "JavaScript",
      "тридіагональна система",
      "прогонка"
    ],
    "background": [
      "Елімінація Гауса",
      "Масиви",
      "Скінченні різниці"
    ],
    "prerequisites": [
      "linear-systems",
      "crank-nicolson"
    ],
    "relatedArticles": [
      "diffusion-grid",
      "sparse-matrices",
      "heat-boundaries",
      "simulation-checks"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Вилучення піддіагонального коефіцієнта",
        "tex": "m_i=\\frac{a_i}{\\widetilde b_{i-1}},\\qquad \\widetilde b_i=b_i-m_i c_{i-1},\\qquad \\widetilde d_i=d_i-m_i\\widetilde d_{i-1}",
        "plain": "mᵢ = aᵢ/b̃ᵢ₋₁; b̃ᵢ = bᵢ − mᵢcᵢ₋₁",
        "meaning": "Достатньо трьох діагоналей: елімінація не створює коефіцієнтів поза смугою.",
        "symbols": [
          [
            "a_i,b_i,c_i",
            "Піддіагональ, головна та наддіагональна позиція рядка"
          ],
          [
            "\\widetilde d_i",
            "Права частина після елімінації"
          ]
        ],
        "conditions": "Алгоритм без перестановок вимагає ненульових ведучих елементів. Для неявного кроку однорідної теплопровідності це забезпечується діагональним домінуванням."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Тридіагональна система містить лише $x_{i-1},x_i,x_{i+1}$ у рядку $i$. На сітці це виникає з оператора другої різниці. Зберігати густу матрицю для такого кроку зайве.",
    "foundation": false
  }
];
