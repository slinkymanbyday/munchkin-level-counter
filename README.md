# Munchkin Level Counter (Web)

A simple but powerful level counter for the [Munchkin](https://www.worldofmunchkin.com/) card game by Steve Jackson Games — as a static website instead of a mobile app. Not a stand-alone game; it is a game aid.

## Features

- Infinite list of players with editable names
- Level tracking with configurable max level in Settings (10 for Munchkin, 20 for Epic Munchkin), winner badge at max, and a gear bonus per player (total strength = level + gear)
- Gender tracking (matters for certain cards)
- Six-sided dice roll
- Combat tracking with optional helper and unlimited monsters (strength + modifier each), live win/lose result (monsters win ties)
- State persisted in `localStorage` — no account, no server

## Run it

It is a pure static site (no build step). Either open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## GitHub Pages

Enable **Settings → Pages → Deploy from a branch** (root of `main`) and the site will be published automatically.
