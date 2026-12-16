"""Stage M08 on the existing seven-stop train site, using only public assets."""
import csv
import hashlib
import subprocess
import sys
from pathlib import Path

game, prior, out = map(Path, sys.argv[1:])
digest = lambda data: hashlib.sha256(data).hexdigest()
assert digest((prior/'index.html').read_bytes()) == '5d22a0cf246462a139aa1edcd13b50e044bce527ab8ba3ec8c6bf01ebf031ad3'
record = game/'series/ep01-m08'
subprocess.run(['sha256sum','--check','SHA256SUMS'], cwd=record, check=True)
with (record/'usage.csv').open() as f:
    row, = csv.DictReader(f)
assert [int(row[k]) for k in ('cached_input','new_input','output','total','calls','duration_ms')] == [
    3090606,83345,19441,3193392,45,596223]
target = out/'assets/ep01-m08'
(target/'assets').mkdir(parents=True,exist_ok=True)
bundle, = (game/'dist/assets').glob('*.js')
script = bundle.read_bytes()
assert digest(script) == '0a266dfe779c2623333fab63763c8183952c518c4a1c9d0b03f8e3ec59488e05'
assert script in (record/'after.html').read_bytes()
(target/'assets'/bundle.name).write_bytes(script)
shell = (game/'dist/index.html').read_text()
assert f'src="/assets/{bundle.name}"' in shell and 'M08' in shell
shell = shell.replace('src="/assets/', 'src="./assets/').replace('<title>', '<meta name="robots" content="noindex" />\n    <title>')
(target/'game.html').write_text(shell)

def image(name,source):
    data = subprocess.check_output(['ffmpeg','-v','error','-i',str(game/'previews/ep01-m08'/source),
        '-vf','scale=1200:675,crop=1200:630:0:0','-q:v','2','-f','image2pipe','-vcodec','mjpeg','-'])
    key = f'assets/{name}-{digest(data)[:12]}.jpg'
    (out/key).write_bytes(data)
    return '/'+key

before = image('m08-before','m07-entrance.png')
after = image('m08','entrance.png')
name = 'Astra Bay · Station materials'
stop = f'''        <a href="/" id="m08" class="stop">
          <img src="{after}" alt="">
          <span class="caption"><strong><span class="long">Milestone </span><span class="short">M</span>8</strong><time datetime="2026-12-16">16 Dec</time>
            <span>Materials<em> · Astra Bay</em></span>
          </span>
        </a>
'''
summary = '        <tr><th scope="row"><button id="usage-m08" aria-expanded="false" aria-controls="record-m08"><span aria-hidden="true"></span>Milestone 8</button></th><td>3,193,392</td><td>9m 56s</td></tr>\n'
detail = f'''  <section class="record" id="record-m08" aria-labelledby="record-title-m08" hidden>
    <h3 id="record-title-m08">M08 · Station materials</h3>
    <p>Development totals count cached input once. Follow-up checks, automatic reviews, deployment and packaging are excluded.</p>
    <p>Elapsed time 9m 56s · Active time 9m 56s · 45 model calls</p>
    <div class="scroll" tabindex="0" role="region" aria-label="M08 development tokens">
      <table>
        <thead><tr><th>Work</th><th>Start · MYT</th><th>Duration</th><th>Cached input</th><th>New input</th><th>Output</th><th>Tokens</th></tr></thead>
        <tbody><tr><th scope="row">Refine station materials and test gameplay</th><td>17:34:31</td><td>9m 56s</td><td>3,090,606</td><td>83,345</td><td>19,441</td><td>3,193,392</td></tr></tbody>
        <tfoot><tr><th scope="row" colspan="3">Included in summary</th><td>3,090,606</td><td>83,345</td><td>19,441</td><td>3,193,392</td></tr></tfoot>
      </table>
    </div>
  </section>
'''
for page in ['index.html','m01.html','m02.html','m03.html','m04.html']:
    html = (prior/page).read_text()
    html = html.replace('href="/" id="m07"','href="/?m=7" id="m07"')
    html = html.replace('      </div>\n    </nav>',stop+'      </div>\n    </nav>')
    html = html.replace('repeat(7,minmax','repeat(8,minmax').replace('min-height: 50px; max-height: 76px','min-height: 44px; max-height: 64px')
    html = html.replace('max-width:670px','max-width:710px').replace('Milestones 1–7','Milestones 1–8')
    line = next(l for l in html.splitlines(True) if 'id="usage-m07"' in l)
    html = html.replace(line,line+summary)
    html = html.replace('  </section>\n  <noscript>',detail+'  </section>\n  <noscript>')
    html = html.replace("  }) ?? 'm07';","  }) ?? 'm08';")
    html = html.replace('};\nlet comparing',"""  m08: { name: 'Astra Bay · Station materials', game: 'assets/ep01-m08/game.html#bay' },
};
let comparing""")
    html = html.replace("images[index].src = el(id).querySelector('img').src;",
        f"""images[index].src = current === 'm08' && index === 0 ? '{before}' : el(id).querySelector('img').src;""")
    if page=='index.html':
        head,body=html.split('<style>',1)
        head=head.replace('Astra Bay Station</title>',name+'</title>').replace('Station · Astra Bay Station','Station · '+name)
        head=head.replace('all seven stages','all eight stages').replace('/assets/m07-5c9ef72c1fc8.jpg',after)
        body=body.replace('live="polite">Astra Bay Station','live="polite">'+name)
        html=head+'<style>'+body.replace('id="open" href="assets/ep01-m07/','id="open" href="assets/ep01-m08/')
    assert html.count('class="stop"')==html.count('id="usage-m0')==html.count('class="record"')==8
    assert '9,856,025' in html and '6,567,356' in html and html.count('3,193,392')==3
    (out/page).write_text(html)
