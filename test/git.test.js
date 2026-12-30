import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {history, staged} from '../src/git.js';

const cliPath=fileURLToPath(new URL('../src/cli.js',import.meta.url));
function fixture(t){
  const cwd=mkdtempSync(join(tmpdir(),'pairtrail-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  const run=(command,...args)=>execFileSync(command,args,{cwd,encoding:'utf8',stdio:'pipe'});
  const git=(...args)=>run('git','-c','user.name=Fixture','-c','user.email=test@example.invalid','-c','commit.gpgsign=false',...args);
  const cli=(...args)=>run(process.execPath,cliPath,...args);
  git('init','-q','-b','main');
  const files=['a file.js','b\nline.js','café'];
  for(let i=0;i<4;i++){
    for(const f of files)writeFileSync(join(cwd,f),String(i));
    git('add','.');git('commit','-qm','fixture');
  }
  writeFileSync(join(cwd,files[0]),'new');git('add','.');
  return {cwd,git,files,cli};
}
test('real Git history handles spaces, Unicode, newlines and limits',t=>{
  const {cwd,files,git}=fixture(t);
  assert.deepEqual(history(cwd,2),[files,files]);
  git('commit','--allow-empty','-qm','staged');
  git('commit','--allow-empty','-qm','empty');
  assert.deepEqual(history(cwd,3),[[],[files[0]],files]);
});
test('staged CLI JSON and report agree',t=>{
  const {cwd,cli,files}=fixture(t);
  assert.deepEqual(staged(cwd),[files[0]]);
  const result=JSON.parse(cli('--staged','--json','--html','report.html','--evaluate'));
  assert.equal(result.suggestions.length,2);
  assert.equal(result.total,4);
  assert.ok(readFileSync(join(cwd,'report.html'),'utf8').includes('PairTrail'));
  assert.throws(()=>cli('--html','report.html'));
});
test('bad flags fail with a nonzero status',t=>{
  const {cli}=fixture(t);
  for(const args of [['--invalid'],['--limit','0'],['--min'],['--max-files','999']])assert.throws(()=>cli(...args));
});
