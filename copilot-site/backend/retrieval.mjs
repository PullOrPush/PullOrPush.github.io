import {readFile} from 'node:fs/promises';
const docs = JSON.parse(await readFile(new URL('./sources.json', import.meta.url), 'utf8'));
const passages = [];
for (const {name, text} of docs) {
  const lines = text.split(/\r?\n/);
  let heading = 'README';
  let start = 0;
  let buffer = '';
  function flush() {
    if (buffer.trim()) passages.push({name, heading, start, text:buffer});
    buffer = '';
  }
  for (const [index,line] of lines.entries()) {
    if (/^#{1,6}\s/.test(line) || buffer.length > 1100) flush();
    if (/^#{1,6}\s/.test(line)) heading = line.replace(/^#+\s*/, '');
    if (!buffer) start = index + 1;
    buffer += line + '\n';
  }
  flush();
}
function terms(input) {
  return [...new Set([...input.toLowerCase().matchAll(/[a-z0-9]+|(?=([\p{Script=Han}]{2}))/gu)].map(m => m[1] || m[0]))];
}
export function retrieve(question, previous) {
  const words = terms(question + ' ' + previous);
  const ranked = passages.map(p => {
    const body = p.text.toLowerCase();
    const title = (p.name + ' ' + p.heading).toLowerCase();
    const score = words.reduce((n,w) => n + Number(body.includes(w)) + 2*Number(title.includes(w)), 0);
    return {...p, score};
  }).sort((a,b) => b.score-a.score);
  const selected = ranked.filter(p => p.score > 0).slice(0,6);
  for (const doc of docs) {
    if (!selected.some(p => p.name === doc.name)) selected.push(passages.find(p => p.name === doc.name));
  }
  return selected.map((p,i) => ({text:p.text, label:'['+(i+1)+'] '+p.name+' · '+p.heading,
    url:'https://github.com/PullOrPush/'+p.name+'/blob/main/README.md#L'+p.start}));
}
