const el = id => document.getElementById(id);
const versions = {
  m01: { name: 'First playable station', game: 'after.html' },
  m02: { name: 'Seaside station at sunset', game: 'ep01-m02/game.html' },
  m03: { name: 'Local train at sunset', game: 'ep01-m03/game.html' },
  m05: { name: 'Scenic train journey', game: 'ep01-m05/game.html' },
  m04: { name: 'Seaside loop and window seats', game: 'ep01-m04/game.html' },
};
let comparing = false;
let draft = false;
let current;

function comparisonPair() {
  if (current === 'm05') return ['m04','m05'];
  if (current === 'm04') return ['m03','m04'];
  if (current === 'm03') return ['m02','m03'];
  return ['m01','m02'];
}

function render() {
  const first = current === 'm01';
  const name = draft ? 'First draft' : versions[current].name;
  const src = draft ? 'before.html' : versions[current].game;
  const [previous, next] = comparisonPair();
  el('title').textContent = comparing
    ? 'Compare Milestones ' + Number(previous.slice(1)) + ' and ' + Number(next.slice(1))
    : name;
  el('doors').hidden = el('mute').hidden = current !== 'm03' && current !== 'm04' && current !== 'm05';
  el('ride').hidden = el('seat').hidden = current !== 'm04' && current !== 'm05';
  if (comparing) updateComparison();
  el('open').href = src;
  // Keep one history entry per milestone. Navigating the old iframe in place
  // creates its own Back step and can leave the wrong game under the heading.
  const game = el('game');
  if (game.getAttribute('src') !== src) {
    const frame = game.cloneNode(false);
    frame.title = 'Play ' + name;
    frame.src = src;
    game.replaceWith(frame);
  }
  el('game').hidden = el('controls').hidden = el('open').hidden = comparing;
  el('split').hidden = el('drag').hidden = !comparing;
  el('draft').hidden = !first;
  el('draft').textContent = draft ? 'Play approved build' : 'Play first draft';
  el('look').hidden = el('release').hidden = first;
  el('play').setAttribute('aria-pressed', String(!comparing));
  el('compare').setAttribute('aria-pressed', String(comparing));
  for (const id of Object.keys(versions)) {
    if (id === current) el(id).setAttribute('aria-current', 'page');
    else el(id).removeAttribute('aria-current');
  }
  document.title = 'Astra Train Station · ' + versions[current].name;
}

function select(id) {
  current = id;
  comparing = false;
  draft = false;
  render();
}
function showUsage(id) {
  for (const key of Object.keys(versions)) {
    const open = key === id;
    el('usage-' + key).setAttribute('aria-expanded', String(open));
    el('record-' + key).hidden = !open;
  }
}

function fromLocation() {
  const entry = Object.keys(versions).find(id => el(id).pathname === location.pathname) ?? 'm05';
  select(entry);
  showUsage(location.hash === '#usage' ? entry : null);
}
for (const id of Object.keys(versions)) {
  const usage = el('usage-' + id);
  usage.closest('tr').onclick = event => {
    if (!usage.contains(event.target)) usage.click();
  };
  usage.onclick = () => showUsage(usage.getAttribute('aria-expanded') === 'true' ? null : id);

}
for (const id of Object.keys(versions)) {
  el(id).addEventListener('click', event => {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (id !== current) history.pushState(null, '', el(id).href);
    select(id);
    showUsage(id);
  });
}
window.addEventListener('popstate', fromLocation);
el('draft').onclick = () => { draft = !draft; render(); };
el('play').onclick = () => { comparing = false; render(); };
el('compare').onclick = () => { comparing = true; render(); el('slider').focus({ preventScroll: true }); };
function updateComparison() {
  const ids = comparisonPair();
  const split = el('split');
  const captions = [split.querySelector('.left'), split.querySelector('.right')];
  const images = [split.querySelector('.before'), split.querySelector('img:not(.before)')];
  ids.forEach((id, index) => {
    images[index].src = el(id).querySelector('img').src;
    images[index].alt = versions[id].name;
    captions[index].textContent = id.toUpperCase();
  });
  el('slider').setAttribute('aria-label', 'Reveal Milestone ' + Number(ids[0].slice(1)) + ' on the left');
  reveal();
}

function reveal() {
  const value = el('slider').valueAsNumber;
  el('split').style.setProperty('--cut', value + '%');
  document.querySelector('.left.label').hidden = value < 20;
  document.querySelector('.right.label').hidden = value > 80;
  const earlier = Number(comparisonPair()[0].slice(1));
  el('slider').setAttribute('aria-valuetext', value + '% Milestone ' + earlier + ', ' + (100-value) + '% Milestone ' + (earlier+1));
}
el('slider').oninput = reveal;
reveal();
fromLocation();
