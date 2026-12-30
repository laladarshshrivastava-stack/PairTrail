import {execFileSync} from 'node:child_process';

function git(cwd, args) {
  return execFileSync('git',['--no-pager', ...args], {
    cwd, encoding:'utf8', maxBuffer:64*1024*1024, stdio:['ignore','pipe','pipe']
  });
}

// A doubled NUL separates records. Only the first path has a Git formatting newline.
export function parseLog(raw) {
  return raw.slice(1).split('\0\0').filter(Boolean).map(record => {
    const [, ...files] = record.split('\0');
    if (files.length) files[0] = files[0].replace(/^\n/, '');
    return files.filter(Boolean);
  });
}
export function history(cwd, limit) {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 10000) throw Error('Limit must be 1–10000');
  return parseLog(git(cwd, ['log','--no-merges','--no-renames','--no-ext-diff',
    '--format=%x00%H','--name-only','-z','-n',String(limit),'HEAD','--']));
}
export function staged(cwd) {
  return git(cwd,['diff','--cached','--no-renames','--no-ext-diff','--name-only','-z','--']).split('\0').filter(Boolean);
}
