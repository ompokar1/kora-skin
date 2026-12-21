# Drop-In Scroll Frame Sequences (Whisk → Veo/Flow → EZGif)

`AppleScrollStage` supports **two modes automatically**:

1. **Default Mode (active now):** Uses our high-resolution studio product renders, floating CSS rim-lighting, and real-time 60fps HTML5 `<canvas>` 3D droplet vortex physics scrubbed directly to scroll progress.
2. **Real 250-Frame Video Scrub Mode (optional upgrade):** Whenever you generate a 10s Kling / Veo / Flow assembly video and split it into JPG frames via **EZGif (25 FPS)**:
   1. Create a folder matching one of the 4 variant slugs:
      - `public/frames/c15-amber/`
      - `public/frames/ceramide-ivory/`
      - `public/frames/mineral-sage/`
      - `public/frames/kaolin-blush/`
   2. Place your extracted JPG frames inside (e.g. `frame-001.jpg` through `frame-250.jpg`).
   3. Add a `manifest.json` inside that same folder:
      ```json
      {
        "count": 250,
        "prefix": "frame-",
        "pad": 3,
        "ext": "jpg"
      }
      ```
   4. Enable `enableFrameSequence` on `<AppleScrollStage products={allProducts} enableFrameSequence />` in `app/page.tsx` and refresh—the `<canvas>` automatically preloads your frames and scrubs them smoothly frame-by-frame as you scroll!
