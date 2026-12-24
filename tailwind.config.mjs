import animate from "tailwindcss-animate";
const color = (token) => "hsl(var(--" + token + ") / <alpha-value>)";
const pair = (token) => ({
  DEFAULT: color(token),
  foreground: color(token + "-foreground"),
});
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: color("background"),
        foreground: color("foreground"),
        input: color("input"),
        ring: color("ring"),
        primary: pair("primary"),
        secondary: pair("secondary"),
        accent: pair("accent"),
        muted: pair("muted"),
        destructive: pair("destructive"),
      },
    },
  },
  plugins: [animate],
};
