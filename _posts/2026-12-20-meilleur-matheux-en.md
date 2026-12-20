---
title: "How I became the world's best mathematician (inside my browser)"
description: "24 wins, 120/120, math Elo 1533, fastest answer 0.0s: on smartestcountry.com, I replaced my browser with a script. I am terrible at math."
lang: en
ref: meilleur-matheux
category: web
image: /assets/img/og/meilleur-matheux-en.png
permalink: /en/posts/meilleur-matheux/
date: 2026-12-20 14:35:00 +0100
tags: [web, cheating, websocket, elo]
---

Look at the profile. `/u/Willyboy`, math mode: 24 games, 24 wins, 0 losses, 0 draws. 120 correct answers out of 120. Math Elo up from 1200 to 1533. Best streak: 24, still going. And at the bottom of the card, that line: "Fastest correct answer: 0.0s".

Nobody computes √324 in zero milliseconds.

![My profile on smartestcountry.com]({{ '/assets/img/smartestcountry-profil.png' | relative_url }})

I found a very friendly little quiz site, [smartestcountry.com](https://smartestcountry.com/), and I cheated on it. Not with a movie hack: I replaced my browser with a Node script that speaks the same WebSocket as the page. Thirty lines of nothing much, and now I'm the world's best mathematician. And no, I didn't warn the creator before publishing: more on that at the bottom.

## The game, and why it's tempting

How smartestcountry.com works: you get paired with a random stranger somewhere in the world, five questions, and every right answer scores for your country. Math questions are generated fresh for every match, easy to hard. Countries are ranked with a chess-style rating. The site's footer says "ranked by share of correct answers", the math mode says "chess style rating": both numbers sit side by side on the profile, and the site never seems to have decided which one counts.

Its terms of use, on the other hand, are clear: "Do not use scripts, bots or anything else that answers for you or plays many games automatically." I quote them because I broke them 24 times.

One detail changes everything: the site doesn't rank you. It ranks France. Every right answer feeds the country's stats.

My starting point: math Elo 1200, like everyone else. And a real math level I usually sum up in one sentence: I'm terrible at math. A middle-school multiple choice test makes me sweat. Being "the world's best mathematician" was a guilty pleasure before I even started.

## First wall: "rating was 1200, now 1200"

The client is JavaScript, so it's optional. I plugged a WebSocket client into the same endpoint as the page, with my cookies, and watched the messages go by. Six types, not one more:

```text
← hi    {cc, tk, board}                        tk present = no pass needed on this connection
→ play  {seen, card}                           we present the last signed card
← start {you: {r}, opp: {cc, kind, r}, card}
← q     {i, kind, prompt|args, choices, ms}    ms = the limit (15000, then 30000)
→ a     {i, c, ms}                             c = chosen index, ms = declared number
← r     {correct, you: {c, pts, score}, opp}   pts = round(100 + 50 × (1 - ms/limit))
← end   {result, you, opp, rating: {was, now}, card, oppR}
```

First try: the server sends me the question in plain text, I answer right, I send `ms: 1`, and the score announces 750 points for the game (150 per question). A win. And the server proudly replies: `rating was 1200, now 1200`. Nothing in the stats. Flat. I chained four wins, four times 1200 → 1200 in my logs.

The server does what the client doesn't: it clocks the gap itself between sending the question and receiving the answer. Sent too fast, the answer is rejected: flat rating, nothing in the stats. With about half a second of waiting, it goes through. I never measured the threshold more precisely than those two tries. The whole trick is then one line: I wait 580 to 620 ms (a human reading and clicking, plausible), then declare `ms: 1`. The server accepts, pays 150 points per question, 750 per game.

And Elo follows. K = 40, so +40 × (1 - E) per game: against a ghost my level, +15 to +20 every time. All that's left is to keep going.

## The signed card, and the cold sweat

One architecture detail: ratings don't live in an account. They live in a signed card (HMAC) stored in `localStorage`, and you have to pass it back on every `play`. The server only keeps the last game received. You can replay an old card, you can't edit it.

My very first try used an empty card. Result: my general rating dropped back to 1200, and the stats showed 1200/0 instead of the old 1229/14. Luckily, the old signed card was still sitting in the browser. I replayed it on the next `play`, and the general rating came back to 1229/14. The kind of cold sweat you don't forget over a quiz site.

By the end, the math card read 1533, the general one 1229, and the other modes hadn't moved a point.

## The script, roughly

The whole client fits in about thirty lines. Same messages, same cookies (masked here), same endpoint as the page:

```js
// node >= 22, npm i ws
import WS from 'ws';

const COOKIE = 'sc_pass=…; __Host-sc=…';
const ws = new WS('wss://smartestcountry.com/ws?lang=fr&mode=math', {
  headers: { Cookie: COOKIE, Origin: 'https://smartestcountry.com' },
});
let card = ''; // the last signed card received

const sup = {'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9'};
const num = s => parseFloat(String(s).replace(/\s/g,'').replace(',','.').replace('−','-'));
const clean = p => p.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^(' + [...m].map(c => sup[c]).join('') + ')')
  .replace(/−/g,'-').replace(/×/g,'*').replace(/÷/g,'/').replace(/\^/g,'**')
  .replace(/√(\d+)/g,'Math.sqrt($1)');

function solve(m) {
  const ch = m.choices.map(c => c.t);
  const pick = v => { for (let i=0;i<ch.length;i++) if (Math.abs(num(ch[i])-v) < 1e-6) return i; return null; };
  if (m.qk === 'pct') return pick(m.args[0] * m.args[1] / 100);   // 15% of 160
  let p = (m.prompt || '').trim();
  if (m.qk === 'next' || /^[\d\s,.?]+$/.test(p)) {                 // sequences
    const a = p.match(/\d+/g).map(Number), n = a.length;
    const d = a.slice(1).map((v,i) => v - a[i]);
    const r = a[1] / a[0];
    if (a.every((v,i) => i === 0 || Math.abs(v - a[i-1]*r) < 1e-9)) return pick(a[n-1] * r);
    if (d.every(x => x === d[0])) return pick(a[n-1] + d[0]);
    if (a.slice(2).every((v,i) => v === a[i]+a[i+1])) return pick(a[n-1] + a[n-2]);
    if (d.slice(1).every((v,i) => v - d[i] === d[1] - d[0])) return pick(a[n-1] + d[n-2] + d[1]-d[0]);
    return null;
  }
  p = clean(p);
  if (/=\s*\?$/.test(p)) {                                          // direct calculation
    const v = Function('return (' + p.replace(/=\s*\?$/, '') + ')')();
    let i = pick(v);
    if (i == null && ch.every(t => /%$/.test(t))) i = pick(v * 100); // "4/5 = ?" → 80%
    return i;
  }
  if (p.includes('=') && /x/.test(p)) {                             // ax+b = cx+d: f(0) and f(1) are enough
    const [L, R] = p.split('=').map(s => s.replace(/(\d)x/g,'$1*x').replace(/x(\d)/g,'x*$1').trim());
    const f = x => Function('x', 'return (' + L + ')-(' + R + ')')(x);
    const b = f(0), a = f(1) - b;
    return a ? pick(-b / a) : null;
  }
  return null;
}

const play = () => ws.send(JSON.stringify({ type: 'play', seen: '', card }));

ws.on('message', async d => {
  const m = JSON.parse(d);
  if (m.type === 'hi') return play();
  if (m.type === 'q') {
    const c = solve(m) ?? Math.floor(Math.random() * 4);           // random pick if the solver finds nothing (happened once)
    await new Promise(r => setTimeout(r, 580 + Math.random() * 40)); // human-plausible wait, above the server's check
    ws.send(JSON.stringify({ type: 'a', i: m.i, c, ms: 1 }));       // declared ms → 150 pts
    return;
  }
  if (m.type === 'end') {
    card = m.card;                                                   // stacks the rating
    console.log(m.result, `${m.you.correct}-${m.opp.correct}`, m.you.score, m.rating);
    setTimeout(play, 700);                                           // chain the next game
  }
});
```

Nothing magic here: same endpoint, same cookies, same messages. A WebSocket client replacing the browser. The only "exploit" in all this is that the `ms` used to compute points is a value the client chooses.

A word of warning if you ever run this: `Function()` executes text supplied by the server. Here it's the game's server, but a compromised or malicious site would get its code running on your machine. Run it in a VM, or swap it for a proper expression parser.

## I am terrible at math

It bears repeating, because it's the whole joke: the script doesn't make me good at math. It runs the question's text. `x + 298 = 595`, `2⁹`, `√324`, `15% of 160`, arithmetic, geometric and Fibonacci sequences. Ten lines of `Function()` and one `Math.sqrt`, done.

Me, I can't solve `x + 298 = 595` without thinking, and even then, with doubt. The script can. It's the world's best mathematician instead of me, and it doesn't even have a middle-school diploma.

## The opponents

![The opponents of the run]({{ '/assets/img/sc-countries-en.png' | relative_url }})

The best part of the whole thing isn't the Elo, it's the opponents: 24 games, 10 countries. First thing to settle: the "random stranger" isn't live. The site handles both (`kind: 'live'` or `'ghost'`), but all 24 of my games were against ghosts, those recorded players the privacy policy says a finished match can be replayed as. Hence Uruguay: two games against the same ghost at 1274, exactly 4/5 and 535 points both times, because a replay replays the same match. The matchmaker picks a ghost whose rating matches mine, and the gains flatten as I climb (+24 against JP 1454, +4 against UY 1274 at the end of the run).

The most consistent is Japan: five games, five times 25/25, 704 to 720 points, never a miss. It gave me the only close matches, 750-720 and 750-710, where knowledge separated nothing (5/5 on both sides) and the 30 to 40-point gap came from the declared clock: 150 points per right answer for me, about 142 for them. Elsewhere, more contrast: China ends 23/25 with a 3/5 at 383 points, Indonesia (1424) 3/5 at 429, and India, the highest-rated opponent of the run (1473), 4/5 at 576. Raw tally: us 120/120 and 17,893 points, them 108/120 and 14,811. The detail that explains 17,893 instead of 18,000: the first nine games still declared the real elapsed time (147 to 149 points per answer), the last fifteen paid 150. And of the 3,082-point gap, about 1,800 come from the 12 extra right answers, the rest from the higher average per right answer (149 against 137).

## What it says about the site

The rest of the site is sound, and that's what makes the whole thing funny. Server-authoritative on correct answers, first answer locked, HMAC-signed card, daily Turnstile pass, real-time check, homegrown away protection. For a small ad-free project funded by a pump.fun coin, the architecture holds up.

The problem isn't the WebSocket. It's the threat model: the server trusts the client on timing. Two weaknesses, really:

- the `ms` declared with the answer is taken at face value to compute the score, so 150 points are guaranteed per question;
- the real-time check is only a floor: any script that waits a bit clears it, and the math anti-cheat (the "you left the page" message, counted wrong) relies on the client reporting itself. A script never reports itself.

The only glaring clue left on the profile is "Fastest correct answer: 0.0s". No human does that.

## The fix, in detail

The server already has everything it needs: it knows when it sends `q`, when it receives `a`, and which answer is right. It just needs to use that for the score.

**Score from the server clock.** The server records `t0` when the question goes out and `t1` when the answer comes in. `elapsed = t1 - t0` includes network latency, so it's an upper bound on the time actually spent on the client: perfect for capping the bonus. Compute points from `elapsed` (or from `max(declared ms, elapsed - margin)`), and clamp the result between 100 and 150. So slow connections aren't punished, two options: measure RTT with ping/pong and subtract it, or allow a fixed 100 to 150 ms margin. With that, `ms: 1` buys nothing: you really have to answer in 600 ms to get 150 points. Latency stops being a blind spot and becomes part of the measurement.

**Reject impossible answers, don't just ignore them.** An answer arriving less than 250 ms after the question is a bot (or a one-in-four guess). Count it wrong instead of paying 100, and log it.

**Stop card replays.** The HMAC prevents editing, not replay: my final card is a chain of 24 games, and replaying an old card overwrites the progression (that's how I lost my general rating, then got it back). A server-signed game counter, or a single-use nonce issued in `start` and checked in `end`, is enough to reject branches. Better: keep the ranked rating server-side, and rate-limit by IP hash, which the site already says it does for anti-cheat. 24 wins at 100%, 100% accuracy and a 0.0s record are detectable.

**Away protection.** It relies on a message the client sends when the page loses focus. A script never sends it. Server-side, you can't see a hidden tab: you can only reject out-of-time answers and rely on the fixed real-time check. Away protection stays a rule for honest humans, not a defense.

None of this requires rewriting the site. The server already has the send time, the receive time and the correct answers.

## Disclosure

I didn't warn the creator before publishing. The site shows a contact address in its footer; I didn't use it, and I didn't ask for permission. That's the opposite of the SSRF article, where my friend gave his go-ahead before I wrote a word. Here, the site is a small project, its terms of use explicitly ban scripts, and I published the full script and the flaw anyway while the live `app.js` hadn't changed at the time of writing. If I had to do it again: an email to the creator first, with the PoC, then the article after the fix. If you're the creator and you stumble on this: the fix is described just above, and you can reach me through [my GitHub profile](https://github.com/0xwilson).

## Bottom line

The honest part: 1533 lives on a signed card in my browser, not on a server account. What actually made it to the server is 120 right answers out of 120, 24 wins, 17,893 points and a pile of numbers in France's stats.

So yes, on paper I became the world's best mathematician with a thirty-line script and a 600-millisecond wait. On paper only. The title is on my profile, the Elo is in my `localStorage`, and me, I'm still terrible at math.

**Sources**

- [smartestcountry.com](https://smartestcountry.com/), the game and its modes
- [Terms of use](https://smartestcountry.com/terms) and [privacy policy](https://smartestcountry.com/privacy), December 2026
- [app.js](https://smartestcountry.com/app.js), WebSocket client, protocol, signed card, score computation
- [i18n/en.json](https://smartestcountry.com/i18n/en.json), mode, rating and away texts
- Profile `/u/Willyboy` on smartestcountry.com (screenshot from 20 December 2026)
- My session logs from 20 December 2026: 24 ranked math games, rating, scores and opponent countries
