"""Builds the static pages from the content below.

Run from the repo root:  python3 tools/build.py
Edit copy here, then rebuild. The generated .html files are committed so
GitHub Pages can serve them without a build step.
"""
import json, html, pathlib, hashlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
# Cache-busting version so browsers pick up new CSS/JS right after a deploy.
VER = hashlib.sha1(b"".join((ROOT / f).read_bytes() for f in ("app.js", "style.css", "tools/build.py"))).hexdigest()[:8]
SITE = "Layoff checklist"

# ---------------------------------------------------------------- items
# Stable ids: progress is saved in the browser by these ids, so don't rename them.
ITEMS = {
  # First steps / severance
  "f1": "Breathe. Nothing here has to happen in the next hour.",
  "f2": "Save what's yours before access goes away: your own pay stubs, benefits info, reviews, and contacts. Don't take company files.",
  "f3": 'Write down <a href="dates.html">your key dates</a>. The site turns them into deadlines.',
  "f4": "Ask HR to put anything verbal in writing: final pay, PTO payout, severance terms, and when benefits end.",
  "f5": 'Don\'t rush to sign severance, and know it\'s often negotiable: more weeks, help with COBRA, equity vesting, or how they\'ll describe your exit. An hour with an employment lawyer can be worth it. If you\'re 40 or older, US law usually gives you at least 21 days to review (45 in a group layoff) and 7 days to revoke after signing (<a href="https://www.eeoc.gov/laws/guidance/qa-understanding-waivers-discrimination-claims-employee-severance-agreements">EEOC</a>).',
  "f6": "Tell people when you're ready. Not before.",
  "f7": 'On a work visa? If you\'re on an H-1B or similar status, you usually have a grace period of up to 60 days to find a new sponsor or change status. Talk to an immigration attorney early (<a href="https://www.uscis.gov/working-in-the-united-states/options-for-nonimmigrant-workers-following-termination-of-employment">USCIS</a>).',
  "f8": 'Check whether the WARN Act applies. Many large layoffs require 60 days\' notice, or pay in place of notice (<a href="https://www.dol.gov/agencies/eta/layoffs/warn">DOL</a>). Some states have their own, stricter rules.',
  "f9": "Ask for a letter that says your role was eliminated. It helps with unemployment and future background checks.",
  # Unemployment
  "u1": 'Find your state\'s unemployment office with the <a href="https://www.careeronestop.org/LocalHelp/UnemploymentBenefits/find-unemployment-benefits.aspx">CareerOneStop Benefits Finder</a> (US Department of Labor).',
  "u2": "File for unemployment as soon as you can, even if you're getting severance. In most states your claim starts the week you file.",
  "u3": "Learn your routine. Most states have you certify (claim) every week or two. Put it on your calendar.",
  "u4": "Know the deadline for each certification. Missing it can cost you that week.",
  "u5": "Report severance, PTO payout, and any work or income exactly as your state asks. Under-reporting can mean repayment and penalties.",
  "u6": "Start a work search log: date, company, role, how you applied, and the result. Most states require a set number each week.",
  "u7": "Screenshot every confirmation and save every letter.",
  "u8": "If you get a denial or overpayment notice, find the appeal deadline right away. It's often short.",
  "u9": 'Decide on tax withholding. Benefits are taxable, and you can usually have 10% withheld (<a href="https://www.irs.gov/individuals/employees/unemployment-compensation">IRS</a>).',
  # Health
  "h1": "Find out the exact date your health coverage ends.",
  "h2": '<strong>COBRA</strong> keeps your exact plan, but you pay the full premium plus up to 2%. You get at least 60 days to elect it, and coverage is retroactive if you do (<a href="https://www.dol.gov/general/topic/health-plans/cobra">DOL</a>).',
  "h3": '<strong>Marketplace:</strong> losing job-based coverage opens a Special Enrollment Period. You have 60 days after coverage ends to enroll, and you can apply up to 60 days early (<a href="https://www.healthcare.gov/have-job-based-coverage/if-you-lose-job-based-coverage/">HealthCare.gov</a>). Lower income this year may mean lower premiums.',
  "h4": "Check a partner's employer plan. Losing coverage usually counts as a qualifying event there too.",
  "h5": "Spend down FSA money before it ends. HSA money is yours to keep.",
  "h6": "Book appointments and refills while your current plan is still active.",
  # Money
  "m1": "Write a bare-bones monthly budget and figure out your runway in months.",
  "m2": "Cancel or pause subscriptions you won't miss.",
  "m3": "Call lenders or your landlord early if a payment will be tight. Early calls get better options.",
  "m4": "Leave your 401(k) where it is or roll it over. Cashing out usually means taxes and penalties.",
  "m5": "Check for unvested equity, ESPP balances, and any deadline to exercise stock options.",
  "m6": "Ask whether life or disability insurance can be converted or carried with you.",
  "m7": "Expect a W-2 from your employer and a 1099-G from your state at tax time.",
  # Paperwork
  "p1": "Separation or layoff letter",
  "p2": "Severance agreement, signed copy",
  "p3": "Final pay stubs and PTO payout",
  "p4": "Benefits end notices and COBRA paperwork",
  "p5": "Unemployment confirmations and letters",
  "p6": "Work search log",
  # References / story
  "r1": "Ask two or three people to be references while your work is fresh. Get their personal emails.",
  "r2": "Ask HR what they'll confirm to future employers. Often it's just dates and title.",
  "r3": "Write down your wins and numbers now, before you forget them.",
  "r4": 'Write one neutral line for interviews, like "My role was cut in a company-wide layoff." Then talk about what you want next.',
  # Job search
  "j1": "Before you apply anywhere, take a week to decide what you want next: role, level, domain, and how you want to work.",
  "j2": "Update your resume and LinkedIn.",
  "j3": "Pick a short list of target companies instead of applying everywhere.",
  "j4": 'Message your network with a specific ask, not just "I\'m looking."',
  "j5": "Set up one tracker for applications. It can double as your work search log.",
  "j6": 'Use free help. Your local <a href="https://www.careeronestop.org/LocalHelp/AmericanJobCenters/find-american-job-centers.aspx">American Job Center</a> offers career coaching and training at no cost.',
  # Care
  "t1": "Keep a simple daily routine: a wake time, a walk, a stopping point.",
  "t2": "Set job search hours. It's a job, not your whole day.",
  "t3": "Talk to someone: a friend, a former coworker, a therapist. Ask whether your EAP still covers sessions after you leave.",
}

# ---------------------------------------------------------------- topics (resources)
TOPICS = [
  dict(slug="unemployment", title="Unemployment benefits", blurb="File, certify, and keep a log.",
       intro="File even if you're getting severance. Let your state decide what you qualify for.",
       items=["u1","u2","u3","u4","u5","u6","u7","u8","u9"],
       sources=[("CareerOneStop: Unemployment Benefits Finder","https://www.careeronestop.org/LocalHelp/UnemploymentBenefits/find-unemployment-benefits.aspx"),
                ("IRS: Unemployment compensation","https://www.irs.gov/individuals/employees/unemployment-compensation")]),
  dict(slug="health", title="Health insurance", blurb="COBRA or the Marketplace, and the 60-day windows.",
       intro="You usually have two paths. Compare both before you choose.",
       items=["h1","h2","h3","h4","h5","h6"],
       sources=[("US Department of Labor: COBRA","https://www.dol.gov/general/topic/health-plans/cobra"),
                ("HealthCare.gov: If you lose job-based coverage","https://www.healthcare.gov/have-job-based-coverage/if-you-lose-job-based-coverage/")]),
  dict(slug="severance", title="Severance and paperwork", blurb="What to ask, what to negotiate, what to keep.",
       intro="Get things in writing, take your time on anything you sign, and keep one folder.",
       items=["f4","f5","f9","f8","f7","p1","p2","p3","p4","p5","p6"],
       sources=[("EEOC: Waivers in severance agreements","https://www.eeoc.gov/laws/guidance/qa-understanding-waivers-discrimination-claims-employee-severance-agreements"),
                ("US Department of Labor: WARN Act","https://www.dol.gov/agencies/eta/layoffs/warn"),
                ("USCIS: Options for nonimmigrant workers after termination","https://www.uscis.gov/working-in-the-united-states/options-for-nonimmigrant-workers-following-termination-of-employment")]),
  dict(slug="money", title="Money", blurb="Runway, retirement, equity, taxes.",
       intro="Know your runway. Then protect the things that have deadlines.",
       items=["m1","m2","m3","m4","m5","m6","m7"], sources=[]),
  dict(slug="story", title="References and your story", blurb="Lock in references and your wins.",
       intro="Do this while the work is still fresh in everyone's mind.",
       items=["r1","r2","r3","r4"], sources=[],
       extra_title="Worth reading",
       extra=[("Why is it so hard to find a job right now?","https://curatedambition.substack.com/p/why-is-it-so-hard-to-find-a-job-right-now","Curated Ambition, on Substack. Context for why this market feels so hard, so you can tell your story without blaming yourself.")]),
  dict(slug="job-search", title="Job search", blurb="Decide first, then search with focus.",
       intro="A focused search beats a wide one. Start with what you want.",
       items=["j1","j2","j3","j4","j5","j6"], sources=[],
       extra_title="Job boards worth a look",
       extra=[("Jobright","https://jobright.ai","AI job matching across job boards, resume feedback, and help finding people at the companies you want."),
              ("Ladders","https://www.theladders.com","A job board focused on higher-paying professional roles.")]),
  dict(slug="care", title="Taking care of yourself", blurb="Routine, limits, and people.",
       intro="The search is long. Pace yourself like it is. And see <a href=\"helped.html\">things that helped me</a>.",
       note="<strong>People may not know what to say.</strong> Some will say the wrong thing. Some will be helpful. Either way, don't pay too much attention. That's more about them than you.",
       items=["t1","t2","t3"], sources=[]),
]

# ---------------------------------------------------------------- stages
STAGES = [
  dict(slug="coming", label="It's coming", sub="I've been told, but I'm still working",
       title="You've been told. Use the time you have.",
       lede="You still have access, benefits, and coworkers. A few small moves now make the weeks after easier.",
       items=["f2","f4","f9","h1","r1"],
       enough="That's it for now. Keep doing your job as well as you can stand to, and be kind to yourself.",
       next=("today", "After your last day")),
  dict(slug="today", label="Today or yesterday", sub="It just happened",
       title="Today, just a few things. Then rest.",
       lede="You don't need a plan yet. You need a few dates written down and a good night's sleep.",
       items=["f1","f2","f3","u2","f5","f7"],
       enough="That's enough for today. Really. The rest can wait until tomorrow.",
       next=("weeks", "Over the next week or two")),
  dict(slug="weeks", label="In the last week or two", sub="The dust is settling",
       title="This week: protect your income and your health coverage.",
       lede="These are the steps with real deadlines. Get them moving, and the rest gets quieter.",
       items=["u2","u3","h3","f5","m1"],
       enough="Once these are moving, you've done the hard part.",
       next=("later", "A few weeks in")),
  dict(slug="later", label="A month or more ago", sub="I'm in it now",
       title="A few weeks in: steady the routine, then look ahead.",
       lede="The urgent stuff is behind you. Now it's about pace, and about choosing what's next on purpose.",
       items=["u4","m5","r3","j1","t2"],
       enough="You're further along than it feels.",
       next=("resources", "Everything else, by topic")),
]

# ---------------------------------------------------------------- page chrome
def nav(active):
    links = [("start.html","Start here","start"),("dates.html","Your dates","dates"),("resources.html","Resources","resources")]
    lis = "".join(f'<li><a href="{h}"{" aria-current=\"page\"" if k==active else ""}>{t}</a></li>' for h,t,k in links)
    return f'''<nav class="navbar" aria-label="Site">
  <div class="nav-inner">
    <a class="brand" href="index.html">{SITE}</a>
    <button type="button" class="menu-btn" aria-expanded="false" aria-controls="nav-links">Menu</button>
    <ul class="nav-links" id="nav-links">{lis}<li class="nav-state"><label><span class="sr-only">Your state</span><select data-key="state" class="state-select nav-select"></select></label></li></ul>
  </div>
  <div class="nav-bar" title="Your overall progress" aria-hidden="true"><span id="nav-bar"></span></div>
</nav>'''

FOOT = '''<footer class="foot">
  <p>Not legal, tax, or financial advice. Rules differ by state and employer, so check your own paperwork and your state's site. Your progress and dates stay in this browser only.</p>
  <p>Made by <a href="https://www.tracylu.com">Tracy Lu</a>. It's what I wish I'd had after my own layoff. Last reviewed December 2026. Free to copy and adapt with credit (<a href="https://github.com/tracyyanglu-design/layoff-checklist">CC BY 4.0, on GitHub</a>).</p>
</footer>'''

def page(name, title, body, active="", cls="", desc="A gentle, step-by-step guide for the first weeks after a layoff in the US."):
    t = SITE if name=="index" else f"{title} · {SITE}"
    doc = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(t)}</title>
<meta name="description" content="{html.escape(desc)}">
<meta property="og:title" content="{html.escape(t)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:type" content="website">
<meta property="og:image" content="https://tracyyanglu-design.github.io/layoff-checklist/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="627">
<meta property="og:image:alt" content="I'm sorry. This really sucks. A gentle guide for the first weeks after a layoff.">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="style.css?v={VER}">
</head>
<body class="{cls}">
<a class="skip" href="#main">Skip to content</a>
{nav(active)}
<main id="main">
{body}
</main>
{FOOT}
<script src="data.js?v={VER}"></script>
<script src="app.js?v={VER}"></script>
</body>
</html>
'''
    (ROOT / f"{name}.html").write_text(doc)

def checks(ids):
    return '<ul class="checks">' + "".join(f'<li data-id="{i}">{ITEMS[i]}</li>' for i in ids) + "</ul>"

# ---------------------------------------------------------------- pages
page("index", "", '''
<section class="landing">
  <div class="hug-row"><button type="button" class="hug" aria-label="A kind word"><span aria-hidden="true">🫂</span></button><p class="hug-line" aria-live="polite">Tap for a kind word</p></div>
  <p class="welcome" id="welcome" hidden></p>
  <p class="eyebrow">If you were just laid off</p>
  <h1>I'm sorry. This really sucks.</h1>
  <div class="landing-body">
    <p>I've been here. <strong>This isn't a verdict on you.</strong></p>
    <p>You don't have to tell anyone today, or figure it all out this week.</p>
    <p><strong>Take a minute to breathe.</strong> Feel your feelings. Try to be kind to yourself.</p>
    <p><strong>You will get through this.</strong></p>
  </div>
  <div class="cta-row">
    <a class="btn primary" href="start.html">Take one small step</a>
    <a class="btn quiet" href="resources.html">Go straight to resources <span class="arrow" aria-hidden="true">→</span></a>
  </div>
  <p class="landing-note">Use it as a starting point. Check things off, add your dates, then <a href="export.html">print it or save it</a> as a PDF, Word doc, or Google Doc.</p>
</section>
''', cls="is-landing",
 desc="I'm sorry. This sucks. A gentle, step-by-step guide for the first weeks after a layoff in the US.")

stage_cards = "".join(f'''<a class="choice" href="{s["slug"]}.html"><span class="choice-label">{s["label"]}</span><span class="choice-sub">{s["sub"]}</span><span class="arrow" aria-hidden="true">→</span></a>''' for s in STAGES)
page("start", "Start here", f'''
<section class="narrow">
  <p class="eyebrow">Start here</p>
  <h1>When did it happen?</h1>
  <p class="lede">Pick the closest one. You'll get only the few steps that matter right now.</p>
  <div class="state-first">
    <label for="start-state">Where do you live?</label>
    <select id="start-state" data-key="state" class="state-select"></select>
    <span class="state-why">So we can link your state's unemployment office and health marketplace. You can change it anytime in the top bar.</span>
  </div>
  <div class="choices">{stage_cards}</div>
  <p class="aside">Not sure? <a href="today.html">Start with today</a>. You can't pick wrong.</p>
</section>
''', active="start")

for i, s in enumerate(STAGES):
    nslug, nlabel = s["next"]
    page(s["slug"], s["label"], f'''
<section class="narrow stage">
  <p class="eyebrow"><a href="start.html">When did it happen?</a> · {s["label"]}</p>
  <h1>{s["title"]}</h1>
  <p class="lede">{s["lede"]}</p>
  <div class="group">{checks(s["items"])}<div class="clear-under"><button type="button" class="chip-btn" data-clear="page"><span aria-hidden="true">↺</span> Uncheck all</button></div></div>
  <p class="enough">{s["enough"]}</p>
  {'<a class="helped-link" href="helped.html"><span aria-hidden="true">🫶</span> Things that helped me <span aria-hidden="true">→</span></a>' if s["slug"] in ("weeks", "later") else ""}
  <a class="next-card" href="{nslug}.html"><span class="next-k">Next</span><span class="next-t">{nlabel}</span><span class="arrow" aria-hidden="true">→</span></a>
  <p class="aside">Or browse <a href="resources.html">all resources by topic</a>.</p>
</section>
''', active="start")

page("dates", "Your dates", '''
<section class="narrow">
  <p class="eyebrow">Your dates</p>
  <h1>Turn your dates into deadlines.</h1>
  <p class="lede">Add what you know. Leave the rest blank. You'll see what's coming up, and the same dates show up as reminders on the steps they affect.</p>
  <div class="dates">
    <div class="date-grid">
      <label>Your state <select data-key="state" class="state-select"></select></label>
      <label>Last day worked <input type="date" data-key="date-last-worked"></label>
      <label>Health coverage ends <input type="date" data-key="date-coverage-ends"></label>
      <label>Severance signing deadline <input type="date" data-key="date-severance-deadline"></label>
    </div>
  </div>
  <div id="timeline" class="timeline" hidden>
    <h2>Coming up</h2>
    <ol id="timeline-list"></ol>
    <p class="fine">Estimates from common federal rules and typical state practice. Your notices and your state's site have the final word.</p>
  </div>
  <div class="clear-row"><button type="button" class="quiet" data-clear="dates">Clear dates</button><span class="aside-inline">Saved in this browser only. Nothing is sent anywhere.</span></div>
</section>
''', active="dates")

cards = "".join(f'''<a class="topic-card" href="{t["slug"]}.html"><span class="topic-title">{t["title"]}</span><span class="topic-blurb">{t["blurb"]}</span><span class="topic-count" data-topic="{t["slug"]}"></span></a>''' for t in TOPICS)
page("resources", "Resources", f'''
<section class="wide">
  <p class="eyebrow">Resources</p>
  <h1>You've got this. Here's everything, by topic.</h1>
  <p class="lede">Take them in any order. Each page is short, with links to official sources. Make it yours: check things off, add your dates, then <a href="export.html">print or save your copy</a>.</p>
  <div class="topic-grid">{cards}
    <a class="topic-card is-warm" href="helped.html"><span class="topic-title">Things that helped me</span><span class="topic-blurb">Community, sunshine, and something new.</span></a>
    <a class="topic-card is-tool" href="dates.html"><span class="topic-title">Your dates</span><span class="topic-blurb">Turn your dates into a deadline list.</span></a>
  </div>
  <div class="toolbar">
    <a class="btn primary" href="export.html">Save as PDF, Word, or Google Docs</a>
    <button type="button" class="quiet" data-clear="checks">Clear checklist</button>
    <button type="button" class="quiet" data-clear="dates">Clear dates</button>
    <span id="status" role="status" aria-live="polite"></span>
  </div>
</section>
''', active="resources")

for i, t in enumerate(TOPICS):
    nxt = TOPICS[(i+1) % len(TOPICS)]
    extra = ""
    if t.get("extra"):
        extra = '<div class="resources-box"><h2>' + t.get("extra_title", "Helpful reads and tools") + '</h2><ul>' + "".join(
            f'<li><a href="{u}">{html.escape(n)}</a><span>{html.escape(d)}</span></li>' for n,u,d in t["extra"]) + "</ul></div>"
    src = ""
    if t["sources"]:
        src = '<div class="sources"><h2>Sources</h2><ul>' + "".join(f'<li><a href="{u}">{html.escape(n)}</a></li>' for n,u in t["sources"]) + "</ul></div>"
    page(t["slug"], t["title"], f'''
<section class="narrow topic">
  <p class="eyebrow"><a href="resources.html">Resources</a></p>
  <h1>{t["title"]}</h1>
  <p class="lede">{t["intro"]}</p>
  {('<p class="enough">' + t["note"] + '</p>') if t.get("note") else ""}
  {'<div class="state-box" data-state-box="' + t["slug"] + '"></div>' if t["slug"] in ("unemployment","health") else ""}
  <div class="group" id="{t["slug"]}-list"><div class="count-line"><span><span class="count"></span> done</span><button type="button" class="chip-btn" data-clear="page"><span aria-hidden="true">↺</span> Uncheck all</button></div>{checks(t["items"])}</div>
  {extra}
  {src}
  <a class="next-card" href="{nxt["slug"]}.html"><span class="next-k">Next topic</span><span class="next-t">{nxt["title"]}</span><span class="arrow" aria-hidden="true">→</span></a>
</section>
''', active="resources")

# ---------------------------------------------------------------- things that helped me
HELPED = [
  ("🫶", "Find your people.", "Join a community. Maybe that's a WhatsApp group, or a Slack for alumni of your company. It helps to talk with people going through the same thing."),
  ("🌤️", "Move your body. Go outside.", "Enjoy the sun. Even a short walk resets the day."),
  ("☕", "Talk to someone outside tech.", "It's a good reminder that there's a whole world beyond this."),
  ("🎨", "Do what you wished you had time for.", "Start a book, a painting, or a recipe. Pick something that makes you feel good, and like you're learning something or gaining a new skill."),
  ("💪", "Remember that you can do hard things.", "You've gotten up every time you've been knocked down before, and you will again."),
]
helped_cards = "".join(f'<li class="helped-card"><span class="helped-icon" aria-hidden="true">{i}</span><div><h2>{h}</h2><p>{b}</p></div></li>' for i, h, b in HELPED)
page("helped", "Things that helped me", f"""
<section class="narrow helped">
  <p class="eyebrow"><a href="resources.html">Resources</a></p>
  <h1>Things that helped me</h1>
  <p class="lede">Not a to-do list. Just what made the hard days lighter for me.</p>
  <ul class="helped-list">{helped_cards}</ul>
  <a class="next-card" href="resources.html"><span class="next-k">When you're ready</span><span class="next-t">Back to resources</span><span class="arrow" aria-hidden="true">→</span></a>
</section>
""", active="resources", desc="Things that helped me after my layoff: community, getting outside, and making time for something new.")

# ---------------------------------------------------------------- states
# Official state unemployment (UI) sites, and the state's own health insurance
# marketplace where it runs one (otherwise HealthCare.gov). Reviewed Dec 2026.
STATES = {
 "AL": ("Alabama", "https://labor.alabama.gov/", None),
 "AK": ("Alaska", "https://labor.alaska.gov/unemployment/", None),
 "AZ": ("Arizona", "https://des.az.gov/services/employment/unemployment-individual", None),
 "AR": ("Arkansas", "https://dws.arkansas.gov/", None),
 "CA": ("California", "https://edd.ca.gov/", ("Covered California", "https://www.coveredca.com/")),
 "CO": ("Colorado", "https://cdle.colorado.gov/unemployment", ("Connect for Health Colorado", "https://connectforhealthco.com/")),
 "CT": ("Connecticut", "https://portal.ct.gov/dol", ("Access Health CT", "https://www.accesshealthct.com/")),
 "DE": ("Delaware", "https://labor.delaware.gov/divisions/unemployment-insurance/", None),
 "DC": ("District of Columbia", "https://does.dc.gov/", ("DC Health Link", "https://dchealthlink.com/")),
 "FL": ("Florida", "https://www.floridajobs.org/", None),
 "GA": ("Georgia", "https://dol.georgia.gov/", ("Georgia Access", "https://georgiaaccess.gov/")),
 "HI": ("Hawaii", "https://labor.hawaii.gov/ui/", None),
 "ID": ("Idaho", "https://www.labor.idaho.gov/", ("Your Health Idaho", "https://www.yourhealthidaho.org/")),
 "IL": ("Illinois", "https://ides.illinois.gov/", ("Get Covered Illinois", "https://getcovered.illinois.gov/")),
 "IN": ("Indiana", "https://www.in.gov/dwd/", None),
 "IA": ("Iowa", "https://workforce.iowa.gov/", None),
 "KS": ("Kansas", "https://www.dol.ks.gov/", None),
 "KY": ("Kentucky", "https://kcc.ky.gov/", ("kynect", "https://kynect.ky.gov/")),
 "LA": ("Louisiana", "https://www.laworks.net/", None),
 "ME": ("Maine", "https://www.maine.gov/unemployment/", ("CoverME.gov", "https://www.coverme.gov/")),
 "MD": ("Maryland", "https://labor.maryland.gov/employment/", ("Maryland Health Connection", "https://www.marylandhealthconnection.gov/")),
 "MA": ("Massachusetts", "https://www.mass.gov/unemployment-insurance-ui-online", ("Massachusetts Health Connector", "https://www.mahealthconnector.org/")),
 "MI": ("Michigan", "https://www.michigan.gov/leo/bureaus-agencies/uia", None),
 "MN": ("Minnesota", "https://www.uimn.org/", ("MNsure", "https://www.mnsure.org/")),
 "MS": ("Mississippi", "https://mdes.ms.gov/", None),
 "MO": ("Missouri", "https://labor.mo.gov/", None),
 "MT": ("Montana", "https://dli.mt.gov/", None),
 "NE": ("Nebraska", "https://dol.nebraska.gov/", None),
 "NV": ("Nevada", "https://detr.nv.gov/", ("Nevada Health Link", "https://www.nevadahealthlink.com/")),
 "NH": ("New Hampshire", "https://www.nhes.nh.gov/", None),
 "NJ": ("New Jersey", "https://myunemployment.nj.gov/", ("Get Covered New Jersey", "https://nj.gov/getcoverednj/")),
 "NM": ("New Mexico", "https://www.dws.state.nm.us/", ("beWellnm", "https://www.bewellnm.com/")),
 "NY": ("New York", "https://dol.ny.gov/", ("NY State of Health", "https://nystateofhealth.ny.gov/")),
 "NC": ("North Carolina", "https://des.nc.gov/", None),
 "ND": ("North Dakota", "https://www.jobsnd.com/", None),
 "OH": ("Ohio", "https://unemployment.ohio.gov/", None),
 "OK": ("Oklahoma", "https://oesc.ok.gov/", None),
 "OR": ("Oregon", "https://unemployment.oregon.gov/", None),
 "PA": ("Pennsylvania", "https://www.uc.pa.gov/", ("Pennie", "https://pennie.com/")),
 "RI": ("Rhode Island", "https://dlt.ri.gov/", ("HealthSource RI", "https://healthsourceri.com/")),
 "SC": ("South Carolina", "https://dew.sc.gov/", None),
 "SD": ("South Dakota", "https://dlr.sd.gov/", None),
 "TN": ("Tennessee", "https://www.tn.gov/workforce.html", None),
 "TX": ("Texas", "https://www.twc.texas.gov/", None),
 "UT": ("Utah", "https://jobs.utah.gov/", None),
 "VT": ("Vermont", "https://labor.vermont.gov/", ("Vermont Health Connect", "https://healthconnect.vermont.gov/")),
 "VA": ("Virginia", "https://www.vec.virginia.gov/", ("Virginia's Insurance Marketplace", "https://marketplace.virginia.gov/")),
 "WA": ("Washington", "https://esd.wa.gov/", ("Washington Healthplanfinder", "https://www.wahealthplanfinder.org/")),
 "WV": ("West Virginia", "https://workforcewv.org/", None),
 "WI": ("Wisconsin", "https://dwd.wisconsin.gov/uiben/", None),
 "WY": ("Wyoming", "https://www.wyomingworkforce.org/", None),
}

# ---------------------------------------------------------------- export page
topic_blocks = "".join(
    f'<section class="ex-topic"><h2>{t["title"]}</h2>{checks(t["items"])}</section>' for t in TOPICS)
page("export", "Save or share", f"""
<section class="narrow export">
  <div class="no-print">
    <p class="eyebrow"><a href="resources.html">Resources</a></p>
    <h1>Save it, print it, or make it yours.</h1>
    <p class="lede">Take the full checklist with you, including your checkmarks and dates.</p>
    <div class="export-options">
      <button type="button" class="ex-opt" id="ex-pdf"><span class="ex-t">PDF</span><span class="ex-d">Opens your print window. Choose "Save as PDF".</span></button>
      <a class="ex-opt" id="ex-docx" href="layoff-checklist.docx" download><span class="ex-t">Word (.docx)</span><span class="ex-d">A blank copy to fill in. Opens in Word or Pages.</span></a>
      <button type="button" class="ex-opt" id="ex-gdocs"><span class="ex-t">Google Docs</span><span class="ex-d">Copies it with your progress. Paste into a new doc, then one shortcut turns the bullets into checkboxes.</span></button>
    </div>
    <p id="status" class="ex-status" role="status" aria-live="polite"></p>
    <p class="aside">You can also upload the Word file to Google Drive and choose Open with Google Docs.</p>
  </div>
  <div class="printable" id="printable">
    <h1 class="print-title">Laid off? A first-month checklist</h1>
    <p class="print-sub">Not legal, tax, or financial advice. Rules differ by state and employer.</p>
    <section class="ex-topic"><h2>Your key dates</h2><dl class="ex-dates" id="ex-dates"></dl></section>
    {topic_blocks}
  </div>
</section>
""", active="resources")

# ---------------------------------------------------------------- Word file
def build_docx():
    try:
        import docx
        from docx.shared import Pt, RGBColor
    except ImportError:
        print("python-docx not installed; skipping layoff-checklist.docx")
        return
    import re
    def plain(h): return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", h)).replace("&amp;", "&").strip()
    d = docx.Document()
    st = d.styles["Normal"]; st.font.name = "Calibri"; st.font.size = Pt(11)
    d.add_heading("Laid off? A first-month checklist", 0)
    d.add_paragraph("A plain checklist for the first weeks after a layoff in the US. Delete what doesn't apply. Rules differ by state and employer, so treat this as a map, not legal or financial advice.")
    d.add_heading("Your key dates", 1)
    for lbl in ["Your state", "Last day worked", "Health coverage ends", "Severance signing deadline"]:
        d.add_paragraph(f"{lbl}: ______________")
    for t in TOPICS:
        d.add_heading(t["title"], 1)
        d.add_paragraph(plain(t["intro"])).runs[0].italic = True
        for i in t["items"]:
            d.add_paragraph("☐  " + plain(ITEMS[i]))
        if t.get("extra"):
            d.add_paragraph(t.get("extra_title", "Helpful reads and tools")).runs[0].bold = True
        for n, u, desc in t.get("extra", []):
            d.add_paragraph(f"{n}: {u}")
        if t["sources"]:
            p = d.add_paragraph(); r = p.add_run("Sources: " + "; ".join(f"{n} ({u})" for n, u in t["sources"])); r.font.size = Pt(9); r.font.color.rgb = RGBColor(0x5d, 0x58, 0x66)
    d.add_paragraph()
    p = d.add_paragraph(); r = p.add_run("Not legal, tax, or financial advice. Find your state's unemployment office: https://www.careeronestop.org/LocalHelp/UnemploymentBenefits/find-unemployment-benefits.aspx"); r.font.size = Pt(9)
    d.core_properties.title = "Laid off? A first-month checklist"
    d.save(ROOT / "layoff-checklist.docx")
build_docx()

# Data for the copy button and progress counts.
data = {"states": {k: {"name": v[0], "ui": v[1], "mkt": (list(v[2]) if v[2] else None)} for k, v in STATES.items()},
        "topics": [{"slug": t["slug"], "title": t["title"], "items": [{"id": i, "text": ITEMS[i]} for i in t["items"]]} for t in TOPICS]}
(ROOT / "data.js").write_text("window.LAYOFF_DATA = " + json.dumps(data, indent=1) + ";\n")
print("built", len(STAGES) + len(TOPICS) + 6, "pages")
