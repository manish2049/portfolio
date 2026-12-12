# ym. — Yenugadati Manish

Personal portfolio of **Yenugadati Manish**, B.Tech Computer Science student at MIT Manipal, becoming an ML engineer.

**Live:** https://yenugadati-manish.vercel.app

## What's on the page

- **Hero** — name, a short line on where I'm headed, and a glitching pixel robot drawn live on a canvas over a dithered WebGL background.
- **About** — giant pixel "MEET … MANISH" letters that slide together as you scroll, with the text lighting up word by word.
- **Report card** — overall CGPA, Semester 2 GPA and Class XII score as LED-style pixel numerals that roll like an odometer.
- **Skills** — five stacked panels (programming & web, backend & documents, AI & data, tools & deployment, data structures).
- **Notewise** — my exam-prep chatbot: upload notes, get questions, with answers cited back to your own pages. [Live app](https://notewise-study.onrender.com/) · [Code](https://github.com/manish2049/rag-chatbot)
- **Work** — research, internship, data project and clubs.
- **Contact** — both emails with copy buttons, LinkedIn, GitHub, LeetCode.
- **Bottom bar** — a Spotify-style "My song" mini player plus section navigation.

## Built with

Plain HTML, CSS and JavaScript — no framework, no build step.

- [GSAP](https://gsap.com/) 3.13 with ScrollTrigger, SplitText and ScrambleText, and [Lenis](https://lenis.darkroom.engineering/) smooth scrolling (vendored in `assets/vendor`)
- A WebGL fragment shader for the hero background; 2D canvas for the robot, the dithered art and the pixel numerals
- Self-hosted fonts: Chakra Petch, Host Grotesk, Spline Sans Mono, Tiny5 (all SIL Open Font License)
- Visual direction inspired by [ethiack.com](https://ethiack.com/); all code, copy and artwork here are original

Respects `prefers-reduced-motion`, works with keyboard only, and stays readable without JavaScript.

## Run it locally

```bash
python serve.py          # http://localhost:5179
```

`serve.py` is Python's built-in static server plus `Accept-Ranges`, so the audio player can seek.

## Files

```
index.html          the page
assets/css/         styles
assets/js/site.js   shader, robot, pixel numerals, player, animations
assets/vendor/      GSAP + plugins, Lenis
assets/fonts/       self-hosted web fonts
assets/audio/       the "My song" clip
DESIGN.md           design system: colours, type, components, motion
PRODUCT.md          who the site is for and what it must say
serve.py            local preview server
```

## Deploy

Hosted on Vercel as a static site (project `yenugadati-manish`, no build command).
