"""Static, crawler-readable parts of the site. Called by tools/build-home.py.

- prerender(): puts the Hebrew texts, event list and business data into index.html
- write_pages(): one page per field in Hebrew and English, plus robots.txt and sitemap.xml
Only facts that Shay confirmed belong here: no invented clients, prices or reviews.
"""
import datetime, html, json, os, re

SITE = "https://shikophotography.com/"
WA = "972544351955"
CATS = ["fest", "sport", "model", "video"]
SLUG = {"fest": "festival-photographer", "sport": "sports-photographer",
        "model": "portrait-photographer", "video": "videographer"}
FILMS = [("Yuval Forest", "yuval-forest"), ("UNTAMED", "untamed")]
esc = html.escape

COPY = {
"he": {
 "fest": dict(t="צלם פסטיבלים ומסיבות", d="צלם פסטיבלים ומסיבות בכל הארץ. גלריות מ־Ozora, FreeEarth, Zoodana, Goaland, Sfera ועוד. הזמנות בוואטסאפ 054-4351955.",
   p=["אני שי יפרח (שיקו), צלם פסטיבלים ומסיבות שעובד בכל הארץ. אני מצלם את הרחבה, את הצבעים ואת האנשים שעושים את הפסטיבל.",
      "הצילום מתאים למפיקים, לליינים ולאמנים שרוצים תמונות שמעבירות את האנרגיה של האירוע."], h="פסטיבלים ומסיבות שצילמתי"),
 "sport": dict(t="צלם ספורט", d="צלם ספורט בכל הארץ: כדורגל, כדורסל וגלישה. גלריות ממשחקים ומהים. הזמנות בוואטסאפ 054-4351955.",
   p=["אני שי יפרח (שיקו), צלם ספורט שעובד בכל הארץ. אני מצלם כדורגל, כדורסל וגלישה: אקשן, רגשות וחגיגות.",
      "הצילום מתאים לקבוצות, לליגות ולספורטאים שרוצים תמונות מהמשחק ומהרגעים שסביבו."], h="ספורט שצילמתי"),
 "model": dict(t="צלם פורטרטים", d="צלם פורטרטים ובוק בכל הארץ. צילומי חוץ בטבע ובאור אמיתי. הזמנות בוואטסאפ 054-4351955.",
   p=["אני שי יפרח (שיקו), צלם פורטרטים שעובד בכל הארץ. אני מצלם אנשים בטבע ובאור אמיתי, ברגעים שקטים.",
      "הצילום מתאים לבוק לדוגמנים ולדוגמניות, ולכל מי שרוצה פורטרט שמרגיש כמוהו."], h="סדרות פורטרטים"),
 "video": dict(t="צלם וידאו", d="צלם וידאו בכל הארץ: סרטים קצרים לאנשים, לאירועים ולמותגים. הזמנות בוואטסאפ 054-4351955.",
   p=["אני שי יפרח (שיקו), צלם וידאו שעובד בכל הארץ. אני יוצר סרטים קצרים לאנשים, לאירועים ולמותגים.",
      "אני מצלם גם סטילס, כך שאפשר לתאם איתי תמונות ווידאו לאותו אירוע."], h="סרטים"),
 "ui": dict(home="Shiko Photography", gal="לגלריה", faq="שאלות נפוצות", more="עוד תחומים", wa="להזמנה בוואטסאפ", lang="EN", all="לכל הגלריות", watch="לצפייה",
   place="בכל הארץ", alt="{t}: {e}, צילום Shiko Photography",
   faqs=[("באילו אזורים אתה עובד?", "הבסיס שלי בתל אביב, ואני מגיע לצילומים בכל הארץ."),
         ("איך מזמינים צילום?", "שולחים לי הודעה בוואטסאפ למספר 054-4351955 עם התאריך, המקום וסוג האירוע. משם מתאמים יחד את הסגנון והזמנים, ואני בונה הצעה סביב האירוע שלכם."),
         ("איך מקבלים את התמונות?", "בגלריה אונליין ערוכה ומעוצבת, מוכנה לשיתוף ולהורדה."),
         ("מה עוד אתה מצלם?", "פסטיבלים ומסיבות, ספורט, פורטרטים ווידאו.")],
   wam="היי שיקו, הגעתי מהאתר ואשמח לפרטים. מה מעניין אותי: "),
},
"en": {
 "fest": dict(t="Festival photographer in Israel", d="Festival and party photographer working across Israel. Galleries from Ozora, FreeEarth, Zoodana, Goaland, Sfera and more. Book on WhatsApp +972-54-435-1955.",
   p=["I'm Shay Ifrah (Shiko), a festival and party photographer working across Israel. I shoot the floor, the colour and the people who make the festival.",
      "My work is for producers, event lines and artists who want photos that carry the energy of the event."], h="Festivals and parties I've shot"),
 "sport": dict(t="Sports photographer in Israel", d="Sports photographer working across Israel: football, basketball and surfing. Book on WhatsApp +972-54-435-1955.",
   p=["I'm Shay Ifrah (Shiko), a sports photographer working across Israel. I shoot football, basketball and surfing: action, emotion and celebration.",
      "My work is for teams, leagues and athletes who want photos of the game and the moments around it."], h="Sport I've shot"),
 "model": dict(t="Portrait photographer in Israel", d="Portrait and model book photographer working across Israel, outdoors and in real light. Book on WhatsApp +972-54-435-1955.",
   p=["I'm Shay Ifrah (Shiko), a portrait photographer working across Israel. I photograph people in nature and in real light, in quiet moments.",
      "My work is for models who need a book, and for anyone who wants a portrait that feels like them."], h="Portrait series"),
 "video": dict(t="Videographer in Israel", d="Videographer working across Israel: short films for people, events and brands. Book on WhatsApp +972-54-435-1955.",
   p=["I'm Shay Ifrah (Shiko), a videographer working across Israel. I make short films for people, events and brands.",
      "I also shoot stills, so photos and video for the same event can be arranged with me."], h="Films"),
 "ui": dict(home="Shiko Photography", gal="View gallery", faq="Common questions", more="More fields", wa="Book on WhatsApp", lang="עב", all="All galleries", watch="Watch",
   place="Across Israel", alt="{t}: {e}, photo by Shiko Photography",
   faqs=[("Where do you work?", "I'm based in Tel Aviv and travel to shoots all over Israel."),
         ("How do I book a shoot?", "Send me a WhatsApp message at +972-54-435-1955 with the date, the place and the kind of event. We agree on style and timing, and I build a proposal around your event."),
         ("How do I receive the photos?", "In an edited online gallery, ready to share and download."),
         ("What else do you shoot?", "Festivals and parties, sport, portraits and video.")],
   wam="Hi Shiko, I came from your site and I'd like details. I'm interested in: "),
}}

BUSINESS = {
 "@type": "ProfessionalService", "@id": SITE + "#business", "name": "Shiko Photography",
 "alternateName": ["שיקו צילום", "שי יפרח צלם", "Shay Ifrah Photography"], "url": SITE,
 "image": SITE + "media/home/hero-fest.webp", "logo": SITE + "media/home/logo.png",
 "telephone": "+972544351955", "address": {"@type": "PostalAddress", "addressLocality": "Tel Aviv-Yafo", "addressCountry": "IL"},
 "areaServed": {"@type": "Country", "name": "Israel"},
 "sameAs": ["https://instagram.com/shiko.photography_", "https://shikophotography.pixieset.com/"],
 "hasMap": "https://www.google.com/maps?cid=3207911273965223498",
 "openingHours": "Mo-Su 00:00-23:59",
 "founder": {"@type": "Person", "name": "Shay Ifrah", "alternateName": ["שי יפרח", "Shiko", "שיקו"], "jobTitle": "Photographer"},
 "description": "צלם פסטיבלים ומסיבות, ספורט, פורטרטים ווידאו. מתל אביב, עובד בכל הארץ. Festival, sport, portrait and video photographer based in Tel Aviv, working across Israel.",
}

def dump(o):
    return json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")

def url(lang, c):
    return SITE + ("en/" if lang == "en" else "") + SLUG[c] + "/"

def prerender(page, events):
    a = page.index("\nhe:{"); b = page.index("\nen:{", a)
    T = {k: json.loads('"' + v + '"') for k, v in re.findall(r'(\w+):"((?:[^"\\]|\\.)*)"', page[a:b])}
    def fill(m):
        assert m.group(2) in T, "missing Hebrew text " + m.group(2)
        return m.group(1) + esc(T[m.group(2)], quote=False)
    page = re.sub(r'(<[a-z0-9]+\b[^<>]*\bdata-t="(\w+)"[^<>]*>)(?=</)', fill, page)
    page = page.replace('<h1 class="h1" id="h1">', '<h1 class="h1" id="h1">' + esc(T["h1"]), 1)
    page = re.sub(r'<a data-p="([\w-]+)"', r'<a href="\1/" data-p="\1"', page)
    lists = "".join('<h3><a href="%s/">%s</a></h3><p>%s</p>' % (SLUG[c], esc(COPY["he"][c]["t"]),
        esc(", ".join(names(events, c)))) for c in CATS)
    assert '<div id="strips"></div>' in page
    page = page.replace('<div id="strips"></div>', '<div id="strips">' + lists + '</div>', 1)
    page = page.replace('href="#" data-wa', 'href="https://wa.me/%s" data-wa' % WA)
    offers = [{"@type": "Offer", "itemOffered": {"@type": "Service", "name": COPY["he"][c]["t"], "url": url("he", c)}} for c in CATS]
    graph = [dict(BUSINESS, makesOffer=offers),
             {"@type": "WebSite", "@id": SITE + "#site", "url": SITE, "name": "Shiko Photography",
              "inLanguage": ["he", "en"], "publisher": {"@id": SITE + "#business"}}]
    return page.replace("@JSONLD@", dump({"@context": "https://schema.org", "@graph": graph}))

def names(events, c):
    return [n for n, _ in FILMS] if c == "video" else [e["t"] for e in events if e["c"] == c]

CSS = """*{box-sizing:border-box}body{margin:0;background:#0b0b0a;color:#f3e4c8;font:300 17px/1.75 Rubik,system-ui,-apple-system,"Segoe UI",Arial,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}.w{padding-inline:clamp(18px,4.4vw,72px);max-width:1500px;margin:auto}
header{display:flex;align-items:center;justify-content:space-between;padding-block:18px}header img{height:54px;width:auto;display:block}
h1,h2,h3{font-weight:300;line-height:1.2;margin:0}h1{font-size:clamp(28px,3.4vw,46px)}h2{font-size:clamp(22px,2.2vw,30px);margin-bottom:26px}h3{font-size:18px;font-weight:400}
.lab{font-size:11px;letter-spacing:.3em;color:#d2a74a;margin:0 0 14px}.top{padding-block:clamp(30px,6vw,80px)}.top p{max-width:38em;color:rgba(243,228,200,.76);margin:18px 0 0}
.lk{display:inline-flex;align-items:center;gap:9px;border-bottom:1px solid currentColor;padding-bottom:3px;font-size:15px}.lk svg{width:19px;height:19px;color:#25d366}.top .lk{margin-top:30px}
section{padding-block:clamp(26px,4vw,54px)}.ev{margin-bottom:clamp(36px,5vw,64px)}.eh{display:flex;align-items:baseline;justify-content:space-between;gap:20px;margin-bottom:14px}.eh .lk{font-size:14px;white-space:nowrap}
.ph{display:flex;gap:8px}.ph a{min-width:0}.ph img{display:block;width:100%;height:auto}
video{display:block;width:100%;max-width:900px;height:auto;background:#000}dl{margin:0;max-width:44em}dt{font-weight:400;margin-top:22px}dd{margin:4px 0 0;color:rgba(243,228,200,.72)}
.mo{display:flex;flex-wrap:wrap;gap:12px 30px}footer{border-top:1px solid rgba(243,228,200,.13);margin-top:30px;padding-block:28px 40px;font-size:14px;color:rgba(243,228,200,.7)}footer .w{display:flex;flex-wrap:wrap;gap:12px 28px;justify-content:space-between}
@media(max-width:700px){.ph{flex-wrap:wrap}.ph a{flex:1 1 40%!important}}"""
WAI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="%s"/></svg>'

def write_pages(root, home, events):
    icon = WAI % re.search(r'id="i-wa"[^>]*><path fill="currentColor" d="([^"]+)"', home).group(1)
    for lang in ("he", "en"):
        for c in CATS:
            d = os.path.join(root, "en" if lang == "en" else "", SLUG[c])
            os.makedirs(d, exist_ok=True)
            open(os.path.join(d, "index.html"), "w", encoding="utf-8").write(page_html(lang, c, events, icon))
    today = datetime.date.today().isoformat()
    urls = [SITE] + [url(l, c) for l in ("he", "en") for c in CATS]
    open(os.path.join(root, "sitemap.xml"), "w", encoding="utf-8").write(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        "".join("<url><loc>%s</loc><lastmod>%s</lastmod></url>\n" % (u, today) for u in urls) + "</urlset>\n")
    open(os.path.join(root, "robots.txt"), "w").write("User-agent: *\nAllow: /\n\nSitemap: " + SITE + "sitemap.xml\n")

def page_html(lang, c, events, icon):
    from urllib.parse import quote
    k, ui = COPY[lang][c], COPY[lang]["ui"]
    home = "/" if lang == "he" else "/?lang=en"
    other = "en" if lang == "he" else "he"
    wa = "https://wa.me/%s?text=%s" % (WA, quote(ui["wam"] + k["t"]))
    body = ""
    if c == "video":
        for name, f in FILMS:
            body += '<div class="ev"><div class="eh"><h3>%s</h3></div><video controls playsinline preload="none" poster="/media/video/%s.webp" src="/media/video/%s.mp4"></video></div>' % (name, f, f)
        hero = SITE + "media/video/yuval-forest.webp"
    else:
        evs = [e for e in events if e["c"] == c]
        for e in evs:
            link = "%s#/%s/%s" % (home, c, e["id"])
            body += '<div class="ev"><div class="eh"><h3><bdi>%s</bdi></h3><a class="lk" href="%s">%s</a></div><div class="ph">' % (esc(e["t"]), link, ui["gal"])
            for p, r in list(zip(e["p"], e["r"]))[:4]:
                body += '<a href="%s" style="flex:%s 1 0"><img src="/media/w/%s.webp" srcset="/media/w/%s.webp 640w, /media/th/%s.jpg 960w" sizes="(max-width:700px) 50vw, 30vw" alt="%s" width="640" height="%d" loading="lazy" decoding="async"></a>' % (
                    link, r, p, p, p, esc(ui["alt"].format(t=k["t"], e=e["t"])), round(640 / r))
            body += "</div></div>"
        hero = SITE + "media/home/ev-" + evs[0]["id"] + ".webp"
    faq = "".join("<dt>%s</dt><dd>%s</dd>" % (esc(q), esc(a)) for q, a in ui["faqs"])
    more = "".join('<a class="lk" href="%s">%s</a>' % (url(lang, x).replace(SITE, "/"), esc(COPY[lang][x]["t"])) for x in CATS if x != c)
    ld = {"@context": "https://schema.org", "@graph": [BUSINESS,
        {"@type": "Service", "name": k["t"], "description": k["d"], "url": url(lang, c), "provider": {"@id": SITE + "#business"},
         "areaServed": {"@type": "Country", "name": "Israel"}},
        {"@type": "FAQPage", "inLanguage": lang, "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in ui["faqs"]]}]}
    title = k["t"] + (" בכל הארץ" if lang == "he" else "") + " | Shiko Photography"
    return f"""<!doctype html>
<html lang="{lang}" dir="{'rtl' if lang == 'he' else 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(k['d'])}">
<link rel="canonical" href="{url(lang, c)}">
<link rel="alternate" hreflang="he" href="{url('he', c)}">
<link rel="alternate" hreflang="en" href="{url('en', c)}">
<meta property="og:type" content="website">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(k['d'])}">
<meta property="og:image" content="{hero}">
<meta name="theme-color" content="#0b0b0a">
<link rel="icon" href="/media/home/icon.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Rubik:wght@300;400&display=swap">
<script type="application/ld+json">{dump(ld)}</script>
<style>{CSS}</style>
</head>
<body>
<header class="w"><a href="{home}"><img src="/media/home/logo.png" alt="Shiko Photography" width="148" height="160"></a><a href="{url(other, c).replace(SITE, '/')}" hreflang="{other}">{ui['lang']}</a></header>
<main class="w">
<div class="top"><p class="lab">{ui['place']}</p><h1>{esc(k['t'])}</h1>{''.join('<p>' + esc(x) + '</p>' for x in k['p'])}<a class="lk" href="{wa}" target="_blank" rel="noopener">{icon}<span>{ui['wa']}</span></a></div>
<section><h2>{esc(k['h'])}</h2>{body}<a class="lk" href="{home}#work">{ui['all']}</a></section>
<section><h2>{ui['faq']}</h2><dl>{faq}</dl></section>
<section><h2>{ui['more']}</h2><div class="mo">{more}</div></section>
</main>
<footer><div class="w"><span>Shiko Photography</span><a href="tel:+972544351955" dir="ltr">054-4351955</a><a href="https://instagram.com/shiko.photography_" target="_blank" rel="noopener">Instagram</a></div></footer>
</body>
</html>
"""
