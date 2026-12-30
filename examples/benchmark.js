import {performance} from 'node:perf_hooks';
import {analyze,suggest} from '../src/analysis.js';

const commits = Array.from({length:10000},(_,i)=>{
  const feature = i%500;
  return ['src/'+feature,'test/'+feature,'docs/'+feature,'src/common/'+i%17,'lib/'+i%29];
});
const start=performance.now();
const result=analyze(commits);
const elapsed=performance.now()-start;
const predictions=suggest(result,['src/20']);
console.log(JSON.stringify({node:process.version, synthetic:true, commits:result.total,
  paths:result.files, pairs:result.edges.length, analysisMs:Math.round(elapsed),
  suggestions:predictions.length},null,2));
