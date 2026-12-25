# Landon Beard, Resume Site

Personal resume site for Landon Beard, IT Specialist II with a cybersecurity focus.

Built with HTML and CSS, plus small JavaScript files for scroll effects, the mobile menu, and the theme toggle. GitHub Pages builds it with Jekyll, so there is nothing to install or run to publish. No tracking, no third-party requests, no phone number published.

## How to update

- **Content** (certs, jobs, projects, the "Now" strip, skills): edit `_data/resume.yml` and commit. Both skins, the classic `index.html` and the hidden `casefile.html`, render from that one file. Volunteering entries show after the projects in the same Projects section; add `hidden: true` to one to keep it in the file but off the site. On the Classic skin, certs marked `highlight: true` show first and the rest sit behind a "Show all" button. Give each job its `employer` and `location` as separate fields: the Classic skin shows the location on its own line, the Case File skin and the printable resume as "Employer, City, ST".
- **Classic skin layout and styling**: `index.html` and `styles.css`.
- **Honeypot numbers**: the site rebuilds every morning with that day's figures from the public dashboard, wherever `_data/resume.yml` uses a `[honeypot_...]` placeholder and in the field of dots (`_includes/dot-field.html`). `.github/workflows/publish.yml` runs the build and `tools/update_honeypot.py` reads the dashboard. It copies only checked whole numbers and the date, never text, because attackers choose some of what the dashboard shows. If the dashboard can't be read, the morning build stops and the last page stays up; a push still publishes, with the typed figures under `honeypot`. To preview with live figures, run `python tools/update_honeypot.py` first. The resume keeps its own dated figure, so it always matches the PDF.
- **Honeypot findings page** (`honeypot.html`, with `honeypot.css` and `honeypot.js`): its words and figures are in `_data/findings.yml`. They are a dated snapshot, so the daily build leaves them alone. For a new week, replace the figures and rewrite the conclusions together. Never put attacker or honeypot IP addresses in it. `page_url` and `page_label` on a project in `_data/resume.yml` link to a page like this one.
- **Lead project** (Classic skin): `feature: true` in `_data/resume.yml` puts that project in the wide card at the top of Projects.
- **Project card pictures** (Classic skin): `flags` on a project draws the capture-the-flag board (`_includes/viz-flags.html`), and `visual: failover` draws the firewall failover demo (`_includes/viz-failover.html`). The demo is a generic picture. Keep real addresses, host names and network layout out of it.
- **Case File skin layout and styling**: `casefile.html` and `casefile.css`.
- **Skin-switch transition**: `_includes/skin-transition.html` (markup), `skin-transition.css` and `skin-transition.js`. The exit sequence plays on the page being left; the page being opened plays a matching arrival sequence, so the page change happens behind identical screens. Any click or key skips it, and it is skipped entirely for visitors who prefer reduced motion.
- **Easter eggs** (Classic skin): `eggs.js` and `eggs.css`. Six are hidden: a terminal (the backtick key or the footer "LB" badge), the Konami code, typing `sudo`, five clicks on the nav logo, eight quick theme toggles, and the Case File skin. Each shows an achievement toast, progress is saved in the visitor's browser, and the browser console lists hints.
- **Shared scripts**: `head.js` runs before the page draws (theme, remembered skin, the `js` class). `common.js` holds what both skins share: nav state, progress bar, mobile menu, reveal on scroll and the active nav link. `script.js` and `casefile.js` hold each skin's own behavior.
- **Icons**: inline SVG symbols in `_includes/icons.html`.
- **Resume PDF**: `Landon_Beard_Resume.pdf` is printed from `resume.html`, which builds from `_data/resume.yml` like the rest of the site. Resume-only wording (the Professional Summary, shorter project entries, a more detailed job bullet) lives in that file too, under `resume_pdf` and `resume_bullets`. After changing the data, start the local preview and run `python tools/make_resume_pdf.py` (needs Edge or Chrome and `pip install pypdf`), then commit the new PDF. The script warns if the resume runs past two pages.
- **Photo**: replace `photo.jpg` (800x1000), then run `python tools/make_images.py` to regenerate the AVIF/WebP sizes, the link-preview image `og-image.jpg`, and the PNG icons.

The "Last updated" date in the footer and the cache-busting `?v=` numbers on CSS and JS are filled in automatically on every build. The "Now" strip shows its `as_of` date, so update `now.as_of` and the items in `_data/resume.yml` about once a month. A cert's "New" badge disappears on its own after its `new_until` date.

## Preview locally

With Docker running:

```bash
docker run --rm -p 4000:4000 -v "$PWD:/srv/jekyll" jekyll/jekyll:pages jekyll serve --host 0.0.0.0 --watch --force_polling --destination /tmp/_site
```

Then open http://localhost:4000.

## Checks

Every pull request and push to `main` runs `.github/workflows/check-site.yml`. It builds the site with the same Jekyll builder GitHub Pages uses, makes sure the key pages exist, and checks every link and image on the built pages. It also runs weekly to catch external links that stopped working. If it fails, the site would not have built (or has a broken link), so fix it before merging.

## Security

- `_includes/csp.html` sets a Content-Security-Policy that only allows scripts, styles, fonts and images from this site. Keep JavaScript in `.js` files and styles in `.css` files: inline `<script>` code and `style="..."` attributes are blocked. JSON data blocks (`type="application/json"` or `application/ld+json`) are fine.
- HTTPS is enforced in the repository's Pages settings.
- `/.well-known/security.txt` lists a security contact. Its `Expires` date renews on every build.
- Without JavaScript, all content still shows: animation-only hiding is scoped to the `js` class that `head.js` adds.

## Search and sharing

- `_includes/meta.html` holds the page title, description, Open Graph and Twitter link-preview tags, the canonical URL, favicons, and schema.org `Person` data.
- `casefile.html` is marked `noindex` so search engines list only the main page and the honeypot findings.
- `robots.txt`, `sitemap.xml` and `404.html` are generated by Jekyll.
- Case File fonts are self-hosted in `fonts/` under the SIL Open Font License.

## Projects shown

Only security-related work an employer should see: the home OPNsense and AdGuard lab, including Hyper-V, Active Directory testing, monitoring, and the services hosted behind that protection, plus Hack The Box labs, and Folding@Home team leadership. Other projects, including Jellyfin work, are intentionally not listed as standalone projects here.
