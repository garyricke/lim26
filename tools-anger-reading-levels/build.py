"""Builds docs-anger-reading-levels.html: Lesson 3, 8th grade (verbatim from docs-anger-program.html) beside a 12th grade rewrite."""
import re,html
src=open('docs-anger-program.html').read()
l3=src[src.index('id="l3"'):src.index('<!-- LESSON 4 -->')]
gate=re.search(r'(?s)<script>\s*\(function\(\)\{.*?lim_anger_auth.*?</script>',src).group(0)
assert gate.count('<script>')==1
P=lambda s:re.findall(r'(?s)<p(?: class="[^"]*")?>(.*?)</p>',s)
def cut(a,b): i=l3.index(a); return l3[i:l3.index(b,i)]
story=P(cut('<div class="story">','<div class="disc">'))
qs=re.findall(r'<li>(.*?)</li>',cut('<div class="disc">','<h4>Section 2'))
t=cut('<h4>Section 2','<h4>Section 3'); tp=P(t); st=re.findall(r'<li>(.*?)</li>',t)
cult=re.search(r'(?s)Culture question</b>(.*?)</div>',t).group(1)
ex=P(cut('<h4>Exercise','<h4>Practice'))[0]; pr=P(cut('<h4>Practice','<h4>Closing'))[0]; cl=P(cut('<h4>Closing','<div class="fac">'))[0]
assert len(story)==5 and len(qs)==4 and len(st)==4 and len(tp)==4,(len(story),len(qs),len(st),len(tp))
ol=lambda x:'<ol>'+''.join(f'<li>{i}</li>' for i in x)+'</ol>'
p=lambda *x:''.join(f'<p>{i}</p>' for i in x)
ROWS=[
('Story: Nathan&rsquo;s First&nbsp;Job',p(*story),p(
"Shortly after graduating from high school, Nathan was hired at the local building supply store, where he loaded lumber and assisted customers. He took pride in the work, and he intended to save enough money to leave his parents&rsquo; house, where his relationship with his father had grown increasingly&nbsp;strained.",
"His supervisor, it turned out, was a man who drank, and on some mornings Nathan could smell the alcohol on his breath. The man was unpredictable and quick to find fault, even though Nathan was conscientious and maintained good relationships with everyone else. The situation was painfully familiar, because his father was also a drinker, and Nathan responded as he had learned to respond at home: he became quiet, he tried harder, and he avoided the man whenever possible, although nothing he did was ever considered good&nbsp;enough.",
"One Monday, having unloaded an entire truckload of lumber and cement without assistance, Nathan asked for the ten-minute break to which he was entitled, and the supervisor responded by yelling, &ldquo;What&rsquo;s the matter with you,&nbsp;kid? Can&rsquo;t you do anything&nbsp;right?&rdquo;",
"Years of accumulated resentment surfaced in an instant, and Nathan shoved the man, who fell to the&nbsp;ground. &ldquo;Nothing I do is ever good enough for you!&rdquo; Nathan shouted. &ldquo;I&nbsp;quit!&rdquo;",
"Afterward, several coworkers who had witnessed the supervisor&rsquo;s behavior spoke with both Nathan and the manager. Rather than dismissing Nathan, the store transferred him to another&nbsp;department.")),
('Discussion&nbsp;questions',ol(qs),ol([
"What triggered Nathan&rsquo;s reaction, and what earlier experiences gave those triggers their&nbsp;power?",
"To what extent was Nathan aware that he was responding to his past as well as to his&nbsp;supervisor?",
"Looking back, at what points could Nathan have recognized that his anger was&nbsp;escalating?",
"What alternatives were available to him, and what would have made them difficult to&nbsp;choose?"])),
('Teaching: what a trigger&nbsp;is',p(tp[0],tp[1]),p(
"A <strong>trigger</strong> is any stimulus that provokes a strong emotional or physical reaction because it is associated, often outside our awareness, with an earlier painful experience. External triggers originate in our surroundings, such as a loud voice, a person standing too close, or the experience of being ignored. Internal triggers arise within us, such as an intrusive memory, repeated reflection on a past injustice, or a sudden sense of&nbsp;shame.",
"Serious or repeated trauma can alter the way the brain evaluates danger. The amygdala, which functions as an alarm system, becomes sensitized and reacts to situations that merely <em>resemble</em> the original threat. At the same time, the prefrontal cortex, which is responsible for reasoning and self-control, becomes less able to regulate that alarm. This explains why a triggered reaction can feel immediate and overwhelming even when no real danger is&nbsp;present.")),
('Teaching: the anger&nbsp;cycle',p(tp[2])+ol(st),p("Anger typically progresses through four&nbsp;stages:")+ol([
"<strong>Trigger:</strong> an event activates the&nbsp;reaction.",
"<strong>Escalation:</strong> the heart rate increases, muscles tense, and attention narrows to the perceived&nbsp;threat.",
"<strong>Expression:</strong> anger is released outwardly through yelling, hitting or slamming, or turned inward through withdrawal and&nbsp;silence.",
"<strong>Aftermath:</strong> the body remains physically aroused for hours, which lowers the threshold for another episode. Guilt or shame frequently&nbsp;follows."])),
('Teaching: warning&nbsp;signs',p(tp[3]),p(
"The most effective opportunity to interrupt the cycle occurs during <strong>escalation</strong>, which requires recognizing your own warning signs. These signs fall into four categories: <strong>physical</strong> (a flushed face, a tight chest, a clenched jaw), <strong>behavioral</strong> (pacing, pointing, raising your voice), <strong>emotional</strong> (feeling hurt, embarrassed or disrespected) and <strong>cognitive</strong> (assuming that &ldquo;he did that on purpose,&rdquo; or imagining&nbsp;revenge).")),
('Culture&nbsp;question',p(cult),p(
"Which behaviors are considered disrespectful in your culture, although an outsider might not recognize them as such? Consider, for example, direct eye contact, interrupting an Elder, or being hurried, and identify any that provoke anger in&nbsp;you.")),
('Exercise: body map and trigger&nbsp;list',p(ex),p(
"Using an outline of the human body, color the area where you first experience anger, and then indicate where the sensation travels, using whatever colors seem appropriate. Next, review the trigger checklist in the workbook (adapted from Joe&rsquo;s Session&nbsp;II), identify those that apply to you, and add any that are missing. Finally, select the three that affect you most&nbsp;significantly.")),
('Practice: &ldquo;Take a&nbsp;beat&rdquo;',p(pr),p(
"Recall an occasion when you were mildly angry, rather than your most intense experience. Observe where your body responds, whether in the stomach, chest, jaw or hands, and then direct your breathing toward that area and allow the tension to release. Because the body retains an emotion longer than the mind does, deliberately relaxing the body helps anger subside more quickly. The next time you notice the sensation, pause before you&nbsp;respond.")),
('Between-session&nbsp;challenge',p(cl),p(
"<strong>Between-session challenge:</strong> Maintain an anger log. For each incident, record the event that triggered your anger, the physical sensations you observed, and the way you&nbsp;responded.")),
]
def txt(h):
    h=re.sub(r'</(p|li)>','. ',h); h=html.unescape(re.sub('<[^>]+>','',h)).replace('\xa0',' ')
    return re.sub(r'([.?!:”])\s*\.',r'\1',h)
def syl(w):
    w=re.sub('[^a-z]','',w.lower())
    if not w: return 0
    n=len(re.findall('[aeiouy]+',w))
    if w.endswith('e') and not w.endswith('le') and n>1: n-=1
    if re.search('[^td]ed$',w) and n>1: n-=1
    return max(n,1)
def fk(h):
    x=txt(h); W=[w for w in re.findall(r"[A-Za-z’'-]+",x) if syl(w)]; S=[s for s in re.split(r'[.?!]+',x) if re.search('[A-Za-z]{2}',s)]
    return len(W),.39*len(W)/len(S)+11.8*sum(map(syl,W))/len(W)-15.59
A,B=fk(''.join(r[1] for r in ROWS)),fk(''.join(r[2] for r in ROWS))
TA,TB=(fk(''.join(r[k] for r in ROWS if 'Teaching' in r[0])) for k in(1,2))
print('8th',A,'12th',B,'teaching only',TA,TB)
rows=''.join(f'<section class="row"><h2>{h}</h2><div class="cols"><div class="c a"><span class="lab">Now</span>{a}</div><div class="c b"><span class="lab">High school&nbsp;senior</span>{b}</div></div></section>' for h,a,b in ROWS)
r=lambda v:f'{v:.1f}'
open('docs-anger-reading-levels.html','w').write(f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><link rel="canonical" href="https://www.lutheranindianministries.org/anger-reading-levels">
<link rel="icon" type="image/svg+xml" href="/brand/lim-favicon-2026-black-back.svg">
<title>Reading levels, side by side: Lesson 3 of Turning Away From Wrath</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Merriweather:wght@700;900&family=Barlow+Condensed:wght@700;800&family=Open+Sans:wght@400;600;700&display=swap" rel="stylesheet">
<style>
*{{box-sizing:border-box}}body{{margin:0;background:#F7F5F0;color:#282924;font:400 1rem/1.65 "Open Sans",system-ui,sans-serif}}
h1,h2{{text-wrap:balance}}p,li{{text-wrap:pretty}}
.wrap{{max-width:1080px;margin:0 auto;padding:0 16px 4rem}}
header{{background:#282924;color:#fff;padding:1.8rem 0}}header .wrap{{padding-bottom:0}}
header a{{color:#FFDE16;font-weight:600}}h1{{font:900 1.7rem/1.25 "Merriweather",serif;margin:.6rem 0 .5rem}}header p{{margin:0;max-width:44rem;color:rgba(255,255,255,.85)}}
.key{{background:#fff;border:1px solid #E3DFD5;border-radius:12px;padding:1rem 1.2rem;margin:1.4rem 0}}.key p{{margin:.3rem 0}}
table{{border-collapse:collapse;width:100%;margin:.4rem 0 .6rem}}th,td{{text-align:left;padding:.4rem .5rem .4rem 0;border-bottom:1px solid #E3DFD5}}
h2{{font:800 1.15rem/1.2 "Barlow Condensed",sans-serif;letter-spacing:.06em;text-transform:uppercase;margin:2rem 0 .6rem}}
.cols{{display:grid;grid-template-columns:1fr 1fr;gap:.8rem}}
.c{{background:#fff;border:1px solid #E3DFD5;border-radius:12px;padding:1rem 1.2rem}}.a{{box-shadow:inset 0 4px 0 #FFDE16}}.b{{box-shadow:inset 0 4px 0 #282924}}
.lab{{display:block;font:800 .82rem/1 "Barlow Condensed",sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#6B6A62;margin:.2rem 0 .7rem}}
.c p{{margin:0 0 .8rem}}.c>*:last-child{{margin-bottom:0}}.c ol{{margin:0 0 .8rem;padding-left:1.3rem}}.c li{{margin-bottom:.35rem}}
@media(max-width:760px){{.cols{{grid-template-columns:1fr}}h1{{font-size:1.4rem}}}}
</style>
{gate}
</head><body>
<header><div class="wrap"><a href="/checkin/2026-12-28">Back to the Dec&nbsp;28 agenda</a><h1>Lesson&nbsp;3 at two reading&nbsp;levels</h1><p>&ldquo;What sets me off?&rdquo; from the anger management draft. The same story, teaching and exercises, written at two levels for Joe and Robert to&nbsp;compare.</p></div></header>
<main class="wrap"><div class="key"><table><tr><th></th><th>Now (aimed at 8th&nbsp;grade)</th><th>High school senior</th></tr>
<tr><td>Measured grade level</td><td><b>{r(A[1])}</b></td><td><b>{r(B[1])}</b></td></tr><tr><td>Teaching sections only</td><td>{r(TA[1])}</td><td>{r(TB[1])}</td></tr><tr><td>Words</td><td>{A[0]}</td><td>{B[0]}</td></tr></table>
<p><b>The draft reads easier than we thought.</b> It was aimed at 8th grade, but this lesson measures closer to&nbsp;5th. So there is room to move up without going all the way to a high school&nbsp;senior.</p>
<p>Grade levels are estimates from the Flesch-Kincaid formula. The senior version uses harder words and longer sentences, but <b>adds no new teaching points</b>. How much to teach is a separate&nbsp;question.</p>
<p>The Bible passages are the same in both, so they aren&rsquo;t repeated here. See the <a href="/anger-program#l3">full lesson in the&nbsp;draft</a>.</p></div>
{rows}</main></body></html>''')
