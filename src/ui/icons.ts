const art = {
  lock: '<g fill="currentColor"><path d="M16 29v-9a16 16 0 0 1 32 0v9h-8v-9a8 8 0 0 0-16 0v9Z"/><rect x="10" y="26" width="44" height="33" rx="6"/></g>',
  target:
    '<g fill="none" stroke="#462044" stroke-width="6"><circle cx="32" cy="32" r="24" fill="#fff"/><circle cx="32" cy="32" r="12" stroke="#ed484b" stroke-width="9"/><path d="M32 32 57 7M54 10v12h-12V10Z" stroke-linecap="round" stroke-linejoin="round"/></g>',
  flag: '<path d="M12 57V8M13 10Q24 2 35 10T56 9V37Q45 44 35 37T13 38Z" stroke="#462044" stroke-linejoin="round" stroke-width="5" fill="white"/><path d="M16 12h11v12H16zm11 12h11v11H27zm11-10h13v11H38Z" fill="#462044"/>',
  hand: '<g stroke="#25183e" stroke-width="3" stroke-linejoin="round"><path d="M21 33V11a5 5 0 0 1 10 0v13q5-6 10 0 6-4 10 2 9-2 9 6l-3 14-6 11H27L6 34q-3-9 6-7Z" fill="#fff"/><path d="M31 23v9m10-8v9m10-7v9" fill="none"/></g>',
  shield:
    '<path d="M32 4 56 14v15Q55 49 32 60 8 49 8 29V14Z" fill="#ae72ff" stroke="white" stroke-width="5"/><path d="M32 13v36Q47 40 47 28v-9Z" fill="#692dd3"/>',
  power:
    '<g transform="rotate(38 32 32)" stroke="#3c2347" stroke-width="3"><rect x="26" y="21" width="12" height="39" rx="4" fill="#cb6432"/><path d="M28 39l9-4m-9 12 9-4m-9 12 9-4" stroke="#713248"/><rect x="6" y="7" width="52" height="26" rx="6" fill="#a6ceff"/><path d="M9 12h45" stroke="#fff"/><rect x="20" y="6" width="24" height="28" rx="3" fill="#935137"/><path d="M32 10 41 20 32 30 23 20Z" stroke="#ffed93" fill="#ffb008"/></g>',
  income:
    '<g stroke="#803810" stroke-width="2.5" fill="#ffab12">' +
    [48, 40, 32, 24].map((y) => '<rect x="4" y="' + y + '" width="36" height="10" rx="5"/>').join('') +
    '<ellipse cx="22" cy="24" rx="18" ry="6" fill="#fff571"/><circle cx="41" cy="39" r="19" fill="#ffe241"/><circle cx="41" cy="39" r="14" fill="#ffae09"/></g><path d="M36 31v16m10-16v16m-10-8h10" fill="none" stroke="#fff981" stroke-width="5"/><path d="M47 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="white"/>',
  critical:
    '<path d="M32 4l5 12L55 9l-7 16 14 5-15 9 9 15-20-7-9 13-4-15-19 5 9-15L2 24l17-1-2-13 12 9Z" fill="#ff7543" stroke="#722240" stroke-width="3"/><path d="M38 3 12 37h17l-5 23 29-37H36Z" stroke="#74253b" stroke-width="3" fill="#ffdf10"/><path d="m34 14-16 20h5Z" fill="#fff"/>',
  gear: '<path fill="white" fill-rule="evenodd" d="M26 4h12l2 8 6 3 8-2 6 10-6 6v6l6 6-6 10-8-2-6 3-2 8H26l-2-8-6-3-8 2-6-10 6-6v-6l-6-6 6-10 8 2 6-3Zm6 17a11 11 0 1 0 0 22 11 11 0 1 0 0-22"/>',
  trophy:
    '<path d="M17 10h30v12q0 15-12 18v8h10v8H19v-8h10v-8Q17 37 17 22ZM17 15H5q0 21 16 19m26-19h12q0 21-16 19" fill="#ffcf37" stroke="#ffed8a" stroke-width="4"/>',
}
export function icon(name: keyof typeof art) {
  return '<svg aria-hidden="true" viewBox="0 0 64 64">' + art[name] + '</svg>'
}
export const coin = '<i class="coin" aria-hidden="true">H</i>'
