const examples = [
  {
    id: "balance", level: 1, topic: "mechanics", sub: "statics", subject: "physics",
    titles: ["Balancing a beam","Рівновага балки","Равновесие балки","横梁的平衡","棒のつり合い","Equilibrio de una barra"],
    texts: [
      "A light horizontal beam is supported at its centre. A $3\\,\\mathrm{kg}$ mass is attached $0.40\\,\\mathrm m$ to the left of the support. Where should a $2\\,\\mathrm{kg}$ mass hang so that the beam stays horizontal?",
      "Легку горизонтальну балку підперто в центрі. Вантаж $3\\,\\mathrm{kg}$ висить на відстані $0{,}40\\,\\mathrm m$ ліворуч від опори. Де треба підвісити вантаж $2\\,\\mathrm{kg}$, щоб балка залишалась горизонтальною?",
      "Лёгкая горизонтальная балка опирается на центр. Груз $3\\,\\mathrm{kg}$ висит на расстоянии $0{,}40\\,\\mathrm m$ слева от опоры. Где нужно подвесить груз $2\\,\\mathrm{kg}$, чтобы балка оставалась горизонтальной?",
      "一根轻质横梁在中心处有支点。质量为 $3\\,\\mathrm{kg}$ 的物体悬挂在支点左侧 $0.40\\,\\mathrm m$。应将质量为 $2\\,\\mathrm{kg}$ 的物体挂在何处，才能保持横梁水平？",
      "軽い棒を中央で支える。支点の左 $0.40\\,\\mathrm m$ に質量 $3\\,\\mathrm{kg}$ のおもりをつるした。棒を水平に保つには質量 $2\\,\\mathrm{kg}$ のおもりをどこにつるせばよいか。",
      "Una barra ligera se apoya en su centro. Una masa de $3\\,\\mathrm{kg}$ cuelga a $0.40\\,\\mathrm m$ a la izquierda del apoyo. ¿Dónde hay que colgar una masa de $2\\,\\mathrm{kg}$ para mantener horizontal la barra?",
    ],
    solutions: [
      "The support force acts at the pivot. Balance the opposite moments: $3g(0.40)=2gx$. Thus $x=0.60\\,\\mathrm m$ to the right of the support.",
      "Реакція опори проходить через вісь. Прирівняємо протилежні моменти: $3g(0{,}40)=2gx$. Отже, $x=0{,}60\\,\\mathrm m$ праворуч від опори.",
      "Реакция опоры проходит через ось. Приравняем противоположные моменты: $3g(0{,}40)=2gx$. Значит, $x=0{,}60\\,\\mathrm m$ справа от опоры.",
      "支撑力作用于支点。令相反方向的力矩相等：$3g(0.40)=2gx$。因此应悬挂在支点右侧 $x=0.60\\,\\mathrm m$ 处。",
      "支点の反力は支点に作用する。反対向きのモーメントを等しくすると $3g(0.40)=2gx$。したがって支点の右 $x=0.60\\,\\mathrm m$ につるす。",
      "La reacción actúa en el pivote. Igualamos los momentos opuestos: $3g(0.40)=2gx$. Así, la masa debe quedar a $x=0.60\\,\\mathrm m$ a la derecha del apoyo.",
    ],
  },
  {
    id: "angle-bisector", level: 3, topic: "geometry", sub: "triangles", subject: "mathematics",
    titles: ["An equal-area triangle","Рівновеликі трикутники","Равновеликие треугольники","等面积三角形","面積が等しい三角形","Triángulos de igual área"],
    texts: [
      "In triangle $ABC$, the internal bisector of $\\angle A$ meets $BC$ at $D$. The areas of $ABD$ and $ACD$ are equal. Prove that $AB=AC$.",
      "У трикутнику $ABC$ внутрішня бісектриса кута $A$ перетинає $BC$ у точці $D$. Площі трикутників $ABD$ і $ACD$ рівні. Доведіть, що $AB=AC$.",
      "В треугольнике $ABC$ внутренняя биссектриса угла $A$ пересекает $BC$ в точке $D$. Площади треугольников $ABD$ и $ACD$ равны. Докажите, что $AB=AC$.",
      "在三角形 $ABC$ 中，$\\angle A$ 的内角平分线与 $BC$ 交于 $D$。若 $ABD$ 与 $ACD$ 的面积相等，证明 $AB=AC$。",
      "三角形 $ABC$ で、角 $A$ の内角の二等分線は $BC$ と点 $D$ で交わる。三角形 $ABD$ と $ACD$ の面積が等しいとき、$AB=AC$ を示せ。",
      "En el triángulo $ABC$, la bisectriz interior del ángulo $A$ corta a $BC$ en $D$. Las áreas de $ABD$ y $ACD$ son iguales. Demuestra que $AB=AC$.",
    ],
    solutions: [
      "Both triangles share the height from $A$ to line $BC$. Equal areas give $BD=DC$. The angle-bisector theorem gives $AB/AC=BD/DC=1$.",
      "Трикутники мають спільну висоту з $A$ до прямої $BC$. З рівності площ випливає $BD=DC$. За теоремою про бісектрису $AB/AC=BD/DC=1$.",
      "У треугольников общая высота из $A$ к прямой $BC$. Из равенства площадей следует $BD=DC$. По теореме о биссектрисе $AB/AC=BD/DC=1$.",
      "两三角形共用从 $A$ 到直线 $BC$ 的高。面积相等可得 $BD=DC$。由角平分线定理，$AB/AC=BD/DC=1$。",
      "二つの三角形の $A$ から直線 $BC$ への高さは共通である。面積が等しいので $BD=DC$。角の二等分線の定理から $AB/AC=BD/DC=1$。",
      "Los dos triángulos comparten la altura desde $A$ hasta la recta $BC$. Como sus áreas coinciden, $BD=DC$. Por el teorema de la bisectriz, $AB/AC=BD/DC=1$.",
    ],
  },
];

export function demoBank() {
  return {
    demo: true,
    rows: examples.map(({ id, level, topic, sub, subject }, number) => [
      id, level, topic, sub, 0, 0, null, "", 0, String(number + 1), "", 7, 0, 0, subject,
    ]),
    contests: ["QUABLA"], countries: [""], rounds: [""], topics: [""], languages: [""],
  };
}

export function demoProblem(id, index, solution) {
  const example = examples.find(item => item.id === id);
  if (solution) return { text: example.solutions[index] };
  return {
    text: example.texts[index],
    sourceName: "QUABLA",
    figures: [[1, "demo-" + id, 0]],
  };
}

export const demoTitle = (id, index) => examples.find(item => item.id === id).titles[index];
