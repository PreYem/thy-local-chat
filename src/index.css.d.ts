// Empty type stub: lets the TS language server resolve main.tsx's side-effect
// import of "./index.css" (and, via the wildcard module rule below, any CSS
// side-effect import like "highlight.js/styles/github-dark.css" in markdown.tsx).
// At runtime Vite handles the real CSS; nothing in the build graph references this file.
declare module "*.css";