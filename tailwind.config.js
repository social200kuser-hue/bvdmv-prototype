const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  content: ['./src/*.jsx'],
  theme: { extend: {
    colors: { brand: { DEFAULT: v('brand'), deep: v('brand-deep') }, accent: { DEFAULT: v('accent'), ink: v('accent-ink') }, tint: v('tint') },
    fontFamily: { sans: ['Barlow', 'Segoe UI', 'sans-serif'], cond: ['"Barlow Condensed"', 'Arial Narrow', 'sans-serif'] },
  } },
};
