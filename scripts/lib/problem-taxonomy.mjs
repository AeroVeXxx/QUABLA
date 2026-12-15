/** Classify the workbook's tags, titles, and original-language statements. */
function fold(value) {
  return value.toLowerCase().replaceAll("ß", "ss").replaceAll("ς", "σ")
    .normalize("NFKD").replace(/\p{M}/gu, "");
}

// Match whole words in Cyrillic and other scripts as well as Latin.
const word = String.raw`[\p{L}\p{N}_]`;
const boundary = `(?:(?<!${word})(?=${word})|(?<=${word})(?!${word}))`;
function rules(entries) {
  return Object.entries(entries).map(([key, pattern]) => [
    key, new RegExp(fold(pattern).replaceAll("\\w", word).replaceAll("\\b", boundary), "u"),
  ]);
}

const topics = rules({
    "mechanics": String.raw`механи|механі|mechan|mehaan|mehani|bewegung|mecanica|力学`,
    "fluids": String.raw`fluid|hydro|гидро|гідро|гідравл|plynow|vedelike|水力|流体|гидравл`,
    "electricity": String.raw`электр|електр|magnet|магнит|магніт|electr|elektr|circuit|\bem\b|电磁|电路|静电`,
    "thermal": String.raw`термодин|теплов|теплоп|термодин|thermodyn|thermal|termod|heat|теплот|热学|热力|gaasid`,
    "optics": String.raw`опти|optik|opty|optics|optica|fotometri|光学`,
    "waves": String.raw`колеб|колив|oscillat|drgan|волны|хвил|waves|acoustic|lain|振动|波动`,
    "modern": String.raw`современн|сучасн|modern|quantum|квант|ядер|атомн|relativit|nowoczesn|近代|量子|相对论`,
    "astro": String.raw`астроном|астрофиз|astro|cosmolog|космолог|天体`,
    "experiment": String.raw`experiment|эксперимент|експеримент|data analysis|неопредел[её]нност|pomiary|实验`,
    "algebra": String.raw`алгебр|algebra|aljabr|代数|precalculus`,
    "geometry": String.raw`геометр|geometr|几何`,
    "number": String.raw`теория чисел|теорія чисел|number theory|zahlentheorie|teoria liczb|数论`,
    "discrete": String.raw`комбінатор|комбинатор|дискрет|логика|алгоритм|combinator|discrete|graph theory|algoryt|组合`,
    "analysis": String.raw`математическ[ийого]+ анализ|математичн[ийого]+ аналіз|\banalysis\b|calculus|分析`,
    "probability": String.raw`вероятн|ймовірн|статист|probab|statistics|statyst|概率`,
});

const subtopics = {
    "mechanics": rules({
        "kinematics": String.raw`кинемат|кінемат|kinemat|trajectory|projectile|траектори|траєктор|运动学|kinemaatika`,
        "statics": String.raw`(?<!o)statics|staatika|(?<!электро)статика|(?<!електро)статика|static equilibrium|torque|момент сил|моменти сил|балка\b|рычаг|важіл|静力|statyka`,
        "dynamics": String.raw`динамик|динамік|(?<!o)dynamics|dunaamika|friction|newton.s (laws|second)|трени[ея]|тертя|tarci|摩擦|牛顿`,
        "energy": String.raw`conservation of (energy|momentum)|kinetic energy|collision|импульс|імпульс|зіткнен|столкнов|кинетическ|кінетичн|zderzen|动量|碰撞`,
        "rotation": String.raw`moment of inertia|angular momentum|rotational|вращени|обертан|момент инерц|момент інерц|гироскоп|角动量|转动惯量`,
        "gravitation": String.raw`gravitat|grawit|гравитац|гравітац|orbital|орбит|орбіт|引力`,
    }),
    "fluids": rules({
        "hydrostatics": String.raw`hydrostat|гидростат|гідростат|buoyan|archimedes|архимед|архімед|плавуч|выталкива|виштовхув|wypor|сообщающ\w+ сосуд|сполучен\w+ посудин|静水|浮力`,
        "hydrodynamics": String.raw`hydrodyn|гидродин|гідродин|bernoulli|бернулл|viscosity|вязкост|в'язкост|turbulen|przeplyw|poiseuille|流速|伯努利`,
        "surface": String.raw`surface tension|capillar|поверхностн\w+ натяж|поверхнев\w+ натяг|капилляр|капіляр|表面张力`,
    }),
    "electricity": rules({
        "circuits": String.raw`circuit|elektriahel|obwod|резист|резист|цеп[ьи]|кол[оі] (струм|з резист)|ки[р]?рхгоф|kirchhoff|resistor|电路|电阻`,
        "electrostatics": String.raw`electrostat|elektrostat|электростат|електростат|кулон|coulomb|конденсатор|capacitor|静电|电容`,
        "electrodynamics": String.raw`electrodyn|elektrodyn|электродин|електродин|maxwell|максвелл|electromagnetic wave|电动力学`,
        "induction": String.raw`induction|indukcj|индукц|індукц|faraday|фараде|фараде|感应`,
        "magnetism": String.raw`magnet|магнит|магніт|lorentz|лоренц|磁场`,
    }),
    "thermal": rules({
        "gases": String.raw`ideal gas|entropy|carnot|га[зс][иоа]?\b|gas(es)?\b|карно|энтроп|ентроп|gazy|气体|卡诺`,
        "heat": String.raw`heat (capacity|transfer|flow)|heat conduction|теплопровод|теплопровід|теплообмен|теплообмін|теплоемк|теплоєм|теплов.{0,7} равновес|теплов.{0,7} рівноваг|热传导|热容`,
        "phase": String.raw`phase transition|latent heat|evapora|паруван|испарен|плавлен|плавлен|кристаллиз|кристаліз|相变|蒸发`,
    }),
    "optics": rules({
        "rays": String.raw`geometric|geomeetr|геометрическ|геометричн|линз|лінз|lens|reflection|refraction|отражен|відбитт|прелом|залом|soczew|折射|透镜`,
        "waveoptics": String.raw`interferen|интерферен|інтерферен|diffrac|дифрак|polarizat|поляриза|干涉|衍射`,
        "photometry": String.raw`photometr|fotometr|фотометр|освещ[её]н|освітлен|luminous|光度`,
    }),
    "waves": rules({
        "oscillations": String.raw`oscillat|drgan|колеб|колив|pendul|маятник|resonan|резонанс|振动|单摆`,
        "acoustics": String.raw`acoustic|speed of sound|акустик|зву[кч]|doppler|доплер|声速|多普勒`,
        "propagation": String.raw`standing wave|wave equation|propagation|стояч\w+ волн|стояч\w+ хвил|驻波`,
    }),
    "modern": rules({
        "quantum": String.raw`quantum|квант|photon|фотон|photoelectric|фотоэффект|фотоефект|光子|量子`,
        "nuclear": String.raw`nuclear|radioactiv|ядер|радиоактив|радіоактив|half.life|核物理|放射`,
        "relativity": String.raw`relativ|относительност|відносност|lorentz transformation|相对论`,
    }),
    "astro": rules({"orbital": String.raw`orbit|орбит|орбіт|kepler|кеплер|轨道`}),
    "experiment": rules({"measurements": String.raw`measure|error bar|uncertaint|измерен|вимір|pomiary|测量`}),
    "geometry": rules({
        "triangles": String.raw`triangle|треуголь|трикут|trojkat|三角形`,
        "circles": String.raw`circle|circumcircle|окружност|кол[аоі]\b|o[ck]rag|圆`,
        "coordinates": String.raw`coordinate|координат|vector|вектор|坐标|向量`,
        "solid": String.raw`solid geometry|tetrahed|polyhed|стереометр|тетраэдр|многогран|многогран|立体|四面体`,
    }),
    "algebra": rules({
        "inequalities": String.raw`inequalit|неравенств|нерівност|nierownosc|不等式`,
        "functions": String.raw`functional equat|функциональн|функціональн|函数方程`,
        "polynomials": String.raw`polynomial|многочлен|многочлен|полином|поліном|wielomian|多项式`,
        "sequences": String.raw`sequence|recurrence|последовательнос|послідовност|рекур|数列|递推`,
        "equations": String.raw`equation|уравнен|рівнян|方程`,
    }),
    "number": rules({
        "divisibility": String.raw`divisi(bil|ble)|congruen|modulo|делим|подільн|кратн|整除|同余`,
        "primes": String.raw`prime (number|factor)|прост\w+ чис|прост\w+ множ|素数|质数`,
        "diophantine": String.raw`diophant|диофант|діофант|integer solution|целочислен|цілочисел|不定方程`,
    }),
    "discrete": rules({
        "graphs": String.raw`graph theory|vertices|vertex|вершин|граф|图论`,
        "counting": String.raw`counting|permutation|combination|скольк\w+ способ|скільк\w+ способ|перестанов|计数|排列`,
        "invariants": String.raw`invariant|parity|инвариант|інваріант|четност|парніст|不变量|奇偶`,
    }),
    "analysis": rules({
        "limits": String.raw`\blimit|предел|границ|граничн|极限`,
        "calculus": String.raw`derivativ|integral|производн|похідн|интеграл|інтеграл|导数|积分`,
    }),
    "probability": rules({"randomness": String.raw`probab|вероятн|ймовірн|random|случайн|випадков|随机|概率`}),
};

const physics = ["mechanics", "fluids", "electricity", "thermal", "optics", "waves", "modern", "astro", "experiment"];
const mathematics = ["algebra", "geometry", "number", "discrete", "analysis", "probability"];
const specific = [...Object.keys(subtopics).filter(topic => topic !== "mechanics"), "mechanics"];
const topicPatterns = new Map(topics);

function subtopic(topic, tag, title, body) {
  for (const value of [tag.split(";", 1)[0], title, tag, body]) {
    for (const [key, pattern] of subtopics[topic] ?? []) {
      if (pattern.test(value)) return key;
    }
  }
  return "general";
}

export function classify(subject, rawTopic, title, statement) {
  const candidates = subject === "physics" ? physics : mathematics;
  const tag = fold(rawTopic);
  const parts = tag.split(";");
  const [firstTag] = parts;
  const name = fold(title);
  const body = fold(statement.match(/^.{0,1800}/su)[0].replace(/\[[^\]]*?рисунок[^\]]*\]/giu, ""));
  const match = topic => [topic, subtopic(topic, tag, name, body)];

  // Fluid mechanics and geometric optics share vocabulary with broader subjects.
  if (subject === "physics") {
    for (const topic of ["fluids", "waves", "experiment", "astro"]) {
      if (topicPatterns.get(topic).test(firstTag)) return match(topic);
    }
    if (topicPatterns.get("mechanics").test(firstTag) || !physics.some(topic => topicPatterns.get(topic).test(firstTag))) {
      const fluid = subtopic("fluids", firstTag, name, body.match(/^.{0,350}/su)[0]);
      if (fluid !== "general") return ["fluids", fluid];
    }
  }

  for (const part of parts) {
    for (const topic of candidates) {
      if (topicPatterns.get(topic).test(part)) return match(topic);
    }
  }
  for (const topic of specific) {
    if (candidates.includes(topic) && subtopic(topic, tag, name, "") !== "general") return match(topic);
  }
  for (const topic of candidates) {
    if (topicPatterns.get(topic).test(name)) return match(topic);
  }
  for (const value of [body.match(/^.{0,400}/su)[0], body]) {
    const matches = candidates.map(topic => [topic, subtopic(topic, "", "", value)])
      .filter(([, key]) => key !== "general");
    if (matches.length === 1) return matches[0];
  }
  return [subject === "physics" ? "general-physics" : "general-math", "general"];
}
