// Takes the codelab screenshots from the real lab: real clicks, real typing, live Gemini.
// Needs: the dev server on :5174 (GEMINI_API_KEY set) and `npx vite preview` of dist/lab on :4174.
import fs from 'node:fs';
import {chromium} from 'playwright-core';
const dump = (name, text) => fs.writeFileSync(new URL(`../.shots/${name}.json`, import.meta.url), text);

const exe = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const out = name => new URL(`../codelab/img/${name}.png`, import.meta.url).pathname;
const browser = await chromium.launch({executablePath: exe});
const open = async url => {
  const page = await browser.newPage({viewport: {width: 1280, height: 800}, deviceScaleFactor: 2, colorScheme: 'light'});
  await page.goto(url);
  await page.waitForSelector('.device');
  await page.waitForTimeout(800);
  return page;
};
const agentEntries = page => page.locator('.event-agent').count();

// Step 3: the hosted build as a new visitor sees it (no key).
let page = await open('http://localhost:4174/lab/?step=3');
await page.screenshot({path: out('lab')});
console.log('lab');

// Step 5: a typo in a component name.
page = await open('http://localhost:5174/?checkpoint=edited&step=5');
const editor = page.getByLabel('A2UI messages');
await editor.fill((await editor.inputValue()).replace(/("id": "speaker",\s*"component": )"Text"/, '$1"Txt"'));
await page.waitForTimeout(600);
await page.screenshot({path: out('error')});
console.log('error');

// Step 6: list from data.
page = await open('http://localhost:5174/?checkpoint=bound&step=6');
await page.screenshot({path: out('list')});
console.log('list');

// Step 7 and 8: live Gemini, then a real click on the second Remind me button.
page = await open('http://localhost:5174/?step=7');
await page.getByRole('button', {name: 'Ask the agent'}).click();
await page.waitForFunction(() => document.querySelectorAll('.event-agent').length >= 1, null, {timeout: 90000});
await page.waitForTimeout(1200);
dump('gemini', await page.getByLabel('A2UI messages').inputValue());
await page.screenshot({path: out('gemini')});
await page.screenshot({path: out('finished')});
console.log('gemini', await page.locator('.event-agent .text').first().innerText());
const buttons = page.locator('.device button');
const n = await buttons.count();
await page.evaluate(() => { const sel = document.querySelector('.taskbar select'); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(sel, '8'); sel.dispatchEvent(new Event('change', {bubbles: true})); });
await buttons.nth(Math.min(1, n - 1)).click();
await page.waitForFunction(() => document.querySelectorAll('.event-agent').length >= 2, null, {timeout: 90000});
await page.waitForTimeout(1200);
await page.locator('.event-ui details summary').first().click();
await page.locator('.events').evaluate(el => (el.scrollTop = el.scrollHeight));
await page.waitForTimeout(400);
dump('loop', await page.getByLabel('A2UI messages').inputValue());
await page.screenshot({path: out('loop')});
console.log('loop', await page.locator('.event-agent .text').last().innerText());
// Step 9: the canteen brief, live.
{
  const md = fs.readFileSync(new URL('../codelab/codelab.md', import.meta.url), 'utf8');
  const data = md.match(/#### Data\n\n```\n([\s\S]*?)\n```/)[1];
  const instr = md.match(/#### Instructions\n\n```\n([\s\S]*?)\n```/)[1];
  page = await open('http://localhost:5174/?step=9');
  await page.getByRole('tab', {name: 'Data'}).click(); await page.getByLabel('Agent data').fill(data);
  await page.getByRole('tab', {name: 'Instructions'}).click(); await page.getByLabel('Agent instructions').fill(instr);
  await page.getByLabel('Question for the agent').fill("What's for lunch today?");
  await page.getByRole('button', {name: 'Ask the agent'}).click();
  await page.waitForFunction(() => document.querySelectorAll('.event-agent').length >= 1, null, {timeout: 90000});
  await page.waitForTimeout(1200);
  await page.getByRole('tab', {name: 'Messages'}).click();
  await page.screenshot({path: out('canteen')});
  console.log('canteen', (await page.locator('.device').innerText()).replace(/\s+/g, ' ').slice(0, 80));
}
await browser.close();
