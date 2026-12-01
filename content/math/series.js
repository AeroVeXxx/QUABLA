export default [
  {
    "id": "eigenvalues",
    "slug": "eigenvalues",
    "title": "Власні числа й власні вектори",
    "discipline": "math",
    "category": "Вища математика",
    "subcategory": "Лінійна алгебра",
    "level": 2,
    "summary": "Як спектр матриці відокремлює незалежні напрями руху, дифузії та деформації.",
    "keywords": [
      "eigenvalue",
      "eigenvector",
      "spectral theorem",
      "власне значення",
      "діагоналізація"
    ],
    "background": [
      "Матриці та вектори",
      "Визначник",
      "Лінійна незалежність"
    ],
    "prerequisites": [],
    "relatedArticles": [
      "modes",
      "inertia",
      "linear-systems",
      "sparse-matrices"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Спектральне розкладання симетричної матриці",
        "tex": "A=Q\\Lambda Q^{\\mathsf T},\\qquad Q^{\\mathsf T}Q=I",
        "plain": "A = QΛQᵀ",
        "meaning": "У власному ортонормованому базисі дія матриці покомпонентна.",
        "symbols": [
          [
            "Q",
            "Матриця, стовпцями якої є власні вектори"
          ],
          [
            "\\Lambda",
            "Діагональна матриця власних чисел"
          ]
        ],
        "conditions": "Спектральне розкладання з дійсним ортонормованим базисом тут стосується дійсної симетричної матриці."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Ненульовий вектор $v$ є власним для $A$, якщо $Av=\\lambda v$. Матриця зберігає напрям такої прямої, змінюючи масштаб, а при від’ємному $\\lambda$ і напрям вектора.",
    "foundation": false
  },
  {
    "id": "fourier-series",
    "slug": "fourier-series",
    "title": "Ряди Фур’є та гармоніки",
    "discipline": "math",
    "category": "Математичний аналіз",
    "subcategory": "Спектральний аналіз",
    "level": 3,
    "summary": "Ортогональні гармоніки, коефіцієнти Фур’є та межі збіжності біля розриву.",
    "keywords": [
      "Fourier series",
      "гармоніка",
      "коефіцієнти Фур’є",
      "Парсеваль",
      "Ґіббс"
    ],
    "background": [
      "Інтегрування",
      "Тригонометрія",
      "Комплексні числа"
    ],
    "prerequisites": [
      "complex"
    ],
    "relatedArticles": [
      "wave-equation",
      "sampling",
      "fft",
      "diffusion"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Комплексний коефіцієнт Фур’є",
        "tex": "c_k=\\frac1T\\int_0^T f(t)e^{-2\\pi i kt/T}\\,dt",
        "plain": "cₖ = (1/T)∫ f(t)e⁻²ᵖⁱᵏᵗ/ᵀ dt",
        "meaning": "Коефіцієнт є проєкцією сигналу на гармоніку з номером k.",
        "symbols": [
          [
            "T",
            "Період"
          ],
          [
            "k",
            "Цілий номер гармоніки"
          ],
          [
            "f",
            "Періодична функція"
          ]
        ],
        "conditions": "Формула задає коефіцієнти інтегровної періодичної функції. Точкове відновлення потребує додаткових умов."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Гармоніки $e^{2\\pi ikt/T}$ мають спільний період $T$ і утворюють ортогональну систему на одному періоді. Для дійсної $f$ виконується $c_{-k}=\\overline{c_k}$.",
    "foundation": false
  },
  {
    "id": "ode",
    "slug": "ode",
    "title": "Звичайні диференціальні рівняння",
    "discipline": "math",
    "category": "Математичний аналіз",
    "subcategory": "Диференціальні рівняння",
    "level": 2,
    "summary": "Задача Коші, стан першого порядку й аналітичний еталон для симуляції.",
    "keywords": [
      "ODE",
      "initial value problem",
      "задача Коші",
      "фазовий простір"
    ],
    "background": [
      "Похідна",
      "Інтегрування",
      "Правило ланцюга"
    ],
    "prerequisites": [],
    "relatedArticles": [
      "harmonic",
      "rk4",
      "verlet",
      "taylor"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Інтегральна форма задачі Коші",
        "tex": "y(t)=y_0+\\int_{t_0}^{t} f(s,y(s))\\,ds",
        "plain": "y(t) = y₀ + ∫f(s,y(s)) ds",
        "meaning": "Похідна задає швидкість зміни стану, а початкове значення фіксує траєкторію.",
        "symbols": [
          [
            "y_0",
            "Стан у початковий момент"
          ],
          [
            "f",
            "Права частина системи"
          ]
        ],
        "conditions": "Неперервність правої частини та локальна ліпшицевість за станом є достатніми умовами локальної єдиності."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Задача Коші задає $\\dot y=f(t,y)$ разом із $y(t_0)=y_0$. Стан може бути вектором. Рівняння другого порядку перетворюють на систему першого, долучаючи швидкість як окрему координату.",
    "foundation": false
  },
  {
    "id": "discrete-probability",
    "slug": "discrete-probability",
    "title": "Дискретна ймовірність і дисперсія",
    "discipline": "math",
    "category": "Вища математика",
    "subcategory": "Теорія ймовірностей",
    "level": 1,
    "summary": "Звідки береться середнє, як вимірювати розкид і коли усереднення справді допомагає.",
    "keywords": [
      "discrete probability",
      "expectation",
      "variance",
      "сподівання",
      "дисперсія"
    ],
    "background": [
      "Скінченні суми",
      "Відносна частота",
      "Квадрат відхилення"
    ],
    "prerequisites": [],
    "relatedArticles": [
      "thermal-fluctuations",
      "monte-carlo",
      "prng",
      "jensen"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Дисперсія випадкової величини",
        "tex": "\\operatorname{Var}(X)=\\mathbb E[X^2]-(\\mathbb E[X])^2",
        "plain": "Var(X) = E[X²] − E[X]²",
        "meaning": "Дисперсія вимірює середній квадрат відхилення від сподівання.",
        "symbols": [
          [
            "X",
            "Випадкова величина"
          ],
          [
            "\\mathbb E",
            "Оператор математичного сподівання"
          ]
        ],
        "conditions": "Запис передбачає скінченний другий момент."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Скінченна ймовірнісна модель має взаємовиключні результати з невід’ємними вагами $p_i$, сума яких дорівнює одиниці. Сподівання величини $X$ дорівнює $\\sum_i p_i x_i$ і може не збігатися з жодним можливим значенням.",
    "foundation": true
  },
  {
    "id": "taylor",
    "slug": "taylor",
    "title": "Формула Тейлора й скінченні різниці",
    "discipline": "math",
    "category": "Математичний аналіз",
    "subcategory": "Розклади Тейлора",
    "level": 2,
    "summary": "Як розклад із залишком дає порядок точності похідних на сітці.",
    "keywords": [
      "Taylor series",
      "finite differences",
      "central difference",
      "залишковий член"
    ],
    "background": [
      "Похідні вищих порядків",
      "Оцінки великого O",
      "Симетрія"
    ],
    "prerequisites": [],
    "relatedArticles": [
      "diffusion",
      "rk4",
      "diffusion-grid",
      "ode",
      "simulation-checks"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Центральна різниця для другої похідної",
        "tex": "\\frac{f(x+h)-2f(x)+f(x-h)}{h^2}=f''(x)+O(h^2)",
        "plain": "Δ²f / h² = f″(x) + O(h²)",
        "meaning": "Непарні доданки розкладу взаємно скорочуються.",
        "symbols": [
          [
            "h",
            "Крок рівномірної сітки"
          ],
          [
            "f",
            "Функція з достатньою гладкістю"
          ]
        ],
        "conditions": "Оцінка виконується за обмеженої четвертої похідної в околі точки."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Багаточлен Тейлора наближує функцію через її похідні в одній точці. Наявність оцінки залишку дозволяє оцінити не лише значення, а й похибку алгоритму, побудованого з таких наближень.",
    "foundation": false
  },
  {
    "id": "linear-systems",
    "slug": "linear-systems",
    "title": "Системи лінійних рівнянь",
    "discipline": "math",
    "category": "Вища математика",
    "subcategory": "Лінійна алгебра",
    "level": 2,
    "summary": "Елімінація, нев’язка та обумовленість у задачах на сітці.",
    "keywords": [
      "linear system",
      "Gaussian elimination",
      "condition number",
      "нев’язка",
      "матриця"
    ],
    "background": [
      "Матриці",
      "Еквівалентні перетворення",
      "Норми"
    ],
    "prerequisites": [],
    "relatedArticles": [
      "eigenvalues",
      "sparse-matrices",
      "diffusion-grid",
      "taylor"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Нев’язка лінійної системи",
        "tex": "r=b-A\\widehat x,\\qquad x-\\widehat x=A^{-1}r",
        "plain": "r = b − A x̂",
        "meaning": "Нев’язка вимірює, наскільки обчислений вектор задовольняє рівняння.",
        "symbols": [
          [
            "A",
            "Матриця системи"
          ],
          [
            "b",
            "Права частина"
          ],
          [
            "\\widehat x",
            "Наближений розв’язок"
          ]
        ],
        "conditions": "Друга рівність вимагає оборотної квадратної матриці. На практиці обернену матрицю явно не будують."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Система $Ax=b$ стисло описує лінійні обмеження. Якщо квадратна $A$ оборотна, розв’язок один для будь-якого $b$. Для прямокутної або виродженої матриці сумісність і єдиність аналізують окремо.",
    "foundation": false
  }
];
