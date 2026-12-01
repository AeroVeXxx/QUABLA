
const mit=(course,section)=>'https://ocw.mit.edu/courses/'+course+'/pages/'+section+'/';
const cses=id=>'https://cses.fi/problemset/task/'+id+'/';
const pbr=chapter=>'https://www.pbr-book.org/4ed/'+chapter+'/Exercises';
const cambridge='https://www.maths.cam.ac.uk/undergrad/catam/IB/IBmanual.pdf';
const discreteBook='https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/mit6_042js15_textbook.pdf';
const signals=mit('res-6-007-signals-and-systems-spring-2011','assignments');
const algorithms=mit('6-046j-design-and-analysis-of-algorithms-spring-2012','assignments');
const exercises={
  congruences:['MIT 18.781 · Листок №1','https://math.mit.edu/~hrm/papers/18.781/hw1.pdf#page=2','Почніть із задачі про систему конгруенцій за попарно взаємно простими модулями.'],
  residues:['MIT 18.781 · Practice problems A','https://math.mit.edu/~dav/781practiceA.pdf','З’ясуйте, для яких простих чисел −1, −2 і 2 одночасно є квадратичними лишками.'],
  invariants:['MIT · Mathematics for Computer Science',discreteBook,'Задачі до розділу State Machines. Сформулюйте інваріант стану й доведіть, що перехід його зберігає.'],
  generating:['MIT · Mathematics for Computer Science',discreteBook+'#page=656','Вправи з твірних функцій. Побудуйте функцію з рекурентності й знайдіть потрібний коефіцієнт.'],
  towers:['CSES · Counting Towers',cses(2413),'Виведіть скінченну систему рекурентностей і перевірте її на великих значеннях.'],
  geometry:['IMO 2023 · Геометричні задачі','https://www.imo-official.org/problems/2023/','Спробуйте задачі 2 та 6. Виберіть координати або перетворення й обґрунтуйте кожен крок.'],
  convex:['Stanford · Convex Optimization','https://web.stanford.edu/~boyd/cvxbook/','Відкрийте книгу й вправи до розділу 3. Сформулюйте нерівність Єнсена та перевірте умови рівності.'],
  variation:['MIT 2.035 · Підсумковий іспит','https://ocw.mit.edu/courses/2-035-special-topics-in-mathematics-with-applications-linear-algebra-and-the-calculus-of-variations-spring-2007/c8cd18d5776a7266058a7202b97ebb9d_finalexam_sol.pdf#page=1','Зосередьтеся на варіаційних задачах. Файл містить розв’язки, тож спершу закрийте їх.'],
  taylor:['MIT 18.01SC · Задачі на степеневі ряди','https://www.ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/resources/mit18_01scf10_ex98prb/','Побудуйте ряд і перевірте, де він збігається.'],
  linear:['MIT 18.06 · Задачі з лінійної алгебри',mit('18-06-linear-algebra-spring-2010','assignments'),'Знайдіть задачі на усунення невідомих, власні значення та діагоналізацію.'],
  probability:['CSES · Moving Robots',cses(1726),'Обчисліть математичне сподівання числа порожніх клітинок після випадкових переходів.'],
  mechanics:['MIT 8.09 · Листки з класичної механіки',mit('8-09-classical-mechanics-iii-fall-2014','assignments'),'Виберіть задачі на обертання, симетрії або лагранжеві рівняння.'],
  olympiadPhysics:['IPhO · Олімпіадні задачі та розв’язки','https://www.ipho-new.org/documentations/','В архіві Past IPhO Problems and Solutions є теоретичні й експериментальні задачі попередніх років.'],
  heat:['Cambridge CATAM · The Diffusion Equation',cambridge+'#page=37','Дослідіть теплопровідність із заданим потоком та порівняйте числовий профіль з аналітичним.'],
  ode:['Cambridge CATAM · Ordinary Differential Equations',cambridge+'#page=36','Обчисліть траєкторію чисельно та перевірте чутливість до кроку.'],
  pendulum:['MIT · Oscillations and Waves, листок №4','https://ocw.mit.edu/courses/res-8-009-introduction-to-oscillations-and-waves-summer-2017/mitres_8_009su17_pset_4.pdf#page=1','Виведіть точний період нелінійного маятника та розгляньте зв’язані осцилятори.'],
  differential:['MIT 18.03 · Задачі з диференціальних рівнянь',mit('18-03-differential-equations-spring-2010','assignments'),'Є задачі на ряди Фур’є, фазову площину та послідовне RLC-коло.'],
  statPhysics:['MIT 8.044 · Листки зі статистичної фізики',mit('8-044-statistical-physics-i-spring-2013','assignments'),'Розберіть задачі про статистичну суму, енергію та канонічний ансамбль.'],
  electrodynamics:['MIT 8.07 · Задачі з електромагнетизму',mit('8-07-electromagnetism-ii-fall-2012','assignments'),'Практика з крайових задач електростатики, потенціалів і рівнянь Максвелла.'],
  optics:['OpenStax · Складні задачі з геометричної оптики','https://openstax.org/books/university-physics-volume-3/pages/1-challenge-problems','Почніть із задач на заломлення й граничні кути.'],
  signals:['MIT · Задачі з сигналів і систем',signals,'Виберіть задачі на згортку, дискретизацію або частотне представлення.'],
  fft:['CSES · Apples and Bananas',cses(2111),'Порахуйте кількість пар із кожною можливою сумою за допомогою згортки.'],
  analytics:['MIT 6.046J · Аналіз і проєктування алгоритмів',algorithms,'Листки з доведеннями складності, рекурентностями та проєктуванням алгоритмів.'],
  dynamic:['CSES · Subarray Squares',cses(2086),'Перетворіть розбиття масиву на рекурентність і доберіть достатньо швидку оптимізацію.'],
  monte:['PBRT · Вправи з Монте-Карло',pbr('Monte_Carlo_Integration'),'Порівняйте оцінювачі й поясніть, чому дисперсія залежить від вибору розподілу.'],
  segment:['CSES · Polynomial Queries',cses(1736),'Побудуйте структуру для оновлення арифметичної прогресії на відрізку.'],
  strings:['CSES · Counting Patterns',cses(2103),'Порахуйте входження множини шаблонів у текст за обмежений час.'],
  bvh:['PBRT · Задачі на прискорення перетинів',pbr('Primitives_and_Intersection_Acceleration'),'Порівняйте критерії розбиття й оцініть вартість обходу BVH.'],
  dijkstra:['CSES · Investigation',cses(1202),'Окрім найменшої відстані, знайдіть кількість оптимальних шляхів і межі кількості ребер.'],
  scc:['CSES · Planets and Kingdoms',cses(1683),'Розбийте орієнтований граф на компоненти сильної зв’язності.'],
  flow:['CSES · Distinct Routes',cses(1711),'Побудуйте максимальний набір шляхів без спільних ребер і відновіть самі маршрути.'],
  cmuData:['CMU · CS:APP Data Lab','https://csapp.cs.cmu.edu/3e/labs.html','Завантажте Data Lab. Обмеження на бітові операції змушують явно працювати з представленням чисел.'],
  cmuMemory:['CMU · CS:APP Malloc Lab','https://csapp.cs.cmu.edu/3e/labs.html','Спроєктуйте розподілювач пам’яті й перевірте використання блоків на трасах.'],
  parser:['Crafting Interpreters · Parsing Expressions','https://github.com/munificent/craftinginterpreters/blob/master/book/parsing-expressions.md#challenges','Реалізуйте синтаксичну конструкцію зі списку Challenges і додайте приклади пріоритетів.'],
  interpreter:['Crafting Interpreters · Evaluating Expressions','https://github.com/munificent/craftinginterpreters/blob/master/book/evaluating-expressions.md#challenges','Розширте семантику операторів або обробку помилок зі списку Challenges.'],
  functional:['SICP · Sequences as Conventional Interfaces','https://sicp.sourceacademy.org/chapters/2.2.3.html','Спробуйте вправи з композицією перетворень послідовностей і згорток.'],
  parallel:['MIT 6.172 · Проєкти з інженерії продуктивності',mit('6-172-performance-engineering-of-software-systems-fall-2018','projects'),'Перевірте, як змінюється продуктивність після паралелізації та оптимізації доступу до пам’яті.'],
  raster:['CMU 15-462 · Проєкти з комп’ютерної графіки','https://www.cs.cmu.edu/~jkh/462_f02/assts/index.html','Виберіть проєкт на геометричні перетворення або візуалізацію сцени.'],
  ray:['PBRT · Задачі про форми',pbr('Shapes'),'Перевірте тести перетину та розгляньте крайові випадки геометричних примітивів.']
};

const byArticle=Object.fromEntries([
  ['crt','congruences'],['residues','residues'],['invariants','invariants'],['generating','generating towers'],['inversion complex','geometry'],
  ['jensen','convex'],['variations','variation'],['fourier-series','differential signals'],['ode','ode differential'],['taylor','taylor'],
  ['phase-space','differential pendulum'],['elliptic-period','pendulum'],['diffusion-timescale','heat'],['eigenvalues linear-systems','linear'],['discrete-probability','probability'],
  ['inertia frames','mechanics olympiadPhysics'],['action lagrange noether','mechanics'],['diffusion heat-boundaries','heat'],['thermal-fluctuations','statPhysics'],
  ['images maxwell','electrodynamics olympiadPhysics'],['electrical-resonance','differential signals'],['modes harmonic nonlinear-pendulum pendulum-energy','pendulum'],
  ['wave-equation','differential pendulum'],['ray-optics','optics olympiadPhysics'],
  ['amortized','analytics'],['dynamic','dynamic analytics'],['fft','fft signals'],['sampling convolution','signals'],['rk4','ode'],
  ['monte-carlo','monte probability'],['heat-stability crank-nicolson','heat'],
  ['segment','segment'],['automata','strings'],['sparse-matrices','linear heat'],['ray-acceleration','bvh ray'],
  ['dijkstra','dijkstra'],['scc','scc'],['flows','flow'],
  ['representation ieee','cmuData'],['memory','cmuMemory'],['ast','parser'],['interpreter','interpreter'],['functional','functional'],['parallel','parallel'],
  ['raster','raster ray'],['ray-intersections','ray bvh'],['verlet fixed-timestep','ode pendulum'],
  ['signal-pipeline','signals fft'],['diffusion-grid tridiagonal-js','heat'],['simulation-checks','ode heat'],['prng','monte probability']
].flatMap(([ids,keys])=>ids.split(' ').map(id=>[id,keys.split(' ')])));

export const practiceFor=id=>(byArticle[id]??[]).map(key=>exercises[key]);
