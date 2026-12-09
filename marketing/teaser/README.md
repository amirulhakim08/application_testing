# Promo videos

* `bukutigalima-30s.html` — 30s BukuTigaLima promo, 1440x1080 (4:3): `node marketing/teaser/render.mjs ./out btl43`
* `teaser.html` — 20s KiraGo teaser (landscape + portrait)

## KiraGo 20-second teaser

`teaser.html` is a deterministic animation: `window.render(t)` draws the frame for time `t`.
`render.mjs` captures it at 30 fps with Playwright and encodes H.264 MP4 with ffmpeg.

```bash
node marketing/teaser/render.mjs ./out both          # kirago-teaser-landscape.mp4 (1920x1080) + kirago-teaser-portrait.mp4 (1080x1920)
node marketing/teaser/render.mjs ./out both --preview  # a few PNG stills
```

Edit copy, amounts or timings in `teaser.html` (see `SCENES` and the `s1`–`s5` functions), then re-render.
The video is silent; add music in an editor (CapCut, etc.).
