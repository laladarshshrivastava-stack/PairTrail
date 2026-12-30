import {readFileSync} from 'node:fs';
export function render(data) {
  const template = readFileSync(new URL('./report.html',import.meta.url),'utf8');
  return template.replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c'));
}
