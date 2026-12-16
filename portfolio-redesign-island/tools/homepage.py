"""Portfolio landing page. Keep contact details in build.py."""
from urllib.parse import quote
from pathlib import Path

MARK = '<img class="monogram" src="assets/img/profile/mark.svg" width="44" height="44" alt="">'
SUN = '''<svg class="sun" viewBox="0 0 32 32" aria-hidden="true" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
<circle cx="16" cy="16" r="6" fill="currentColor"/>
<path d="M16 2v3m0 22v3M2 16h3m22 0h3M6 6l2 2m16 16 2 2M6 26l2-2M24 8l2-2"/></svg>
<svg class="moon" viewBox="0 0 32 32" aria-hidden="true" fill="currentColor"><path d="M29 18A13 13 0 1 1 14 3a11 11 0 0 0 15 15Z"/></svg>'''

TOOLS = [
    ('git', 'Git', 'Version control across my projects.', 'projects.html'),
    ('python', 'Python', 'Gesture tracking with MediaPipe in Air Mouse.', 'project-air-mouse.html'),
    ('swift', 'Swift', 'Native Mac tools in Island and iPhone budgeting in MoneyApp.', 'project-island.html'),
    ('terminal', 'Terminal', 'Scripts, local builds and hardware diagnostics.', 'workshop.html'),
    ('js', 'JavaScript', 'The interactive Mac and iPhone demos on this site.', 'computer.html'),
]


def icon(key):
    return f'<svg class="tool-icon" viewBox="0 0 48 48" aria-hidden="true"><use href="#{key}"/></svg>'


def dialog(key, title, body):
    return f'''<dialog id="{key}" aria-labelledby="{key}-title">
  <div class="sheet">
    <form method="dialog"><button class="round" aria-label="Close" autofocus>&times;</button></form>
    <h2 id="{key}-title">{title}</h2>
    {body}
  </div>
</dialog>'''


def home(name, email, github, linkedin, cv, arrow, galleries, photo_dir):
    symbols = (Path(__file__).resolve().parents[1] / "assets/img/profile/tools.svg").read_text()
    symbols = symbols.replace("<svg ", '<svg style="position:absolute;width:0;height:0" aria-hidden="true" ')
    jump = f'<span class="round" aria-hidden="true">{arrow}</span>'
    pictures = []
    for group, index in [(0, 0), (2, 2), (3, 1)]:
        _, _, folder, files = galleries[group]
        src = quote(photo_dir + folder + '/' + files[index])
        pictures.append(f'<img src="{src}" alt="">')
    tools = ''.join(f'<span>{icon(key)}</span>' for key, *_ in TOOLS)
    stack = ''.join(f'<a href="{link}">{icon(key)}<span><b>{label}</b>{description}</span>{arrow}</a>'
                    for key, label, description, link in TOOLS)
    about = f'''<p>I’m Sean, a computer science graduate from Cal State Northridge. I build tools that change how I use my computer.</p>
    <p>Air Mouse started as a glove idea. I used a webcam instead and built a way to move the pointer with my hand. With Island, I turned my MacBook’s notch into a home for the tools I use every day.</p>
    <p>Away from the screen, I repair electronics and photograph the trails around Los Angeles.</p>
    <div class="sheet-links"><a href="projects.html">Projects {arrow}</a><a href="workshop.html">Workshop {arrow}</a><a href="{cv}">Résumé {arrow}</a></div>'''
    status = f'''<p>I’m based in Los Angeles and open to relocating for roles in applied AI, computer vision, robotics software, or iOS and macOS development.</p>
    <div class="sheet-links"><a href="mailto:{email}">Email me {arrow}</a><a href="{cv}">Résumé {arrow}</a></div>'''
    return f'''{symbols}
<div class="board">
  <div class="upper">
    <section class="tile intro">
      <div class="intro-top">{MARK}<div class="local-time"><span data-day></span><time data-clock aria-label="Los Angeles time"></time></div></div>
      <h1>Hi, I’m {name} <span aria-hidden="true">👋</span><br>AI + software engineer<br>based in Los Angeles.</h1>
      <nav class="profiles" aria-label="Profiles and contact">
        <a href="{github}" target="_blank" rel="noopener">GitHub</a>
        <a href="{linkedin}" target="_blank" rel="noopener">LinkedIn</a>
        <a href="mailto:{email}">Email</a>
        <a href="{cv}" target="_blank" rel="noopener">Résumé</a>
        <a href="workshop.html">Workshop</a>
      </nav>
    </section>
    <div class="middle">
      <button type="button" class="tile portrait" data-sheet="about" aria-label="About Sean">
        <img src="assets/img/profile/user.svg" alt="" width="320" height="300">
      </button>
      <a class="tile hello" id="contact" href="contact.html">
        <span>Say hello <span aria-hidden="true">👋</span></span><strong>Let’s work together</strong>{jump}
      </a>
    </div>
    <div class="side">
      <button type="button" class="tile availability" data-sheet="availability">
        <span>Status</span><strong>Available</strong><span class="round" aria-hidden="true">+</span>
      </button>
      <button class="tile theme" type="button">{SUN}<span>Switch to <span class="mode">dark</span> mode.</span></button>
      <a class="tile works" href="projects.html"><span>Projects</span><strong>View my work</strong>{jump}</a>
      <button type="button" class="tile about" data-sheet="about"><span>About</span>{jump}</button>
    </div>
  </div>
  <div class="lower">
    <a class="tile trails" href="trails.html">
      <span>Photo journal</span><strong>Trails &amp; travel <br>photography</strong>{jump}
      <span class="prints">{''.join(pictures)}</span>
    </a>
    <a class="tile computer" href="computer.html">
      <span>Computer</span><strong>Try my apps</strong>{jump}
    </a>
    <button type="button" class="tile tools" data-sheet="stack">
      <span>Tools I use</span><strong>My daily stack</strong>
      <span class="tool-strip" aria-hidden="true">{tools}</span>
    </button>
  </div>
</div>
{dialog("about", "About me", about)}
{dialog("availability", "Open to work", status)}
{dialog("stack", "My daily stack", '<div class="stack-links">' + stack + '</div>')}'''
