const symbols = {
  algebra: `
    <path d="m4.5 7 6 10m0-10-6 10"/>
    <path class="symbol-equation-top" d="M14 10h5.5"/>
    <path class="symbol-equation-bottom" d="M14 14h5.5"/>`,
  geometry: `
    <path d="M3.6 18.7h16.8L12 4.8Z"/>
    <path class="symbol-trace" pathLength="1" d="M8.3 18.7a4.7 4.7 0 0 0-2.2-4"/>
    <path class="symbol-altitude" d="M12 5v13.7m0-3.2h3.1v3.2" stroke-width="1.1"/>`,
  number: `
    <path d="M10 4.8 7 19.2m10-14.4-3 14.4"/>
    <path class="symbol-number-top" d="M4.7 9.5h15"/>
    <path class="symbol-number-bottom" d="M4.1 14.5h15"/>`,
  discrete: `
    <path d="M5.5 6.5 18.3 7.6 16.5 18H5.5Z"/>
    <path class="symbol-trace" pathLength="1" d="m5.5 6.5 11 11.5"/>
    <g fill="var(--problem-icon-ground)">
      <circle class="symbol-node" cx="5.5" cy="6.5" r="1.6"/>
      <circle cx="18.3" cy="7.6" r="1.6"/>
      <circle class="symbol-node" cx="16.5" cy="18" r="1.6"/>
      <circle cx="5.5" cy="18" r="1.6"/>
    </g>`,
  probability: `
    <g class="symbol-die">
      <rect x="5" y="5" width="14" height="14" rx="3.2"/>
      <path d="M8.7 8.7h.01M12 12h.01m3.3 3.3h.01" stroke-width="2.5"/>
    </g>`,
  analysis: `
    <path d="M4.8 4.5v14.7h14.7M7.5 16.2c4 0 4.6-8.1 10.8-8.1"/>
    <g class="symbol-tangent">
      <path d="m9.4 15.5 7.1-6.7" stroke-width="1.15"/>
      <circle cx="13" cy="12.1" r="1.35" fill="currentColor" stroke="none"/>
    </g>`,
  "general-math": `
    <path class="symbol-trace" pathLength="1" d="M3.5 13h3l2.4 5.5L13 6h7.5"/>
    <path class="symbol-operator" d="M15.5 13.5h4m-2-2v4"/>`,
  mechanics: `
    <path d="M4.8 19.2h14.4m-10.4 0 3.2-6.4 3.2 6.4"/>
    <g class="symbol-lever">
      <path d="M4.3 12.8h15.4M6.6 12.8V9.3h3v3.5m5.2 0V7h3.7v5.8"/>
    </g>`,
  fluids: `
    <path d="M4.5 6.5v10.2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V6.5"/>
    <path class="symbol-water" d="M5.2 11.7C7.5 9.2 9.3 9.2 12 11.7S16.5 14.2 18.8 11.7"/>`,
  waves: `
    <path d="M3.5 12h17" stroke-opacity=".42"/>
    <path class="symbol-wave" d="M3.5 12C6.3 12 6.3 5.8 9.1 5.8S11.9 18.2 14.7 18.2 17.5 12 20.5 12"/>`,
  thermal: `
    <path d="M10 14.3V6.2a2 2 0 0 1 4 0v8.1a4 4 0 1 1-4 0Zm6.3-6.8h2.2m-2.2 3.3h2.2"/>
    <path class="symbol-mercury" d="M12 16.7V7.6" pathLength="1" stroke-width="1.45"/>
    <circle cx="12" cy="16.7" r="1.45" fill="currentColor" stroke="none"/>`,
  electricity: `
    <path class="symbol-bolt" d="M13.4 3.7 6.2 13h5.1l-.7 7.3 7.3-9.4h-5.1Z"/>
    <path class="symbol-charge" d="m4.7 8.2-1.1-1.1m15.7 9.8 1.1 1.1" stroke-width="1.35"/>`,
  optics: `
    <path d="M6.7 17.3 12 6.1l5.3 11.2Z"/>
    <path class="symbol-beam" pathLength="1" d="m3 9 6.4 2.8 4.3-1.7 7.3 3.2"/>
    <path class="symbol-spectrum" d="m15.8 14.2 4.7 2.3" stroke-width="1.15"/>`,
  modern: `
    <ellipse cx="12" cy="12" rx="6.6" ry="8"/>
    <ellipse cx="12" cy="12" rx="8.5" ry="3.8" transform="rotate(-32 12 12)"/>
    <circle cx="12" cy="12" r="1.45" fill="currentColor" stroke="none"/>
    <circle class="symbol-electron" cx="0" cy="0" r="1.45" fill="currentColor" stroke="var(--problem-icon-ground)" stroke-width=".65"/>`,
  astro: `
    <circle cx="12" cy="12" r="5.5"/>
    <ellipse cx="12" cy="12" rx="9.2" ry="3.3" transform="rotate(-28 12 12)"/>
    <circle class="symbol-moon" cx="0" cy="0" r="1.4" fill="currentColor" stroke="var(--problem-icon-ground)" stroke-width=".65"/>`,
  experiment: `
    <path d="M4.5 7.8h15v8.4h-15zm3.2 0v2.5m4.3-2.5v2.5m4.3-2.5v2.5"/>
    <path class="symbol-gauge" d="M8 12.6v3.6m-1.2-3.6h2.4"/>`,
  "general-physics": `
    <path class="symbol-target-frame" d="M8 5H4.5v3.5M16 5h3.5v3.5m0 7V19H16m-8 0H4.5v-3.5"/>
    <path d="M12 8.3v2m0 3.4v2m-3.7-3.7h2m3.4 0h2"/>
    <circle class="symbol-target" cx="12" cy="12" r="1.05" fill="currentColor" stroke="none"/>`,
};

export function problemTopicIcon(topic) {
  const artwork = Object.hasOwn(symbols, topic) ? symbols[topic] : symbols["general-math"];
  return `<svg class="problem-topic-glyph" data-icon="problem-topic" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true" focusable="false">${artwork}</svg>`;
}
