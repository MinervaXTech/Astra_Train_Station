const el = id => document.getElementById(id);
const versions = {
  m01: { name: 'First playable station', game: 'after.html' },
  m02: { name: 'Seaside station at sunset', game: 'ep01-m02/game.html' },
};
let comparing = false;
let draft = false;
let current;

function render() {
  const first = current === 'm01';
  const name = draft ? 'First draft' : versions[current].name;
  const src = draft ? 'before.html' : versions[current].game;
  el('title').textContent = comparing ? 'From platform to seaside' : name;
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
  showUsage(null);
  select(location.pathname === '/m01.html' ? 'm01' : 'm02');
}
for (const id of Object.keys(versions)) {
  const usage = el('usage-' + id);
  usage.closest('tr').onclick = event => {
    if (!usage.contains(event.target)) usage.click();
  };
  usage.onclick = () => showUsage(usage.getAttribute('aria-expanded') === 'true' ? null : id);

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
function reveal() {
  const value = el('slider').valueAsNumber;
  el('split').style.setProperty('--cut', value + '%');
  document.querySelector('.left.label').hidden = value < 20;
  document.querySelector('.right.label').hidden = value > 80;
  el('slider').setAttribute('aria-valuetext', value + '% Milestone 1, ' + (100-value) + '% Milestone 2');
}
el('slider').oninput = reveal;
reveal();
fromLocation();
