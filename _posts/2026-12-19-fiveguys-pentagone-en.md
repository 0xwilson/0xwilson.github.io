---
title: "Five Guys, the Pentagon and me: how a fast-food alias ended up in a DC3 tweet"
description: "At 17, I was picked as the U.S. Department of Defense's researcher of the month on HackerOne. The story of a burger alias, a lot of tryhard, and a scoreboard you have to read properly."
lang: en
ref: fiveguys-pentagone
image: /assets/img/og/fiveguys-pentagone-en.png
category: bug-bounty
permalink: /en/posts/fiveguys-pentagone/
date: 2026-12-19 21:00:00 +0100
tags: [hackerone, dod, psychology]
---

In May 2021, I'm 17, still in high school, and I see this tweet from DC3, the U.S. Army's cyber defence centre:

![The DC3 VDP tweet, May 3, 2021]({{ '/assets/img/fiveguys-tweet.png' | relative_url }})

"The @DeptofDefense VDP #ResearcheroftheMonth for April 2021 is fiveguyslover. They submitted 18 reports including a critical severity Administration Authentication Bypass vulnerability which, if exploited, could lead to a complete system takeover!"

Read the alias out loud. There.

The U.S. Department of Defense is officially thanking a guy called Five Guys Lover.

This is not the story you think it is. Not "a 17-year-old genius hacks the Pentagon". More like the opposite: a teenager running free tools from GitHub, throwing a lot of stuff at the wall but with method, not even fully understanding what he found, and getting an official title anyway.

## The alias: from frenchvlad to fiveguyslover

My first reports, in March 2021, were signed `frenchvlad`. That was the alias in the test payloads: `alert(/frenchvlad/)` would pop when it worked. A classic hacker alias: a bit dark, a bit serious.

Then I switched to `fiveguyslover`.

![From frenchvlad to fiveguyslover]({{ '/assets/img/fiveguys-nick-en.gif' | relative_url }})

Why? Because I love Five Guys, simple as that. And because I wanted an alias that doesn't take itself seriously. I like playing the fool, goofing around, and letting the skills do the talking. A name that says "don't take me seriously", attached to a critical report sent to the Department of Defense, that's the best nose-thumb I know.

There's real psychology to it: an alias is a mask. If your name sounds ridiculous, nobody gets to ridicule you first. And the security scene is so busy taking itself seriously, with its `0x` handles and "offensive security researcher" bios, that a `fiveguyslover` lands like a Trojan horse. Funny outside. Very serious inside.

When the program's agent asked what name to use for the shout-out, I answered instantly: "can you use fiveguyslover?". And two minutes later, my real question:

> "Do we win a prize when we're researcher of the month? A t-shirt for example, or a badge?"
>
> "At this time no: the only prize is that you're automatically entered into running for researcher of the year (which does include a swag pack)."

Right. The DoD isn't Amazon.

## What I actually did

Tick the honest box: my 2021 method was that of a self-admitted skid. Zero experience, zero secret technique. A ton of time, a computer, and the DoD program on HackerOne one click away.

The routine:

1. **Recon.** `assetfinder`, `waybackurls`, and a pile of GitHub tools to spit out subdomains. You take the scope, you run them, you cross-check, you keep what's alive.
2. **The list.** Hundreds of domains and pages. You open, you look, you get suspicious.
3. **Tryhard.** And this is where I really got it. Evenings, nights. Not "hacking" in any spectacular way: testing everything, all the time, and writing everything down.

The kind of bugs I pulled out of that program:

- **XML injection.** The classic of the era: an XML parameter that fetches an external URL. And there, my best friend at the time: Burp Collaborator. You paste your URL in the payload, you watch your collaborator, and if a ping shows up, it means the DoD server came to make a request at your place. Every ping, my heart skipped a beat. It's the most thrilling moment in bug bounty: the most powerful server you'll never see comes knocking on your door.
- **SSRF.** Same family of thrill, same collaborator. The server goes to your place, you watch it pass, you don't know what it saw on the way, but you know it came.
- **XSS.** Reflected, classic, with homegrown payloads. Hey, the `(alert)(1)` I talked about in the JS article, that was this one: tucked inside an `onerror`, on one of the sites.
- **CSS injection.** And there I still get a bit emotional. Yeah, it went through. A CSS injection leaking attributes through selectors, on a government site. It's the bug nobody takes seriously and that's insanely elegant.
- **Pages not meant for the public.** Quite a few. Admin interfaces, sensitive stuff sitting in the open. It's the least sexy bug in the world, and the scariest one when you imagine what's behind it.

And then the big one.

## The bypass that got me the title

The report that set it all off is an administration authentication bypass. Critical. My PoC fits in three steps:

1. You go to a page on the site.
2. You create an HTML file with a form that POSTs two hidden fields to an admin page.
3. You open your file, you click, you go back to the page, you refresh… and you're in the admin.

That's it. Two hidden fields, one POST, one refresh. The report is called "Administration Authentication Bypass on [redacted]", it was rated Critical, fixed, and it's public on HackerOne since April 20, 2021.

And the most honest part of it: at the time, I didn't have the whole explanation in my head. I knew it worked, I had the PoC, I had the video. Maybe that's what I remember most: **you don't need to understand everything to find something.** A hunch that something's off, a test, a proof. Understanding comes later. Today I know exactly why it logged me in, and the bug, meanwhile, was already fixed.

## The scoreboard

On May 3, 2021, DC3 posts the tweet. On May 4, Code and Dagger, an American security newsletter, picks it up in an article about Hack the Pentagon: "Looking at you, fiveguyslover…". Within hours, people I've never met write my alias in the same sentence as the Department of Defense.

My honest reaction? I was happy. Really. And also a bit surprised, because when I looked at the numbers on my profile, I hadn't realised one thing:

![The scoreboard]({{ '/assets/img/fiveguys-stats-en.png' | relative_url }})

46 out of 50 doesn't mean "46th out of 50". It means 46 valid reports out of 50 submitted. A 92% winrate. 270 reputation, 8 thanks received.

At first I stared at the small numbers. 270 reputation, 8 thanks, that felt thin for sleepless nights on Burp, recon and payloads. The gamification trap: they give you a score, a ranking, a counter of thanks, and your brain treats them as a measure of your worth.

Except the real number is the 46/50. Forty-six times out of fifty, a DoD analyst read my report, replayed my PoC and answered "validated". Something got fixed. A 92% winrate before I turned 18, on the U.S. Department of Defense program. Honestly, that's a pretty nice winrate.

On the psychology side, that's anchoring, but upside down: we pick the number that hurts the most, or shines the most, instead of the one that best tells what we did. The 8 thanks, we read it like a report card; the 46/50 is 92% success. You just have to know which way to read it.

What the scoreboard doesn't measure: the sleepless nights that taught you the craft. The confidence you gained. The fact that, five years later, you can still tell how you found an XML injection, and why it does a thing. And that exact moment when the collaborator shows a line: someone, somewhere, came. That's something I can't explain with a number.

## The codes, and why I broke them on purpose

In 2021, I was 17, and I felt a bit like an impostor. On the DoD program, the researchers ahead of me in the ranking are adults, LinkedIn "Security Engineer" profiles, people who've been doing this for ten years. Me, I've got a burger alias and a high schooler's baggage.

Except the program couldn't care less. Triage doesn't look at your age, your alias or your CV. It looks at your report: is it reproducible, does the PoC hold up. Whether you're 17 or 40, a burger alias or a `0xdead`, you replay the PoC, you get validated.

It's the only place I know where you're judged on what you find, not on what you look like. That's why it felt good to do it with an alias as goofy as mine.

And that's why I think the scene gets the hacker legend wrong. The myth is the lone genius in the dark who finds it in a flash. The reality is what I just told: recon with tools everyone has, hours, many hours, a bit of luck, tryhard, and pings in a collaborator.

## What's left

My HackerOne account is still there ([fiveguyslover](https://hackerone.com/fiveguyslover?type=user)), with its old public reports and the trace of that May 2021.

I don't know if I'll ever get another chance to put a burger joint next to the Pentagon in the same sentence. I did it once, it was worth it.

If you take one thing from this story, let it not be "he was DoD researcher of the month at 17". Let it be this: a teenager with free tools, a ridiculous alias and no serious credentials found a critical flaw in one of the biggest systems in the world. Not because he was exceptional. Because he tried a lot, wrote clean reports, and wasn't afraid to hit send.

The real title isn't a line on a stats screen. It's the tweet. And the tweet's name is Five Guys Lover.

**Further reading**

- [The DC3 VDP tweet (May 3, 2021)](https://twitter.com/DC3VDP/status/1389209564302790658)
- [Code and Dagger, May 4, 2021](https://codeanddagger.com/news/2021/5/4/can-you-hack-a-pentagon-refridgerator-hack-the-pentagon-expands)
- [My HackerOne profile](https://hackerone.com/fiveguyslover?type=user)
- [Report #1146600: Administration Authentication Bypass (disclosed)](https://hackerone.com/reports/1146600)
- [Report #1150799: XML Injection / External Service Interaction (disclosed)](https://hackerone.com/reports/1150799)
- [The DoD VDP program on HackerOne](https://hackerone.com/deptofdefense)
