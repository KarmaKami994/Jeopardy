import {icon} from './icons.js';
import example from '../vorlage.json';
import {validateSet, values, maxCategories, encodeLibrary} from './sets.js';

const el = id => document.getElementById(id);
const dialog = el('admin');
const embedded = JSON.parse(el('embedded').textContent);
const libraryKey = 'meyers-sets:' + location.pathname;
let sets = embedded.sets, selected = embedded.selected, revisions = [embedded.revision];
let draft, editing, active, dirty, temporary = false;
export const currentSet = () => sets[selected];
export const originalSet = embedded.previousRevision === 'original' ? embedded.sets[0] : null;

function feedback(message = '', error = false) {
  const node = el('feedback');
  node.textContent = message;
  node.hidden = !message;
  node.classList.toggle('warning',error);
  if (message) node.scrollIntoView({block:'nearest'});
}

function download(blob,filename) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),30000);
}
function exportJSON(set) {
  download(new Blob([JSON.stringify(set,null,2)],{type:'application/json'}),
    set.name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').slice(0,100) + '.json');
}

// Use the clean page template, never live form fields, team names or game state.
function portableGame(revision) {
  const html = PAGE_TEMPLATE.replace(/\/\*(STYLE|SCRIPT|SETS)\*\//g, (_,part) => {
    if (part === 'SETS') return encodeLibrary({revision,sets,selected});
    return el(part === 'STYLE' ? 'theme' : 'app').textContent;
  });
  return new Blob([html],{type:'text/html;charset=utf-8'});
}
async function saveHTML() {
  const name = 'Meyers Christmas Jeopardy.html';
  const revision = crypto.randomUUID();
  const file = portableGame(revision);
  if (!window.showSaveFilePicker) {
    download(file,name);
    feedback('Download gestartet. Öffne künftig die neue HTML-Datei.');
    return;
  }
  try {
    const handle = await window.showSaveFilePicker({
      suggestedName:name, types:[{description:'Spiel als HTML',accept:{'text/html':['.html']}}]
    });
    const target = await handle.createWritable();
    await target.write(file);
    await target.close();
    // The file picker can replace the open file or save a separate copy.
    revisions.push(revision);
    persist();
    feedback('Alle Sets in „' + handle.name + '“ gespeichert.');
  } catch (error) {
    if (error.name === 'AbortError') return;
    download(file,name);
    feedback('Direktes Speichern war nicht möglich. Eine HTML-Kopie wird heruntergeladen.');
  }
}

function persist() {
  try {
    localStorage.setItem(libraryKey,JSON.stringify({sets,selected,revisions}));
    temporary = false;
  } catch { temporary = true; }
  el('storageHint').textContent = temporary
    ? 'Nur für diesen Tab verfügbar. Speichere die HTML-Datei vor dem Schliessen.'
    : 'Änderungen bleiben im Browser. Speichere die HTML-Datei, um alle Sets mitzunehmen.';
}

function refreshPicker() {
  const choice = el('setChoice');
  choice.replaceChildren();
  sets.forEach((set,i) => choice.add(new Option(set.name,i)));
  if (!sets.length) choice.add(new Option('Im Admin ein Set anlegen',''));
  choice.value = sets.length ? selected : '';
  choice.disabled = !sets.length;
  document.querySelector('.start').disabled = !sets.length;
}
function view(id,title) {
  for (const section of ['library','editor','importer']) el(section).hidden = section !== id;
  el('adminTitle').textContent = title;
  feedback();
  dialog.scrollTop = 0;
}
function rowButton(parent, action, label, hint, click) {
  const button = document.createElement('button');
  button.innerHTML = icon(action);
  if (label) button.append(label);
  button.title = hint;
  button.setAttribute('aria-label',hint);
  button.onclick = click;
  parent.append(button);
}
function library(message) {
  dirty = false;
  draft = null;
  view('library','Fragensets');
  el('nextRound').hidden = el('game').hidden;
  const list = el('setList');
  list.replaceChildren();
  if (!sets.length) list.textContent = 'Noch keine Sets. Erstelle ein Set oder importiere eine JSON-Datei.';
  sets.forEach((set,i) => {
    const row = document.createElement('div');
    row.className = 'setRow';
    const desc = document.createElement('div');
    const count = set.categories.reduce((n,c) => n+c.questions.length,0);
    const info = document.createElement('small');
    info.textContent = set.categories.length + (set.categories.length === 1 ? ' Kategorie' : ' Kategorien')
      + ' · ' + count + (count === 1 ? ' Frage' : ' Fragen');
    desc.append(set.name,info);
    row.append(desc);
    rowButton(row,'edit','Bearbeiten',set.name + ' bearbeiten',() => edit(i));
    rowButton(row,'download','','JSON exportieren · ' + set.name,() => exportJSON(set));
    rowButton(row,'trash','','Set löschen · ' + set.name,() => {
      if (!confirm('Set „' + set.name + '“ löschen?')) return;
      sets.splice(i,1);
      if (selected > i || selected >= sets.length) selected = Math.max(0,selected-1);
      commit('Set gelöscht.');
    });
    list.append(row);
  });
  feedback(message);
}
function commit(message) {
  persist();
  refreshPicker();
  library(message);
}
function blankCategory() {
  return {name:'',questions:values.map(points => ({points,question:'',answer:''}))};
}
function edit(i) {
  editing = i;
  dirty = false;
  draft = i === -1 ? {name:'',categories:[blankCategory()]} : {
    name:sets[i].name,
    categories:sets[i].categories.map(c => ({
      name:c.name, questions:blankCategory().questions.map(q => ({...q,...c.questions.find(x => x.points === q.points)}))
    }))
  };
  view('editor',i === -1 ? 'Neues Set' : 'Set bearbeiten');
  el('setName').value = draft.name;
  showCategory(0);
  el('setName').focus();
}
function tabTitle(i) {
  return draft.categories[i].name.trim() || 'Kategorie ' + (i+1);
}
function showCategory(i) {
  active = i;
  const category = draft.categories[i], tabs = el('categoryTabs');
  tabs.replaceChildren();
  draft.categories.forEach((c,index) => {
    const button = document.createElement('button');
    button.textContent = tabTitle(index);
    button.setAttribute('aria-pressed',index === i);
    button.onclick = () => showCategory(index);
    tabs.append(button);
  });
  const tab = tabs.children[i];
  tabs.scrollLeft = tab.offsetLeft - tabs.offsetLeft - (tabs.clientWidth-tab.offsetWidth)/2;
  el('categoryCount').textContent = 'Kategorien · ' + draft.categories.length + ' / ' + maxCategories;
  el('addCategory').disabled = draft.categories.length >= maxCategories;
  el('deleteCategory').disabled = draft.categories.length === 1;
  el('categoryName').value = category.name;
  const slots = el('slots');
  slots.replaceChildren();
  for (const entry of category.questions) {
    const row = document.createElement('div');
    const points = document.createElement('b');
    points.textContent = entry.points;
    row.append(points);
    for (const [field,title] of [['question','Frage'],['answer','Antwort']]) {
      const input = document.createElement('textarea');
      input.placeholder = title;
      input.setAttribute('aria-label',title + ' für ' + entry.points + ' Punkte');
      input.rows = 2;
      input.value = entry[field];
      input.oninput = () => entry[field] = input.value;
      row.append(input);
    }
    slots.append(row);
  }
}
el('editor').oninput = () => { dirty = true; feedback(); };
el('categoryName').oninput = event => {
  draft.categories[active].name = event.target.value;
  el('categoryTabs').children[active].textContent = tabTitle(active);
};
el('addCategory').onclick = () => {
  if (draft.categories.length >= maxCategories) return;
  draft.categories.push(blankCategory());
  dirty = true;
  showCategory(draft.categories.length-1);
  el('categoryName').focus();
};
el('deleteCategory').onclick = () => {
  if (draft.categories.length === 1 || !confirm('„' + tabTitle(active) + '“ mit allen Fragen entfernen?')) return;
  draft.categories.splice(active,1);
  dirty = true;
  showCategory(Math.min(active,draft.categories.length-1));
};
function exists(name,except) {
  return sets.some((s,i) => i !== except && s.name.toLowerCase() === name.toLowerCase());
}
el('saveSet').onclick = () => {
  try {
    const set = validateSet({
      name:el('setName').value,
      categories:draft.categories.map(c => ({
        name:c.name, questions:c.questions.filter(q => q.question.trim() || q.answer.trim())
      }))
    });
    if (exists(set.name,editing)) throw Error('Dieser Set-Name ist bereits vergeben.');
    selected = editing < 0 ? sets.length : editing;
    sets[selected] = set;
    commit('„' + set.name + '“ ist für die nächste Runde ausgewählt.');
  } catch (error) { feedback(error.message,true); }
};

el('importSet').onclick = () => {
  view('importer','JSON importieren');
  el('jsonText').value = '';
  dirty = false;
};
el('chooseFile').onclick = () => el('jsonFile').click();
el('jsonFile').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    el('jsonText').value = await file.text();
    dirty = true;
    feedback('„' + file.name + '“ geladen. Bestätige mit „Set importieren“.');
  } catch { feedback('Datei konnte nicht gelesen werden.',true); }
};
el('example').onclick = () => exportJSON(example);
el('jsonText').oninput = () => { dirty = !!el('jsonText').value; feedback(); };
el('readJson').onclick = () => {
  try {
    const set = validateSet(JSON.parse(el('jsonText').value.trim()));
    const name = set.name;
    for (let n=2; exists(set.name); n++) set.name = name + ' (' + n + ')';
    selected = sets.push(set)-1;
    el('jsonText').value = '';
    commit('„' + set.name + '“ importiert und ausgewählt.');
  } catch (error) {
    feedback(error instanceof SyntaxError ? 'Ungültiges JSON. Prüfe das Format anhand der Vorlage.' : error.message,true);
  }
};
function discard() {
  return !dirty || confirm('Ungespeicherte Änderungen verwerfen?');
}
document.querySelectorAll('.cancelAdmin').forEach(button => button.onclick = () => {
  if (discard()) library();
});
el('leaveAdmin').onclick = () => { if (discard()) dialog.close(); };
dialog.oncancel = event => { if (!discard()) event.preventDefault(); };
el('newSet').onclick = () => edit(-1);
el('saveHTML').onclick = saveHTML;
el('setChoice').onchange = event => {
  selected = Number(event.target.value);
  persist();
};
document.querySelectorAll('.manage').forEach(button => button.onclick = () => {
  library();
  dialog.showModal();
});

export function initSets() {
  try {
    const cached = JSON.parse(localStorage.getItem(libraryKey));
    if (cached?.revisions.includes(embedded.revision)) {
      sets = cached.sets.map(validateSet);
      selected = sets[cached.selected] ? cached.selected : 0;
      revisions = cached.revisions;
    } else if (embedded.previousRevision && cached?.revisions.includes(embedded.previousRevision)) {
      // Add the new round once, preserving custom sets and previous deletions.
      const family = embedded.sets[embedded.selected];
      sets = cached.sets.map(validateSet);
      selected = sets.findIndex(set => JSON.stringify(set) === JSON.stringify(family));
      if (selected < 0) {
        const name = family.name;
        for (let n=2; exists(family.name); n++) family.name = name + ' (' + n + ')';
        selected = sets.push(family) - 1;
      }
      revisions = [...cached.revisions,embedded.revision];
    }
  } catch { /* The embedded library also works with storage disabled. */ }
  persist();
  refreshPicker();
}
