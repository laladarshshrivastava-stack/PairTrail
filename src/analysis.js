// Each transaction is a commit. A path counts at most once per transaction.
export function analyze(commits, {min = 3, maxFiles = 40} = {}) {
  if (![min,maxFiles].every(Number.isSafeInteger) || min < 1 || maxFiles < 2 || maxFiles > 200)
    throw new RangeError('Expected positive min and maxFiles between 2 and 200');
  const counts = new Map(), pairs = new Map();
  let total = 0, skipped = 0;
  for (const paths of commits) {
    const files = [...new Set(paths)].sort();
    if (!files.length) continue;
    if (files.length > maxFiles) { skipped++; continue; }
    total++;
    for (let i = 0; i < files.length; i++) {
      const a = files[i];
      counts.set(a, (counts.get(a) || 0) + 1);
      if (!pairs.has(a)) pairs.set(a, new Map());
      const row = pairs.get(a);
      for (const b of files.slice(i + 1)) row.set(b, (row.get(b) || 0) + 1);
    }
  }
  const edges = [];
  for (const [a,row] of pairs) for (const [b,n] of row) {
    if (n < min) continue;
    const x = counts.get(a), y = counts.get(b);
    edges.push({a,b,n,x,y, jaccard:n/(x+y-n), lift:n*total/(x*y)});
  }
  edges.sort((p,q)=> q.jaccard-p.jaccard || q.n-p.n || compare(p.a,q.a) || compare(p.b,q.b));
  return {total, skipped, files:counts.size, min, maxFiles, edges};
}

const compare = (a,b) => a < b ? -1 : a > b ? 1 : 0;

export function suggest(report, changes) {
  const seen = new Set(changes), best = new Map();
  for (const {a,b,n,x,y,lift} of report.edges) {
    if (seen.has(a) === seen.has(b)) continue;
    const [from,path,count] = seen.has(a) ? [a,b,x] : [b,a,y];
    const candidate = {from,path,n,count,confidence:n/count,lift};
    const prev = best.get(path);
    if (!prev || prev.confidence < candidate.confidence ||
        (prev.confidence === candidate.confidence && prev.n < n)) best.set(path,candidate);
  }
  return [...best.values()].sort((p,q)=>q.confidence-p.confidence || q.n-p.n || compare(p.path,q.path));
}

// Commits arrive newest first. Train once on the older partition.
export function evaluate(commits, options = {}) {
  const size = Math.floor(commits.length / 5);
  const training = analyze(commits.slice(size), options);
  let trials = 0, hits = 0, covered = 0;
  for (const paths of commits.slice(0,size)) {
    const files = [...new Set(paths)].sort();
    if (files.length < 2 || files.length > training.maxFiles) continue;
    const [target] = files.splice(trials % files.length,1);
    const guesses = suggest(training,files);
    trials++;
    if (guesses.length) covered++;
    if (guesses.slice(0,3).some(g => g.path === target)) hits++;
  }
  return {trials, hits, covered, train:training.total};
}
