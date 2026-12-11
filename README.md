# Laid off? A gentle guide for the first weeks

A small static site for anyone just laid off in the US. It starts with empathy, asks when it happened, gives only the few steps that matter right now, and then opens up to resources by topic.

- **index.html**: landing page.
- **start.html**: "When did it happen?" with four stage pages (coming, today, weeks, later).
- **resources.html**: topic hub, with one short page per topic.
- **dates.html**: turns a few dates into estimated deadlines.

Progress and dates save in the browser only. Nothing is sent anywhere.

## Make your own copy

1. Click **Fork** at the top of this page (or download the ZIP from **Code**).
2. In your copy, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Edit `tools/build.py` to make it yours. Your site goes live at `https://<your-username>.github.io/layoff-checklist/`.

## Editing copy

All copy lives in `tools/build.py`. To change it in the browser:

1. Open `tools/build.py` on GitHub and click the pencil icon.
2. Edit the text inside the quotes.
3. Click **Commit changes**.

The "Build and deploy site" action rebuilds every page and publishes it, usually within a minute or two. Check progress under the **Actions** tab.

Don't edit the `.html` files or `data.js` directly: they're generated and get overwritten on the next build. Keep item ids (like `"u2"`) as they are: saved progress is keyed by them.

To build locally: `python3 tools/build.py`.

Not legal, tax, or financial advice.

## License

Code: MIT (see `LICENSE`). Text: CC BY 4.0 (see `LICENSE-CONTENT.md`). Copy it, adapt it, share it. Just credit the original.
