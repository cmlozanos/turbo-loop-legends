import type { TrackId } from './track';

// Static landscape prints: one image shared by the card and the garage wall.
const prints: Record<TrackId, [string, string, string, string]> = {
  canyon: ['2788be', 'ffcd79', 'ac4832', `
    <path d="M0 82L45 62L52 34H93L99 55H119L126 80L170 100L245 83L267 48H280L285 16H320V135H0Z"/>
    <path fill="#ff9655" d="M52 34H93L71 40L64 70L0 82L45 62ZM285 16H320L296 25L294 68L245 83L267 48H280Z"/>
    <path stroke="#48323a" stroke-width="8" stroke-linecap="round" fill="none" d="M45 114V51M45 80Q26 80 26 70V64M45 91Q60 91 60 79V75"/>`],
  forest: ['249fd7','ffe9a9','22645e', Array.from({length:18},(_,i)=>
    `<path transform="translate(${i*19} ${28+i*43%52})" d="M0 0L-13 29H-7L-21 53H-13L-27 81H27L13 53H21L7 29H13Z"/>`).join('')],
  glacier: ['3174ca','affcfc','3878aa', `
    <path d="M0 75L69 12L131 86L174 54L191 65L250 26L320 81V135H0Z"/>
    <path fill="#e1ffff" d="M0 75L69 12L107 58L71 38L73 54L60 45ZM191 65L250 26L298 64L241 43L251 52Z"/>`],
  jungle: ['14b6c4','faf895','14715d', `
    <path d="M0 48Q52 -11 111 42H146V108H0ZM256 106V61Q267 15 320 24V120Z"/>
    <path fill="#adfff4" d="M91 39H125L134 120H77Z"/><path fill="#43dcd9" d="M97 39H113V118H89Z"/>
    <path d="M258 115Q290 35 217 58Q225 37 266 44Q231 22 218 25Q239 5 277 38Q290 14 320 21L285 43Q319 42 320 63L282 51L274 117Z"/>`],
  volcano: ['4b1d50','ff853e','552036', `
    <path d="M0 109L68 72L110 27H151L187 63L320 114V132H0Z"/>
    <path fill="#ff7136" d="M68 72L110 27H151L187 63L143 38L155 67L126 35L92 91L110 45Z"/>
    <path stroke="#ffdf57" stroke-width="3" d="M120 22L103 8M136 16L139 3M152 21L172 10"/>`],
  moon: ['071640','9573ce','413875', `
    <circle cx="72" cy="47" r="37" fill="#8985fa"/><ellipse cx="72" cy="47" rx="67" ry="10" transform="rotate(-21 72 47)" stroke="#d4cdff" stroke-width="4" fill="none"/>
    <path d="M176 110V81A42 42 0 0 1 260 81V110Z"/><path stroke="#87ebff" stroke-width="5" d="M179 72H257M217 40V17"/>`],
  neon: ['282373','ef78bc','312957', Array.from({length:15},(_,i)=>
    `<g transform="translate(${i*23} ${16+i*31%59})"><path d="M0 110V7L20 0V110Z"/><path stroke="${i%2?'#46ebff':'#ff60cb'}" stroke-width="3" d="M4 12V48M10 15H16M10 22H16"/></g>`).join('')],
  factory: ['42547f','ffaf5f','43334b', `
    <path d="M0 112V62L41 44V62L84 44V62L134 44V104H218V10H228V100H320V130Z"/>
    <path stroke="#483649" stroke-width="5" fill="none" d="M142 35H290L224 9L142 35M161 34V61"/><path fill="#ffad3d" d="M149 60H173V81H149ZM0 74H127V81H0Z"/>`],
};

export function poster(id: TrackId): string {
  const [sky, horizon, ink, art] = prints[id];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 135" preserveAspectRatio="none">
    <linearGradient id="s" x2="0" y2="1"><stop stop-color="#${sky}"/><stop offset=".74" stop-color="#${horizon}"/></linearGradient>
    <path fill="url(#s)" d="M0 0H320V135H0Z"/><circle cx="202" cy="48" r="30" fill="#fffac7" opacity=".85"/>
    <g fill="#${ink}"><path opacity=".45" d="M0 51L65 71L106 53L186 81L264 42L320 79V135H0Z"/>${art}</g>
    <path fill="#10243d" d="M0 75Q55 82 117 99T320 62V135H0Z"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
