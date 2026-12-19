---
title: "Everything is an expression: the beauty of JS in XSS"
description: "Forget DOM, reflected, stored: here we talk payloads. Functions you can call in ten different ways, strings conjured out of nowhere, and a 2021 payload that got the better of a CloudFront WAF."
lang: en
ref: xss-exotique
image: /assets/img/og/xss-exotique-en.png
category: web
permalink: /en/posts/xss-exotique/
date: 2026-12-19 20:00:00 +0100
tags: [xss, js, psychology]
---

When people talk about JavaScript, they sigh. Weird types, `NaN`, `[object Object]`, triple equals and forgotten semicolons. The favourite language of people who don't like languages.

I think it's the best playground on the web for anyone who loves XSS payloads. Not because it would be "dirty". Because it never says no. You can call a function in ten different ways, build a string without ever typing a letter, smuggle `alert` in as Unicode escapes, and the engine will run all of it without blinking, smiling.

Here, we don't talk DOM, reflected or stored. We talk payload. Nothing but payload.

## 1. Everything is an expression: `(alert)(123)`

In JavaScript, a function isn't a ceremony, it's a value. Like `3` or "hey". And anything that holds a function can be called, even wrapped in parentheses.

```js
alert(123)        // the form everyone knows
(alert)(123)      // the same, with parentheses around it
(0, alert)(123)   // comma operator: evaluates and hands back alert
[alert][0](123)   // a function stored in an array
alert?.(123)      // optional call, with the ?.
```

All of these call the same function and show `123`.

Why is that pretty? Because a lazy filter looks for `alert(` in the string. In `(alert)(123)`, there is no `alert(` left: there is `alert)` on one side, `(123)` on the other. The filter walks right past, the browser sees nothing odd and runs it.

![Five ways to call the same function]({{ '/assets/img/xss-forms-en.gif' | relative_url }})

And since a call takes any expression as an argument, you can put whatever you want inside the parentheses: a number, a regex, an array, the result of another call.

## 2. Strings out of thin air

`eval` takes a string and runs it. The string, though, you can pull out of nowhere.

```js
(eval)(atob('YWxlcnQoZG9jdW1lbnQuZG9tYWluKQ=='))
// -> alert(document.domain)

(eval)(String.fromCharCode(97,108,101,114,116,40,49,41))
// -> alert(1)
```

`atob` is base64 decoded by the browser, it has been there forever. `String.fromCharCode` takes one code per letter. In both cases, no trace of the word "alert" in the payload.

And there's something even stranger: template literals. A tag stuck in front of a backtick is a function call.

```js
alert`1`
// -> shows 1
```

The function receives an array `["1"]`, `alert` turns it into a string, and there you go. No parentheses at all.

One last magic trick, and maybe my favourite because it's so stupidly simple: inside a JavaScript identifier, `\u0061` equals the letter `a`. So this:

```js
\u0061lert(1)
// -> alert(1), with no letter of "alert" showing up as such
```

Your filter looks for words. JavaScript reads codepoints. You can write `alert` without ever writing `alert`. (A nod to the GBK article: two readers, two alphabets, the same text.)

## 3. The 2021 payload: the WAF, the parser, and the gibberish

In 2021, I land on the French site of a big beverage brand, through its disclosure program. The search parameter `q` reflects back whatever you type in the page. Classic. Except the site sits behind the CloudFront WAF, and the WAF swallows anything that looks like XSS.

The payload that got through:

```
<|x</ <script>alert(document.domain)
```

Sent URL-encoded in `q`, it looks roughly like `q=<|x<%2f <script>alert(document.domain)`. The report got triaged, set to P2 (the AEM component was shared across several sites), then reclassified as "informational" fourteen months later. The status is the program's politics. The payload is still mine.

![The 2021 payload vs the CloudFront WAF]({{ '/assets/img/xss-payload-en.gif' | relative_url }})

What it tells is two different readers facing the same text:

- `<|x`: after a `<`, the HTML parser expects a letter to start a tag. `|` is not one, so it's plain text, period.
- `</ `: after a `</`, same story, a space is not a tag name. The browser lets it slide, it's text again.
- `<script>`: now, yes. That's a real script opening.

The first two pieces are camouflage for the WAF's grammar. The third is a tag for the browser's. The WAF saw malformed gibberish, the browser saw a script, and `alert(document.domain)` went off.

What I keep from it: a WAF isn't a shield, it's an impatient reader. It doesn't read what the browser is going to read. It reads what it thinks the browser is going to read.

## 4. Why I find it beautiful

Because JavaScript and security both tell us something about ourselves.

A language like C or Java is suspicious: it asks you for types, declarations, permissions. JavaScript assumes you know what you're doing. It interprets, it unwraps functions passed as arguments, it turns an array into a string without warning. It's an optimist.

The WAF is a sceptic. It watches strings go by and decides whether they cheat.

And both get it wrong the same way: they project their own reading onto the other's text. That's very human. We hear what we expect to hear. The browser obeys its grammar, the WAF ticks its list, and in between we believe a string has only one meaning.

The beauty of JS in XSS is that: a language afraid of nothing. The day you understand `(alert)(123)` and `alert(123)` are the same sentence, you stop hunting for words inside a payload. You start writing. And writing a sentence everyone understands except the filter is exactly what a writer does.

JavaScript isn't annoying. It's just always agreeing with you, whatever you write. That's what makes it brilliant, and exactly what makes it dangerous.

**Further reading**

- [MDN: Functions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions)
- [MDN: Template literals (tagged templates)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals)
- [MDN: Lexical grammar (identifiers and Unicode escapes)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Lexical_grammar)
- [MDN: Window.atob()](https://developer.mozilla.org/en-US/docs/Web/API/Window/atob)
- [HTML Living Standard: tokenization (the HTML parser)](https://html.spec.whatwg.org/multipage/parsing.html#tokenization)
- [PortSwigger: XSS cheat sheet](https://portswigger.net/web-security/cross-site-scripting/cheat-sheet)
- [OWASP: XSS Filter Evasion Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/XSS_Filter_Evasion_Cheat_Sheet.html)
