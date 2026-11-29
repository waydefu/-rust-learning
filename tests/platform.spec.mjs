import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { projectRoot } from './support/course.mjs';

const origin = 'https://rust-learning.test';
const base = '/-rust-learning/';
const address = (path = '') => origin + base + path;
const liveBase = process.env.TEST_BASE_URL
  ? new URL(process.env.TEST_BASE_URL)
  : process.env.TEST_ORIGIN ? new URL(base, process.env.TEST_ORIGIN) : null;
if (liveBase && !liveBase.pathname.endsWith('/')) throw new Error('TEST_BASE_URL must end in /');

async function installFixture(page) {
  // Serve the Pages output in the browser without requiring a bound local port.
  // TEST_BASE_URL is the complete hosted base URL (including trailing slash).
  if (liveBase) return;
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || !url.pathname.startsWith(base)) return route.abort();
    const path = decodeURIComponent(url.pathname.slice(base.length));
    const file = join(projectRoot, 'dist', path, url.pathname.endsWith('/') ? 'index.html' : '');
    if ((await stat(file).catch(() => null))?.isFile()) return route.fulfill({path:file});
    return route.fulfill({status:404, path:join(projectRoot,'dist','404.html')});
  });
}
test.beforeEach(async ({page}) => installFixture(page));

const target = (path = '') => liveBase ? new URL(path, liveBase).href : address(path);

test('home to chapter to next chapter and deep reload', async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(target());
  await expect(page).toHaveTitle('Rust 學習工坊');
  await expect(page.getByRole('heading', { name:/從第一行程式，\s*到真正理解 Rust。/ })).toBeVisible();
  await expect(page.locator('.hero img')).toHaveJSProperty('complete', true);
  await expect(page.locator('.hero img')).toHaveJSProperty('naturalWidth', 448);
  await expect(page.locator('[data-card-chapter]')).toHaveCount(21);
  await page.getByRole('link', {name:'開始學習'}).click();
  await expect(page).toHaveURL(/\/chapters\/getting-started\/$/);
  const pagination = page.getByRole('navigation', {name:'相鄰章節'});
  await pagination.getByRole('link', {name:/下一章.*猜數字遊戲/}).click();
  await page.reload();
  await expect(page.getByRole('heading', {level:1})).toContainText('猜數字遊戲');
  expect(errors).toEqual([]);
});

test('search finds Chinese concepts and named diagnostics with keyboard navigation', async ({page}) => {
  await page.goto(target());
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog', {name:'搜尋教材'})).toBeVisible();
  const field = page.getByRole('searchbox', {name:'搜尋詞'});
  await field.fill('找不到的中文測試字串');
  await expect(page.locator('#search-status')).toContainText('沒有符合');
  await field.fill('所有權');
  await expect(page.locator('#search-results a').first()).toContainText('所有權與借用');
  await field.fill('E0382');
  await expect(page.locator('#search-results a').first()).toBeVisible();
  await field.press('ArrowDown');
  await expect(page.locator('#search-results a').first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', {level:1})).toContainText(/所有權|診斷/);
});

test('same-page search closes dialog and follows the selected heading', async ({page}) => {
  await page.goto(target('chapters/ownership/'));
  await page.getByRole('button', {name:'搜尋教材'}).click();
  await page.getByRole('searchbox', {name:'搜尋詞'}).fill('懸空參考到底危險在哪');
  const result = page.locator('#search-results a[href*="chapters/ownership/#"]').first();
  await expect(result).toBeVisible();
  const href = await result.getAttribute('href');
  await result.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', {name:'搜尋教材'})).toBeHidden();
  await expect(page).toHaveURL(new URL(href, page.url()).href);
  expect(await page.evaluate(() => !!document.getElementById(decodeURIComponent(location.hash.slice(1))))).toBe(true);
});

test('progress synchronizes between tabs and resets after storage clear', async ({page, context}) => {
  await page.goto(target());
  const start = page.locator('[data-start]');
  const resume = page.locator('[data-resume]');
  const initialStart = await start.getAttribute('href');
  const initialResume = await resume.getAttribute('href');
  const other = await context.newPage();
  try {
    await installFixture(other);
    await other.goto(target('chapters/ownership/'));
    await expect(resume).toHaveAttribute('href', /chapters\/ownership\//);
    await other.getByRole('button', {name:'標記完成'}).click();
    await expect(page.locator('progress')).toHaveJSProperty('value', 1);
    await other.getByRole('button', {name:'取消完成'}).click();
    await expect(page.locator('progress')).toHaveJSProperty('value', 0);
    await other.goto(target('chapters/getting-started/'));
    await expect(resume).toHaveAttribute('href', /chapters\/getting-started\//);
    await other.goto(target());
    await other.evaluate(() => {
      localStorage.setItem('rust-learning-completed-01','1');
      localStorage.setItem('rust-learning-last-section-01','quick-check');
    });
    await expect(page.locator('progress')).toHaveJSProperty('value', 1);
    await expect(resume).toHaveAttribute('href', /#quick-check$/);
    await other.evaluate(() => localStorage.clear());
    await expect(page.locator('progress')).toHaveJSProperty('value', 0);
    await expect(start).toHaveAttribute('href', initialStart);
    await expect(resume).toHaveAttribute('href', initialResume);
  } finally {
    await other.close();
  }
});

test('ownership states, quiz feedback, clipboard, theme and progress persist', async ({page, context}) => {
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto(target('chapters/ownership/'));
  const lab = page.locator('[data-ownership]');
  await lab.getByRole('button', {name:'2 移動'}).click();
  await expect(lab.locator('#memory-state')).toHaveAttribute('data-owner','b');
  await lab.getByRole('button', {name:'3 借用'}).click();
  await expect(lab.locator('#memory-state')).toHaveAttribute('data-borrowed','true');
  await lab.getByRole('button', {name:'4 釋放'}).click();
  await expect(lab.locator('#memory-state')).toHaveAttribute('data-owner','none');
  await expect(lab.getByText(/drop 消耗 b/)).toBeVisible();
  const code = page.locator('.code-block').first();
  await code.getByRole('button', {name:'複製'}).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('String::from("hello")');

  const quiz = page.locator('.quiz');
  await quiz.getByRole('radio').first().check();
  await quiz.getByRole('button', {name:'檢查答案'}).click();
  await expect(quiz.getByRole('status')).toContainText('再試一次');
  await quiz.getByRole('radio').nth(1).check();
  await quiz.getByRole('button', {name:'檢查答案'}).click();
  await expect(quiz.getByRole('status')).toContainText('答對了');
  await expect(quiz.locator('details')).toHaveAttribute('open', '');

  await page.locator('.desktop-toc a[href="#quick-check"]').click();
  await page.getByRole('button', {name:'標記完成'}).click();
  await page.getByRole('button', {name:'切換深色模式'}).click();
  await page.reload();
  await expect(page.getByRole('button', {name:'取消完成'})).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.getByRole('link', {name:/Rust 學習工坊/}).click();
  await expect(page.locator('progress')).toHaveJSProperty('value',1);
  await expect(page.getByRole('link', {name:'繼續第 4 章'})).toHaveAttribute('href', /chapters\/ownership\/#quick-check$/);
});

test('mobile drawer, linked headings and sideways code scroll at 320px', async ({page}) => {
  await page.setViewportSize({width:320,height:790});
  await page.goto(target());
  await expect(page.locator('.sidebar')).toBeHidden();
  await page.getByRole('button',{name:'開啟課程導覽'}).click();
  const menu = page.getByRole('dialog',{name:'課程導覽'});
  await expect(menu.getByRole('link',{name:/所有權與借用/})).toBeVisible();
  await menu.getByRole('link',{name:/所有權與借用/}).click();
  await page.locator('.mobile-toc summary').click();
  const section = page.getByRole('link',{name:/懸空參考到底危險在哪/});
  await section.click();
  await expect(page.locator('.mobile-toc')).not.toHaveAttribute('open', '');
  await expect(page).toHaveURL(/#/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(await page.locator('pre').evaluateAll(blocks => blocks.some(block => block.scrollWidth > block.clientWidth))).toBe(true);
});

test('WCAG A/AA automated rules on desktop home and learner view', async ({page}) => {
  const tags = ['wcag2a','wcag2aa','wcag21a','wcag21aa'];
  await page.goto(target());
  expect((await new AxeBuilder({page}).withTags(tags).analyze()).violations).toEqual([]);
  await page.setViewportSize({width:390,height:830});
  await page.goto(target('chapters/ownership/'));
  await page.getByRole('button', {name:'切換深色模式'}).click();
  expect((await new AxeBuilder({page}).withTags(tags).analyze()).violations).toEqual([]);
});

test('lesson and quiz explanation are readable without JavaScript', async ({browser}) => {
  const noJS = await browser.newContext({javaScriptEnabled:false});
  try {
    const page = await noJS.newPage();
    const file = join(projectRoot,'dist','chapters','ownership','index.html');
    if (!liveBase) {
      await page.route(address('chapters/ownership/'), route => route.fulfill({path:file}));
    }
    await page.goto(target('chapters/ownership/'));
    await expect(page.getByRole('heading',{level:1})).toContainText('所有權');
    await expect(page.getByText(/drop 消耗 b/)).toBeVisible();
    await expect(page.locator('[data-callout="context"] .callout-title')).toHaveText('名字還在，資料就一定還在嗎？');
    await page.getByText('查看完整解析',{exact:true}).click();
    await expect(page.getByText('仍是同一個配置，由 b 負責釋放',{exact:true}).last()).toBeVisible();
  } finally {
    await noJS.close();
  }
});


test('teaching notes have visible labels, themes and mobile layout', async ({page}) => {
  const types = ['context','analogy','walkthrough','warning','practice'];
  const labels = ['按下跳躍鍵，電腦怎麼知道要跳？','從食譜到機器指令','第一個程式的四個部分','改了程式，為什麼還是舊畫面？','讓電腦說兩句不同的話'];
  await page.setViewportSize({width:320,height:790});
  await page.goto(target('chapters/getting-started/'));
  for (let i=0; i<types.length; i++) {
    const note = page.locator(`[data-callout="${types[i]}"]`);
    await expect(note).toHaveCount(1);
    await expect(note.locator('.callout-title')).toHaveText(labels[i]);
  }
  const notes = page.locator('.lesson-callout');
  const colors = () => notes.evaluateAll(nodes => nodes.map(node => getComputedStyle(node).backgroundColor));
  const light = await colors();
  expect(new Set(light).size).toBe(5);
  await page.getByRole('button',{name:'切換深色模式'}).click();
  const dark = await colors();
  expect(new Set(dark).size).toBe(5);
  expect(dark).not.toEqual(light);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()).violations).toEqual([]);
  await page.goto(target('chapters/web-server/'));
  await expect(page.locator('.lesson-callout')).toHaveCount(5);
  await expect(page.locator('[data-callout="context"] .callout-title')).toHaveText('網址輸入之後，瀏覽器做了什麼？');
  await expect(page.locator('.prose')).not.toContainText('<!-- callout:');
});


test('welcome motion is cosmetic, one-time and does not block reading', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(target());
  const badge=page.locator('.startup-motion');
  await expect(badge).toHaveCount(1);
  await expect(badge).toHaveAttribute('aria-hidden','true');
  await expect(badge).toHaveCSS('pointer-events','none');
  await expect(page.getByRole('heading',{level:1})).toBeVisible();
  await expect(badge).toHaveCount(0,{timeout:3000});
  await page.reload();
  await expect(badge).toHaveCount(0);
  await expect(page.getByRole('link',{name:'開始學習'})).toBeVisible();
});
test('reduced motion skips welcome and keeps deep links usable', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(target());
  await expect(page.locator('.startup-motion')).toHaveCount(0);
  await expect(page.locator('.hero-copy')).toHaveCSS('animation-name','none');
  await page.goto(target('chapters/ownership/#ownership-lab'));
  await expect(page.locator('#ownership-lab')).toBeVisible();
  await expect(page.locator('.startup-motion')).toHaveCount(0);
});


test('reading indicator tracks scroll and remains decorative', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(target('chapters/ownership/'));
  const indicator = page.locator('.reading-indicator');
  await expect(indicator).toHaveAttribute('aria-hidden','true');
  await expect(indicator).toHaveCSS('pointer-events','none');
  await page.evaluate(() => scrollTo(0,0));
  await expect.poll(() => indicator.locator('span').evaluate(el => el.style.transform)).toBe('scaleX(0)');
  await page.evaluate(() => scrollTo(0,document.documentElement.scrollHeight));
  await expect.poll(() => indicator.locator('span').evaluate(el => Number(el.style.transform.slice(7,-1)))).toBeGreaterThan(.99);
  expect(await indicator.locator('span').evaluate(el => parseFloat(getComputedStyle(el).transitionDuration))).toBeLessThan(0.01);
});

test('switching reduced motion while welcome is active removes it', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(target());
  await expect(page.locator('.startup-motion')).toHaveCount(1);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('.startup-motion')).toHaveCount(0);
  await expect(page.getByRole('link',{name:'開始學習'})).toBeVisible();
});


test('interactive Vec capacity, race and Future models explain state', async ({page}) => {
  await page.goto(target('chapters/collections/'));
  let lab=page.locator('[data-concept-lab="vec"]');
  for(let i=0;i<3;i++) await lab.getByRole('button',{name:'push 一個元素'}).click();
  await expect(lab.getByRole('status')).toContainText('len = 3，capacity = 4');
  await lab.getByRole('button',{name:'pop 一個元素'}).click();
  await expect(lab.getByRole('status')).toContainText('len = 2，capacity = 4');
  await page.goto(target('chapters/concurrency/'));
  lab=page.locator('[data-concept-lab="race"]');
  for(let i=0;i<4;i++) await lab.getByRole('button',{name:'執行下一步'}).click();
  await expect(lab.getByRole('status')).toContainText('一次更新遺失');
  await lab.getByRole('button',{name:'改用 Mutex'}).click();
  for(let i=0;i<4;i++) await lab.getByRole('button',{name:'執行下一步'}).click();
  await expect(lab.getByRole('status')).toContainText('結果為 2');
  await page.goto(target('chapters/async/'));
  lab=page.locator('[data-concept-lab="future"]');
  await lab.getByRole('button',{name:'poll()'}).click();
  await expect(lab.getByRole('button',{name:'poll()'})).toBeDisabled();
  await lab.getByRole('button',{name:'模擬 I/O 喚醒'}).click();
  await lab.getByRole('button',{name:'poll()'}).click();
  await expect(lab.getByRole('status')).toContainText('Ready(42)');
});


test('iterator laziness and Rc reference count are observable', async ({page}) => {
  await page.goto(target('chapters/iterators/'));
  let lab=page.locator('[data-concept-lab="iterator"]');
  await lab.getByRole('button',{name:'建立 filter'}).click();
  await expect(lab.getByRole('status')).toContainText('尚未走訪元素');
  await lab.getByRole('button',{name:'建立 map'}).click();
  await lab.getByRole('button',{name:'collect()'}).click();
  await expect(lab.getByRole('status')).toContainText('[20, 40]');
  await page.goto(target('chapters/smart-pointers/'));
  lab=page.locator('[data-concept-lab="rc"]');
  await lab.getByRole('button',{name:'Rc::clone'}).click();
  await expect(lab.getByRole('status')).toContainText('strong_count = 2');
  await lab.getByRole('button',{name:'drop 一個 Rc'}).click();
  await expect(lab.getByRole('status')).toContainText('保留資料');
  await lab.getByRole('button',{name:'drop 一個 Rc'}).click();
  await expect(lab.getByRole('status')).toContainText('內容被清理');
  await expect(lab.getByRole('button',{name:'Rc::clone'})).toBeDisabled();
});


test('all frontend module dependencies are explicitly declared and load', async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(target('chapters/ownership/'));
  await expect(page.getByRole('button',{name:'搜尋教材'})).toBeVisible();
  await expect(page.locator('[data-steps]')).toBeVisible();
  const paths = await page.locator('link[rel="modulepreload"]').evaluateAll(links =>
    links.map(link => new URL(link.href).pathname.split('/').at(-1)).sort());
  expect(paths).toEqual(['concept-labs.js','context.js','motion.js','navigation.js','progress.js','reader.js']);
  expect(errors).toEqual([]);
});
