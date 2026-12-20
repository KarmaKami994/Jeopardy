import {currentSet, originalSet, initSets} from './admin.js';
import {makeBoard, validateSet} from './sets.js';
import {icon, badges} from './icons.js';
import {startWinter} from './winter.js';

const el = id => document.getElementById(id);
const create = (tag, parent, content, className) => {
  const node = document.createElement(tag);
  if (content != null) node.textContent = content;
  if (className) node.className = className;
  parent.append(node);
  return node;
};
document.querySelectorAll('[data-icon]').forEach(node => node.innerHTML = icon(node.dataset.icon));
let boardData, cards;
const key = originalSet ? 'meyers-christmas-2' : 'meyers-game:' + location.pathname + ':' +
  JSON.parse(el('embedded').textContent).revision;
let names = ['Team Alpha','Team Beta','Team Gamma','Team Delta','Team Epsilon'];
let game, openCard, timer, sound = true, audio;
const history = [];

function save() {
  try {
    localStorage.setItem(key, JSON.stringify({game, sound}));
  } catch { /* Private browsing can disable storage. */ }
}

function updateSound() {
  el('sound').innerHTML = icon(sound ? 'sound' : 'mute');
  el('sound').setAttribute('aria-pressed', sound);
}

// Short tactile UI effects, generated locally.
function effect(type) {
  if (!sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const [frequency, end, length] = {
      tap:[760,370,.06], correct:[500,1060,.17], wrong:[190,65,.23],
      double:[300,1380,.27], tick:[1100,900,.04], timeout:[375,100,.36]
    }[type];
    const now = audio.currentTime;
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type === 'wrong' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(frequency, now);
    osc.frequency.exponentialRampToValueAtTime(end, now + length);
    gain.gain.setValueAtTime(.12, now);
    gain.gain.exponentialRampToValueAtTime(.0001, now + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + length);
  } catch { /* Sound is optional. */ }
}

function badge(parent, i) {
  const symbol = create('span', parent, null, 'badge badge' + i);
  symbol.innerHTML = icon(badges[i]);
}
function editTeams() {
  const list = el('teams');
  list.replaceChildren();
  names.forEach((name, i) => {
    const row = create('div', list, null, 'team');
    badge(row, i);
    const input = create('input', row);
    input.value = name;
    input.maxLength = 30;
    input.placeholder = 'Team ' + (i + 1);
    input.setAttribute('aria-label', 'Name von Team ' + (i + 1));
    input.oninput = () => names[i] = input.value;
    if (names.length > 2) {
      const remove = create('button', row);
      remove.type = 'button';
      remove.innerHTML = icon('x');
      remove.setAttribute('aria-label', 'Team ' + (i + 1) + ' entfernen');
      remove.onclick = () => {
        names.splice(i, 1);
        editTeams();
      };
    }
  });
  if (names.length < 6) {
    const add = create('button', list, null, 'add');
    add.type = 'button';
    add.innerHTML = icon('plus') + 'Team hinzufügen';
    add.onclick = () => {
      names.push('');
      editTeams();
      list.querySelector('.team:last-of-type input').focus();
    };
  }
}

for (const time of [0,15,30,45,60]) {
  const label = create('label', el('times'));
  const radio = create('input', label);
  radio.type = 'radio';
  radio.name = 'time';
  radio.value = time;
  radio.checked = time === 30;
  create('span', label, time ? time + ' Sek.' : 'Ohne');
}
el('settings').onsubmit = event => {
  event.preventDefault();
  if (!currentSet()) return;
  boardData = makeBoard(currentSet());
  cards = boardData.cards;
  const slots = cards.map((_, i) => i);
  const draw = () => slots.splice(Math.floor(Math.random() * slots.length), 1)[0];
  game = {
    set:currentSet(),
    teams:names.map((name,i) => ({name:name.trim() || 'Team ' + (i+1), score:0, right:0, wrong:0, won:0, lost:0})),
    current:0, done:[], kids:el('kids').checked, time:Number(new FormData(event.target).get('time')),
    doubles:el('doubles').checked ? Array.from({length:Math.min(cards.length,2)},draw) : []
  };
  history.length = 0;
  effect('tap');
  save();
  render();
};

function render() {
  el('setup').hidden = !!game;
  el('game').hidden = !game;
  document.body.classList.toggle('playing', !!game);
  if (!game) return editTeams();
  const {teams, current, done} = game;
  const scores = el('scores');
  scores.replaceChildren();
  teams.forEach((team, i) => {
    const row = create('div', scores, null, 'score' + (i === current ? ' active' : ''));
    badge(row,i);
    const label = create('span', row, team.name);
    label.title = team.name;
    create('b', row, team.score);
    create('small', row, '✓ ' + team.right + '   × ' + team.wrong);
  });
  el('boardKids').checked = game.kids;
  el('turn').textContent = done.length === cards.length ? 'Spiel beendet' : 'Am Zug · ' + teams[current].name;
  el('progress').max = cards.length;
  el('progress').value = done.length;
  el('count').textContent = done.length + ' / ' + cards.length + ' Fragen';
  el('undo').disabled = !history.length;
  const board = el('board');
  const {categories,cells} = boardData;
  board.replaceChildren();
  board.style.setProperty('--columns', categories.length);
  board.style.setProperty('--rows', cells.length/categories.length);
  categories.forEach(category => create('div', board, category, 'category'));
  cells.forEach(i => {
    if (i === null) {
      create('div',board,null,'blank').setAttribute('aria-hidden','true');
      return;
    }
    const card = cards[i];
    const button = create('button', board, card.points, 'tile');
    button.disabled = done.includes(i);
    if (button.disabled) button.innerHTML = icon(game.doubles.includes(i) ? 'star' : 'check');
    button.setAttribute('aria-label', card.category + ', ' + card.points + ' Punkte' + (button.disabled ? ', beantwortet' : ''));
    button.onclick = () => showQuestion(i);
  });
}

function runTimer() {
  el('clock').hidden = !game.time;
  if (!game.time) return;
  const end = Date.now() + game.time * 1000;
  let last;
  const tick = () => {
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    if (last === left) return;
    last = left;
    el('seconds').textContent = left;
    el('clock').style.setProperty('--remaining', (360 * left / game.time) + 'deg');
    el('clock').classList.toggle('danger', left <= 5);
    if (left <= 5) effect(left ? 'tick' : 'timeout');
    if (!left) clearInterval(timer);
  };
  timer = setInterval(tick, 200);
  tick();
}

function showQuestion(i) {
  openCard = i;
  const card = cards[i], double = game.doubles.includes(i);
  el('category').textContent = card.category + ' · ' + game.teams[game.current].name;
  el('points').textContent = (double ? 'Daily Double · ' : '') + card.points * (double ? 2 : 1) + ' Punkte';
  el('clue').textContent = card.question;
  el('answer').textContent = card.answer;
  el('judge').hidden = false;
  el('answer').hidden = el('reveal').hidden = el('next').hidden = true;
  el('question').showModal();
  effect(double ? 'double' : 'tap');
  runTimer();
}
function judge(correct) {
  if (game.done.includes(openCard)) return;
  history.push(JSON.stringify(game));
  if (history.length > 15) history.shift();
  const points = cards[openCard].points * (game.doubles.includes(openCard) ? 2 : 1);
  const team = game.teams[game.current];
  clearInterval(timer);
  if (correct) {
    team.score += points;
    team.won += points;
    team.right++;
    game.done.push(openCard);
    el('clock').hidden = el('judge').hidden = true;
    el('reveal').hidden = false;
    el('reveal').focus();
  } else {
    team.wrong++;
    if (!game.kids) {
      team.score -= points;
      team.lost += points;
    }
    el('question').close();
  }
  game.current = (game.current + 1) % game.teams.length;
  effect(correct ? 'correct' : 'wrong');
  save();
  render();
}
el('correct').onclick = () => judge(true);
el('wrong').onclick = () => judge(false);
el('reveal').onclick = () => {
  el('reveal').hidden = true;
  el('next').hidden = el('answer').hidden = false;
  el('next').focus();
};
el('question').onclose = () => {
  clearInterval(timer);
  if (game.done.length === cards.length) report('ranking');
};
el('undo').onclick = () => {
  if (!history.length) return;
  const kids = game.kids;
  game = JSON.parse(history.pop());
  game.kids = kids;
  save();
  render();
};
el('boardKids').onchange = event => {
  game.kids = event.target.checked;
  save();
};

function report(type) {
  const reset = type === 'reset', stats = type === 'stats';
  el('emblem').innerHTML = icon(reset ? 'reset' : stats ? 'stats' : 'cup');
  el('infoTitle').textContent = reset ? 'Neues Spiel?' : stats ? 'Statistiken' :
    game.done.length === cards.length ? 'Endstand' : 'Rangliste';
  const details = el('details');
  details.replaceChildren();
  if (reset) {
    create('p', details, 'Der aktuelle Spielstand geht verloren. Die Teamnamen und Einstellungen bleiben erhalten.');
  } else {
    create('p', details, game.done.length + ' von ' + cards.length + ' Fragen beantwortet');
    const sorted = game.teams.map((team, i) => ({...team, i}));
    if (!stats) sorted.sort((a,b) => b.score - a.score);
    sorted.forEach((team, i) => {
      const row = create('div', details, null, 'entry');
      if (!stats) create('strong', row, (sorted.findIndex(t => t.score === team.score) + 1) + '.');
      badge(row, team.i);
      create('b', row, team.name);
      create('strong', row, team.score + ' Pkt.');
      if (stats) {
        const percent = Math.round(100 * team.right / (team.right + team.wrong || 1));
        create('small', row, team.right + ' richtig · ' + team.wrong + ' falsch · ' + percent + ' Trefferquote · +' + team.won + ' / −' + team.lost + ' Pkt.');
      }
    });
  }
  el('confirm').hidden = stats || (!reset && game.done.length < cards.length);
  el('confirm').onclick = reset ? resetGame : () => report('reset');
  el('back').textContent = reset ? 'Abbrechen' : 'Zurück zum Spiel';
  if (!el('info').open) el('info').showModal();
  el('back').focus();
}
function resetGame() {
  names = game.teams.map(team => team.name);
  el('kids').checked = game.kids;
  el('doubles').checked = !!game.doubles.length;
  el('settings').elements.time.value = game.time;
  el('info').close();
  game = null;
  save();
  render();
}
for (const type of ['ranking','stats','reset']) el(type).onclick = () => report(type);
document.querySelectorAll('.close').forEach(button => button.onclick = () => button.closest('dialog').close());
el('sound').onclick = () => {
  sound = !sound;
  updateSound();
  save();
  effect('tap');
};
el('screen').hidden = !document.fullscreenEnabled;
el('screen').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
};
document.onfullscreenchange = () => el('screen').innerHTML = icon(document.fullscreenElement ? 'shrink' : 'expand');
document.addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target.matches('input,textarea,select') || el('admin').open) return;
  if (event.key.toLowerCase() === 'f' && document.fullscreenEnabled) el('screen').click();
  if (event.key.toLowerCase() === 'z' && game && !document.querySelector('dialog[open]')) el('undo').click();
});

initSets();
try {
  const saved = JSON.parse(localStorage.getItem(key));
  sound = saved?.sound ?? true;
  if (saved?.game?.teams?.length) {
    saved.game.set = validateSet(saved.game.set || originalSet);
    boardData = makeBoard(saved.game.set);
    cards = boardData.cards;
    if (saved.game.done.every(i => cards[i])) game = saved.game;
  }
} catch { /* Start without a saved game. */ }
updateSound();
render();
try { startWinter(el('winter')); } catch (error) {
  console.warn('Wintereffekte sind nicht verfügbar.', error);
}
