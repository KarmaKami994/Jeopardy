import { build } from 'esbuild';
import {categories, questions} from './src/questions.js';
import {encodeLibrary, validateSet} from './src/sets.js';
import { readFileSync, writeFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
const encode = path => readFileSync(path).toString('base64');
const fonts = [
  ['Cinzel', '@fontsource/cinzel', 'cinzel-latin-900-normal', '900'],
  ['Nunito', '@fontsource-variable/nunito-sans', 'nunito-sans-latin-wght-normal', '200 1000']
];
const licenses = ['three', ...fonts.map(font => font[1])].map(
  dep => read('node_modules/' + dep + '/LICENSE')
).join('\n');
const css = fonts.map(([family, dep, file, weight]) =>
  '@font-face{font-family:' + family + ';font-weight:' + weight +
  ';src:url(data:font/woff2;base64,' + encode('node_modules/' + dep + '/files/' + file + '.woff2') + ')}'
).join('\n') + '\n' + read('src/styles.css').replace('winter.webp','data:image/webp;base64,' + encode('src/winter.webp'))
  + '\n' + read('src/admin.css');

const template = read('src/page.html').replace('<!--LICENSES-->', () => '<!--\n' + licenses + '\n-->');
const {outputFiles} = await build({
  define: { PAGE_TEMPLATE: JSON.stringify(template) },
  entryPoints: ['src/game.js'], bundle: true, write: false, minify: true,
  legalComments: 'inline', target: 'es2020', charset: 'utf8'
});
const original = validateSet({
  name:'Originalrunde', categories:categories.map(name => ({name, questions:questions[name]}))
});
const family = validateSet(JSON.parse(read('wissen-ist-glueckssache.json')));
const page = template
  .replace('/*SETS*/', () => encodeLibrary({
    revision:'wissen-2026', previousRevision:'original', selected:1, sets:[original,family]
  }))
  .replace('/*STYLE*/', () => css)
  .replace('/*SCRIPT*/', () => outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));
writeFileSync('index.html', page);
console.log('index.html  ' + Math.round(Buffer.byteLength(page) / 1024) + ' KiB');
