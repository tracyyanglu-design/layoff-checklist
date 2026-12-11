# Laid off? A gentle guide for the first weeks

A small static site for anyone just laid off in the US. It starts with empathy, asks when it happened, gives only the few steps that matter right now, and then opens up to resources by topic.

- **index.html**: landing page.
- **start.html**: "When did it happen?" with four stage pages (coming, today, weeks, later).
- **resources.html**: topic hub, with one short page per topic.
- **dates.html**: turns a few dates into estimated deadlines.

Progress and dates save in the browser only. Nothing is sent anywhere.

## Editing

Copy lives in `tools/build.py`. Edit it, then run:

```
python3 tools/build.py
```

The generated `.html` files and `data.js` are committed so GitHub Pages can serve them as is. Keep item ids stable: saved progress is keyed by them.

Not legal, tax, or financial advice.
