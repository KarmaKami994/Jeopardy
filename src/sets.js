export const values = [100,200,300,400,500];
export const maxCategories = 7;

// Build fresh objects so the JSON format is the same for manual entry and imports.
export function validateSet(raw) {
  const text = (value, label) => {
    if (typeof value !== 'string' || !value.trim()) throw Error(label + ' fehlt.');
    return value.trim();
  };
  const name = text(raw?.name, 'Der Set-Name (name)');
  if (!Array.isArray(raw.categories) || !raw.categories.length || raw.categories.length > maxCategories)
    throw Error('Ein Set braucht 1 bis 7 Kategorien (categories).');
  const seen = new Set();
  const categories = raw.categories.map((category,i) => {
    const title = text(category?.name, 'Der Name von Kategorie ' + (i+1));
    const key = title.toLowerCase();
    if (seen.has(key)) throw Error('Die Kategorie „' + title + '“ kommt doppelt vor.');
    seen.add(key);
    const entries = category.questions;
    if (!Array.isArray(entries) || !entries.length || entries.length > values.length)
      throw Error('„' + title + '“ braucht 1 bis 5 Fragen (questions).');
    const used = new Set();
    const questions = entries.map(item => {
      const points = item?.points;
      if (!values.includes(points)) throw Error('„' + title + '“ erlaubt nur 100, 200, 300, 400 oder 500 Punkte als Zahl.');
      const slot = '„' + title + '“ · ' + points + ' Punkte';
      if (used.has(points)) throw Error(slot + ' sind doppelt belegt.');
      used.add(points);
      return {points, question:text(item.question,slot + ' · Frage'), answer:text(item.answer,slot + ' · Antwort')};
    });
    return {name:title, questions:questions.sort((a,b) => a.points-b.points)};
  });
  return {name, categories};
}

// Escape HTML script boundaries even inside a JSON string.
export function encodeLibrary(data) {
  return JSON.stringify(data).replaceAll('<','\\u003c');
}

export function makeBoard(set) {
  const categories = set.categories.map(category => category.name);
  const cards = [], cells = [];
  for (const points of values) {
    const row = set.categories.map(category => category.questions.find(q => q.points === points));
    if (!row.some(Boolean)) continue;
    row.forEach((q,i) => cells.push(q ? cards.push({...q,category:categories[i]}) - 1 : null));
  }
  return {categories,cards,cells};
}
