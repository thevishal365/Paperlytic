export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn’t load · Paperlytic</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="icon" href="/favicon.ico" type="image/x-icon" sizes="16x16 32x32 48x48" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any" />
    <style>
      :root {
        color-scheme: light;
        --canvas: oklch(0.977 0.006 263);
        --ink: oklch(0.264 0.044 258);
        --muted: oklch(0.49 0.043 261);
        --accent: oklch(0.463 0.168 268);
      }
      * { box-sizing: border-box; }
      body { margin: 0; padding: 1.25rem; background: var(--canvas); color: var(--ink); font: 16px/1.5 system-ui, sans-serif; }
      main { max-width: 32rem; margin: 12vh auto 0; padding-top: 1rem; border-top: 3px solid var(--accent); }
      h1 { margin: 0; font: 400 clamp(2rem, 6vw, 3rem)/1.1 Georgia, serif; }
      p { color: var(--muted); margin: 1rem 0 1.5rem; }
      .actions { display: flex; flex-wrap: wrap; gap: 0.5rem; }
      a, button { display: inline-flex; align-items: center; min-height: 44px; padding: 0.5rem 1rem; border-radius: 0.5rem; font: inherit; }
      button { border: 0; background: var(--accent); color: white; cursor: pointer; }
      a { color: var(--accent); }
      :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
    </style>
  </head>
  <body>
    <main>
      <h1>This page didn’t load</h1>
      <p>Try loading it again, or return to the research feed.</p>
      <div class="actions">
        <button type="button" onclick="location.reload()">Try again</button>
        <a href="/">Go to feed</a>
      </div>
    </main>
  </body>
</html>`;
}
