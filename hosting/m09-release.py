"""Stage M09 on the live eight-stop train site, using only public assets."""
import csv
import hashlib
import subprocess
import sys
from pathlib import Path

game, previews, prior, out = map(Path, sys.argv[1:])
digest = lambda data: hashlib.sha256(data).hexdigest()
assert digest((prior/'index.html').read_bytes()) == 'dedf55cbae91fa5a85deb5d24ddd1368c604417bf72dbbc6edd671f975ac21cf'
record = game/'series/ep01-m09'
subprocess.run(['sha256sum','--check','SHA256SUMS'], cwd=record, check=True)
with (record/'usage.csv').open() as f:
    rows = list(csv.DictReader(f))
fields = ('cached_input','new_input','output','total')
sums = [sum(int(r[k]) for r in rows) for k in fields]
assert sums[3] == sum(sums[:3]) == 24401852 and len(rows) == 5
assert sum(int(r['calls']) for r in rows) == 201

target = out/'assets/ep01-m09'
(target/'assets').mkdir(parents=True, exist_ok=True)
bundle, = (game/'dist/assets').glob('*.js')
script = bundle.read_bytes()
assert digest(script) == '6a012a20bd898b6e3d6fb20f187bf65522568dc4b3bc9f4007bfe50e64799309'
# The release adds one prompt fix after the recorded ep01-m09 cutoff.
assert b'then T to ride' in script
(target/'assets'/bundle.name).write_bytes(script)
shell = (game/'dist/index.html').read_text()
assert f'src="/assets/{bundle.name}"' in shell and 'M09' in shell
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

before = image('m09-before', 'm08-bay.png')
after = image('m09', 'bay.png')
name = 'Astra Bay · Scene realism'
labels = ['Rebuild the bay scene and arrival', 'Open all doors and gates on arrival',
          'Add cinematic lighting and weathering', 'Refine the cab, carriage and hillside',
          'Balance the cabin exposure']
stop = f'''        <a href="/" id="m09" class="stop">
          <img src="{after}" alt="">
          <span class="caption"><strong><span class="long">Milestone </span><span class="short">M</span>9</strong><time datetime="2026-12-18">18 Dec</time>
            <span>Realism<em> · Auto doors</em></span>
          </span>
        </a>
'''
summary = '        <tr><th scope="row"><button id="usage-m09" aria-expanded="false" aria-controls="record-m09"><span aria-hidden="true"></span>Milestone 9</button></th><td>24,401,852</td><td>1h 56m 51s</td></tr>\n'
cells = lambda values: ''.join(f'<td>{int(v):,}</td>' for v in values)
body_rows = ''.join(f'<tr><th scope="row">{label}</th><td>{r["start_myt"][11:19]}</td><td>{clock(int(r["duration_ms"]))}</td>{cells(r[k] for k in fields)}</tr>'
                    for label, r in zip(labels, rows, strict=True))
detail = f'''  <section class="record" id="record-m09" aria-labelledby="record-title-m09" hidden>
    <h3 id="record-title-m09">M09 · Scene realism</h3>
    <p>Development totals count cached input once. Follow-up checks, automatic reviews, deployment, packaging and the later T key prompt fix are excluded.</p>
    <p>Elapsed time 1h 56m 51s · Active time {clock(sum(int(r['duration_ms']) for r in rows))} · 201 model calls</p>
    <div class="scroll" tabindex="0" role="region" aria-label="M09 development tokens">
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
    html = swap(html, 'href="/" id="m08"', 'href="/?m=8" id="m08"')
    html = swap(html, '      </div>\n    </nav>', stop+'      </div>\n    </nav>')
    html = swap(html, 'repeat(8,minmax', 'repeat(9,minmax')
    html = swap(html, 'Milestones 1–8', 'Milestones 1–9')
    line = next(l for l in html.splitlines(True) if 'id="usage-m08"' in l)
    html = swap(html, line, line+summary)
    html = swap(html, '  </section>\n  <noscript>', detail+'  </section>\n  <noscript>')
    html = swap(html, "  }) ?? 'm08';", "  }) ?? 'm09';")
    html = swap(html, '};\nlet comparing', f"  m09: {{ name: '{name}', game: 'assets/ep01-m09/game.html#bay-arrival' }},\n}};\nlet comparing")
    html = swap(html, "images[index].src = current === 'm08'", f"images[index].src = current === 'm09' && index === 0 ? '{before}' : current === 'm08'")
    if page == 'index.html':
        old = 'Astra Bay · Station materials'
        head, body = html.split('<style>', 1)
        head = swap(head, old, name, head.count(old))
        head = swap(head, 'all eight stages', 'all nine stages', head.count('all eight stages'))
        head = swap(head, '/assets/m08-25226e48a491.jpg', after, head.count('/assets/m08-25226e48a491.jpg'))
        body = swap(body, 'live="polite">'+old, 'live="polite">'+name)
        body = swap(body, 'id="open" href="assets/ep01-m08/game.html#bay"', 'id="open" href="assets/ep01-m09/game.html#bay-arrival"')
        html = head+'<style>'+body
    assert html.count('class="stop"') == html.count('id="usage-m0') == html.count('class="record"') == 9
    assert html.count('24,401,852') == 2
    (out/page).write_text(html)
