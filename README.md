# Eidetic Run

A first-person hover bike race through a hand-painted world: off a mountain, along an endless arcade, and away from the wave.

**Play:** https://teleostochastics.github.io/Eidetic-Run/

**Warning: contains rapid flashing light.** Settings has a softer version.

It runs in the browser on phones, tablets and computers. It needs WebGL 2 and about 40 MB of data on a phone, 70 MB on a computer.

| | Phone | Keyboard | Xbox controller |
|---|---|---|---|
| Steer, spin and flip | Left thumb | Arrow keys | Left stick |
| Gas | By itself | Up | RT |
| Brake | Brake | Down | LT |
| Barrel roll | Roll | Q, E | Right stick |
| Boost | Boost | X | RB |
| Pause | II | Esc | Menu |

On an iPhone, use Share, then Add to Home Screen, to play on the whole screen.

## How it is made

Plain ES modules and WebGL 2, with no libraries and no build step. To run it locally, serve this folder, for example with `python3 -m http.server`, and open the address it gives. `assets/m` holds smaller pictures for phones; `files.js` lists them, and which files are packed.

## Credits

Made by teleostochastics with Claude. The game grew out of *Low Sun* by @brandongalang, from which some of the sound recordings and the structure of the menus still come. Small print is set in Archivo by Omnibus-Type, under the SIL Open Font License 1.1; the licence is in `assets/fonts`.
