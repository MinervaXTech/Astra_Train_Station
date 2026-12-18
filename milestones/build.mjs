// Run after building the approved M05 game and fetching the published archives.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const release = '.sites-runtime/train-release';
const original = join(release, 'original');
const out = join(release, 'site');
const m02 = join(out,'ep01-m02');
const m03 = join(out,'ep01-m03');
const m04 = join(out,'ep01-m04');
const m05 = join(out,'ep01-m05');
const m05Record = 'milestones/ep01-m05';
const text = file => readFileSync(file, 'utf8');
const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const m01Hash = '5583b88bb696f45f3a40c14809180f9e951f88d48b0df4e867ac0386c65e9d46';
assert.equal(sha(join(original,'index.html')),m01Hash);
const files = ['SHA256SUMS'];
for (const line of text(join(original,'SHA256SUMS')).trim().split('\n')) {
  const [hash,file] = line.split('  ');
  assert.match(file,/^[\w.-]+$/);
  assert.equal(sha(join(original,file)),hash);
  files.push(file);
}
assert.equal(files.length,9);
mkdirSync(join(out,'ep01-m01'),{recursive:true});
for (const file of files) cpSync(join(original,file),join(out,'ep01-m01',file));


const origin = 'https://train.sinkalan.com';
const cards = {
  m01: {
    title: 'Astra Train Station · First playable station',
    description: 'Walk the platform in third person and compare the first draft with the approved Milestone 1 game.',
    alt: 'A character stands beside the train on the original sunset platform.',
  },
  m03: {
    title: 'Astra Train Station · Local train at sunset',
    description: 'Walk beside a Japanese commuter train, listen to the surf and open a passenger door to see the warm interior.',
    alt: 'An open train door casts warm light onto the seaside platform.',
  },
  m05: {
    title: 'Astra Train Station · Scenic train journey',
    description: 'Take a window seat for a sunset ride through the tunnels and along the rocky coast. Watch for the lighthouse on the way back to Astra.',
    alt: 'A lighthouse on a rocky island in the sunset, seen through a train window.',
  },
  m04: {
    title: 'Astra Train Station · Seaside loop and window seats',
    description: 'Board a three-car local train, take a window seat and ride the seaside loop back to the platform.',
    alt: 'A view across the red window seats as the train passes through a tunnel.',
  },
  m02: {
    title: 'Astra Train Station · Seaside station at sunset',
    description: 'Explore a Japanese seaside station in first person. Walk alongside the train and watch the sunset from the platform shelter.',
    alt: 'A train and a seaside shelter frame a sunset over the platform.',
  },
};
mkdirSync(join(out, 'assets'), { recursive: true });
for (const [id, card] of Object.entries(cards)) {
  const source = `milestones/${id}-share.jpg`;
  const path = `assets/${id}-${sha(source).slice(0, 12)}.jpg`;
  cpSync(source, join(out, path));
  card.image = `${origin}/${path}`;
}

// Link preview crawlers need the image URL in the initial HTML, before WebGL starts.
function withPreview(html, path, { title, description, image, alt }) {
  return html.replace('</title>', `</title>
<link rel="canonical" href="${origin}${path}">
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Astra Train Station">
<meta property="og:url" content="${origin}${path}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${image}">
<meta property="og:image:secure_url" content="${image}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="${alt}">`);
}

// Keep the published M02, M03 and M04 games and records byte-for-byte.
function verifyArchive(folder, pinnedSum) {
  assert.equal(sha(join(folder,'SHA256SUMS')),pinnedSum);
  for (const line of text(join(folder,'SHA256SUMS')).trim().split('\n')) {
    const [hash,file] = line.split('  ');
    assert.equal(sha(join(folder,file)),hash);
  }
}
verifyArchive(m02,'3942f3a944fcdc6c7434afca4eecf5276bede3ad039fe4780380e4ec9e35b64f');
verifyArchive(m03,'38432d7b362569b166a2eba5f0efe7a68e5f0bd37bc5f5e1c543ebdb780520a5');

verifyArchive(m04,'273579fd510695b5ed3fb7bed335e616012910b37b0eb9958ea846a7c1fb4c88');

const game = text('dist/index.html');
const asset = game.match(/src="\/(assets\/index-[\w-]+\.js)"/)[1];
const approved = JSON.parse(text(join(m04,'milestone.json')));
const scenic = JSON.parse(text('series/ep01-m05/milestone.json'));
assert.equal(scenic.before_commit,approved.game_commit);
assert.equal(sha(join('dist',asset)),'4b3d375ea3f47d76b9b810ad73e4f6ec91c401a7a70dc5ca9abf989f8f519df1');
mkdirSync(join(m05,'assets'),{recursive:true});
cpSync(join('dist',asset),join(m05,asset));
const gameHTML = game
  .replace('src="/assets/', 'src="./assets/')
  .replace('<title>Astra Train Station · Version 2</title>', '<title>Astra Train Station · Milestone 5</title>');
writeFileSync(join(m05,'game.html'),withPreview(gameHTML, '/ep01-m05/game.html', cards.m05));
cpSync('series/ep01-m05/milestone.json',join(m05,'milestone.json'));
const downloads = ['usage.csv','follow-up.csv'];
for (const file of downloads) cpSync(join(m05Record,file),join(m05,file));
cpSync('series/ep01-m05/after-source.zip',join(m05,'source.zip'));
const m05Checksums = ['game.html',asset,...downloads,'milestone.json','source.zip'].map(file=>sha(join(m05,file))+'  '+file);
writeFileSync(join(m05,'SHA256SUMS'),m05Checksums.join('\n')+'\n');

// Both milestone exports contain plain, unquoted fields.
function readRows(source) {
  const [fields, ...lines] = source.trim().split('\n').map(line => line.split(','));
  return lines.map(values => {
    assert.equal(fields.length, values.length);
    const row = Object.fromEntries(fields.map((name,i) =>
      [name, /^\d+$/.test(values[i]) ? Number(values[i]) : values[i]]));
    assert.equal(row.total, row.cached_input + row.new_input + row.output);
    return row;
  });
}
const data = JSON.parse(text(join(m02,'milestone.json')));
const rows = readRows(text(join(m02,'usage.csv')));
assert.equal(data.total_tokens,6717056);
assert.equal(data.total_tokens, rows.reduce((sum,row) => sum + row.total, 0));

const m03Data = JSON.parse(text(join(m03,'milestone.json')));
const m03Rows = readRows(text(join(m03,'usage.csv')));
assert.equal(m03Data.total_tokens, m03Rows.reduce((sum,row) => sum + row.total, 0));
const m04Rows = readRows(text(join(m04,'usage.csv')));
readRows(text(join(m04,'follow-up.csv')));
assert.equal(approved.total_tokens, m04Rows.reduce((sum,row) => sum + row.total, 0));

const m05Rows = readRows(text(join(m05,'usage.csv')));
const followUp = readRows(text(join(m05,'follow-up.csv')));
assert.equal(m05Rows.length, scenic.last_code_turn);
assert.equal(m05Rows.length+followUp.length, scenic.turns.length);
assert.equal(scenic.total_tokens, m05Rows.reduce((sum,row) => sum + row.total, 0));

const first = JSON.parse(text(join(original,'milestone.json')));
const firstRows = readRows(text(join(original,'usage.csv')));
assert.equal(firstRows.length, first.turns.length);
const firstCode = firstRows.slice(0, first.last_code_turn);
const total = (list, field) => list.reduce((value,r) => value + r[field],0);
assert.equal(total(firstCode,'total'),3655861);
const number = n => n.toLocaleString('en-US');
const time = ms => {
  const seconds = Math.round(ms / 1000);
  const hours = Math.floor(seconds/3600);
  const minutes = Math.floor(seconds/60)%60;
  const duration = minutes+'m '+String(seconds%60).padStart(2,'0')+'s';
  return hours ? hours+'h '+duration : duration;
};
const escapeHTML = str => str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

const elapsed = list => Date.parse(list.at(-1).end_myt) - Date.parse(list[0].start_myt);

function record(id, label, list, included, scope, links) {
  const body = list.map((r,i) => `
    ${i===included.length ? '<tr class="excluded"><th colspan="7">Follow-up checks · excluded from the summary</th></tr>' : ''}
    <tr><th scope="row">${escapeHTML(r.checkpoint ?? first.turns[i])}</th>
    <td>${r.start_myt.slice(11,19)}</td><td>${time(r.duration_ms)}</td>
    <td>${number(r.cached_input)}</td><td>${number(r.new_input)}</td>
    <td>${number(r.output)}</td><td>${number(r.total)}</td></tr>`).join('');
  return `<section class="record" id="record-${id}" aria-labelledby="record-title-${id}" hidden>
    <h3 id="record-title-${id}">${label}</h3>
    <p>${scope}</p>
    <p>Elapsed time ${time(elapsed(included))} · Active time ${time(total(included,'duration_ms'))} · ${total(included,'calls')} model calls</p>
    <div class="scroll" tabindex="0" role="region" aria-label="${label} usage">
      <table>
        <thead><tr><th>Work</th><th>Start · MYT</th><th>Duration</th><th>Cached input</th><th>New input</th><th>Output</th><th>Tokens</th></tr></thead>
        <tbody>${body}</tbody>
        <tfoot><tr><th scope="row" colspan="3">Included in summary</th>
          ${['cached_input','new_input','output','total'].map(key=>`<td>${number(total(included,key))}</td>`).join('')}
        </tr></tfoot>
      </table>
    </div>
    <div class="links">${links.map(([href,name])=>`<a href="${href}">${name}</a>`).join('')}</div>
  </section>`;
}

const records = record('m01', 'M01 · First playable station', firstRows, firstCode,
  'The total covers the first 11 turns through the final code change. Counts include cached input and exclude automated approval reviews.',
  [['usage.csv','Usage CSV'],['milestone.json','Milestone record'],['before-source.zip','Draft source'],['after-source.zip','Approved source'],['ep01-m01/SHA256SUMS','Checksums'],['ep01-m01/index.html','Original archive']])
  + record('m02', 'M02 · Seaside station at sunset', rows, rows, data.scope,
    [['ep01-m02/usage.csv','Usage CSV'],['ep01-m02/milestone.json','Milestone record'],['ep01-m02/SHA256SUMS','Checksums']])
  + record('m03', 'M03 · Local train at sunset', m03Rows, m03Rows, m03Data.scope,
    [['ep01-m03/usage.csv','Usage CSV'],['ep01-m03/milestone.json','Milestone record'],['ep01-m03/SHA256SUMS','Checksums']])
  + record('m04', 'M04 · Seaside loop and window seats', m04Rows, m04Rows, approved.scope,
    [['ep01-m04/usage.csv','Usage CSV'],['ep01-m04/follow-up.csv','Follow-up CSV'],['ep01-m04/milestone.json','Milestone record'],['ep01-m04/source.zip','Game source'],['ep01-m04/SHA256SUMS','Checksums']])
  + record('m05', 'M05 · Scenic train journey', m05Rows, m05Rows, scenic.scope,
    [['ep01-m05/usage.csv','Usage CSV'],['ep01-m05/follow-up.csv','Follow-up CSV'],['ep01-m05/milestone.json','Milestone record'],['ep01-m05/source.zip','Game source'],['ep01-m05/SHA256SUMS','Checksums']]);

// The newest milestone opens at the root. Each earlier milestone has its own URL.
const template = text('milestones/station.html');
const styles = text('milestones/station.css');
const script = text('milestones/station.js');
const entries = {
  m01: { path: '/m01.html', heading: 'First playable station', game: 'after.html' },
  m02: { path: '/m02.html', heading: 'Seaside station at sunset', game: 'ep01-m02/game.html' },
  m03: { path: '/m03.html', heading: 'Local train at sunset', game: 'ep01-m03/game.html' },
  m05: { path: '/', heading: scenic.title, game: 'ep01-m05/game.html' },
  m04: { path: '/m04.html', heading: approved.title, game: 'ep01-m04/game.html' },
};
for (const [id, { path, heading, game }] of Object.entries(entries)) {
  const html = template
    .replace('{{styles}}', () => styles)
    .replace('{{script}}', () => script)
    .replace('{{title}}', cards[id].title)
    .replace('{{heading}}', heading)
    .replace('{{game}}', game)
    .replaceAll('{{m05Image}}', new URL(cards.m05.image).pathname)
    .replaceAll('{{m04Image}}', new URL(cards.m04.image).pathname)
    .replaceAll('{{m03Image}}', new URL(cards.m03.image).pathname)
    .replace('{{records}}', () => records)
    .replaceAll('{{m01Image}}', new URL(cards.m01.image).pathname)
    .replaceAll('{{m02Image}}', new URL(cards.m02.image).pathname)
    .replace('{{m01Tokens}}', number(total(firstCode,'total')))
    .replace('{{m02Tokens}}', number(data.total_tokens))
    .replace('{{m03Tokens}}', number(m03Data.total_tokens))
    .replace('{{m01Elapsed}}', time(elapsed(firstCode)))
    .replace('{{m02Elapsed}}', time(elapsed(rows)))
    .replace('{{m03Elapsed}}', time(elapsed(m03Rows)))
    .replace('{{m05Tokens}}', number(scenic.total_tokens))
    .replace('{{m05Elapsed}}', time(elapsed(m05Rows)))
    .replace('{{m04Tokens}}', number(approved.total_tokens))
    .replace('{{m04Elapsed}}', time(elapsed(m04Rows)));
  const page = withPreview(html,path,cards[id]);
  writeFileSync(join(out, path === '/' ? 'index.html' : path.slice(1)), page);
  if (id === 'm05') writeFileSync(join(out,'m05.html'), page);
}
