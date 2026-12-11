const symbols = {
  algebra: ["M4 7.5 10 16.5m0-9-6 9", "M14 10h6m-6 4h6"],
  geometry: ["M4 18h16L12 5z", "M12 18a8 8 0 0 0-3.8-6.8M12 5v13"],
  number: [
    "M18.4 17.8A8.6 8.6 0 1 1 20.6 12",
    "M8.3 8.7h7.4m-7.4 3.3h7.4m-7.4 3.3h7.4",
    '<circle cx="18.4" cy="17.8" r="1.35" fill="currentColor" stroke="none"/>',
  ],
  discrete: [
    "m6 6 12 1-2.5 10.5L6 6m0 0-1 11.5h10.5",
    "",
    '<g class="problem-symbol-detail" fill="var(--problem-icon-ground)"><circle cx="6" cy="6" r="1.7"/><circle cx="18" cy="7" r="1.7"/><circle cx="15.5" cy="17.5" r="1.7"/><circle cx="5" cy="17.5" r="1.7"/></g>',
  ],
  probability: [
    "M7 4.5h10L20 8v8l-3 3.5H7L4 16V8z",
    "",
    '<g class="problem-symbol-detail" fill="currentColor" stroke="none"><circle cx="8" cy="8" r="1.25"/><circle cx="12" cy="12" r="1.25"/><circle cx="16" cy="16" r="1.25"/></g>',
  ],
  analysis: [
    "M5 4.5v15h15",
    "M7.5 17c3.5 0 4.5-8.5 10.8-9.8m-8 8.2 7.8-6.7",
    '<circle cx="12.5" cy="13.6" r="1.2" fill="currentColor" stroke="none"/>',
  ],
  "general-math": ["M3.5 13h3l2.4 5.5L13 6h7.5", "M15.5 11.5h4m-2 0v4"],
  mechanics: ["M4.5 17.5h15m-12 0 3-5.5h3l3 5.5", "M5.5 10 18 5.5m-3.2-.7 3.2.7-1.8 2.9"],
  fluids: ["M4.5 6v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V6", "M5 11.5c3.5-3.8 6 3.8 9.2 0S17 9.8 19 10.5"],
  waves: ["M3.5 12h17", "M3.5 12c2.8 0 2.8-6.5 5.6-6.5s2.8 13 5.8 13 2.6-6.5 5.6-6.5"],
  thermal: [
    "M10 14.3V6.2a2 2 0 0 1 4 0v8.1a4 4 0 1 1-4 0Z",
    "M12 16.6v-6m4.5-2.8h2m-2 3.5h2",
    '<circle cx="12" cy="16.6" r="1.25" fill="currentColor" stroke="none"/>',
  ],
  electricity: ["M13.6 3.5 6 13h5.1l-.7 7.5L18 11h-5.1z", "M3.5 14.5v2m17-9v2"],
  optics: ["M7 17 12.5 6 18 17Z", "M3 9.3 10.5 12l4-2 6.5 4.7"],
  modern: [
    "M19 12c0 4.8-3.1 8.6-7 8.6S5 16.8 5 12s3.1-8.6 7-8.6 7 3.8 7 8.6Z",
    "M4.2 15.8c1.4 2 6.1 1.9 10.5-.7s6.8-6.3 5.3-8.2-6-1.7-10.5.9-6.7 6.2-5.3 8Z",
    '<circle cx="12" cy="12" r="1.45" fill="currentColor" stroke="none"/>',
  ],
  astro: ["M17.5 9a6.5 6.5 0 1 1-10.8 7.2A6.5 6.5 0 0 1 17.5 9Z", "M6.2 10c-3 2.4-4 4.6-3.2 5.5 1 1.3 5.6.4 10.9-2.5s8.3-6.1 7.2-7.2c-.7-.7-2.8-.4-5.3.7"],
  experiment: ["M5.5 6h13v12h-13z", "M8.5 6v4m3.5-4v6m3.5-6v4M8.5 15h7"],
  "general-physics": ["M8 5H4.5v3.5M16 5h3.5v3.5m0 7V19H16m-8 0H4.5v-3.5", "M12 8v8m-4-4h8"],
};

export function problemTopicIcon(topic) {
  const [outline, detail, marks = ""] = symbols[topic] ?? symbols["general-math"];
  return `<svg class="problem-topic-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <path d="${outline}"/>${detail ? `<path class="problem-symbol-detail" pathLength="1" d="${detail}"/>` : ""}${marks}
  </svg>`;
}
