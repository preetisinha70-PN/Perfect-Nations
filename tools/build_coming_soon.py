"""Builds coming-soon.html, the page visitors who are not signed in see while perfectnations.com is in Coming soon.

v2.0 (19 Dec 2026). Preeti Sinha: "Can you create a coming soon page that does not create problems. We had a pn
formatted coming doing page earlier". The design is the Coming soon page of 25 Nov 2026 (v1.0, Elementor template
18602): Earthrise hero, the logo whose seven stars light one by one inside a turning ring of 195 ticks, the
wordmark, Civilization Re-Defined, the seven standards, the gold line, an ivory band and the footer line. What
changed:
- It is one self-contained file, served by the web server itself (.htaccess), so it needs neither WordPress nor
  Elementor and can never be mistaken for another page's template.
- No bare body rule in its style: everything is scoped to #pn-soon, so even if this page were ever served in place
  of a stylesheet, it could not reshape another page (the fault of 18 Dec 2026).
- The logo and its ring are one picture, assets/coming-soon/seal.svg in the repository, served by jsDelivr
  (pinned to a commit), with the stars lighting one by one inside it; the page itself stays small.
- Fonts come from the site's own copies (/wp-content/astra-local-fonts/astra-local-fonts.css), no outside host.
- The ivory band now says what Perfect Nations is today: a development finance platform.
- The preview link (?fullsite=...) keeps working: it sets the cookie that shows the full site.
Usage: python3 build.py KIT OUT SEAL_OUT SEAL_URL   (KIT = pages/home-logo-kit.html of the perfect-nations repository)
"""
import re
import sys

kit_path, out_path, seal_out, seal_url = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
kit = open(kit_path, encoding='utf-8').read()
parts = []
for pid in ['pnk-cl'] + ['pnk-s%d' % i for i in range(7)]:
    m = re.search(r'<path id="%s"[^>]*/>' % pid, kit)
    assert m, pid
    parts.append(m.group(0).replace('id="pnk-', 'id="pncs-k-'))
DEFS = ''.join(parts)

SEAL_CSS = """
.ring{ transform-origin:100px 100px; animation:turn 240s linear infinite; }
.ring circle{ fill:none; stroke:#E3C258; stroke-width:.45; opacity:.38; }
.ring .tk{ stroke-width:4.2; opacity:.55; }
.ring .tk5{ stroke-width:6; opacity:.95; }
.cup{ fill:#E3C258; opacity:0; animation:fade .9s ease .1s forwards; }
.st{ fill:#E3C258; opacity:.14; transform-box:fill-box; transform-origin:50% 50%;
  animation:lit .8s cubic-bezier(.22,1,.36,1) var(--d) forwards, glint 9s ease-in-out calc(var(--d) + 4s) infinite; }
@keyframes fade{ to{ opacity:1; } }
@keyframes lit{ 0%{ opacity:.14; transform:scale(.55); } 60%{ opacity:1; transform:scale(1.28); } 100%{ opacity:1; transform:scale(1); } }
@keyframes glint{ 0%, 84%, 100%{ opacity:1; } 91%{ opacity:.42; } }
@keyframes turn{ to{ transform:rotate(360deg); } }
@media (prefers-reduced-motion:reduce){ .ring, .cup, .st{ animation:none; } .cup, .st{ opacity:1; transform:none; } }
"""
DELAYS = ['.3s', '.6s', '.9s', '1.3s', '1.05s', '.75s', '.45s']
def seal_svg():
    paths = []
    for i, part in enumerate(parts):
        d = re.search(r' d="([^"]+)"', part).group(1)
        if i == 0:
            paths.append('<path class="cup" fill-rule="evenodd" d="%s"/>' % d)
        else:
            paths.append('<path class="st" style="--d:%s" d="%s"/>' % (DELAYS[i - 1], d))
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">\n'
            '<title>Perfect Nations: the logo, a cup in laurels crowned by seven stars, one for each basic standard of living</title>\n'
            '<style>' + SEAL_CSS + '</style>\n'
            '<g class="ring"><circle cx="100" cy="100" r="98.2"/><circle cx="100" cy="100" r="86.6"/><g transform="rotate(-90 100 100)">'
            '<circle class="tk" cx="100" cy="100" r="93.3" pathLength="195" stroke-dasharray=".19 .81" stroke-dashoffset=".095"/>'
            '<circle class="tk tk5" cx="100" cy="100" r="92.4" pathLength="13" stroke-dasharray=".016 .984" stroke-dashoffset=".008"/></g></g>\n'
            '<svg x="28" y="24" width="144" height="144" viewBox="12 12 488 488" overflow="visible">\n' + '\n'.join(paths) + '\n</svg>\n</svg>\n')

CSS = r"""
html, body{ margin:0; padding:0; background:#082A30; }
#pn-soon{
  --er:#0B3D45; --dp:#082A30; --lg:#0F4C5C; --iv:#F4ECD8; --gd:#E3C258; --gl:#F0D68F; --ink:#1A140C; --tc:#8A3A22;
  --hd:"Barlow Condensed","Arial Narrow",Arial,sans-serif;
  --bd:"Barlow Semi Condensed",Arial,sans-serif;
  position:relative; box-sizing:border-box; width:100%; min-height:100vh; min-height:100svh; margin:0; padding:0;
  display:flex; flex-direction:column; background:var(--dp); color:var(--iv);
  font-family:var(--bd); font-size:16px; line-height:1.5; text-align:center;
  -webkit-font-smoothing:antialiased; -moz-osx-font-smoothing:grayscale; overflow:hidden;
}
#pn-soon *, #pn-soon *::before, #pn-soon *::after{ box-sizing:border-box; }
#pn-soon h1, #pn-soon h2, #pn-soon p, #pn-soon ul, #pn-soon li{ margin:0; padding:0; }
#pn-soon a{ text-decoration:none; }

/* 1 The hero, Earthrise */
#pn-soon .cs-hero{
  position:relative; flex:1 0 auto; display:flex; flex-direction:column; align-items:center; justify-content:center;
  padding:clamp(24px,3.6vh,48px) clamp(18px,4vw,48px) clamp(22px,3.6vh,44px);
  background:radial-gradient(ellipse 70% 62% at 50% 34%, #13545E 0%, #0B3D45 46%, #082A30 100%);
}
#pn-soon .cs-eb{
  display:flex; align-items:center; justify-content:center; gap:12px; margin:0 0 clamp(14px,2.4vh,24px); padding-left:.34em;
  font-family:var(--hd); font-size:.74rem; font-weight:700; line-height:1; letter-spacing:.34em; text-transform:uppercase; color:var(--gl);
}
#pn-soon .cs-eb::before, #pn-soon .cs-eb::after{ content:""; width:clamp(28px,4vw,56px); height:1px; background:linear-gradient(90deg, rgba(227,194,88,0), rgba(227,194,88,.85)); }
#pn-soon .cs-eb::after{ background:linear-gradient(90deg, rgba(227,194,88,.85), rgba(227,194,88,0)); }

#pn-soon .cs-seal{ position:relative; width:clamp(156px,24vh,244px); aspect-ratio:1/1; margin:0 0 clamp(12px,2vh,20px); }
#pn-soon .cs-seal::before{
  content:""; position:absolute; inset:-18%; border-radius:50%;
  background:radial-gradient(circle, rgba(227,194,88,.20) 0%, rgba(227,194,88,.07) 38%, rgba(227,194,88,0) 66%);
  animation:cs-breathe 7s ease-in-out infinite alternate;
}
#pn-soon .cs-logo{ position:relative; display:block; width:100%; height:100%; }

#pn-soon .cs-word{
  margin:0 0 clamp(4px,.8vh,8px); padding-left:.3em;
  font-family:var(--hd); font-size:clamp(1rem,1.5vw,1.3rem); font-weight:700; line-height:1.1; letter-spacing:.3em; text-transform:uppercase; color:var(--iv);
}
#pn-soon .cs-word sup{ font-size:.55em; letter-spacing:0; vertical-align:super; line-height:0; margin-left:.1em; }
#pn-soon .cs-h1{
  font-family:var(--hd); font-size:clamp(2.5rem,5.6vw,5.4rem); font-weight:600; line-height:.92;
  letter-spacing:-.025em; color:var(--iv); text-wrap:balance;
}
#pn-soon .cs-caps{
  margin-top:clamp(10px,1.6vh,14px); padding-left:.16em;
  font-family:var(--hd); font-size:clamp(1.02rem,1.75vw,1.55rem); font-weight:600; line-height:1.2; letter-spacing:.16em; text-transform:uppercase; color:rgba(244,236,216,.86);
}
#pn-soon .cs-std{
  list-style:none; display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:6px 0;
  margin-top:clamp(16px,2.8vh,26px); max-width:760px;
}
#pn-soon .cs-std li{
  display:flex; align-items:center; font-family:var(--hd); font-size:.78rem; font-weight:600; line-height:1; letter-spacing:.22em; text-transform:uppercase;
  color:rgba(244,236,216,.3); animation:cs-lab .8s ease var(--d) forwards;
}
#pn-soon .cs-std li + li::before{ content:""; width:4px; height:4px; margin:0 14px 0 calc(14px - .22em); transform:rotate(45deg); background:#E3C258; opacity:.75; }
#pn-soon .cs-std .cs-food{ font-weight:700; }

/* The gold line between the hero and the ivory band */
#pn-soon .cs-rule{
  position:relative; z-index:3; height:1px; margin:0 0 -1px; pointer-events:none;
  background:linear-gradient(90deg, rgba(227,194,88,0) 0%, rgba(227,194,88,.45) 16%, #E3C258 40%, #FBE7A6 50%, #E3C258 60%, rgba(227,194,88,.45) 84%, rgba(227,194,88,0) 100%);
  box-shadow:0 0 10px rgba(227,194,88,.35);
}
#pn-soon .cs-rule::before, #pn-soon .cs-rule::after{ content:""; position:absolute; left:50%; top:50%; transform:translate(-50%,-50%) rotate(45deg); }
#pn-soon .cs-rule::before{ width:8px; height:8px; z-index:2; background:linear-gradient(135deg,#FFF1C2 0%,#E3C258 55%,#B48A2C 100%); box-shadow:0 0 10px rgba(227,194,88,.7); }
#pn-soon .cs-rule::after{ width:20px; height:20px; z-index:1; border:1px solid rgba(227,194,88,.85); background:#0B3D45; }

/* 2 Who we are, ivory */
#pn-soon .cs-iv{ background:var(--iv); color:var(--er); padding:clamp(24px,3.4vh,40px) clamp(24px,4vw,48px) clamp(22px,3vh,34px); }
#pn-soon .cs-iv__in{ max-width:760px; margin:0 auto; }
#pn-soon .cs-k{ margin:0 0 10px; padding-left:.3em; font-family:var(--hd); font-size:.72rem; font-weight:700; line-height:1.2; letter-spacing:.3em; text-transform:uppercase; color:var(--tc); }
#pn-soon .cs-h2{ font-family:var(--hd); font-size:clamp(1.7rem,3.1vw,2.7rem); font-weight:600; line-height:1; letter-spacing:-.015em; color:var(--er); text-wrap:balance; }
#pn-soon .cs-lead{ max-width:60ch; margin:12px auto 0; font-size:clamp(1rem,1.25vw,1.14rem); line-height:1.5; color:rgba(11,61,69,.88); text-wrap:pretty; }
#pn-soon .cs-acts{ display:flex; flex-wrap:wrap; justify-content:center; gap:10px 12px; margin-top:clamp(16px,2.6vh,22px); }
#pn-soon .cs-btn{
  display:inline-flex; align-items:center; justify-content:center; gap:10px; min-height:46px; padding:0 24px 0 calc(24px + .19em);
  font-family:var(--hd); font-size:.76rem; font-weight:700; line-height:1; letter-spacing:.19em; text-transform:uppercase; white-space:nowrap;
  transition:background-color .25s ease, color .25s ease, border-color .25s ease;
}
#pn-soon .cs-btn--gold{ background:#E3C258; color:#1A140C; border:1px solid #E3C258; }
#pn-soon .cs-btn--gold::after{ content:"\2192"; font-family:Arial,sans-serif; font-size:1rem; letter-spacing:0; transition:transform .3s cubic-bezier(.22,1,.36,1); }
#pn-soon .cs-btn--gold:hover, #pn-soon .cs-btn--gold:focus-visible{ background:#F0D68F; border-color:#F0D68F; }
#pn-soon .cs-btn--gold:hover::after{ transform:translateX(4px); }
#pn-soon .cs-btn--line{ background:transparent; color:#0B3D45; border:1px solid rgba(11,61,69,.55); }
#pn-soon .cs-btn--line:hover, #pn-soon .cs-btn--line:focus-visible{ background:#0B3D45; color:#F4ECD8; border-color:#0B3D45; }
#pn-soon .cs-btn:focus-visible{ outline:2px solid #0F4C5C; outline-offset:3px; }
#pn-soon .cs-mail{ margin-top:9px; font-size:.92rem; color:rgba(11,61,69,.75); }
#pn-soon .cs-mail a{ color:#0F4C5C; border-bottom:1px solid rgba(15,76,92,.35); }
#pn-soon .cs-mail a:hover{ border-bottom-color:#0F4C5C; }

/* 3 The footer line, Earthrise Depth */
#pn-soon .cs-ft{
  padding:14px clamp(18px,4vw,48px); background:var(--dp); border-top:1px solid rgba(227,194,88,.22);
  font-family:var(--hd); font-size:.7rem; font-weight:600; line-height:1.6; letter-spacing:.18em; text-transform:uppercase; color:rgba(244,236,216,.62);
}
#pn-soon .cs-ft span + span::before{ content:"\00B7"; margin:0 .7em; color:#E3C258; }

@keyframes cs-lab{ to{ color:rgba(244,236,216,.95); } }
@keyframes cs-breathe{ from{ transform:scale(.94); opacity:.75; } to{ transform:scale(1.06); opacity:1; } }

@media (max-width:760px){
  #pn-soon .cs-hero{ justify-content:flex-start; padding:30px 20px 26px; }
  #pn-soon .cs-seal{ width:168px; margin-bottom:14px; }
  #pn-soon .cs-word{ font-size:.98rem; letter-spacing:.26em; }
  #pn-soon .cs-h1{ font-size:clamp(2.3rem,11.2vw,3rem); }
  #pn-soon .cs-caps{ font-size:clamp(1.02rem,4.6vw,1.25rem); letter-spacing:.12em; padding-left:.12em; max-width:20em; }
  #pn-soon .cs-std{ max-width:330px; gap:10px 18px; margin-top:18px; }
  #pn-soon .cs-std li{ font-size:.72rem; letter-spacing:.18em; }
  #pn-soon .cs-std li + li::before{ content:none; }
  #pn-soon .cs-iv{ padding:26px 24px 26px; }
  #pn-soon .cs-h2{ font-size:clamp(1.6rem,7.4vw,2rem); }
  #pn-soon .cs-acts .cs-btn{ flex:1 1 100%; }
  #pn-soon .cs-ft span{ display:block; }
  #pn-soon .cs-ft span + span::before{ content:none; }
}
@media (prefers-reduced-motion:reduce){
  #pn-soon .cs-seal::before, #pn-soon .cs-std li{ animation:none; }
  #pn-soon .cs-std li{ color:rgba(244,236,216,.95); }
}
"""

# The preview link: perfectnations.com/?fullsite=CODE sets the cookie that shows the full site (kept from v1.x)
SCRIPT = ('(function(){var m=location.search.match(/[?&]fullsite=([A-Za-z0-9]+)/);if(m){document.cookie="fullsite="+m[1]+'
          '"; path=/; max-age=31536000; SameSite=Lax; Secure";location.replace(location.pathname);}})();')

HTML = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0B3D45">
<meta name="description" content="Perfect Nations&reg;, the development finance platform. The full site opens soon.">
<title>Perfect Nations&reg; | Coming soon</title>
<!-- PERFECT NATIONS - COMING SOON - v2.0 - 19 Dec 2026. Built by build.py; served by the web server (.htaccess,
     COMING SOON block) to visitors who are not signed in, in place of the pages of the site only, never its files. -->
<link rel="stylesheet" href="/wp-content/astra-local-fonts/astra-local-fonts.css">
<script>""" + SCRIPT + """</script>
<style>
""" + CSS + """</style>
</head>
<body>
<div id="pn-soon">
  <main class="cs-hero" aria-labelledby="cs-h1">
    <p class="cs-eb">Coming soon</p>
    <div class="cs-seal"><img class="cs-logo" src="SEAL_URL" width="200" height="200" alt="The Perfect Nations logo: a cup in laurels, crowned by seven stars, one for each basic standard of living"></div>
    <p class="cs-word">Perfect Nations<sup>&reg;</sup></p>
    <h1 class="cs-h1" id="cs-h1">Civilization Re-Defined</h1>
    <p class="cs-caps">Designing the Prosperity of Nations</p>
    <ul class="cs-std" aria-label="The seven basic standards of living">
      <li style="--d:.3s">Water</li>
      <li style="--d:.6s">Shelter</li>
      <li style="--d:.9s">Energy</li>
      <li class="cs-food" style="--d:1.3s">Food</li>
      <li style="--d:1.05s">Education</li>
      <li style="--d:.75s">Health</li>
      <li style="--d:.45s">Livelihood</li>
    </ul>
  </main>

  <div class="cs-rule" aria-hidden="true"></div>

  <section class="cs-iv" aria-labelledby="cs-h2">
    <div class="cs-iv__in">
      <p class="cs-k">The development finance platform</p>
      <h2 class="cs-h2" id="cs-h2">Seven basic standards of living, for every citizen of every nation.</h2>
      <p class="cs-lead">Every development loan, bond, grant and guarantee of 195 nations, with innovative financing for development and Perfect Nations Intelligence. The full site opens soon.</p>
      <div class="cs-acts">
        <a class="cs-btn cs-btn--gold" href="mailto:contact@perfectnations.com?subject=Perfect%20Nations">Write to us</a>
        <a class="cs-btn cs-btn--line" href="https://www.instagram.com/perfectnations_/" target="_blank" rel="noopener noreferrer">Follow on Instagram</a>
      </div>
      <p class="cs-mail"><a href="mailto:contact@perfectnations.com">contact@perfectnations.com</a></p>
    </div>
  </section>

  <footer class="cs-ft">
    <span>&copy; 2026 Perfect Nations LLC</span><span>Perfect Nations&reg; is a registered trademark</span><span>New York</span>
  </footer>
</div>
</body>
</html>
"""

HTML = HTML.replace('SEAL_URL', seal_url)
assert all(ord(c) < 128 for c in HTML), 'ASCII only'
assert "'" not in re.sub(r'<style>.*?</style>|<script>.*?</script>', '', HTML, flags=re.S), 'no straight apostrophes in copy'
# Defence: no style rule may select body or html with display, height or alignment (the fault of 18 Dec 2026)
for sel, decl in re.findall(r'([^{}@]+)\{([^{}]*)\}', CSS):
    if re.search(r'(^|[\s,])(body|html)\b', sel.strip()):
        assert not re.search(r'display|height|align|justify', decl), sel
open(out_path, 'w', encoding='utf-8').write(HTML)
open(seal_out, 'w', encoding='utf-8').write(seal_svg())
print('wrote', out_path, len(HTML.encode()), 'bytes')
