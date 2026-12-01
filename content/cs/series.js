export default [
  {
    "id": "sampling",
    "slug": "sampling",
    "title": "Дискретизація і межа Найквіста",
    "discipline": "cs",
    "category": "Алгоритми",
    "subcategory": "Спектральні алгоритми",
    "level": 3,
    "summary": "Коли відліки визначають смугообмежений сигнал і звідки береться аліасинг.",
    "keywords": [
      "sampling",
      "Nyquist",
      "aliasing",
      "частота дискретизації",
      "аліасинг"
    ],
    "background": [
      "Гармоніки",
      "Частота й період",
      "Комплексні експоненти"
    ],
    "prerequisites": [
      "fourier-series"
    ],
    "relatedArticles": [
      "fft",
      "signal-pipeline",
      "wave-equation"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Частота вибірки для смугообмеженого сигналу",
        "tex": "f_s>2B,\\qquad |f|\\le B\\ \\text{для спектра сигналу}",
        "plain": "fₛ > 2B",
        "meaning": "Спектральні копії після дискретизації не перекриваються.",
        "symbols": [
          [
            "f_s",
            "Кількість відліків за секунду"
          ],
          [
            "B",
            "Верхня межа модуля частоти"
          ]
        ],
        "conditions": "Ідеальне відновлення передбачає рівномірні відліки та обмежений спектр. Строга нерівність відділяє граничні випадки."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Дискретизація в моменти $t_n=n/f_s$ утворює послідовність $x[n]=x(n/f_s)$. Частоту вимірюють у герцах, а цифрову кутову частоту — в радіанах на відлік.",
    "foundation": false
  },
  {
    "id": "rk4",
    "slug": "rk4",
    "title": "Метод Рунге — Кутти четвертого порядку",
    "discipline": "cs",
    "category": "Алгоритми",
    "subcategory": "Чисельні методи",
    "level": 3,
    "summary": "Чотири оцінки похідної та перевірка порядку точності на задачі Коші.",
    "keywords": [
      "Runge Kutta",
      "RK4",
      "чисельне інтегрування",
      "крок інтегратора"
    ],
    "background": [
      "Задача Коші",
      "Розклад Тейлора",
      "Векторні операції"
    ],
    "prerequisites": [
      "ode",
      "taylor"
    ],
    "relatedArticles": [
      "modes",
      "verlet",
      "simulation-checks"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Один крок класичного RK4",
        "tex": "y_{n+1}=y_n+\\frac h6(k_1+2k_2+2k_3+k_4)",
        "plain": "yₙ₊₁ = yₙ + h(k₁ + 2k₂ + 2k₃ + k₄)/6",
        "meaning": "Зважування проміжних нахилів відтворює чотири порядки локального розкладу.",
        "symbols": [
          [
            "h",
            "Часовий крок"
          ],
          [
            "k_1,k_2,k_3,k_4",
            "Нахили, виміряні в чотирьох стадіях"
          ]
        ],
        "conditions": "Оцінка глобального четвертого порядку припускає гладкість розв’язку та відповідні умови стійкості на фіксованому інтервалі."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Класичний явний RK4 для $\\dot y=f(t,y)$ оцінює $k_1=f(t,y)$, $k_2=f(t+h/2,y+hk_1/2)$, $k_3=f(t+h/2,y+hk_2/2)$ і $k_4=f(t+h,y+hk_3)$. Проміжні стани є оцінками, а не незалежними кроками.",
    "foundation": false
  },
  {
    "id": "convolution",
    "slug": "convolution",
    "title": "Дискретна згортка та імпульсний відгук",
    "discipline": "cs",
    "category": "Алгоритми",
    "subcategory": "Спектральні алгоритми",
    "level": 2,
    "summary": "Як лінійна система відгукується на послідовність імпульсів і чому згортку прискорює FFT.",
    "keywords": [
      "convolution",
      "LTI",
      "impulse response",
      "дискретна згортка",
      "імпульсний відгук"
    ],
    "background": [
      "Лінійні комбінації",
      "Дискретна послідовність",
      "Індекси"
    ],
    "prerequisites": [],
    "relatedArticles": [
      "electrical-resonance",
      "signal-pipeline",
      "fft",
      "generating"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Сума дискретної згортки",
        "tex": "(x*h)[n]=\\sum_{k=-\\infty}^{\\infty}x[k]h[n-k]",
        "plain": "(x * h)[n] = Σ x[k] h[n−k]",
        "meaning": "Кожен відлік збуджує зсунуту копію імпульсного відгуку.",
        "symbols": [
          [
            "x",
            "Вхідна послідовність"
          ],
          [
            "h",
            "Реакція системи на одиничний імпульс"
          ],
          [
            "n",
            "Індекс виходу"
          ]
        ],
        "conditions": "Для скінченних послідовностей сума скінченна; для нескінченних потрібні умови її збіжності."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Лінійна стаціонарна в часі система зберігає лінійні комбінації та реагує однаково на однаково зсунуті входи. Достатньо задати її відгук $h[n]$ на імпульс $\\delta[n]$.",
    "foundation": false
  },
  {
    "id": "monte-carlo",
    "slug": "monte-carlo",
    "title": "Монте-Карло та похибка вибірки",
    "discipline": "cs",
    "category": "Алгоритми",
    "subcategory": "Імовірнісні алгоритми",
    "level": 2,
    "summary": "Як оцінити математичне сподівання та скільки вибірок потрібно для меншого шуму.",
    "keywords": [
      "Monte Carlo",
      "standard error",
      "вибірка",
      "закон великих чисел",
      "importance sampling"
    ],
    "background": [
      "Математичне сподівання",
      "Дисперсія",
      "Незалежність"
    ],
    "prerequisites": [
      "discrete-probability"
    ],
    "relatedArticles": [
      "thermal-fluctuations",
      "prng",
      "ray-acceleration"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Стандартна похибка середнього",
        "tex": "\\operatorname{SE}(\\overline X_N)=\\frac{\\sigma}{\\sqrt N}",
        "plain": "SE(X̄ₙ) = σ/√N",
        "meaning": "Зменшення шуму вдвічі потребує вчетверо більше незалежних відліків.",
        "symbols": [
          [
            "N",
            "Кількість відліків"
          ],
          [
            "\\sigma",
            "Стандартне відхилення одного відліку"
          ]
        ],
        "conditions": "Відліки незалежні, однаково розподілені та мають скінченну дисперсію."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Для незалежних спостережень $X_i$ із середнім $\\mu$ оцінка Монте-Карло є $\\overline X_N=N^{-1}\\sum_iX_i$. Сподівання оцінки дорівнює $\\mu$. В окремому запуску результат коливається.",
    "foundation": false
  },
  {
    "id": "sparse-matrices",
    "slug": "sparse-matrices",
    "title": "Розріджені матриці й формат CSR",
    "discipline": "cs",
    "category": "Структури даних",
    "subcategory": "Розріджені структури",
    "level": 3,
    "summary": "Як зберігати ненульові елементи й множити дискретний оператор на вектор.",
    "keywords": [
      "sparse matrix",
      "CSR",
      "SpMV",
      "ненульові елементи",
      "розріджена матриця"
    ],
    "background": [
      "Матриці та вектори",
      "Індекси масивів",
      "Асимптотична складність"
    ],
    "prerequisites": [
      "linear-systems"
    ],
    "relatedArticles": [
      "diffusion-grid",
      "diffusion",
      "eigenvalues",
      "memory"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Множення рядка у форматі CSR",
        "tex": "y_i=\\sum_{p=\\mathrm{ptr}[i]}^{\\mathrm{ptr}[i+1]-1}\\mathrm{val}[p]\\,x_{\\mathrm{col}[p]}",
        "plain": "yᵢ = Σ val[p] · x[col[p]]",
        "meaning": "Суму беруть лише за збереженими позиціями рядка.",
        "symbols": [
          [
            "\\mathrm{ptr}",
            "Межі рядків у лінійному масиві"
          ],
          [
            "\\mathrm{val},\\mathrm{col}",
            "Значення і номери стовпців"
          ]
        ],
        "conditions": "Масив меж має довжину на одиницю більшу за кількість рядків і не спадає."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Розріджена матриця має мало ненульових коефіцієнтів відносно своєї площі. CSR зберігає значення рядок за рядком, а межі рядків дають інтервал у загальному масиві.",
    "foundation": false
  },
  {
    "id": "ray-acceleration",
    "slug": "ray-acceleration",
    "title": "Просторовий пошук і дерева BVH",
    "discipline": "cs",
    "category": "Структури даних",
    "subcategory": "Просторові індекси",
    "level": 3,
    "summary": "Як обмежувальні коробки відкидають непотрібні вузли під час трасування і пошуку на карті.",
    "keywords": [
      "BVH",
      "bounding volume hierarchy",
      "AABB",
      "slab test",
      "просторовий індекс",
      "відсікання"
    ],
    "background": [
      "Інтервали",
      "Векторні координати",
      "Обхід дерева"
    ],
    "prerequisites": [
      "ray-intersections"
    ],
    "relatedArticles": [
      "raster",
      "ray-optics",
      "segment"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Перетин інтервалів уздовж променя",
        "tex": "t_{\\rm enter}=\\max_j t_j^-,\\quad t_{\\rm exit}=\\min_j t_j^+,\\quad t_{\\rm enter}\\le t_{\\rm exit}",
        "plain": "max(tⱼ⁻) ≤ min(tⱼ⁺)",
        "meaning": "Промінь перетинає коробку лише тоді, коли обмеження від усіх осей спільно сумісні.",
        "symbols": [
          [
            "t_j^-,t_j^+",
            "Межі інтервалу для осі j"
          ],
          [
            "t",
            "Параметр променя"
          ]
        ],
        "conditions": "Перевірку роблять у дозволеному діапазоні параметра. Нульову компоненту напрямку обробляють окремо."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Вузол BVH містить коробку, яка покриває всі примітиви його піддерева. Листок зберігає один або декілька примітивів. Коробки різних вузлів можуть перекриватися, але кожен примітив належить одному листку в простому дереві.",
    "foundation": false
  }
];
