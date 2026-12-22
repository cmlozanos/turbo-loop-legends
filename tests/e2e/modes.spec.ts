import {test, expect, type Page} from '@playwright/test';
import {openGame, solveGate} from './learning-gate';

const scene = (page: Page) => page.evaluate(() => (window as any).__turboRead().scene);

test('mode, level and launch fit the visible garage; cup locks the stage', async ({page}) => {
  await openGame(page, '?test=1');
  await expect(page.locator('#mode')).toHaveValue('classic');
  await expect(page.locator('#mode option')).toHaveCount(9);
  for (const [width,height] of [[750,342],[320,640],[800,1280],[1024,600]]) {
    await page.setViewportSize({width,height});
    await page.selectOption('#mode','math');
    for (const id of ['mode','level','play-button']) {
      await expect(page.locator('#'+id)).toBeInViewport({ratio:1});
    }
  }
  await page.selectOption('#mode','cup');
  await expect(page.locator('#mission')).toContainText('Bosque Turbo');
  await expect(page.locator('#track-next')).toBeDisabled();
  await page.selectOption('#mode','free');
  await expect(page.locator('#track-next')).toBeEnabled();
  await page.click('#play-button');
  await expect.poll(async () => (await scene(page))?.stars.total).toBe(0);
  await page.click('#pause-button'); await page.click('#garage-button');
  await page.selectOption('#mode','treasure'); await page.click('#play-button');
  await expect(page.locator('#stars')).toHaveText('0/8');
  await expect.poll(async () => (await scene(page))?.stars.sprites).toBeGreaterThan(8);
});

for (const mode of ['math','letters','memory','words']) {
  test(`${mode} pauses on land, accepts the solution and resumes`, async ({page},info) => {
    await openGame(page,'?test=1');
    await page.selectOption('#mode',mode);
    await page.selectOption('#level',{index:2});
    await page.click('#play-button');
    await page.keyboard.down('ArrowRight'); await page.keyboard.down('ShiftLeft');
    const pit = page.locator('#pit');
    await expect(pit).toBeVisible({timeout:25000});
    await page.keyboard.up('ArrowRight'); await page.keyboard.up('ShiftLeft');
    const stopped = await scene(page);
    expect(stopped.snapshot.grounded).toBe(true);
    expect(stopped.snapshot.activeLoopId).toBeFalsy();
    await page.screenshot({path:info.outputPath(`${mode}.png`)});
    let answers: string[];
    if (mode === 'math') {
      const [a,op,b] = (await pit.locator('h2').innerText()).split(' ');
      answers = [String(op === '+' ? +a + +b : +a - +b)];
      const wrong = pit.locator('.answers button').filter({hasNotText:answers[0]}).first();
      await wrong.click(); await expect(pit.getByRole('status')).toHaveText('Prueba otra vez');
      await page.evaluate(() => {const now=Date.now; Date.now=()=>now()+600001;});
      await page.evaluate(() => window.dispatchEvent(new Event('focus')));
      await solveGate(page);
      await expect(pit).toBeVisible();
    } else if (mode === 'memory') {
      answers = (await pit.locator('.sequence').innerText()).split(' ');
      await pit.getByText('Ya lo sé').click();
    } else {
      const word = await pit.locator('img').evaluate((img: HTMLImageElement) =>
        (window as any).LearningWords.find((w: {id:number})=>img.src.includes(`/${w.id}.png`)).word);
      answers = mode === 'letters' ? [...word] : [word];
    }
    for (const name of answers) await pit.getByRole('button',{name,exact:true}).click();
    expect((await scene(page)).steps).toBe(stopped.steps);
    await pit.getByText('Seguir').click();
    await expect.poll(async () => (await scene(page)).steps).toBeGreaterThan(stopped.steps);
    await expect(page.locator('#objective')).toHaveText('Retos 1/3');
    await page.getByRole('button',{name:'Inicio del juego'}).click();
    await expect(page.locator('#garage-screen')).toBeVisible();
  });
}

for (const mode of ['time','cup','treasure']) {
  test(`${mode} crosses the finish and reports its own result`, async ({page}) => {
    test.setTimeout(105000);
    await openGame(page,'?test=1');
    await page.selectOption('#mode',mode);
    await page.click('#car-prev');
    await page.click('#play-button');
    await page.keyboard.down('ArrowRight'); await page.keyboard.down('ShiftLeft');
    await expect(page.locator('#finish-screen')).toBeVisible({timeout:90000});
    await page.keyboard.up('ArrowRight'); await page.keyboard.up('ShiftLeft');
    if (mode === 'cup') {
      await expect(page.locator('#finish-screen h2')).toHaveText('Etapa 1 de 8');
      await page.click('#next-track-button');
      await expect(page.locator('#objective')).toHaveText('Etapa 2/8');
    } else if (mode === 'time') {
      const message = await page.innerText('#finish-message');
      expect(message).toMatch(/\d+\.\d{2} s · Mejor:/);
      await page.reload(); await solveGate(page); await page.selectOption('#mode','time');
      await expect(page.locator('#mission')).toHaveText(message.split(' · ')[1]);
    } else {
      await expect(page.locator('#finish-screen h2')).toHaveText('¡Tesoro encontrado!');
      await expect(page.locator('#finish-message')).toContainText('Objetivo: 8');
    }
  });
}
