// Bundles src/ into one self-contained HTML file: no CDN, works offline and from a double-click.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
const js = build({ entryPoints: ['src/App.jsx'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'none' });
execFileSync(process.execPath, ['node_modules/tailwindcss/lib/cli.js', '-i', 'src/styles.css', '-o', '.tmp.css', '--minify'], { stdio: 'ignore' });
const css = readFileSync('.tmp.css', 'utf8'); rmSync('.tmp.css');
const face = (fam, file, w) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${file}/files/${file}-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`;
const fonts = [400, 500, 600, 700].map((w) => face('Barlow', 'barlow', w)).join('') + [600, 700].map((w) => face('Barlow Condensed', 'barlow-condensed', w)).join('');
const code = (await js).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%23273c82'/%3E%3Ctext x='16' y='22' font-family='Arial' font-weight='700' font-size='15' text-anchor='middle' fill='white'%3EBV%3C/text%3E%3C/svg%3E";
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#273c82">
<title>BVDMV v3.1</title>
<link rel="icon" href="${icon}">
<style>${fonts}${css}</style>
</head>
<body><div id="root"></div>
<script>${code}</script>
</body>
</html>
`;
writeFileSync('BVDMV-v3.1.html', html);
writeFileSync('index.html', html); // served by GitHub Pages
console.log(`BVDMV-v3.1.html ${(html.length / 1024).toFixed(0)} KB`);
