# Kerb Racer

A top-down racing game in one HTML file. Pick a car and race three laps against three computer-driven cars.

Play it: https://kerb-racer.amplify.app

## Play

1. Press Enter on the title screen.
2. Pick a car with ← and →, then press Enter.
3. Wait for the 3-2-1 countdown, then drive three laps.

Your best time for each car shows on the car-select screen.

## Controls

| Key | Action |
|---|---|
| ↑ or W | Gas |
| ↓ or S | Brake, then reverse |
| ← → or A D | Steer, or choose a car on the car-select screen |
| Enter | Open car select, start the race, or race again |
| P | Pause or resume |
| Esc | Open the pause menu, or go back from car select |
| C | Change the camera view |

The pause menu has Resume, Restart race and Quit to title. The game also pauses when you switch tabs or minimise the window. The race clock stops while you are paused.

On a phone, use the on-screen buttons. The two round buttons at the top pause the game and change the view.

## Cars

| Car | Top speed | Pick-up | Steering | Drives like |
|---|---|---|---|---|
| Balanced | 560 | 300 | 2.7 | The car to learn on |
| Speedster | 620 | 260 | 2.4 | Fastest on the straights, slow off the line, loose in corners |
| Grip | 510 | 340 | 3.1 | Quick off the line and sharp in corners, lower top speed |

The numbers are the values in `CARS` in `public/index.html`, in game units. The three rivals drive one car of each kind.

## Camera views

| View | What you see |
|---|---|
| Chase | The camera turns with the car, so the car always points up the screen. This is the default. |
| North-up | The map stays still and the car turns on screen. |
| Wide | Like Chase, zoomed out to show more of the track. |
| Dashboard | The view from the driver's seat, with a speedometer, rev bar, gear and steering wheel. |

C moves to the next view. The game remembers your choice.

## Saved data

The game keeps a few values in the browser's `localStorage`:

| Key | Holds |
|---|---|
| `racer.best.balanced`, `racer.best.speedster`, `racer.best.grip` | Best race time for each car, in seconds |
| `racer.car` | The last car you raced |
| `racer.view` | The last camera view |

Older versions saved one best time under `racer.bestTime`. On first load, the game moves that time to `racer.best.balanced` and deletes the old key.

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

| Hook | Does |
|---|---|
| `state()` | Returns phase, pause state, car, view, lap, speed, position, race time, best time and the rivals |
| `step(dt, frames)` | Advances the simulation by hand |
| `setInput({ up, down, left, right })` | Holds controls down |
| `setAutopilot(on)` | Lets the player's car drive itself |
| `pause()`, `resume()` | Pause and resume |
| `selectCar(id)`, `setView(id)` | Pick a car or a camera view |
| `view()` | Returns the player car's heading and position on screen, and the zoom |
| `dash()` | Returns the dashboard readout and how many cars and trees the dashboard view drew |
| `render()` | Draws one frame |

## Deploy

The game is hosted on AWS Amplify Gen 3 (app `kerb-racer`, Region eu-north-1). There is no build step:

```
aws amplifygen3 deploy --prebuilt public --app kerb-racer                 # preview
aws amplifygen3 deploy --prebuilt public --app kerb-racer -e production   # production
```

## Troubleshooting

| Problem | Fix |
|---|---|
| Best times or the last car are not remembered | The browser is blocking `localStorage`, for example in some private windows. The game still runs but saves nothing. |
| The game paused by itself | You switched tabs or minimised the window. Press P or Esc to resume. |
| A deploy fails with an expired session | Run `aws login`, then deploy again. |
| `npm test` cannot find a browser | Run `npx playwright install chromium`. |

## Design notes

[docs/specs/pause-camera-cars.md](docs/specs/pause-camera-cars.md) records how pause, the camera views and car select work, and why.
