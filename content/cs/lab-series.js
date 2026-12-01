export default [
  {
    "id": "heat-stability",
    "slug": "heat-stability",
    "title": "Стійкість явної схеми теплопровідності",
    "discipline": "cs",
    "category": "Алгоритми",
    "subcategory": "Чисельні методи",
    "level": 3,
    "summary": "Чому надто великий часовий крок створює осциляції і як обрати автоматичний підкрок.",
    "keywords": [
      "von Neumann stability",
      "FTCS",
      "explicit heat stability",
      "число Фур’є сітки",
      "стійкість"
    ],
    "background": [
      "Центральні різниці",
      "Комплексні експоненти",
      "Рівняння теплопровідності"
    ],
    "prerequisites": [
      "taylor",
      "heat-boundaries"
    ],
    "relatedArticles": [
      "crank-nicolson",
      "diffusion-grid",
      "diffusion-timescale",
      "sampling"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Множник підсилення просторової моди",
        "tex": "G(\\vartheta)=1-4r\\sin^2(\\vartheta/2),\\qquad r=\\alpha\\frac{\\Delta t}{(\\Delta x)^2}",
        "plain": "G = 1 − 4r sin²(ϑ/2)",
        "meaning": "Найкоротші просторові хвилі першими втрачають стійкість при збільшенні кроку.",
        "symbols": [
          [
            "r",
            "Сітковий параметр дифузії"
          ],
          [
            "\\vartheta",
            "Фазовий приріст між сусідніми вузлами"
          ],
          [
            "G",
            "Множник амплітуди за один крок"
          ]
        ],
        "conditions": "Аналіз гармонік подано для рівномірної періодичної або нескінченної сітки зі сталим коефіцієнтом. Для використаних крайових рядків достатність межі також випливає з опуклих ваг."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Явний крок має ваги $r,1-2r,r$. Узгодженість із рівнянням при малому кроці не забезпечує стійкості, якщо ці ваги вибрати без зв’язку з просторовою сіткою.",
    "foundation": false
  },
  {
    "id": "crank-nicolson",
    "slug": "crank-nicolson",
    "title": "Схема Кранка — Ніколсон",
    "discipline": "cs",
    "category": "Алгоритми",
    "subcategory": "Чисельні методи",
    "level": 4,
    "summary": "Усереднення двох часових шарів, тридіагональна система й межі стійкості.",
    "keywords": [
      "Crank Nicolson",
      "trapezoidal method",
      "implicit heat equation",
      "неявний крок",
      "трапеції"
    ],
    "background": [
      "Явна схема теплопровідності",
      "Власні числа",
      "Лінійні системи"
    ],
    "prerequisites": [
      "heat-stability",
      "linear-systems"
    ],
    "relatedArticles": [
      "heat-boundaries",
      "tridiagonal-js",
      "diffusion-grid",
      "sparse-matrices"
    ],
    "formulas": [
      {
        "id": "formula",
        "name": "Крок із симетричним усередненням",
        "tex": "\\left(I-\\frac r2 D\\right)u^{n+1}=\\left(I+\\frac r2 D\\right)u^n",
        "plain": "(I − rD/2)uⁿ⁺¹ = (I + rD/2)uⁿ",
        "meaning": "Просторовий оператор усереднюють між старим і новим шарами.",
        "symbols": [
          [
            "D",
            "Матриця шаблону (1, −2, 1) без множника Δx⁻²"
          ],
          [
            "r",
            "Параметр αΔt/Δx²"
          ]
        ],
        "conditions": "Цей запис для внутрішніх невідомих містить однорідні крайові умови. За ненульових країв відповідні внески потрібно додати до правої частини."
      }
    ],
    "estimatedReadingTime": 3,
    "description": "Після просторової дискретизації маємо лінійну систему $\\dot u=(\\alpha/\\Delta x^2)Du$. Правило трапецій використовує середнє значення правої частини на початку і в кінці кроку. Нова температура входить у праву частину, тому метод неявний.",
    "foundation": false
  }
];
