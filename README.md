# Kerb Racer

A top-down racing game in one HTML file. Race three laps against three computer-driven cars.

Play it: https://kerb-racer.amplify.app

## Controls

| Key | Action |
|---|---|
| ↑ or W | Gas |
| ↓ or S | Brake, then reverse |
| ← → or A D | Steer |
| Enter | Start or restart |
| Esc | Back to the title screen |

On a phone, use the on-screen buttons.

## Run locally

```
python3 -m http.server 4173 --directory public
```

Then open http://localhost:4173.

## Test

```
npm install
npx playwright install chromium
npm test
```

The tests drive the game through `window.__race`. With `?manual=1` in the URL, the game loop stops advancing and tests step the simulation themselves.

## Deploy

The game is hosted on AWS Amplify Gen 3 (app `kerb-racer`, Region eu-north-1). There is no build step:

```
aws amplifygen3 deploy --prebuilt public --app kerb-racer                 # preview
aws amplifygen3 deploy --prebuilt public --app kerb-racer -e production   # production
```
