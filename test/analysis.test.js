import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze,suggest,evaluate} from '../src/analysis.js';
import {render} from '../src/report.js';
import {Script} from 'node:vm';

const input = [['a','a','b'],['b','a'],['a'],['c'],['b','c','d'],[]];
const report = analyze(input,{min:2,maxFiles:2});
test('joint count is per commit and excludes large changes',()=>{
  assert.deepEqual([report.total,report.skipped,report.files],[4,1,3]);
  assert.deepEqual(report.edges,[{a:'a',b:'b',n:2,x:3,y:2,jaccard:2/3,lift:4/3}]);
});
test('direction matters',()=>{
  assert.equal(suggest(report,['a'])[0].confidence,2/3);
  assert.equal(suggest(report,['b'])[0].confidence,1);
});
test('already staged and unknown paths produce no hints',()=>{
  assert.deepEqual(suggest(report,['a','b']),[]);
  assert.deepEqual(suggest(report,['unknown']),[]);
});
test('deduplicate suggestions using strongest evidence',()=>{
  const r=analyze([['a','c'],['a'],['b','c']],{min:1});
  assert.deepEqual(suggest(r,['a','b']).map(x=>x.from),['b']);
});
test('minimum support and empty history',()=>{
  assert.deepEqual(analyze(input).edges,[]);
  assert.equal(analyze([]).total,0);
});
test('invalid bounds',()=>{
  for(const opts of [{maxFiles:1},{min:0},{min:2.5},{maxFiles:201}])assert.throws(()=>analyze([],opts));
});
test('holdout excludes newest commits from training',()=>{
  const old=Array(8).fill(['x','y']);
  const result=evaluate([['a','b'],['x','y'],...old],{min:1});
  assert.deepEqual(result,{trials:2,hits:1,covered:1,train:8});
});
test('script-like filenames cannot terminate embedded data',()=>{
  const html=render(analyze([['</script><script>alert(1)</script>','$&']],{min:1}));
  assert.equal(html.match(/<\/script>/g).length,1);
  new Script(html.split('<script>')[1].split('</script>')[0]);
});
