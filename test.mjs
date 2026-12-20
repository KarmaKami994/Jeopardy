import {chromium} from 'playwright-core';
import {strict as assert} from 'node:assert';
import {pathToFileURL} from 'node:url';
import {categories,questions} from './src/questions.js';
import {testAdmin} from './test-admin.mjs';

const browser = await chromium.launch({channel:process.env.BROWSER || 'msedge',headless:true});
const errors = [];
try {
  const page = await browser.newPage({offline:true,reducedMotion:'reduce', viewport:{width:1366,height:768}});
  page.setDefaultTimeout(3500);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{ if (/^https?:/.test(r.url())) errors.push(r.url()); });
  const find = selector => page.locator(selector);
  const click = selector => find(selector).click();
  const score = i => find('.score b').nth(i).textContent();
  const first = '.tile:not(:disabled) >> nth=0';
  await page.goto(pathToFileURL('index.html').href);
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.title(),'MEYERS CHRISTMAS JEOPARDY');
  await click('#sound');
  await click('.add');
  assert.equal(await find('.team').count(),6);
  for (let i=0;i<4;i++) await find('.team button').last().click();
  await find('.team input').first().fill('Äpfel <b> & Zimt');
  await click('#doubles');
  await click('#times label:nth-child(2)');
  await click('.start');
  assert.equal(await find('.score').count(),2);
  assert.equal(await find('.tile').count(),35);
  assert.equal(await find('.score span:not(.badge)').first().textContent(),'Äpfel <b> & Zimt');
  await click(first);
  assert.equal(await find('#seconds').textContent(),'15');
  await page.waitForFunction(()=>document.querySelector('#seconds').textContent === '14');
  await click('#wrong');
  assert.equal(await score(0),'-100');
  await page.keyboard.press('z');
  assert.equal(await score(0),'0');
  await click('#boardKids');
  await click(first);
  await click('#wrong');
  assert.equal(await score(0),'0');
  await click(first);
  await click('#correct');
  await page.keyboard.press('Escape');
  assert.equal(await score(1),'100');
  await page.reload();
  assert.equal(await find('.tile:disabled').count(),1);
  assert.equal(await score(1),'100');
  await click('#stats');
  assert.equal(await find('.entry').count(),2);
  await click('#back');
  await click('#reset');
  await click('#confirm');
  await click('#doubles');
  await click('#times label:first-child');
  await click('.start');
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.body.scrollWidth),390);
  await click(first);
  assert.equal(await find('#clock').isVisible(),false);
  await page.keyboard.press('Escape');

  // Play every card, checking that displayed content and awards match the data.
  const results=await page.evaluate(async()=>{
    const select = selector => document.querySelector(selector);
    const plays=[];
    while (select('.tile:enabled')) {
      select('.tile:enabled').click();
      const clue=select('#clue').textContent;
      const points=select('#points').textContent;
      select('#correct').click();
      select('#reveal').click();
      const answer=select('#answer').textContent;
      const closed=new Promise(resolve=>select('#question').addEventListener('close',resolve,{once:true}));
      select('#next').click();
      await closed;
      plays.push({clue,points,answer});
      if (plays.length>35) throw Error('Card remained open');
    }
    return plays;
  });
  const totals=[0,0];
  assert.equal(results.length,35);
  assert.equal(results.filter(r=>r.points.includes('Daily Double')).length,2);
  results.forEach(({clue,points,answer},i)=>{
    const q=questions[categories[i%categories.length]][Math.floor(i/categories.length)];
    assert.equal(clue,q.question);
    assert.equal(answer,q.answer);
    const value=q.points*(points.includes('Daily Double')?2:1);
    assert.ok(points.endsWith(value+' Punkte'));
    totals[i%2]+=value;
  });
  assert.equal(await find('#infoTitle').textContent(),'Endstand');
  assert.equal(await score(0),String(totals[0]));
  assert.equal(await score(1),String(totals[1]));
  await click('#back');
  await click('#undo');
  assert.equal(await find('.tile:disabled').count(),34);
  assert.deepEqual(errors,[]);
  console.log('Offline game passed, including 35 questions, timer, teams, scoring, reload, undo and final ranking.');
  await testAdmin(browser);
} finally {
  await browser.close();
}
