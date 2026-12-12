// Label order: Ukrainian, English, Russian, Simplified Chinese, Japanese, Spanish.
const definitions = {
  algebra: [["Алгебра", "Algebra", "Алгебра", "代数", "代数学", "Álgebra"], "polynomial equation многочлен рівняння уравнение"],
  inequalities: [["Нерівності", "Inequalities", "Неравенства", "不等式", "不等式", "Desigualdades"], "bounds обмеження оценки нерівність неравенство"],
  "number-theory": [["Теорія чисел", "Number theory", "Теория чисел", "数论", "整数論", "Teoría de números"], "arithmetic primes modular подільність делимость"],
  combinatorics: [["Комбінаторика", "Combinatorics", "Комбинаторика", "组合数学", "組合せ数学", "Combinatoria"], "counting discrete підрахунок подсчёт"],
  geometry: [["Геометрія", "Geometry", "Геометрия", "几何", "幾何学", "Geometría"], "планіметрія планиметрия planimetry геом"],
  triangles: [["Трикутники", "Triangles", "Треугольники", "三角形", "三角形", "Triángulos"], "triangle трикутник треугольник"],
  circles: [["Кола", "Circles", "Окружности", "圆", "円", "Circunferencias"], "circle окружность"],
  space: [["Просторова геометрія", "Solid geometry", "Стереометрия", "立体几何", "立体幾何", "Geometría espacial"], "stereometry 3d стереометрія"],
  calculus: [["Математичний аналіз", "Calculus", "Математический анализ", "微积分", "微積分", "Cálculo"], "limits границя предел derivative похідна производная"],
  integration: [["Інтегрування", "Integration", "Интегрирование", "积分", "積分", "Integración"], "integral інтеграл интеграл"],
  "linear-algebra": [["Лінійна алгебра", "Linear algebra", "Линейная алгебра", "线性代数", "線形代数", "Álgebra lineal"], "matrix matrices матриця матрица eigenvalues"],
  probability: [["Ймовірність", "Probability", "Вероятность", "概率", "確率", "Probabilidad"], "statistics статистика chance random"],
  mechanics: [["Механіка", "Mechanics", "Механика", "力学", "力学", "Mecánica"], "motion кинематика динаміка dynamics"],
  motion: [["Рух", "Motion", "Движение", "运动", "運動", "Movimiento"], "kinematics кінематика кинематика trajectory траєкторія траектория"],
  forces: [["Сили та рівновага", "Forces and equilibrium", "Силы и равновесие", "力与平衡", "力とつり合い", "Fuerzas y equilibrio"], "statics dynamics статика динаміка динамика тертя трение friction"],
  energy: [["Енергія та імпульс", "Energy and momentum", "Энергия и импульс", "能量与动量", "エネルギーと運動量", "Energía y momento"], "conservation collisions збереження сохранение зіткнення столкновения"],
  rotation: [["Обертання", "Rotation", "Вращение", "转动", "回転", "Rotación"], "torque angular gyroscope обертальний момент угловой"],
  gravity: [["Гравітація", "Gravitation", "Гравитация", "引力", "重力", "Gravitación"], "gravity орбіти орбиты тяготение orbit kepler кеплер"],
  fluids: [["Рідини", "Fluids", "Жидкости", "流体", "流体", "Fluidos"], "hydrostatics hydrodynamics гідростатика гидростатика гідродинаміка гидродинамика"],
  thermodynamics: [["Термодинаміка", "Thermodynamics", "Термодинамика", "热力学", "熱力学", "Termodinámica"], "heat тепло теплота heat-transfer теплопровідність теплопроводность"],
  electromagnetism: [["Електромагнетизм", "Electromagnetism", "Электромагнетизм", "电磁学", "電磁気学", "Electromagnetismo"], "electrostatics magnetism електростатика электростатика магнетизм"],
  circuits: [["Електричні кола", "Circuits", "Электрические цепи", "电路", "回路", "Circuitos"], "electric electronics електрика электрика"],
  waves: [["Коливання та хвилі", "Oscillations and waves", "Колебания и волны", "振动与波", "振動と波", "Oscilaciones y ondas"], "oscillation wave pendulum маятник"],
  optics: [["Оптика", "Optics", "Оптика", "光学", "光学", "Óptica"], "lenses lens лінзи линзы diffraction дифракція дифракция"],
  quantum: [["Квантова фізика", "Quantum physics", "Квантовая физика", "量子物理", "量子物理学", "Física cuántica"], "quantum квант"],
  relativity: [["Відносність", "Relativity", "Относительность", "相对论", "相対性理論", "Relatividad"], "lorentz лоренц relativistic релятивістська"],
  measurement: [["Вимірювання", "Measurement", "Измерения", "测量", "測定", "Medición"], "experiment uncertainty експеримент эксперимент похибка погрешность error"],
  algorithms: [["Алгоритми", "Algorithms", "Алгоритмы", "算法", "アルゴリズム", "Algoritmos"], "algorithm sorting сортування сортировка"],
  "data-structures": [["Структури даних", "Data structures", "Структуры данных", "数据结构", "データ構造", "Estructuras de datos"], "heap tree hash дерево хеш"],
  graphs: [["Графи", "Graphs", "Графы", "图论", "グラフ理論", "Grafos"], "graph theory теорія графів теория графов"],
  complexity: [["Складність обчислень", "Computational complexity", "Вычислительная сложность", "计算复杂性", "計算複雑性", "Complejidad computacional"], "complexity computation computability обчислюваність вычислимость"],
  information: [["Теорія інформації", "Information theory", "Теория информации", "信息论", "情報理論", "Teoría de la información"], "coding compression кодування стиснення сжатие"],
  languages: [["Мови та компілятори", "Languages and compilers", "Языки и компиляторы", "语言与编译器", "言語とコンパイラ", "Lenguajes y compiladores"], "compiler parsing grammar компілятор компилятор парсер граматика"],
  architecture: [["Архітектура", "Architecture", "Архитектура", "架构", "アーキテクチャ", "Arquitectura"], "design patterns шаблони паттерны"],
  testing: [["Тестування", "Testing", "Тестирование", "测试", "テスト", "Pruebas"], "tests quality тести тесты"],
  systems: [["Системи", "Systems", "Системы", "系统", "システム", "Sistemas"], "os concurrency операційні системи операционные системы"],
  networks: [["Мережі", "Networks", "Сети", "网络", "ネットワーク", "Redes"], "network internet мережа сеть протокол protocol"],
  graphics: [["Графіка", "Graphics", "Графика", "图形学", "コンピュータグラフィックス", "Gráficos"], "rendering рендеринг"],
  modeling: [["Моделювання", "Modeling", "Моделирование", "建模", "モデリング", "Modelado"], "simulation numerical симуляція симуляция чисельні численные"],
  "problem-strategies": [["Методи розв’язання", "Problem-solving methods", "Методы решения", "解题方法", "問題解決の手法", "Métodos de resolución"], "strategy proof розв'язання решение доказательство доведення"],
  olympiad: [["Олімпіадні теми", "Olympiad topics", "Олимпиадные темы", "竞赛专题", "オリンピック競技数学・物理", "Temas de olimpiada"], "competition олимпиада олімпіада olympiad contest олімпіадна олимпиадная"],
  foundations: [["Основи", "Foundations", "Основы", "基础", "基礎", "Fundamentos"], "beginner basics початковий начальный введення введение"],
  university: [["Університетський рівень", "University level", "Университетский уровень", "大学水平", "大学レベル", "Nivel universitario"], "university advanced поглиблений углубленный"],
};

const categoryTags = {
  "Алгебра": ["algebra"],
  "Теорія чисел": ["number-theory"],
  "Комбінаторика": ["combinatorics"],
  "Геометрія": ["geometry"],
  "Математичний аналіз": ["calculus"],
  "Класична механіка": ["mechanics"],
  "Аналітична механіка": ["mechanics", "modeling"],
  "Гідростатика та течії": ["fluids", "mechanics"],
  "Термодинаміка": ["thermodynamics"],
  "Електромагнетизм": ["electromagnetism"],
  "Коливання та хвилі": ["waves"],
  "Оптика": ["optics"],
  "Експериментальна фізика": ["measurement"],
  "Алгоритми": ["algorithms"],
  "Структури даних": ["data-structures"],
  "Теорія графів": ["graphs"],
  "Теорія складності": ["complexity"],
  "Теорія інформації": ["information"],
  "Формальні мови": ["languages"],
  "Архітектура комп’ютерів": ["architecture", "systems"],
  "Мови та компілятори": ["languages"],
  "Системне програмування": ["systems"],
  "Комп’ютерна графіка": ["graphics"],
  "Програмна архітектура": ["architecture"],
  "Комп’ютерні мережі": ["networks"],
};

const targetedTags = {
  triangles: /трикутн|бісектрис|triangle/i,
  circles: /окружн|дотична.*кол|[ -]кол[оауі]\b|circle/i,
  space: /просторов|многогран|багатогран|тетраедр|сферич|polyhed|solid angle/i,
  inequalities: /нерівн|inequal|cauchy|йонсен|jensen/i,
  integration: /інтеграл|integral/i,
  "linear-algebra": /матриц|лінійн.{0,4} алгебр|власн.{0,4} значенн|matrix|eigen|singular value/i,
  probability: /імовір|ймовір|баєс|марков|probabili|statistics|random/i,
  motion: /рух|кінемат|траєктор|kinematic|trajectory/i,
  forces: /статик|рівноваг|тертя|ньютона|динамометр|friction|equilibrium/i,
  energy: /енергі|імпульс|зіткнен|energy|collision|momentum/i,
  rotation: /обертан|кутов.{0,4} момент|rotation|angular momentum/i,
  gravity: /гравіт|кеплер|орбіт|gravity|kepler|orbit/i,
  circuits: /електричн.{0,4} кол|ланцюг|конденсатор|резистор|circuit|voltage/i,
  quantum: /квант|де бройл|комптон|фотоефект|quantum|photon/i,
  relativity: /відноснос|лоренц|релятив|relativi|lorentz/i,
  modeling: /моделюван|симуляц|чисельн|simulation|numerical|verlet|runge/i,
  testing: /тестуван|unit test|property test|дебаг|debugging/i,
};

export const topicTags = Object.fromEntries(Object.entries(definitions).map(([id, [labels, aliases]]) => [
  id, { id, label: labels[0], search: [id, ...labels, aliases].join(" ") },
]));

export const topicTagMessages = Object.fromEntries(Object.values(definitions).map(([labels]) => [
  labels[0], labels.slice(1),
]));

export const featuredTopicTags = [
  "olympiad", "foundations", "geometry", "mechanics", "algebra", "algorithms", "modeling", "university",
];

export function tagsForArticle(article) {
  const tags = new Set([...(categoryTags[article.category] ?? []), ...(article.tags ?? [])]);
  if (article.olympiad) tags.add("olympiad");
  if (article.level === 1) tags.add("foundations");
  if (article.level === 4) tags.add("university");
  if (!article.topicBrief) {
    const subject = `${article.title} ${article.subcategory} ${article.keywords.join(" ")}`;
    for (const [id, pattern] of Object.entries(targetedTags)) {
      if ((!["triangles", "circles", "space"].includes(id) || article.category === "Геометрія") && pattern.test(subject)) {
        tags.add(id);
      }
    }
  }
  return tags;
}
