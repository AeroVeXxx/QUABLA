"""Classify the workbook's existing tags, titles and original-language statements."""

import re
import unicodedata


def fold(value):
    return "".join(
        char for char in unicodedata.normalize("NFKD", value.casefold())
        if not unicodedata.combining(char)
    )


def rules(entries):
    return {key: re.compile(fold(pattern)) for key, pattern in entries.items()}


TOPICS = rules({
    "mechanics": r"механи|механі|mechan|mehaan|mehani|bewegung|mecanica|力学",
    "fluids": r"fluid|hydro|гидро|гідро|гідравл|plynow|vedelike|水力|流体|гидравл",
    "electricity": r"электр|електр|magnet|магнит|магніт|electr|elektr|circuit|\bem\b|电磁|电路|静电",
    "thermal": r"термодин|теплов|теплоп|термодин|thermodyn|thermal|termod|heat|теплот|热学|热力|gaasid",
    "optics": r"опти|optik|opty|optics|optica|fotometri|光学",
    "waves": r"колеб|колив|oscillat|drgan|волны|хвил|waves|acoustic|lain|振动|波动",
    "modern": r"современн|сучасн|modern|quantum|квант|ядер|атомн|relativit|nowoczesn|近代|量子|相对论",
    "astro": r"астроном|астрофиз|astro|cosmolog|космолог|天体",
    "experiment": r"experiment|эксперимент|експеримент|data analysis|неопредел[её]нност|pomiary|实验",
    "algebra": r"алгебр|algebra|aljabr|代数|precalculus",
    "geometry": r"геометр|geometr|几何",
    "number": r"теория чисел|теорія чисел|number theory|zahlentheorie|teoria liczb|数论",
    "discrete": r"комбінатор|комбинатор|дискрет|логика|алгоритм|combinator|discrete|graph theory|algoryt|组合",
    "analysis": r"математическ[ийого]+ анализ|математичн[ийого]+ аналіз|\banalysis\b|calculus|分析",
    "probability": r"вероятн|ймовірн|статист|probab|statistics|statyst|概率",
})

SUBTOPICS = {
    "mechanics": rules({
        "kinematics": r"кинемат|кінемат|kinemat|trajectory|projectile|траектори|траєктор|运动学|kinemaatika",
        "statics": r"(?<!o)statics|staatika|(?<!электро)статика|(?<!електро)статика|static equilibrium|torque|момент сил|моменти сил|балка\b|рычаг|важіл|静力|statyka",
        "dynamics": r"динамик|динамік|(?<!o)dynamics|dunaamika|friction|newton.s (laws|second)|трени[ея]|тертя|tarci|摩擦|牛顿",
        "energy": r"conservation of (energy|momentum)|kinetic energy|collision|импульс|імпульс|зіткнен|столкнов|кинетическ|кінетичн|zderzen|动量|碰撞",
        "rotation": r"moment of inertia|angular momentum|rotational|вращени|обертан|момент инерц|момент інерц|гироскоп|角动量|转动惯量",
        "gravitation": r"gravitat|grawit|гравитац|гравітац|orbital|орбит|орбіт|引力",
    }),
    "fluids": rules({
        "hydrostatics": r"hydrostat|гидростат|гідростат|buoyan|archimedes|архимед|архімед|плавуч|выталкива|виштовхув|wypor|сообщающ\w+ сосуд|сполучен\w+ посудин|静水|浮力",
        "hydrodynamics": r"hydrodyn|гидродин|гідродин|bernoulli|бернулл|viscosity|вязкост|в'язкост|turbulen|przeplyw|poiseuille|流速|伯努利",
        "surface": r"surface tension|capillar|поверхностн\w+ натяж|поверхнев\w+ натяг|капилляр|капіляр|表面张力",
    }),
    "electricity": rules({
        "circuits": r"circuit|elektriahel|obwod|резист|резист|цеп[ьи]|кол[оі] (струм|з резист)|ки[р]?рхгоф|kirchhoff|resistor|电路|电阻",
        "electrostatics": r"electrostat|elektrostat|электростат|електростат|кулон|coulomb|конденсатор|capacitor|静电|电容",
        "electrodynamics": r"electrodyn|elektrodyn|электродин|електродин|maxwell|максвелл|electromagnetic wave|电动力学",
        "induction": r"induction|indukcj|индукц|індукц|faraday|фараде|фараде|感应",
        "magnetism": r"magnet|магнит|магніт|lorentz|лоренц|磁场",
    }),
    "thermal": rules({
        "gases": r"ideal gas|entropy|carnot|га[зс][иоа]?\b|gas(es)?\b|карно|энтроп|ентроп|gazy|气体|卡诺",
        "heat": r"heat (capacity|transfer|flow)|heat conduction|теплопровод|теплопровід|теплообмен|теплообмін|теплоемк|теплоєм|теплов.{0,7} равновес|теплов.{0,7} рівноваг|热传导|热容",
        "phase": r"phase transition|latent heat|evapora|паруван|испарен|плавлен|плавлен|кристаллиз|кристаліз|相变|蒸发",
    }),
    "optics": rules({
        "rays": r"geometric|geomeetr|геометрическ|геометричн|линз|лінз|lens|reflection|refraction|отражен|відбитт|прелом|залом|soczew|折射|透镜",
        "waveoptics": r"interferen|интерферен|інтерферен|diffrac|дифрак|polarizat|поляриза|干涉|衍射",
        "photometry": r"photometr|fotometr|фотометр|освещ[её]н|освітлен|luminous|光度",
    }),
    "waves": rules({
        "oscillations": r"oscillat|drgan|колеб|колив|pendul|маятник|resonan|резонанс|振动|单摆",
        "acoustics": r"acoustic|speed of sound|акустик|зву[кч]|doppler|доплер|声速|多普勒",
        "propagation": r"standing wave|wave equation|propagation|стояч\w+ волн|стояч\w+ хвил|驻波",
    }),
    "modern": rules({
        "quantum": r"quantum|квант|photon|фотон|photoelectric|фотоэффект|фотоефект|光子|量子",
        "nuclear": r"nuclear|radioactiv|ядер|радиоактив|радіоактив|half.life|核物理|放射",
        "relativity": r"relativ|относительност|відносност|lorentz transformation|相对论",
    }),
    "astro": rules({"orbital": r"orbit|орбит|орбіт|kepler|кеплер|轨道"}),
    "experiment": rules({"measurements": r"measure|error bar|uncertaint|измерен|вимір|pomiary|测量"}),
    "geometry": rules({
        "triangles": r"triangle|треуголь|трикут|trojkat|三角形",
        "circles": r"circle|circumcircle|окружност|кол[аоі]\b|o[ck]rag|圆",
        "coordinates": r"coordinate|координат|vector|вектор|坐标|向量",
        "solid": r"solid geometry|tetrahed|polyhed|стереометр|тетраэдр|многогран|многогран|立体|四面体",
    }),
    "algebra": rules({
        "inequalities": r"inequalit|неравенств|нерівност|nierownosc|不等式",
        "functions": r"functional equat|функциональн|функціональн|函数方程",
        "polynomials": r"polynomial|многочлен|многочлен|полином|поліном|wielomian|多项式",
        "sequences": r"sequence|recurrence|последовательнос|послідовност|рекур|数列|递推",
        "equations": r"equation|уравнен|рівнян|方程",
    }),
    "number": rules({
        "divisibility": r"divisi(bil|ble)|congruen|modulo|делим|подільн|кратн|整除|同余",
        "primes": r"prime (number|factor)|прост\w+ чис|прост\w+ множ|素数|质数",
        "diophantine": r"diophant|диофант|діофант|integer solution|целочислен|цілочисел|不定方程",
    }),
    "discrete": rules({
        "graphs": r"graph theory|vertices|vertex|вершин|граф|图论",
        "counting": r"counting|permutation|combination|скольк\w+ способ|скільк\w+ способ|перестанов|计数|排列",
        "invariants": r"invariant|parity|инвариант|інваріант|четност|парніст|不变量|奇偶",
    }),
    "analysis": rules({
        "limits": r"\blimit|предел|границ|граничн|极限",
        "calculus": r"derivativ|integral|производн|похідн|интеграл|інтеграл|导数|积分",
    }),
    "probability": rules({"randomness": r"probab|вероятн|ймовірн|random|случайн|випадков|随机|概率"}),
}

PHYSICS = ("mechanics", "fluids", "electricity", "thermal", "optics", "waves", "modern", "astro", "experiment")
MATHEMATICS = ("algebra", "geometry", "number", "discrete", "analysis", "probability")
SPECIFIC = tuple(key for key in SUBTOPICS if key != "mechanics") + ("mechanics",)


def classify(subject, raw_topic, title, statement):
    candidates = PHYSICS if subject == "physics" else MATHEMATICS
    tag = fold(raw_topic)
    name = fold(title)
    body = fold(re.sub(r"\[[^\]]*?рисунок[^\]]*\]", "", statement[:1800], flags=re.I))
    # Geometry of rays and "Fluid Mechanics" are intentionally more specific than their shared words.
    for topic in ("fluids", "waves", "experiment", "astro"):
        if topic in candidates and TOPICS[topic].search(tag.split(";")[0]):
            return topic, subtopic(topic, tag, name, body)
    if subject == "physics":
        first_tag = tag.split(";")[0]
        generic_mechanics = TOPICS["mechanics"].search(first_tag) or not any(
            TOPICS[topic].search(first_tag) for topic in PHYSICS
        )
        if generic_mechanics:
            fluid = subtopic("fluids", first_tag, name, body[:350])
            if fluid != "general":
                return "fluids", fluid
    for part in tag.split(";"):
        for topic in candidates:
            if TOPICS[topic].search(part):
                return topic, subtopic(topic, tag, name, body)
    for topic in SPECIFIC:
        if topic not in candidates:
            continue
        if subtopic(topic, tag, name, "") != "general":
            return topic, subtopic(topic, tag, name, body)
    for topic in candidates:
        if TOPICS[topic].search(name):
            return topic, subtopic(topic, tag, name, body)
    for value in (body[:400], body):
        matches = [(topic, key) for topic in candidates
                   if (key := subtopic(topic, "", "", value)) != "general"]
        if len(matches) == 1:
            return matches[0]
    return ("general-physics" if subject == "physics" else "general-math"), "general"


def subtopic(topic, tag, title, body):
    patterns = SUBTOPICS.get(topic, {})
    for value in (tag.split(";")[0], title, tag, body):
        for key, pattern in patterns.items():
            if pattern.search(value):
                return key
    return "general"
