import {expect, test} from 'vitest';
import {challenge, championship, levels, modes, educational} from '../src/game/modes';
import {loadSave} from '../src/game/state';
import {readFileSync} from 'node:fs';

const words = readFileSync('public/reading-words.js','utf8').split('\n').filter(line => line.includes('"word":')).map(line => JSON.parse(line.trim().replace(/,$/,'')));

test('cup includes every track in rising difficulty', () => {
  expect(Object.keys(modes)).toHaveLength(9);
  expect(new Set(championship.map(track => track.id)).size).toBe(8);
  expect(championship.map(t => t.difficulty)).toEqual([1,2,3,3,4,4,5,5]);
});

test.each(levels)('educational choices are unique and solvable: %s', name => {
  const level = levels.indexOf(name);
  for (const mode of (Object.keys(modes) as (keyof typeof modes)[]).filter(educational)) {
    for (let i=0; i<25; i++) {
      const task = challenge(mode, level, words);
      task.answers.forEach((answer, step) => {
        expect(task.options[step]).toContain(answer);
        expect(new Set(task.options[step]).size).toBe(level+2);
      });
      if (task.picture) expect(task.answers.join('')).toBe(words.find(w => w.id === task.picture).word);
      if (mode === 'math') {
        const [a,op,b] = task.prompt.split(' ');
        expect(+task.answers[0]).toBe(op === '+' ? +a + +b : +a - +b);
        expect(task.answers[0]).toMatch(/^\d$/);
      }
    }
  }
});

test('invalid times never replace valid track progress', () => {
  const save = loadSave({getItem:()=>JSON.stringify({schemaVersion:1,bestTimes:{forest:-1,moon:40,unknown:5},bestStars:{forest:3}})});
  expect(save.bestTimes).toEqual({moon:40});
  expect(save.bestStars).toEqual({forest:3});
});
