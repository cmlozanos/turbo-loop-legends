import {test, expect} from '@playwright/test';
import {openGame} from './learning-gate';

test('garage, HUD and results fit without overlaps or uneven action rows', async ({page}) => {
  await openGame(page, '?test=1');
  await page.selectOption('#mode', 'math');
  await page.evaluate(() => document.fonts.ready);
  for (const [width,height] of [[320,568],[390,844],[568,320],[750,300],[750,342],[1024,600],[1280,800],[800,1280]]) {
    await page.setViewportSize({width,height});
    await expect.poll(() => page.evaluate(() => document.querySelector('.app-shell')!.clientHeight)).toBe(height);
    const errors = await page.evaluate(() => {
      const issues: string[] = [];
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const sameRow = (selectors: string[]) => {
        const a = box(selectors[0]);
        for (const selector of selectors.slice(1)) {
          const b = box(selector);
          if (Math.abs(a.top-b.top)>1 || Math.abs(a.height-b.height)>1) issues.push(selector);
        }
      };
      for (const id of ['garage-screen','hud','pause-screen','finish-screen','challenge-screen']) {
        document.querySelectorAll<HTMLElement>('.screen,.hud').forEach(el => el.hidden = el.id !== id);
        if (id === 'garage-screen') sameRow(['#mode','#play-button']);
        if (id === 'hud') sameRow(['.brake-control','.turbo-control','.throttle-control']);
        if (id === 'finish-screen') sameRow(['#replay-button','#finish-garage-button']);
        if (id === 'pause-screen') sameRow(['#resume-button','#garage-button']);
        const controls = [...document.querySelectorAll<HTMLElement>(`#${id} :is(button,select,.speedometer,h1),.family-toolbar`)].filter(el => el.offsetWidth);
        controls.forEach((el,i) => {
          const a = el.getBoundingClientRect();
          if (a.left<0 || a.top<0 || a.bottom>innerHeight+1 || a.right>innerWidth+1 || el.scrollWidth>el.clientWidth+1) issues.push(el.id || el.className);
          for (const other of controls.slice(i+1)) {
            const b = other.getBoundingClientRect();
            if (a.left<b.right && b.left<a.right && a.top<b.bottom && b.top<a.bottom) issues.push(`${el.id || el.className} overlaps ${other.id || other.className}`);
          }
        });
      }
      return issues;
    });
    expect(errors, `${width}×${height}`).toEqual([]);
  }
});
