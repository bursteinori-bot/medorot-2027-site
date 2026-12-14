# Open-call reel ("מה הקשר?")

Kid-crayon animation over the original voice memo, drawn frame by frame in a canvas (`reel.js`), rendered with Playwright and encoded with ffmpeg.

- `data.js`: per-frame loudness of the recording (30 fps), which drives the mouths.
- `reel.js`: scenes, characters and captions. Caption timings come from a Whisper transcription (ivrit-ai/whisper-large-v3-turbo-ct2), corrected by ear.
- Look: neat hand-drawn line (soft corners, a fixed gentle wobble, a light 8 fps boil), colour almost inside the line, on the festival yellow.
- `render.js OUT.mp4`: renders 26.4 s at 1080×1920. It reads the mixed audio from `mix_norm.wav` (path in the script): the original audio, plus a four-note chime at 22.6 s, normalised to -14 LUFS.
- `cover.js OUT.png`: the grid cover.

Run from a page served as files: Chromium needs `--allow-file-access-from-files` (already passed in both scripts).
