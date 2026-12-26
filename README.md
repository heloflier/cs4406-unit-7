# Smart Metro Simulation

CS 4406 Computer Graphics, Unit 7 assignment.

A small metro station built with Three.js (r160). A three-car train runs along a track, stops at a platform with glass screen doors, and obeys a signal. The train can be controlled from the keyboard. As a bonus, an air ambulance on a helipad answers an emergency call.

Live version: [CodePen link TBD]

## How to run

The page loads Three.js from the esm.sh CDN, so it needs an internet connection. Browsers do not load modules or model files from a plain `file://` address, so open the folder with a local server, for example the Live Server extension in VS Code (right click `index.html`, then "Open with Live Server").

## Controls

| Key | What it does |
|---|---|
| 1 | Keyframes with linear segments (the train follows a fixed timeline) |
| 2 | Linear movement, a fixed step per frame (speed depends on the frame rate) |
| 3 | Eased movement (smooth start and stop between the same keyframes) |
| 4 | Controlled movement (accelerates, cruises, brakes at the station) |
| Space | Stop and go |
| Up / Down | Change the speed (x0.25 to x3) |
| R | Reverse the direction |
| G | Hold the signal at red |
| H | Medevac: press once to call the helicopter, again to send it away |
| C | Change the view (Overview, Platform, Follow) |
| X | Show or hide the axes of each car |
| B | Slow-frame test (adds a delay to every frame to show the difference between modes 1 and 2) |

The mouse orbits and zooms the camera. The text box shows the mode, state, speed, velocity, signal, doors and medevac phase. The graph shows the velocity of the train over the last 6 seconds.

## How the code is organised

`main.js` is one file. Each section matches a task of the assignment.

| Section | Task |
|---|---|
| 1a | Keyframe animation of the train along a straight track |
| 1b | Hierarchy: train, engine, coach 1, coach 2, with bogies, wheels and swaying bodies |
| 1c | Platform: train doors, screen doors and signal that react to the train |
| 2a | Linear frame-by-frame movement compared with time-based keyframes |
| 2b | Smooth interpolated movement (easing) |
| 2c | Controlled speed: acceleration, cruise and braking |
| 3a, 3b | Keyboard control: start/stop, speed, direction |
| 3c | The scene reacts to the operator: signal hold, braking |
| Bonus | Helipad, air ambulance model and the medevac scenario on key H |

## Files

- `index.html`, `style.css`, `main.js`: the project
- `models/`: the air ambulance model (`air-ambulance.gltf` and `air-ambulance.bin`, which must stay together)
- `screenshots/`: the screenshots used in the paper

## Credits

Helicopter model: "Air Ambulance" by vinish.dev (https://vinish.dev/free-3d-models/), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changes: the paint colours were changed to red and white in the code. Everything else in the scene (train, platform, signal, helipad) is built in code.

3D library: Three.js, https://threejs.org/
