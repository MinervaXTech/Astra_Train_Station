"""Stage M10 on the live nine-stop train site, using only public assets."""
import csv
import hashlib
import subprocess
import sys
from pathlib import Path

game, previews, prior, out = map(Path, sys.argv[1:])
digest = lambda data: hashlib.sha256(data).hexdigest()
assert digest((prior/'index.html').read_bytes()) == '86268bc2337e659302ce7201ca4f2fb539b5316988894e8a351eb6483c68f6ee'
record = game/'series/ep01-m10'
subprocess.run(['sha256sum','--check','SHA256SUMS'], cwd=record, check=True)
with (record/'usage.csv').open() as f:
    rows = list(csv.DictReader(f))
fields = ('cached_input','new_input','output','total')
sums = [sum(int(r[k]) for r in rows) for k in fields]
assert sums[3] == sum(sums[:3]) == 5206363 and len(rows) == 1
assert sum(int(r['calls']) for r in rows) == 64

target = out/'assets/ep01-m10'
(target/'assets').mkdir(parents=True, exist_ok=True)
bundle, = (game/'dist/assets').glob('*.js')
script = bundle.read_bytes()
assert digest(script) == '7e77d1125bcb1c94cd513f5869b9d9c50801d92b3d3dbc25d7c47f4a843a6e73'
assert b"KeyV" in script
assert b'then T to ride' in script
(target/'assets'/bundle.name).write_bytes(script)
shell = (game/'dist/index.html').read_text()
assert f'src="/assets/{bundle.name}"' in shell and 'M10' in shell
shell = shell.replace('src="/assets/', 'src="./assets/').replace('<title>', '<meta name="robots" content="noindex" />\n    <title>')
(target/'game.html').write_text(shell)

def image(name, source):
    data = subprocess.check_output(['ffmpeg','-v','error','-i',str(previews/source),
        '-vf','scale=1200:675,crop=1200:630:0:0','-q:v','2','-f','image2pipe','-vcodec','mjpeg','-'])
    key = f'assets/{name}-{digest(data)[:12]}.jpg'
    (out/key).write_bytes(data)
    return '/'+key

def swap(text, old, new, count=1):
    assert text.count(old) == count, (text.count(old), old)
    return text.replace(old, new)

def clock(ms):
    s = round(ms/1000)
    return f'{s//60}m {s%60:02}s'

before = image('m10-before', 'm09-sun.jpg')
after = image('m10', 'm10-sun.jpg')
name = 'Astra Bay · Cinematic journey'
labels = ['Light the passenger journey and add adjustable motion']
stop = f'''        <a href="/" id="m10" class="stop">
          <img src="{after}" alt="">
          <span class="caption"><strong><span class="long">Milestone </span><span class="short">M</span>10</strong><time datetime="2026-12-19">19 Dec</time>
            <span>Journey<em> · Lighting</em></span>
          </span>
        </a>
'''
summary = '        <tr><th scope="row"><button id="usage-m10" aria-expanded="false" aria-controls="record-m10"><span aria-hidden="true"></span>Milestone 10</button></th><td>5,206,363</td><td>12m 07s</td></tr>\n'
cells = lambda values: ''.join(f'<td>{int(v):,}</td>' for v in values)
body_rows = ''.join(f'<tr><th scope="row">{label}</th><td>{r["start_myt"][11:19]}</td><td>{clock(int(r["duration_ms"]))}</td>{cells(r[k] for k in fields)}</tr>'
                    for label, r in zip(labels, rows, strict=True))
detail = f'''  <section class="record" id="record-m10" aria-labelledby="record-title-m10" hidden>
    <h3 id="record-title-m10">M10 · Cinematic journey</h3>
    <p>Development totals count cached input once. The localhost check, automatic reviews, deployment and video production are excluded.</p>
    <p>Elapsed time 12m 07s · Active time {clock(sum(int(r['duration_ms']) for r in rows))} · 64 model calls</p>
    <div class="scroll" tabindex="0" role="region" aria-label="M10 development tokens">
      <table>
        <thead><tr><th>Work</th><th>Start · MYT</th><th>Duration</th><th>Cached input</th><th>New input</th><th>Output</th><th>Tokens</th></tr></thead>
        <tbody>{body_rows}</tbody>
        <tfoot><tr><th scope="row" colspan="3">Included in summary</th>{cells(sums)}</tr></tfoot>
      </table>
    </div>
  </section>
'''
for page in ['index.html','m01.html','m02.html','m03.html','m04.html']:
    html = (prior/page).read_text()
    html = swap(html, 'href="/" id="m09"', 'href="/?m=9" id="m09"')
    html = swap(html, '      </div>\n    </nav>', stop+'      </div>\n    </nav>')
    html = swap(html, 'repeat(9,minmax', 'repeat(10,minmax')
    html = swap(html, 'Milestones 1–9', 'Milestones 1–10')
    line = next(l for l in html.splitlines(True) if 'id="usage-m09"' in l)
    html = swap(html, line, line+summary)
    html = swap(html, '  </section>\n  <noscript>', detail+'  </section>\n  <noscript>')
    html = swap(html, "  }) ?? 'm09';", "  }) ?? 'm10';")
    html = swap(html, '};\nlet comparing', f"  m10: {{ name: '{name}', game: 'assets/ep01-m10/game.html#bay' }},\n}};\nlet comparing")
    html = swap(html, "images[index].src = current === 'm09'", f"images[index].src = current === 'm10' && index === 0 ? '{before}' : current === 'm09'")
    html = swap(html, '<span id="mute" hidden>', '<span id="motion" hidden><kbd>V</kbd> Motion</span>\n        <span id="mute" hidden>')
    html = swap(html, "  el('ride').hidden", "  el('motion').hidden = current !== 'm10';\n  el('ride').hidden")
    html = swap(html, '</style>', """@media(max-width:510px) {
  .stops { grid-template-columns:repeat(5,minmax(0,1fr)) }
  .stop:nth-child(5)::after { display:none }
  .stop img { aspect-ratio:2.4 }
}
</style>""")
    if page == 'index.html':
        old = 'Astra Bay · Scene realism'
        head, body = html.split('<style>', 1)
        head = swap(head, old, name, head.count(old))
        head = swap(head, 'all nine stages', 'all ten stages', head.count('all nine stages'))
        head = swap(head, '/assets/m09-d3bb6132c824.jpg', after, head.count('/assets/m09-d3bb6132c824.jpg'))
        head = swap(head, 'The train beside the timber canopy and platform gates at Astra Bay.', 'Sunset light on the seats of a coastal train at Astra Bay.', 2)
        head = swap(head, 'Explore Astra Bay Station, board the coastal train and compare all ten stages of the game.', 'Ride from Astra Bay through tunnels to the sunset coast. Compare all ten stages of the game.', 3)
        body = swap(body, 'live="polite">'+old, 'live="polite">'+name)
        body = swap(body, 'id="open" href="assets/ep01-m09/game.html#bay-arrival"', 'id="open" href="assets/ep01-m10/game.html#bay"')
        html = head+'<style>'+body
    assert html.count('class="stop"') == html.count('id="usage-m') == html.count('class="record"') == 10
    assert html.count('5,206,363') == 3
    (out/page).write_text(html)
