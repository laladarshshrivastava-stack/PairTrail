import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {render} from '../src/report.js';
import {analyze,suggest,evaluate} from '../src/analysis.js';

// Lightweight DOM double for the report's event logic. No layout engine involved.
class Element {
  children=[]; style={}; classList={toggle(){}};
  append(...items){this.children.push(...items);}
  replaceChildren(...items){this.children=items;}
  scrollIntoView(){}
  setAttribute(key,value){this[key]=value;}
}
function mount(input){
  const report=analyze(input,{min:1});
  report.changes=['a'];report.suggestions=suggest(report,['a']);
  report.evaluation=evaluate(input,{min:1});
  const elements=new Map();
  const get=id=>{
    if(!elements.has(id)) elements.set(id,Object.assign(new Element(),{value:id==='sort'?'jaccard':''}));
    return elements.get(id);
  };
  const document={createElement:()=>new Element(),getElementById:get};
  runInNewContext(render(report).split('<script>')[1].split('</script>')[0],{document});
  return get;
}
test('report filtering, sorting and matrix selection',()=>{
  const get=mount([['a','b'],['a','c'],['a','b']]);
  assert.equal(get('list').children.length,2);
  get('sort').value='lift';get('sort').onchange();
  get('query').value='c';get('query').oninput();
  assert.equal(get('list').children.length,1);
  get('matrix').children.find(e=>e.onclick).onclick();
  assert.equal(get('list').children.length,2);
  assert.equal(get('detail').children[0].textContent,'a');
});
test('empty report provides useful feedback',()=>{
  const get=mount([]);
  assert.match(get('detail').children[0].textContent,/No matching/);
});
test('selecting a review hint opens the matching pair',()=>{
  const get=mount([['a','b'],['a','c'],['a','b']]);
  get('review').children.at(-1).children.at(-1).onclick();
  assert.equal(get('detail').children[1].textContent,'c');
});
