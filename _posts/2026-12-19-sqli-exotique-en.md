---
title: "GBK and other misunderstandings: the exotic side of SQLi"
description: "When a database hears something other than what you wrote: a quote that turns into a Chinese character, an injection that sleeps, and four ways to end up on the machine."
lang: en
ref: sqli-exotique
image: /assets/img/og/sqli-exotique-en.png
category: web
permalink: /en/posts/sqli-exotique/
date: 2026-12-19 19:00:00 +0100
tags: [sqli, psychology]
---

When someone suggested I write about SQLi, I almost said no. The classic: a quote, an `OR 1=1`, sqlmap purring, a database dump. Everyone knows the tune.

Except SQLi is like languages: we think it's simple because we all mumble the same sentence. Then you look closer, and you find the accents, the false friends, the sentences that mean the opposite depending on who reads them.

A database is the most literal conversation partner you'll ever meet. It doesn't guess what you meant. It runs what you wrote. Everything is there: what you think you wrote, and what it heard.

Hold on, we're going on a trip. Five exotic things, no more.

## 1. GBK, or the quote that turns into a Chinese character

Back to the early 2000s on the Chinese web. Sites run on homemade CMSs, MySQL connections are often in GBK, a two-byte Chinese encoding. And then someone has an idea: what if the escape got swallowed?

Quick reminder: to protect you, the code escapes quotes with a backslash. The quote (`0x27`) becomes `\'`, meaning `0x5C 0x27`. In UTF-8, everyone agrees: it's an escaped quote, nothing gets through.

In GBK, no. Chinese characters often take two bytes, and the second one can be `0x5C`. There are 118 such GBK characters. If your preceding byte is `0xBF`:

```
before escaping   :  BF 27
after addslashes  :  BF 5C 27
read back as GBK  :  縗  '
```

The first two bytes form a single Chinese character, 縗. And the quote, which was supposed to be neutralised, is left all alone, alive, ready to talk to the database.

![The GBK sleight of hand]({{ '/assets/img/sqli-gbk-en.gif' | relative_url }})

The payload, for the record, fits in a URL parameter: `%bf%27 OR 1=1-- -`.

The conditions: a GBK connection (`SET NAMES gbk`) and an escaping routine that doesn't know about the encoding, like `addslashes`. Chris Shiflett documented this back in 2006. Prepared statements killed the trick, but the same misunderstanding lives on in other two-byte encodings (Big5, Shift-JIS).

What I love is what it says: the bug isn't in the quote. It's in the disagreement between two systems about what bytes are. One writes a character, the other reads a backslash. A misunderstanding, in the most literal sense.

## 2. The injection that sleeps (second-order)

The basic reflex is to filter at the entrance. We forget the data doesn't stay at the entrance: it goes into the database, it comes out later, and that's when we glue it into another query.

The classic: you sign up with a username like `bob'-- -`, it goes through cleanly because the signup form uses a prepared statement. Three weeks later, the admin opens their export page which, for its part, builds SQL by concatenating usernames. Bam. The injection never happened where you were looking. It was sleeping.

On the psychology side: we trust data we stored ourselves. "It's in my database, so it's mine, so it's safe." The time between entry and exit does the rest: vigilance doesn't last the distance. The rule that follows: prepare every query, including the ones that read the database.

## 3. Where the seatbelt doesn't reach

"What about prepared statements, then?" They fix almost everything. Almost. A placeholder carries a value, never a column name, a table or a keyword. `ORDER BY ?` doesn't carry a column, your driver will let you know in its own way. And an injectable `ORDER BY` is a full blind SQLi, even when everything else is locked down. Same story with some `LIMIT` clauses and sort parameters.

The seatbelt protects your chest, not your arms.

## 4. From reading to the machine

And there's the vertigo. So far we were reading the database. Sometimes you can go further: the database stops listening and starts acting.

![The escalation map]({{ '/assets/img/sqli-escalation-en.png' | relative_url }})

My favourite for sheer elegant stupidity: SQLite. No server, just a file, and three queries (if the call accepts multiple statements):

```sql
ATTACH DATABASE '/var/www/html/s.php' AS p;
CREATE TABLE p.x (d TEXT);
INSERT INTO p.x VALUES ('<?php system($_GET["c"]); ?>');
```

Three lines, and the database just wrote a webshell into the webroot. The file has to be writable and served as PHP, but when it is, it's a murder in three acts.

On MySQL: `INTO DUMPFILE` to drop a UDF (a `.so`), then `CREATE FUNCTION sys_eval SONAME 'lib.so'`, and `sys_eval('id')` runs like a homegrown function. That's a road to system commands, with the right privileges. A variant when you have the rights: poison `general_log`, whose log file becomes your `.php`.

The cousins, rapid-fire: MSSQL has `xp_cmdshell` to launch `cmd.exe`, and `xp_dirtree` against a UNC share, which makes the SQL service authenticate to your SMB server. You capture its NetNTLM hash and crack or relay it. The SQLi becomes a Windows identity theft, not bad for a query. Postgres, with the right role, has `COPY (SELECT '') TO PROGRAM 'id'` and runs a shell command directly.

## 5. The lesson

The common thread is always the same: the border between data and code doesn't exist inside the machine. It's a belief we lay on top. Every slightly exotic SQLi is a place where the belief cracks.

And it's all very human. We read what we expect to read. The database expects nothing, it parses. We get fooled because we imagine it understands us.

A parameter is a sentence. A database is the only conversation partner that always takes everything literally. So before writing it a quote, ask yourself one thing: do you know what language it will read you back in?

**Further reading**

- [Shiflett, addslashes() Versus mysql_real_escape_string() (2006)](https://shiflett.org/blog/2006/addslashes-versus-mysql-real-escape-string)
- [GBK (Wikipedia)](https://en.wikipedia.org/wiki/GBK_(character_encoding))
- [PortSwigger: SQL injection](https://portswigger.net/web-security/sql-injection)
- [OWASP Cheat Sheet: SQL Injection Prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- [SQLite: ATTACH DATABASE](https://www.sqlite.org/lang_attach.html)
- [PostgreSQL: COPY](https://www.postgresql.org/docs/current/sql-copy.html)
- [Microsoft: xp_cmdshell](https://learn.microsoft.com/en-us/sql/relational-databases/system-stored-procedures/xp-cmdshell-transact-sql)
