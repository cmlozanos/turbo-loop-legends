import { TRACKS } from './track';

export const modes = {
  classic: ['Carrera clásica', 'Salta, haz loopings y llega a la meta.'],
  cup: ['Campeonato', 'Supera ocho circuitos de menor a mayor dificultad.'],
  time: ['Contrarreloj', 'Mejora tu tiempo en esta pista.'],
  letters: ['Ruta de las letras', 'Recoge las letras del dibujo en orden.'],
  words: ['Rally de palabras', 'Elige la palabra que corresponde al dibujo.'],
  math: ['Carrera matemática', 'Elige la salida con el resultado correcto.'],
  memory: ['Memoria Turbo', 'Recuerda las señales y repite su orden.'],
  treasure: ['Cazatesoros', 'Recoge 8 gemas antes de llegar a meta.'],
  free: ['Conducción libre', 'Practica sin barreras, puntos ni reloj.'],
} as const;
export type Mode = keyof typeof modes;
export type Word = {word: string; id: number; groups: string[]};
export const championship = [...TRACKS].sort((a,b) => a.difficulty! - b.difficulty!);
const schoolModes: Mode[] = ['letters','words','math','memory'];
export const educational = (mode: Mode) => schoolModes.includes(mode);
export const levels = ['Fácil', 'Medio', 'Difícil'];
export const treasureGoal = 8;

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function choices(answer: string, pool: string[], count: number): string[] {
  const rest = [...new Set(pool)].filter(item => item !== answer);
  const result: string[] = [];
  while (result.length < count - 1 && rest.length) {
    result.push(...rest.splice(Math.floor(Math.random() * rest.length), 1));
  }
  result.splice(Math.floor(Math.random() * count), 0, answer);
  return result;
}

export interface Task {
  prompt: string;
  answers: string[];
  options: string[][];
  picture?: number;
  reveal?: boolean;
}

export function challenge(mode: Mode, level: number, words: Word[]): Task {
  const count = level + 2;
  if (mode === 'math') {
    const max = level === 0 ? 5 : 9;
    const a = Math.floor(Math.random() * (max + 1));
    const subtract = level === 2 && Math.random() < .5;
    const b = Math.floor(Math.random() * ((subtract ? a : max - a) + 1));
    const answer = String(subtract ? a - b : a + b);
    return {prompt: `${a} ${subtract ? '−' : '+'} ${b} = ?`, answers: [answer],
      options: [choices(answer, Array.from({length:max+1}, (_,i) => String(i)), count)]};
  }
  if (mode === 'memory') {
    const signs = ['🔴','🔷','⭐','🟩'].slice(0, count);
    const answers = Array.from({length:count}, () => pick(signs));
    return {prompt:'Repite las señales', answers, options:answers.map(() => signs), reveal:true};
  }
  const pool = words.filter(({word}) => level === 0 ? word.length <= 3 : level === 1 ? word.length === 4 : word.length >= 5);
  const target = pick(pool);
  const letters = mode === 'letters';
  const answers = letters ? [...target.word] : [target.word];
  const alternatives = letters ? [...'abcdefghijklmnñopqrstuvwxyz'] : pool.filter(w => !w.groups.some(group => target.groups.includes(group))).map(w => w.word);
  return {prompt: letters ? 'Completa la palabra' : '¿Qué ves?', picture:target.id, answers,
    options:answers.map(answer => choices(answer, alternatives, count))};
}
