export default [
  {
    "id": "verlet",
    "slug": "verlet",
    "title": "Інтегратор Верле для симуляцій",
    "discipline": "program",
    "category": "Програмна архітектура",
    "subcategory": "Чисельне моделювання",
    "level": 3,
    "summary": "Оновлення положення й швидкості, симплектичність і контроль кроку.",
    "keywords": [
      "Verlet",
      "velocity Verlet",
      "leapfrog",
      "symplectic",
      "симуляція",
      "інтегратор"
    ],
    "background": [
      "Ньютонівська механіка",
      "Похідні",
      "Задача Коші"
    ],
    "prerequisites": [
      "ode",
      "harmonic"
    ],
    "relatedArticles": [
      "rk4",
      "simulation-checks",
      "action",
      "modes"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Крок velocity Verlet",
        "tex": "\\begin{aligned}v_{n+1/2}&=v_n+\\tfrac h2a(x_n)\\\\x_{n+1}&=x_n+hv_{n+1/2}\\\\v_{n+1}&=v_{n+1/2}+\\tfrac h2a(x_{n+1})\\end{aligned}",
        "plain": "½ імпульс → зсув → ½ імпульс",
        "meaning": "Два напівкроки швидкості обрамлюють крок положення.",
        "symbols": [
          [
            "x",
            "Положення"
          ],
          [
            "v",
            "Швидкість"
          ],
          [
            "a",
            "Прискорення, що залежить від положення"
          ]
        ],
        "conditions": "Форма застосовується до прискорення, що не залежить від швидкості. Геометричні властивості нижче стосуються сталого кроку та консервативної системи."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Для гамільтоніана $H(q,p)=T(p)+V(q)$ потік кожної частини відомий окремо. Потенціальна частина змінює лише імпульс, кінетична — лише координату. Верле симетрично чергує ці потоки.",
    "foundation": false
  },
  {
    "id": "signal-pipeline",
    "slug": "signal-pipeline",
    "title": "Віконний аналіз цифрового сигналу",
    "discipline": "program",
    "category": "Програмна архітектура",
    "subcategory": "Обробка сигналів",
    "level": 3,
    "summary": "Як реалізувати спектральний конвеєр та не переплутати шкалу відліків з амплітудою.",
    "keywords": [
      "windowed FFT",
      "Hann window",
      "spectral leakage",
      "frequency bin",
      "спектральне витікання",
      "вікно Ганна"
    ],
    "background": [
      "Дискретне перетворення Фур’є",
      "Частота вибірки",
      "Комплексні числа"
    ],
    "prerequisites": [
      "sampling",
      "fft"
    ],
    "relatedArticles": [
      "convolution",
      "electrical-resonance",
      "representation"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Частоти спектральних відліків",
        "tex": "f_k=kf_s/N,\\qquad \\Delta f=f_s/N",
        "plain": "fₖ = k fₛ/N",
        "meaning": "Знаменник задається довжиною ДПФ, а фізична тривалість визначається доступним записом.",
        "symbols": [
          [
            "f_s",
            "Частота дискретизації"
          ],
          [
            "N",
            "Довжина ДПФ"
          ],
          [
            "k",
            "Індекс частотного відліку"
          ]
        ],
        "conditions": "Запис подано для невід’ємної частини спектра рівномірної вибірки. Верхні індекси двобічного спектра представляють від’ємні частоти."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Конвеєр бере блок $x[n]$, множить його на вікно $w[n]$ і обчислює ДПФ. Запам’ятовуємо частоту вибірки, довжину блоку, тип вікна та нормування. Без цих параметрів масив спектра неможливо однозначно інтерпретувати.",
    "foundation": false
  },
  {
    "id": "diffusion-grid",
    "slug": "diffusion-grid",
    "title": "Сіткова симуляція теплопровідності",
    "discipline": "program",
    "category": "Програмна архітектура",
    "subcategory": "Чисельне моделювання",
    "level": 3,
    "summary": "Подвійний буфер, крайові значення та перевірка стійкості явного кроку.",
    "keywords": [
      "finite difference heat equation",
      "FTCS",
      "diffusion stencil",
      "double buffering",
      "теплова сітка"
    ],
    "background": [
      "Рівняння теплопровідності",
      "Центральна різниця",
      "Масиви"
    ],
    "prerequisites": [
      "diffusion",
      "taylor"
    ],
    "relatedArticles": [
      "sparse-matrices",
      "linear-systems",
      "simulation-checks"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Явний крок теплопровідності",
        "tex": "u_i^{n+1}=(1-2r)u_i^n+r(u_{i-1}^n+u_{i+1}^n),\\qquad r=\\alpha\\Delta t/\\Delta x^2",
        "plain": "uᵢⁿ⁺¹ = (1−2r)uᵢⁿ + r(uᵢ₋₁ⁿ + uᵢ₊₁ⁿ)",
        "meaning": "Оновлення використовує тільки сусідів із попереднього часового шару.",
        "symbols": [
          [
            "r",
            "Безрозмірний параметр кроку"
          ],
          [
            "u_i^n",
            "Температура у вузлі i на кроці n"
          ]
        ],
        "conditions": "Для цієї одномірної явної схеми зі сталим коефіцієнтом беруть 0 ≤ r ≤ 1/2."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Сітка має просторовий крок $\\Delta x$ і часовий крок $\\Delta t$. Значення температури одного шару лежать у вхідному буфері. Вихідний буфер заповнюється з нього й після кроку міняється ролями.",
    "foundation": false
  },
  {
    "id": "simulation-checks",
    "slug": "simulation-checks",
    "title": "Перевірка чисельних симуляцій",
    "discipline": "program",
    "category": "Програмна архітектура",
    "subcategory": "Чисельне моделювання",
    "level": 3,
    "summary": "Еталонні задачі, спостережуваний порядок і діагностика енергії.",
    "keywords": [
      "convergence test",
      "numerical verification",
      "invariant drift",
      "перевірка симуляції",
      "збіжність"
    ],
    "background": [
      "Норми похибки",
      "Розклад Тейлора",
      "Початкові дані"
    ],
    "prerequisites": [
      "ode",
      "taylor"
    ],
    "relatedArticles": [
      "verlet",
      "rk4",
      "harmonic",
      "diffusion-grid",
      "ieee"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Спостережуваний порядок збіжності",
        "tex": "p_{\\rm obs}=\\log_2\\frac{E(h)}{E(h/2)}",
        "plain": "pₒᵦₛ = log₂(E(h)/E(h/2))",
        "meaning": "Відношення похибок двох кроків показує, чи реалізація наближається до теоретичного порядку.",
        "symbols": [
          [
            "E(h)",
            "Похибка за кроку h"
          ],
          [
            "p_{\\rm obs}",
            "Спостережуваний порядок"
          ]
        ],
        "conditions": "Порівняння використовує ту саму задачу, норму й однаковий кінцевий фізичний час; нульова похибка потребує окремої обробки."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Перевірка починається з задачі з відомим розв’язком. Для осцилятора є синус і косинус, для дифузії — спадання однієї просторової моди. Числові й еталонні значення записують в один і той самий фізичний час.",
    "foundation": false
  },
  {
    "id": "prng",
    "slug": "prng",
    "title": "Псевдовипадкові числа у відтворюваних експериментах",
    "discipline": "program",
    "category": "Програмна архітектура",
    "subcategory": "Чисельне моделювання",
    "level": 2,
    "summary": "Стан генератора, період і коректне перетворення на обмежений діапазон.",
    "keywords": [
      "PRNG",
      "random seed",
      "LCG",
      "PCG",
      "псевдовипадкові",
      "початковий стан"
    ],
    "background": [
      "Конгруенції",
      "Цілі числа",
      "Рівномірний розподіл"
    ],
    "prerequisites": [
      "discrete-probability"
    ],
    "relatedArticles": [
      "monte-carlo",
      "thermal-fluctuations",
      "representation",
      "crt"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Лінійне конгруентне оновлення",
        "tex": "s_{n+1}=(a s_n+c)\\bmod m",
        "plain": "sₙ₊₁ = (a sₙ + c) mod m",
        "meaning": "Початковий стан однозначно визначає весь вихідний потік.",
        "symbols": [
          [
            "s_n",
            "Поточний стан"
          ],
          [
            "a,c,m",
            "Множник, зсув і модуль"
          ]
        ],
        "conditions": "Лінійний конгруентний приклад використано для пояснення стану. Для наукових вибірок потрібен генератор із перевіреними статистичними властивостями."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "PRNG має скінченний стан: кожен крок детерміновано створює наступний стан і вихід. Повтор запуску з тим самим станом та алгоритмом відтворює послідовність, навіть якщо її використовують як модель випадковості.",
    "foundation": false
  },
  {
    "id": "ray-intersections",
    "slug": "ray-intersections",
    "title": "Перетин променя зі сферою",
    "discipline": "program",
    "category": "Комп’ютерна графіка",
    "subcategory": "Видимість і проєкція",
    "level": 2,
    "summary": "Квадратне рівняння, допустимі параметри й стійкий вибір найближчої точки.",
    "keywords": [
      "ray sphere intersection",
      "quadratic roots",
      "ray tracing",
      "перетин променя",
      "дискримінант"
    ],
    "background": [
      "Вектори",
      "Скалярний добуток",
      "Квадратні рівняння"
    ],
    "prerequisites": [
      "ray-optics"
    ],
    "relatedArticles": [
      "ray-acceleration",
      "raster",
      "ieee"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Рівняння перетину променя зі сферою",
        "tex": "a t^2+bt+c=0,\\quad a=d\\cdot d,\\quad b=2d\\cdot(o-s),\\quad c=(o-s)^2-R^2",
        "plain": "a t² + b t + c = 0",
        "meaning": "Дійсні корені задають точки нескінченної прямої. Інтервал параметра відбирає потрібний перетин.",
        "symbols": [
          [
            "o,d",
            "Початок і ненульовий напрям променя"
          ],
          [
            "s,R",
            "Центр і радіус сфери"
          ]
        ],
        "conditions": "Напрям має ненульову довжину. Квадрат вектора в позначенні означає його скалярний добуток із самим собою."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Параметрична пряма має вигляд $p(t)=o+td$. Промінь зазвичай використовує $t\\ge0$, а пошук видимості обмежує його інтервалом від мінімально припустимого до найближчого відомого перетину.",
    "foundation": false
  }
];
