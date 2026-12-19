# landing-page

Personal landing page: intro, skills, university subjects, project showroom and an animated CV.

Live: https://beaverdamdemo.github.io/landing-page/

## Run locally

```sh
npm install
npm run dev
```

Then open http://localhost:4200.

The site is plain HTML, CSS and JS with no build step: GitHub Pages serves the files as they are. Vite is only the local dev server.

## Where things are

- `index.html`: page markup
- `assets/js/src/init.js`: section navigation (URL hash based) and intro animations (GSAP)
- `assets/json/data.json`: skills ("My skills") and projects ("Showroom" cards). To add a project, add an entry to `projects`; `tech` names map to the `.logo-*` classes in `styles.css` and to labels in `TECH_LABELS` in `init.js`
- `assets/css/`: shared styles in `styles.css` and `base.css`, plus one file per section
