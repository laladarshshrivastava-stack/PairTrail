import {writeFileSync} from 'node:fs';
import {analyze, suggest, evaluate} from '../src/analysis.js';
import {render} from '../src/report.js';

// Deterministic synthetic transactions. No Git commits are created.
const features = ['cart','checkout','orders','catalog','search','profile','billing','shipping'];
let seed = 603;
function random() {
  seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
  return seed / 4294967296;
}
const transactions = Array.from({length:360},()=>{
  const i = Math.floor(random()*features.length), f = features[i];
  const paths = ['src/'+f+'.ts'];
  if (random()<.89-i*.05) paths.push('test/'+f+'.spec.ts');
  if (random()<.47) paths.push('docs/'+f+'.md');
  if (random()<.29) paths.push('src/'+features[(i+1)%features.length]+'.ts');
  if (random()<.12) paths.push('src/shared.ts');
  return paths;
});
const report = analyze(transactions);
report.demo = true;
report.changes = ['src/checkout.ts'];
report.suggestions = suggest(report,report.changes);
report.evaluation = evaluate(transactions);
writeFileSync('PairTrail-Demo.html',render(report),{flag:'wx'});
console.log(report.edges.length,'pairs',report.evaluation);
