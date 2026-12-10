export const difficultyLevels = Array.from({ length: 10 }, (_, index) => index + 1);

const finalRound = /\b(final|finals|finale|nationals?|senior|seniors)\b|фінал|финал|республікан|республикан|决赛|決賽|決勝/iu;
const qualifyingRound = /\b(prelim\w*|qualifi\w*|screening|junior|juniors|school)\b|відбір|отбор|відбірков|шкільн|школьн|предварит|初赛|初賽|予選/iu;

export function rateProblems(bank) {
  const papers = new Map();
  const positions = new Map();

  for (const row of bank.rows) {
    const [id, , , , contest, country, year, grade, round, number, , , , , subject] = row;
    const stage = bank.rounds[round] || "";
    if (!year || !stage || /подборка|збірник|не указан|не зазначено|n\/a/i.test(stage)) continue;
    if (!/^\d{1,2}$/.test(number)) continue;
    const position = Number(number);
    if (position < 1 || position > 35) continue;
    const key = JSON.stringify([subject, contest, country, year, grade, round]);
    const paper = papers.get(key) ?? { tasks: 0, numbers: new Set() };
    paper.tasks++;
    paper.numbers.add(position);
    papers.set(key, paper);
    positions.set(id, { paper, position });
  }

  for (const paper of papers.values()) {
    if (paper.numbers.size < 3 || paper.numbers.size / paper.tasks < 0.75) continue;
    const numbers = [...paper.numbers].sort((a, b) => a - b);
    if (numbers[0] > 3 || numbers.at(-1) - numbers[0] > numbers.length + 4) continue;
    paper.upperHalf = numbers[Math.ceil(numbers.length / 2)];
  }

  return new Map(bank.rows.map(row => {
    const [id, level, , , , , , grade, round] = row;
    const ordinal = positions.get(id);
    const stage = bank.rounds[round] || "";
    const grades = (grade || "").match(/\d{1,2}/g) ?? [];
    const seniorGrade = grades.length > 0 && grades.every(value => Number(value) >= 11);
    // The original level defines a pair; the available contest context only refines that pair.
    const upper = ordinal?.paper.upperHalf !== undefined
      ? ordinal.position >= ordinal.paper.upperHalf
      : finalRound.test(stage) || (!qualifyingRound.test(stage) && seniorGrade);
    return [id, level * 2 - (upper ? 0 : 1)];
  }));
}

export function difficultyRange(filters) {
  const read = (key, fallback) => {
    const value = Number(filters.get(key));
    return difficultyLevels.includes(value) ? value : fallback;
  };
  const min = read("min", 1);
  const max = read("max", 10);
  return min <= max ? [min, max] : [max, min];
}
