import { advancedPhysics, physicsStudyPathUpdates } from "./advanced-curriculum-data.js";

const ocw = "https://ocw.mit.edu/courses/";
const courses = {
  mechanics: ["Classical Mechanics III", "8-09-classical-mechanics-iii-fall-2014/", "pages/assignments/"],
  fluids: ["Advanced Fluid Mechanics", "2-25-advanced-fluid-mechanics-fall-2013/", "pages/exams/"],
  electric: ["Electromagnetism II", "8-07-electromagnetism-ii-fall-2012/", "resources/problem-sets/"],
  optics: ["Optics", "2-71-optics-spring-2009/", "pages/assignments/"],
  thermal: ["Statistical Mechanics I", "8-333-statistical-mechanics-i-statistical-mechanics-of-particles-fall-2013/", "pages/assignments/"],
  waves: ["Physics III: Vibrations and Waves", "8-03sc-physics-iii-vibrations-and-waves-fall-2016/", "resources/problem-sets/"],
  modern: ["Introduction to Applied Nuclear Physics", "22-02-introduction-to-applied-nuclear-physics-spring-2012/", "pages/assignments/"],
};
const olympiadPractice = ["Fyziklani · Problem Archive", "https://fyziklani.org/archive"];
const measurementReading = ["NIST · Uncertainty of Autocorrelated Measurements",
  "https://www.nist.gov/publications/calculation-uncertainty-mean-autocorrelated-measurements"];

function readingResources(area, level) {
  if (area === "measurement") return { references: [measurementReading], practice: [olympiadPractice] };
  const [name, slug, exercises] = courses[area];
  return {
    references: [[`MIT OpenCourseWare · ${name}`, ocw + slug]],
    practice: [level === 3 ? olympiadPractice : [`MIT OpenCourseWare · ${name} · Practice`, ocw + slug + exercises]],
  };
}

export const physicsUpgrades = Object.fromEntries(Object.entries(advancedPhysics).map(([id, article]) => {
  const { title, summary, level, english, background, formula, area, sections } = article;
  const { references, practice } = readingResources(area, level);
  return [id, {
    title, summary, subcategory: title, level, background,
    keywords: [english],
    description: summary,
    estimatedReadingTime: 2,
    olympiad: level === 3,
    foundation: false,
    guide: false,
    diagram: null,
    code: null,
    formulas: [formula],
    body: { sections, references, practice },
  }];
}));

export { physicsStudyPathUpdates };
