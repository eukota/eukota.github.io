// Loads the calculator's inline <script> into a vm sandbox, minus the DOM event wiring,
// so the pricing and STL code can be tested without a browser.
const fs = require('fs'), path = require('path'), vm = require('vm');
const HTML = path.join(__dirname, '../../docs/tools/3d-print-calculator.html');

module.exports = function load() {
  const html = fs.readFileSync(HTML, 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  let src = scripts.sort((a, b) => b.length - a.length)[0];
  src = src.slice(0, src.indexOf('/* ---------- Events'));
  src += `
;renderParts=()=>{};   // no DOM in tests
globalThis.__t={quote,partRows,autoLaborMin,extraLaborMin,attendMin,estimate,parseSTL,parseSliced,applySliced,hoursFrom,makePart,defaults,
  setParts:x=>{parts=x},getParts:()=>parts,getSettings:()=>settings,resetSettings:()=>{settings={...defaults}}};`;
  const sandbox = { location: { search: '' }, document: { querySelector: () => null, querySelectorAll: () => [] },
    TextDecoder, DataView, console, URLSearchParams, Blob, Response, DecompressionStream };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox, { filename: 'calculator-inline-script' });
  return sandbox.__t;
};
