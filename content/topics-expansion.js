import groups from "./topics-expansion-data.js";

const ocw = "https://ocw.mit.edu/courses/";
const mathematics = ocw + "6-042j-mathematics-for-computer-science-fall-2005/";
const algorithms = ocw + "6-006-introduction-to-algorithms-fall-2011/";
const theoryOfComputation = ocw + "18-404j-theory-of-computation-fall-2020/";
const mathCourses = {
  "Математичний аналіз": ocw + "18-125-measure-and-integration-fall-2003/",
  "Вища математика": ocw + "18-06-linear-algebra-spring-2010/",
};
const csCourses = {
  "Теорія інформації": ocw + "6-441-information-theory-spring-2016/",
  "Теорія складності": theoryOfComputation,
  "Формальні мови": theoryOfComputation,
};
const physicsVolume = {
  "Термодинаміка": 2,
  "Електромагнетизм": 2,
  "Оптика": 3,
  "Сучасна фізика": 3,
};

function resources(discipline, category) {
  if (discipline === "math") {
    const geometry = category === "Геометрія";
    const course = mathCourses[category] ?? mathematics;
    return geometry
      ? [["NZMOC", "https://www.mathsolympiad.org.nz/resources/"],
         ["IMO", "https://www.imo-official.org/problems.aspx"]]
      : [["MIT OpenCourseWare", course], ["MIT OpenCourseWare · Problem Sets", course + "pages/assignments/"]];
  }
  if (discipline === "physics") {
    const volume = physicsVolume[category] ?? 1;
    return [["OpenStax · University Physics", `https://openstax.org/details/books/university-physics-volume-${volume}`],
      ["FYKOS · Fyziklani", "https://fyziklani.org/archive"]];
  }
  if (discipline === "cs") {
    const course = csCourses[category] ?? algorithms;
    return [["MIT OpenCourseWare", course], ["MIT OpenCourseWare · Problem Sets", course + "pages/assignments/"]];
  }
  if (category === "Комп’ютерна графіка") {
    const chapter = "https://www.pbr-book.org/4ed/Geometry_and_Transformations/";
    return [["Physically Based Rendering", chapter], ["Physically Based Rendering · Exercises", chapter + "Exercises"]];
  }
  return [["Computer Systems: A Programmer’s Perspective", "https://csapp.cs.cmu.edu/3e/home.html"],
    ["CS:APP · Labs", "https://csapp.cs.cmu.edu/3e/labs.html"]];
}

function createArticle(discipline, category, [id, level, prerequisite, related, title, summary, note, tex]) {
  const [reading, practice] = resources(discipline, category);
  return {
    id, slug: id, discipline, category, subcategory: title, title, summary, level,
    keywords: [title],
    background: [category],
    prerequisites: [prerequisite],
    relatedArticles: [related],
    estimatedReadingTime: 1,
    olympiad: level === 2 || level === 3,
    formulas: [{
      id: "relation",
      name: title,
      tex,
      meaning: note,
      conditions: summary,
      symbols: [],
    }],
    body: {
      sections: [{ id: "theory", title: "Ключове співвідношення", kind: "theorem", paragraphs: [] }],
      references: [reading],
      practice: [practice],
    },
  };
}

export default groups.flatMap(({ discipline, category, topics }) =>
  topics.map(row => createArticle(discipline, category, row)));
