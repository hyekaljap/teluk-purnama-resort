# Teluk Purnama

A concept booking site for a small resort in Langkawi, where guests choose their nights by the moon. Pick a date and the whole bay changes to match it: a full moon lights the water, and a new moon brings out the stars.

**Live site:** https://hyekaljap.github.io/teluk-purnama-resort/

![Home page on a full moon night](docs/home.jpg)

Website by Halaman Digital. The resort, prices and policies are made up.

## What it does

- Draws a live 3D night scene with moving water, swaying palms and moonlight
- Works out the moon phase for any date, for 9pm in Malaysia
- Shows the real moon on every day of the calendar
- Lets guests compare three villas, each with its own view of the bay
- Adds up the price of the stay and turns the booking into a WhatsApp message
- Has layouts for phone, tablet and desktop, and keeps still for people who turn on reduced motion

![Calendar and phone layout](docs/calendar.jpg)

## Built with

React, Three.js, GLSL shaders and Vite. The finished site is a single HTML file.

## Run it

    npm install
    npm run dev      # work on it locally
    npm run build    # finished page goes to dist/index.html

## Hosting

The site is on GitHub Pages. Every push to `main` builds it again and updates the live page, using `.github/workflows/deploy.yml`.

## Files

- `src/App.jsx`: villas, prices, page text, the calendar and the booking form
- `src/moon.js`: works out the moon phase
- `src/shaders.js`: the water, sky, sand, pier and moonlight
- `src/scene.js`: loads the palms and places the horizon, moon and palms for each view
- `src/Sea.jsx`: puts that scene on the page and keeps it smooth on slower devices
- `src/Moon.jsx`: the small moons in the calendar and lists
- `src/styles.css`: colours (at the top) and layout
- `src/assets/`: the moon images and the two palm models

## Changing things

- Move or resize a palm: edit `PALMS` in `src/scene.js`. `far` is the distance, `crown` or `foot` is where it sits on screen.
- Use another palm: replace a `.glb` in `src/assets`. The parts inside it must be named `leaf`, `trunk` and, if it has one, `stem`, each with a `.webp` picture of the same name.
- Move the moon: edit `moon` and `moonR` near the top of `src/scene.js`.

The form doesn't send anything yet. A real resort needs a server or booking service to save requests, check which villas are free and take payment.

## Credits

Keep these if you use the site. The palm models may be used in paid work as long as their makers are credited, and the page footer does this.

- [Date Palm](https://sketchfab.com/3d-models/date-palm-11acf710e6c149daa8d6fb8cdc5d087f) by evolveduk, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Coconut Palm Trees FREE Low Poly](https://sketchfab.com/3d-models/coconut-palm-trees-free-low-poly-0e84a55ab79a44ecaa693675408aa252) by Lady Lion Studios, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Changes to both palms: converted to `.glb` from the copies in the open-source game Stunt Rally 3, trunks reshaped, pictures made smaller, relit for night
- Moon surface and heights: [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720), NASA's Scientific Visualization Studio
