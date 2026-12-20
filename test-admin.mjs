import {strict as assert} from 'node:assert';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {validateSet} from './src/sets.js';

const unsafe = '</script><script>window.injected=true</script> & "Schnee"';
const q = {points:300,question:unsafe,answer:'Äpfel'};
const cat = {name:'Winter',questions:[q]};
const sample = {name:'Schöne Bescherung',categories:[cat]};
const check = categories => validateSet({name:'Test',categories});
assert.throws(()=>check(Array(8).fill(cat)),/1 bis 7/);
assert.throws(()=>check([{...cat,questions:Array(6).fill(q)}]),/1 bis 5/);
assert.throws(()=>check([{...cat,questions:[q,q]}]),/doppelt/);
for (const points of [0,101,600,'300',null]) {
  assert.throws(()=>check([{...cat,questions:[{...q,points}]}]),/Punkte/);
}

export async function testAdmin(browser) {
  const dir = await mkdtemp(join(tmpdir(),'meyers-test-'));
  const options = {offline:true,reducedMotion:'reduce'};
  const errors = [];
  const pages = [];
  async function open(path) {
    const p = await browser.newPage(options);
    pages.push(p);
    p.setDefaultTimeout(5000);
    p.on('pageerror',error=>errors.push(error.message));
    p.on('request',r=>{ if (/^https?:/.test(r.url())) errors.push(r.url()); });
    await p.addInitScript(()=>{ window.showSaveFilePicker = undefined; });
    await p.goto(pathToFileURL(path).href);
    return p;
  }
  async function download(p,button,path) {
    const [file]=await Promise.all([p.waitForEvent('download'),p.click(button)]);
    await file.saveAs(path);
  }
  try {
    const p = await open('index.html');
    // Simulate an existing v2.1 library with a custom set and no original.
    await p.evaluate(set => {
      localStorage.setItem('meyers-sets:' + location.pathname, JSON.stringify({
        sets:[set],selected:0,revisions:['original']
      }));
    },{...sample,name:'Private Runde'});
    await p.reload();
    assert.deepEqual(await p.locator('#setChoice option').allTextContents(),['Private Runde','Wissen ist Glückssache']);
    assert.equal(await p.textContent('#setChoice option:checked'),'Wissen ist Glückssache');
    p.on('dialog',d=>d.accept());
    await p.click('#setup .manage');
    await p.click('.setRow:last-child button:last-child');
    await p.reload();
    assert.deepEqual(await p.locator('#setChoice option').allTextContents(),['Private Runde']);
    await p.evaluate(()=>localStorage.removeItem('meyers-sets:' + location.pathname));
    await p.reload();
    await p.click('#setup .manage');
    await p.click('#newSet');
    await p.fill('#setName','Familie');
    await p.fill('#categoryName','Weihnachten');
    await p.fill('#slots textarea:first-of-type >> nth=0','Wie heisst das Fest?');
    await p.click('#saveSet');
    assert.match(await p.textContent('#feedback'),/Antwort/);
    await p.fill('#slots textarea >> nth=1','Weihnachten');
    await p.click('#addCategory');
    await p.fill('#categoryName','Sport');
    await p.fill('#slots textarea >> nth=8','Auf zwei Brettern?');
    await p.fill('#slots textarea >> nth=9','Ski');
    await p.click('#saveSet');
    await p.reload();
    assert.equal(await p.textContent('#setChoice option:checked'),'Familie');
    await p.click('#setup .manage');
    await p.click('#importSet');
    await p.fill('#jsonText','{oops');
    await p.click('#readJson');
    assert.match(await p.textContent('#feedback'),/Ungültiges JSON/);
    await p.fill('#jsonText',JSON.stringify(sample));
    await p.click('#readJson');
    const json = join(dir,'set.json');
    await download(p,'.setRow:last-child button:nth-of-type(2)',json);
    assert.deepEqual(JSON.parse(await readFile(json,'utf8')),sample);
    await p.click('#importSet');
    await p.setInputFiles('#jsonFile',json);
    await p.waitForFunction(()=>document.getElementById('jsonText').value.length > 0);
    await p.click('#readJson');
    assert.equal(await p.textContent('#setChoice option:checked'),sample.name+' (2)');
    await p.click('.setRow:last-child button:last-child');
    await p.click('.setRow:first-child button:last-child');
    await p.click('.setRow:first-child button:last-child');
    assert.equal(await p.locator('.setRow').count(),2);
    const portable = join(dir,'spiel.html');
    await download(p,'#saveHTML',portable);
    const html = await readFile(portable,'utf8');
    assert.ok(!html.includes('Mica aka 2 Short'));
    assert.ok(!html.includes('Wickelfisch'));
    assert.ok(!html.includes(unsafe));
    const fresh = await open(portable);
    assert.equal(await fresh.locator('#setChoice option').count(),2);
    assert.equal(await fresh.textContent('#setChoice option:checked'),sample.name);
    await fresh.click('.start');
    assert.equal(await fresh.locator('.tile').count(),1);
    await fresh.click('.tile');
    assert.equal(await fresh.textContent('#clue'),unsafe);
    assert.equal(await fresh.evaluate(()=>window.injected),undefined);
    await fresh.keyboard.press('Escape');
    fresh.on('dialog',d=>d.accept());
    await fresh.click('footer .manage');
    await fresh.click('.setRow:last-child button:last-child');
    await fresh.click('#leaveAdmin');
    await fresh.reload();
    assert.equal(await fresh.locator('.tile').count(),1);
    await fresh.click('#reset');
    await fresh.click('#confirm');
    await fresh.click('.start');
    assert.equal(await fresh.locator('.tile').count(),2);
    assert.equal(await fresh.locator('.blank').count(),2);
    assert.equal(await fresh.textContent('#count'),'0 / 2 Fragen');
    await fresh.click('footer .manage');
    const again=join(dir,'neu.html');
    await download(fresh,'#saveHTML',again);
    const reopened=await open(again);
    assert.equal(await reopened.locator('#setChoice option').count(),1);
    assert.equal(await reopened.textContent('#setChoice option:checked'),'Familie');
    await reopened.click('#setup .manage');
    await reopened.click('.setRow button:first-of-type');
    await reopened.fill('#setName','Familienabend');
    await reopened.click('#saveSet');
    await reopened.click('#leaveAdmin');
    assert.equal(await reopened.textContent('#setChoice option:checked'),'Familienabend');
    // Substitute only the native save dialog, retaining the complete write path.
    await reopened.evaluate(()=>{
      window.showSaveFilePicker = async () => ({
        name:'test.html',
        async createWritable() {
          return {
            async write(blob) { window.testHTML = await blob.text(); },
            async close() { window.testClosed = true; }
          };
        }
      });
    });
    await reopened.click('#setup .manage');
    await reopened.click('#saveHTML');
    await reopened.waitForFunction(()=>window.testClosed);
    const saved = await reopened.evaluate(()=>{
      const doc = new DOMParser().parseFromString(window.testHTML,'text/html');
      return JSON.parse(doc.querySelector('#embedded').textContent);
    });
    assert.equal(saved.sets[0].name,'Familienabend');
    reopened.on('dialog',d=>d.accept());
    await reopened.click('.setRow button:last-child');
    await reopened.click('#leaveAdmin');
    assert.ok(await reopened.isDisabled('.start'));
    await reopened.reload();
    assert.ok(await reopened.isDisabled('.start'));
    assert.deepEqual(errors,[]);
    console.log('Set editor, validation, JSON file and paste, deletion, sparse boards and two offline HTML exports passed.');
  } finally {
    await Promise.all(pages.map(p=>p.close()));
    await rm(dir,{recursive:true,force:true});
  }
}
