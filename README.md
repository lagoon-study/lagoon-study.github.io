# Amirnet Lagoon

A free study app for the AMIRNET exam, in English, Arabic and Hebrew.

An independent study site, not connected to the National Institute for Testing and Evaluation.

## Guide pages

`en/`, `ar/`, `he/`, `404.html`, `robots.txt`, `sitemap.xml` and the part of `index.html` between `<!-- seo -->` and `<!-- /seo -->` are written by a script. Change `tools/pages-text.js`, then run:

    node tools/pages.js && python3 tools/stamp.py

For a new address, change `SITE` in `tools/pages.js` first. The site also runs on Cloudflare Pages: no framework, no build command, output directory `/`.
