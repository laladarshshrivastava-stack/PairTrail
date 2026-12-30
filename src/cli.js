#!/usr/bin/env node
import {writeFileSync} from 'node:fs';
import {analyze,suggest,evaluate} from './analysis.js';
import {history,staged} from './git.js';
import {render} from './report.js';

const help = `PairTrail · local Git change analysis
  pairtrail [--repo PATH] [--limit 500] [--min 3] [--max-files 40]
            [--evaluate] [--staged] [--json] [--html FILE]
  --evaluate   hide one path per eligible commit in the newest fifth
  --staged     suggest companions for staged paths
  --json       machine-readable output
  --html FILE  save a self-contained interactive report to a new file`;

try {
  const options = {repo:'.',limit:500,min:3,'max-files':40};
  const args = process.argv.slice(2);
  while (args.length) {
    const flag = args.shift();
    if (flag === '--help' || flag === '-h') {console.log(help); process.exit(0);}
    if (['--json','--staged','--evaluate'].includes(flag)) options[flag.slice(2)] = true;
    else if (['--repo','--html','--limit','--min','--max-files'].includes(flag)) {
      const value = args.shift();
      if (!value || value.startsWith('--')) throw Error('Missing value for '+flag);
      options[flag.slice(2)] = ['--repo','--html'].includes(flag) ? value : Number(value);
    } else throw Error('Unknown option '+flag);
  }
  const commits = history(options.repo,options.limit);
  const result = analyze(commits, {min:options.min,maxFiles:options['max-files']});
  if (options.evaluate) result.evaluation = evaluate(commits,result);
  if (options.staged) {
    result.changes = staged(options.repo);
    result.suggestions = suggest(result,result.changes);
  }
  if (options.html) writeFileSync(options.html,render(result),{flag:'wx'});
  if (options.json) console.log(JSON.stringify(result,null,2));
  else {
    console.log('PairTrail  ·  '+result.total+' commits  ·  '+result.files+' paths  ·  '+result.skipped+' large commits skipped');
    if (result.evaluation) console.log("Top-3 hits: "+result.evaluation.hits+" of "+result.evaluation.trials+" eligible held-out commits");
    const rows = result.suggestions ?? result.edges;
    for (const r of rows.slice(0,15)) {
      const score = (100*(r.confidence ?? r.jaccard)).toFixed(1);
      console.log(score+'%  '+JSON.stringify(r.from ?? r.a)+(options.staged?' → ':' ↔ ')+JSON.stringify(r.path ?? r.b)+'  ('+r.n+' joint commits)');
    }
    if (!rows.length) console.log(options.staged?'No matching staged companions.':'No pairs meet the support threshold. Try a lower --min.');
    if (options.html) console.log('Saved '+JSON.stringify(options.html));
  }
} catch (error) {
  console.error('PairTrail: '+JSON.stringify(error.stderr || error.message));
  process.exitCode = 1;
}
