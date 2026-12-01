/*
 * Theme setup — must load in <head> BEFORE the Tailwind browser script.
 * Defines the same colour tokens as resources/css/app.css (navy / gold / laurel green)
 * and applies the saved light/dark preference before the page paints.
 */
(function () {
  var css = `
@custom-variant dark (&:where(.dark, .dark *));

@theme {
  --color-primary-50: #eff6fa;
  --color-primary-100: #d9e7f0;
  --color-primary-200: #b3cfe0;
  --color-primary-300: #7fa8c6;
  --color-primary-400: #4a85ae;
  --color-primary-500: #3d6e92;
  --color-primary-600: #2c5474;
  --color-primary-700: #1b3a5c;
  --color-primary-800: #15304c;
  --color-primary-900: #122a44;
  --color-primary-950: #0b1b2c;

  --color-accent-50: #fdf8ec;
  --color-accent-100: #faedc9;
  --color-accent-200: #f5db98;
  --color-accent-300: #f1c863;
  --color-accent-400: #e2b73f;
  --color-accent-500: #d6a429;
  --color-accent-600: #b3841e;
  --color-accent-700: #8c661a;
  --color-accent-800: #6b4f19;
  --color-accent-900: #4f3a15;
  --color-accent-950: #2d200b;

  --color-support-50: #f1f9ee;
  --color-support-100: #dcf0d5;
  --color-support-200: #b9e1ac;
  --color-support-300: #8fcc7c;
  --color-support-400: #5fa84a;
  --color-support-500: #4a8a38;
  --color-support-600: #396c2b;
  --color-support-700: #2c5322;
  --color-support-800: #223f1a;
  --color-support-900: #1a3014;

  --color-surface: #f7f4ec;
  --color-surface-raised: #ffffff;
  --color-border: #ddd6c4;
  --color-ink: #1e2a35;
  --color-ink-soft: #5b6b7a;

  --font-sans: "Poppins", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
}

.dark {
  --color-surface: #0b1626;
  --color-surface-raised: #122a44;
  --color-border: #1f3550;
  --color-ink: #e8eef4;
  --color-ink-soft: #9db2c4;
  --color-primary-700: #4a85ae;
  --color-accent-500: #f1c863;
  --color-support-400: #7fc766;
}

[x-cloak] { display: none !important; }
`;
  var style = document.createElement('style');
  style.setAttribute('type', 'text/tailwindcss');
  style.textContent = css;
  document.head.appendChild(style);

  try {
    var saved = localStorage.getItem('oer_theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    }
  } catch (e) { /* storage blocked — stay light */ }
})();
