# Kadal: 3D real estate site

Static site. Scrolling builds a house, walks through it from noon to night, then flies over the neighbourhood. No build step.

## Run

    python -m http.server 8000

Open http://localhost:8000. Opening `index.html` directly will not work, because browsers block JS modules on `file://`.
Add `?quality=high` or `?quality=low` to override the automatic graphics setting.

## Where things are

- `index.html`: all text, listings and neighbourhood pins
- `js/main.js`: camera path, time of day and build progress per chapter (`KEYS`, `PATH`), effects, enquiry form
- `js/house.js`: the house and the two other listings
- `js/place.js`: trees, beach, café, school, road
- `js/sky.js`, `js/materials.js`: sky, sea, pool, surfaces
- `js/sun.js`: solar position and direct-sun hours, ray-tested against the house (trees and neighbours are not counted)
- `js/sound.js`: generated soundscapes, off by default

## Before going live

- The brand, homes, sizes, locations and travel times are placeholders.
- Set `CONTACT_EMAIL` in `js/main.js`.

## Credits

- Three.js r170 (MIT), Anek typeface (OFL), both self-hosted
- Chair and plant models: Khronos glTF Sample Assets (CC0), compressed
- Sofa: GlamVelvetSofa, © Wayfair, CC BY 4.0, compressed. The licence requires the credit in the footer.
