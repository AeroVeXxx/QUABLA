import groups from "./topic-briefs-data.js";
import fullTopicIndex from "./full-topics-index.js";

const ocw = "https://ocw.mit.edu/courses/";
const openStax = "https://openstax.org/details/books/university-physics-volume-";
const imo = ["IMO · Problems", "https://www.imo-official.org/problems.aspx"];
const fykos = ["Fyziklani · Archive", "https://fyziklani.org/archive"];

// Each row specifies the existing section, reference articles, tags and level cutoffs.
// Cutoffs are based on the progression in the topic list, starting at level 1.
const units = {
  algebra: ["Алгебра", "horner vieta resultants", "algebra problem-strategies", [4, 18, 25]],
  "abstract-algebra": ["Алгебра", "symmetry-groups invariants olymp-burnside-orbits", "algebra", [0, 2, 3]],
  inequalities: ["Алгебра", "olymp-am-gm olymp-cauchy-engel jensen", "inequalities problem-strategies", [0, 11, 25]],
  "elementary-number-theory": ["Теорія чисел", "euclid-alg residues crt", "number-theory problem-strategies", [5, 19, 25]],
  "advanced-number-theory": ["Теорія чисел", "prime-valuations olymp-fermat-order diophantine-congruence-obstructions", "number-theory", [0, 1, 8]],
  enumerative: ["Комбінаторика", "generating inclusion-exclusion double-counting", "combinatorics", [3, 12, 24]],
  "extremal-combinatorics": ["Комбінаторика", "probabilistic-method olymp-extremal-degree olymp-hall-marriage", "combinatorics graphs problem-strategies", [0, 4, 16]],
  triangles: ["Геометрія", "triangle-similarity barycentric heron-area", "triangles problem-strategies", [0, 15, 25]],
  circles: ["Геометрія", "inversion right-triangles complex", "circles problem-strategies", [2, 11, 24]],
  "spatial-geometry": ["Геометрія", "solid-angles affine-maps homogeneous-rotations", "space", [4, 13, 16]],
  "differential-calculus": ["Математичний аналіз", "taylor gradients jacobian", "calculus", [6, 9, 9]],
  integration: ["Математичний аналіз", "divergence-theorem fourier-series ode", "calculus integration", []],
  "linear-algebra": ["Вища математика", "linear-systems eigenvalues svd-factors", "linear-algebra", [0, 0, 1]],
  probability: ["Вища математика", "discrete-probability indicator-expectation bayes", "probability", [3, 8, 19]],
  kinematics: ["Класична механіка", "position-time-graphs ballistic-motion constant-acceleration-motion", "motion", [6, 16, 22]],
  forces: ["Класична механіка", "free-body-diagram-lesson rigid-contact frames", "forces motion", [5, 14, 25]],
  "energy-momentum": ["Класична механіка", "elastic-collisions inertia potential-energy-stability", "energy", [5, 14, 25]],
  rotation: ["Класична механіка", "rigid-contact olymp-rotating-hoop-equilibria frames", "rotation", [4, 14, 25]],
  gravitation: ["Класична механіка", "kepler-orbits effective-potential frames", "gravity", [2, 8, 21]],
  analytical: ["Аналітична механіка", "action lagrange hamiltonian-flow", "modeling calculus", []],
  hydrostatics: ["Гідростатика та течії", "archimedes-buoyancy olymp-pressure-centre olymp-layered-buoyancy", "forces", [4, 17, 25]],
  "fluid-flow": ["Гідростатика та течії", "flow-continuity bernoulli-flow reynolds-scaling", "motion modeling", [3, 10, 15]],
  thermal: ["Термодинаміка", "heat-capacity ideal-gas heat-engine-efficiency", "energy", [6, 13, 20]],
  statistical: ["Термодинаміка", "maxwell-speeds thermal-fluctuations entropy-cycle", "probability", [0, 0, 2]],
  electrostatics: ["Електромагнетизм", "gauss-flux dipole-field capacitor-energy", "forces", [3, 11, 22]],
  "circuits-magnetism": ["Електромагнетизм", "resistors-series-parallel rc-transients magnetic-induction", "circuits", [4, 12, 20]],
  waves: ["Коливання та хвилі", "harmonic wave-equation wave-dispersion", "waves", [3, 10, 21]],
  optics: ["Оптика", "ray-optics thin-lens-imaging fourier-optics", "optics", [3, 12, 21]],
  "modern-physics": ["Сучасна фізика", "lorentz-boost quantum-box-energy radioactive-decay", "", [0, 0, 9]],
  measurement: ["Експериментальна фізика", "repeated-measurements residual-diagnostics measurement-noise", "measurement", [5, 14, 25]],
  algorithms: ["Алгоритми", "binary-search dynamic amortized", "algorithms", [6, 14, 18]],
  "data-structures": ["Структури даних", "hash-tables segment persistent-trees", "data-structures", [5, 14, 19]],
  "graph-algorithms": ["Теорія графів", "bfs minimum-spanning-tree flows", "graphs algorithms", [5, 14, 20]],
  computation: ["Теорія складності", "np-reductions turing-computability np-completeness", "complexity languages", []],
  information: ["Теорія інформації", "information-entropy huffman-codes shannon-limit", "information", [3, 10, 10]],
  architecture: ["Архітектура комп’ютерів", "representation ieee cache-locality", "architecture systems", [10, 10, 10]],
  languages: ["Мови та компілятори", "lexers ast compiler-dataflow", "languages", [10, 10, 10]],
  "software-design": ["Програмна архітектура", "functional immutable-updates property-tests", "architecture", [13, 13, 13]],
  "systems-net": ["Системне програмування", "parallel task-queue packet-framing", "systems", [9, 9, 9]],
  graphics: ["Комп’ютерна графіка", "scene-transforms raster ray-intersections", "graphics", [5, 5, 5]],
};

const mathCourses = {
  "abstract-algebra": "18-703-modern-algebra-spring-2013/",
  "advanced-number-theory": "18-781-theory-of-numbers-spring-2012/",
  "differential-calculus": "18-01sc-single-variable-calculus-fall-2010/",
  integration: "18-125-measure-and-integration-fall-2003/",
  "linear-algebra": "18-06-linear-algebra-spring-2010/",
  probability: "18-05-introduction-to-probability-and-statistics-spring-2022/",
};

const universityMethods = new Set(["differential-calculus", "rotation", "fluid-flow", "electrostatics"]);

function resources(discipline, unit, level) {
  if (discipline === "physics") {
    const volume = ["modern-physics", "optics"].includes(unit) ? 3
      : ["thermal", "statistical", "electrostatics", "circuits-magnetism"].includes(unit) ? 2 : 1;
    return [["OpenStax · University Physics", openStax + volume], fykos];
  }
  if (discipline === "math") {
    const course = mathCourses[unit] ?? "18-310-principles-of-discrete-applied-mathematics-fall-2013/";
    const geometry = ["triangles", "circles", "spatial-geometry"].includes(unit);
    const reading = geometry ? ["Euclid’s Elements", "https://mathcs.clarku.edu/~djoyce/elements/elements.html"]
      : ["MIT OpenCourseWare", ocw + course];
    return [reading, level < 4 || geometry ? imo : ["MIT OpenCourseWare · Assignments", ocw + course + "pages/assignments/"]];
  }
  if (unit === "graphics") {
    return [["Physically Based Rendering", "https://pbr-book.org/4ed/contents"],
      ["Physically Based Rendering · Exercises", "https://pbr-book.org/4ed/Geometry_and_Transformations/Exercises"]];
  }
  if (discipline === "program" && unit !== "languages") {
    const reading = unit === "software-design"
      ? ["MIT · Software Construction", "https://web.mit.edu/6.031/www/sp22/"]
      : ["Computer Systems: A Programmer’s Perspective", "https://csapp.cs.cmu.edu/3e/home.html"];
    const practice = unit === "software-design"
      ? ["MIT · Software Construction problem sets", "https://web.mit.edu/6.031/www/sp22/#problem-sets"]
      : ["CS:APP · Labs", "https://csapp.cs.cmu.edu/3e/labs.html"];
    return [reading, practice];
  }
  const course = {
    computation: "18-404j-theory-of-computation-fall-2020/",
    information: "6-441-information-theory-spring-2016/",
    languages: "6-035-computer-language-engineering-spring-2010/",
  }[unit] ?? "6-006-introduction-to-algorithms-fall-2011/";
  return [["MIT OpenCourseWare", ocw + course], ["MIT OpenCourseWare · Assignments", ocw + course + "pages/assignments/"]];
}

function createBrief(discipline, unit, [id, english, title, summary, levelOverride], index) {
  const [baseCategory, anchorIds, tagIds, cutoffs] = units[unit];
  const [foundationEnd = 0, olympiadEnd = 0, advancedEnd = 0] = cutoffs;
  const minimumLevel = discipline === "math" || discipline === "physics" ? (universityMethods.has(unit) ? 4 : 3) : 1;
  const level = levelOverride ?? (index < foundationEnd ? minimumLevel : index < olympiadEnd ? 2 : index < advancedEnd ? 3 : 4);
  const anchors = anchorIds.split(" ");
  const tags = tagIds.split(" ").filter(Boolean);
  let category = baseCategory;
  if (unit === "modern-physics" && index < 9) tags.push("relativity");
  if (unit === "modern-physics" && index >= 9 && index < 21) tags.push("quantum");
  if (unit === "software-design" && /test|fixture|coverage|partitioning|mutation/i.test(english)) tags.push("testing");
  if (unit === "systems-net" && /socket|round-trip|backoff|latency|connection|congestion|half-open|acknowledg|protocol/i.test(english)) {
    category = "Комп’ютерні мережі";
    anchors.unshift("sliding-window");
  }
  if (unit === "computation" && index < 10) {
    category = "Формальні мови";
    anchors.unshift("regular-languages");
  }
  const [reference, practice] = resources(discipline, unit, level);
  const [prerequisite, ...related] = anchors;
  const full = fullTopicIndex[id];
  const formulas = full ? [{ id: "formula", name: full[0], tex: full[1], meaning: summary,
    conditions: full[2], symbols: [] }] : [];
  return {
    id, slug: id, discipline, category, subcategory: title, title, summary, level, tags,
    keywords: [english.replaceAll("–", "-")],
    background: [category],
    prerequisites: [prerequisite],
    relatedArticles: related,
    estimatedReadingTime: full?.[3] ?? 1,
    olympiad: level === 2 || level === 3,
    topicBrief: !full,
    fullTopic: Boolean(full),
    formulas,
    body: { sections: [], references: [reference], practice: [practice] },
  };
}

export default groups.flatMap(([discipline, unit, rows]) =>
  rows.map((row, index) => createBrief(discipline, unit, row, index)));
