# Pause, camera views and car select

Status: built, December 2026. Code: `public/index.html`. Tests: `tests/game.spec.js`.

This note records what the three features do and why they work the way they do. The README holds the controls and the reference tables.

## Pause

P pauses and resumes. Esc opens the pause menu: Resume, Restart race, Quit to title. Pausing works during the countdown and the race, but not on the title, car-select or results screens.

Esc used to quit straight to the title screen. A slipped key could end a race, so Esc now pauses and the menu offers Quit.

The game also pauses on the browser's `visibilitychange` event when the page becomes hidden. Without this, the race would keep running in a background tab.

A pause flag stops the simulation, so the race clock stops with it. The phase stays `countdown` or `racing`, and nothing else needs to know about pausing. Pausing also releases held keys, because a key let go while the menu is open never sends its key-up to the game.

## Car select

The car-select screen sits between the title and the countdown. Race again skips it and keeps your car.

The three cars differ in four values: top speed, pick-up (acceleration), steering rate, and how much steering fades at top speed. Each car carries these values, and the physics reads them from the car.

Each car keeps its own best time, because times from different cars do not compare. Older versions kept a single best time from the Balanced car, so the game moves it to Balanced on first load.

The rivals drive one car of each kind, with their old skill levels. You always race against all three kinds, and the difficulty stays close to what it was. On autopilot, Balanced and Speedster finish a race in about 90 seconds and Grip in about 93. The autopilot does not use Grip's sharper steering the way a player can.

## Camera views

C cycles through Chase, North-up, Wide and Dashboard. The game saves the choice.

Chase, North-up and Wide share one top-down camera with three settings: where the car sits on screen, the zoom, and whether the camera turns with the car. The camera eases between settings, so switching does not jump.

### Dashboard view

The dashboard view draws the track in perspective on the same 2D canvas. We chose this over two other options:

- three.js would give real 3D. It would add a dependency, more work, and changes to many existing visual tests.
- A dashboard panel over the top-down view would not show the driver's view.

The ground is flat, so each piece of track between two samples (20 units apart) is a flat shape. The renderer moves each piece into camera space, cuts away anything behind the camera, and projects it. All pieces of one colour go into one path and fill once. That keeps the cost to six fills a frame and leaves no seams between pieces. Trees and rival cars are flat pictures that face the camera, drawn far to near after the ground.

A drawn dashboard covers the bottom quarter of the screen. It shows a speedometer, a rev bar, the gear and a steering wheel that turns with the steering. The gear and rev bar come from the car's speed as a share of its top speed, since the game has no engine model. The bonnet takes the car's colour and width.

The dashboard shows the speed, so the corner speed readout hides in this view. The minimap moves into the dashboard on wide screens and under the HUD on tall ones. There is no rear-view mirror, since it would mean drawing the scene twice.

Measured in headless Chromium at 1280 by 720, the dashboard view takes about 8 ms to draw a frame, against about 5 ms for the chase view. The real game loop held 62 frames a second in the dashboard view.

## Known gaps

- On a phone held sideways, the gas and brake buttons overlap the race time. This predates these features.
- On a phone held upright, the steering buttons cover the speedometer in the dashboard view.
- The project has no issue tracker, so this note cites no issue numbers.
