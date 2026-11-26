// Hand-drawn line icons for Munde's solution steps (48x48, stroke animates in with .draw).
const P = (d) => `<path d="${d}"/>`;
export const ICONS = {
  salt: P('M17 18h14l-2 22H19z') + P('M18 18l2-8h8l2 8') + '<circle cx="22" cy="14" r=".8"/><circle cx="26" cy="13" r=".8"/>' + P('M8 8l32 32'),
  water: P('M14 10h20l-3 30H17z') + P('M15.5 22c4 2 13 2 17 0'),
  walk: '<circle cx="27" cy="8" r="3.5"/>' + P('M26 13l-4 12 6 6 2 11') + P('M22 25l-6 15') + P('M24 15l-8 6 1 6') + P('M26 16l6 6 6 1'),
  bp_cuff: P('M10 14h18v14H10z') + P('M28 21c6 0 8 4 8 9v6') + '<circle cx="36" cy="38" r="4"/>' + P('M15 21h8') + P('M19 17v8'),
  sleep: P('M32 10a14 14 0 1 0 6 24A16 16 0 0 1 32 10z') + P('M36 8h6l-6 6h6'),
  leg_raise: P('M6 38h36') + '<circle cx="11" cy="31" r="3.5"/>' + P('M14 33h10l10-16') + P('M24 33l12-10') + P('M34 17l4-3'),
  food_plate: '<circle cx="24" cy="26" r="13"/><circle cx="24" cy="26" r="7"/>' + P('M6 12v28') + P('M42 12v28') + P('M4 12v6a2 2 0 0 0 4 0v-6'),
  doctor: P('M14 8v10a8 8 0 0 0 16 0V8') + P('M22 26v6a8 8 0 0 0 16 0v-4') + '<circle cx="38" cy="25" r="3"/>',
  medicine: '<rect x="8" y="17" width="32" height="14" rx="7"/>' + P('M24 17v14') + P('M30 38h10M35 33v10'),
  ice: '<rect x="12" y="12" width="24" height="24" rx="4"/>' + P('M17 18l6 0M17 23h10'),
  heat: P('M24 40c-8 0-12-6-10-12 2-5 6-6 6-12 6 4 4 9 4 9s3-2 3-6c6 5 7 10 5 15-2 4-5 6-8 6z'),
  rest: P('M6 32h36v6M6 26v12') + '<rect x="10" y="22" width="10" height="6" rx="3"/>' + P('M20 26h22v6'),
  breathe: P('M10 20h16a5 5 0 1 0-5-5') + P('M8 28h26a5 5 0 1 1-5 5') + P('M12 36h10'),
  stretch: '<circle cx="24" cy="8" r="3.5"/>' + P('M24 13v14l-8 14M24 27l8 14') + P('M10 6l14 10 14-10'),
  fruit: P('M24 14c-10-4-16 4-14 14 2 9 8 14 14 12 6 2 12-3 14-12 2-10-4-18-14-14z') + P('M24 14c0-4 2-7 6-8'),
  no_smoking: '<circle cx="24" cy="24" r="17"/>' + P('M12 12l24 24') + P('M12 26h18v5H12z'),
  phone_112: P('M14 8h20v32H14z') + P('M21 35h6') + '<text x="24" y="25" text-anchor="middle" font-size="9" stroke="none" fill="currentColor" font-weight="700">112</text>',
  thermometer: P('M20 30V10a4 4 0 0 1 8 0v20') + '<circle cx="24" cy="34" r="7"/>' + P('M24 30V16'),
  sugar_test: P('M14 10h14v24H14z') + P('M18 16h6v6h-6z') + P('M34 26c0 0 6 7 6 10a6 6 0 0 1-12 0c0-3 6-10 6-10z'),
  yoga: '<circle cx="24" cy="9" r="3.5"/>' + P('M24 14v12') + P('M10 20l14 4 14-4') + P('M12 38c4-6 8-8 12-8s8 2 12 8') + P('M16 38h16'),
  screen_off: '<rect x="8" y="10" width="32" height="22" rx="3"/>' + P('M18 38h12M24 32v6') + P('M8 8l32 32'),
  hospital: P('M10 40V14h28v26') + P('M20 40v-8h8v8') + P('M24 18v10M19 23h10') + P('M6 40h36'),
};
const aliases = {measure_bp:'bp_cuff',less_salt:'salt',raise_leg:'leg_raise',warm_compress:'heat',cold_compress:'ice',medicine_as_prescribed:'medicine'};
export function icon(name, cls = '') {
  return `<svg class="ic ${cls}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[aliases[name] || name] || ICONS.doctor}</svg>`;
}
