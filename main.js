// ----------------------------------------------------------------------------
// Smart Metro Simulation: keyframes, hierarchies, interpolation and user control
// CS 4406 Unit 7 | Three.js r160 | single file for CodePen
// ----------------------------------------------------------------------------

import * as THREE from "https://esm.sh/three@0.160.0";
import { OrbitControls } from "https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js";

// ----------------------------------------------------------------------------
// Initial setup: scene, camera, renderer, controls, lights, ground, text box
// ----------------------------------------------------------------------------

// ---------- Scene and camera ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9cc9ee);
scene.fog = new THREE.Fog(0x9cc9ee, 50, 120);

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.5, 200);
camera.position.set(0, 11, 16);

// ---------- Renderer and orbit controls ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.getElementById("app").appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 3, -2);
controls.update();

// ---------- Lights ----------
scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(8, 14, 10);
scene.add(sun);

// ---------- Ground ----------
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: 0x9aa59a })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// ---------- Text box ----------
const hud = document.getElementById("hud");

// Each step adds its own lines to the text box with hudLines.push(...)
const hudLines = [() => "Smart Metro Simulation"];

function updateHud() {
  hud.textContent = hudLines.map((line) => line()).filter(Boolean).join("\n");
}

// ---------- Clock and per-frame updates ----------
// Each step adds its own function with updates.push(...). All of them run
// once per frame, in the order they were added, with the frame time in seconds.
const clock = new THREE.Clock();
const updates = [];

// ----------------------------------------------------------------------------
// Metro line: track, platform and shared layout numbers
// ----------------------------------------------------------------------------

// ---------- Layout numbers used by every step ----------
const STATION_X = 0; // the train stops here
const TRACK_END = 36; // the train enters and leaves the scene at +-TRACK_END
const HALF_LEN = 6.9; // half the length of the train
const SIGNAL_X = -12; // the signal post stands before the platform
const PLATFORM_TOP = 0.9; // height of the platform surface
const EDGE_Z = -1.55; // the platform edge, next to the track

// ---------- Rails and sleepers ----------
const LINE_LEN = 2 * TRACK_END + 12;
const steel = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.6, roughness: 0.4 });
for (const z of [-0.72, 0.72]) {
  const rail = new THREE.Mesh(new THREE.BoxGeometry(LINE_LEN, 0.14, 0.12), steel);
  rail.position.set(0, 0.2, z);
  scene.add(rail);
}

const bed = new THREE.Mesh(
  new THREE.BoxGeometry(LINE_LEN, 0.08, 3.4),
  new THREE.MeshStandardMaterial({ color: 0x4b4f55 })
);
bed.position.y = 0.04;
scene.add(bed);

const SLEEPERS = Math.floor(LINE_LEN);
const sleepers = new THREE.InstancedMesh(
  new THREE.BoxGeometry(0.3, 0.1, 2.4),
  new THREE.MeshStandardMaterial({ color: 0x7a5c3e }),
  SLEEPERS
);
for (let i = 0; i < SLEEPERS; i++) {
  sleepers.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-LINE_LEN / 2 + i + 0.5, 0.12, 0));
}
scene.add(sleepers);

// ---------- Platform ----------
const platform = new THREE.Mesh(
  new THREE.BoxGeometry(20, PLATFORM_TOP, 4.2),
  new THREE.MeshStandardMaterial({ color: 0xc9ccd1 })
);
platform.position.set(STATION_X, PLATFORM_TOP / 2, EDGE_Z - 2.1);
scene.add(platform);

// ----------------------------------------------------------------------------
// 1a. Keyframe animation: a metro train moving along a straight track
// ----------------------------------------------------------------------------

// ---------- 1a.1 Train root: every part of the train is added to this group ----------
const train = new THREE.Group();
scene.add(train);

// ---------- 1a.2 Keyframes: time in seconds, and position along the track ----------
// Arrive at the station, wait there, leave, then wait off screen until the cycle repeats.
const KEY_TIMES = [0, 5.5, 8.5, 14, 17];
const KEY_X = [-TRACK_END, STATION_X, STATION_X, TRACK_END, TRACK_END];
const CYCLE = KEY_TIMES[KEY_TIMES.length - 1];

const moveTrack = new THREE.VectorKeyframeTrack(
  ".position",
  KEY_TIMES,
  KEY_X.flatMap((x) => [x, 0, 0]),
  THREE.InterpolateLinear
);
const clip = new THREE.AnimationClip("arrive-wait-leave", CYCLE, [moveTrack]);

// ---------- 1a.3 Animation mixer ----------
const mixer = new THREE.AnimationMixer(train);
const action = mixer.clipAction(clip);
action.play();

updates.push((dt) => mixer.update(dt));
hudLines.push(() => "Keyframe time: " + action.time.toFixed(1) + " s of " + CYCLE + " s");

// ----------------------------------------------------------------------------
// 1b. Transformation hierarchy: engine, coaches, bogies and wheels
// ----------------------------------------------------------------------------

// ---------- 1b.1 Materials and sizes ----------
const WHEEL_R = 0.42;
const CAR_LEN = 4.2;
const CAR_GAP = 4.6; // distance between car centres
const darkMat = new THREE.MeshStandardMaterial({ color: 0x2b3340 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x8cc8ec, emissive: 0x1d4560, roughness: 0.15 });
const frameMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb });
const doorLeafMat = new THREE.MeshStandardMaterial({ color: 0x3b4452 });
const doorwayMat = new THREE.MeshStandardMaterial({ color: 0xf3ead2, emissive: 0xf3ead2, emissiveIntensity: 0.6 });
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x20242b, metalness: 0.5, roughness: 0.5 });
const hubMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb });
const wheels = []; // every wheel, so one loop can spin them all
const carBodies = []; // every car body, so one loop can sway them all
const trainDoors = []; // every sliding door leaf, opened in step 1c

// ---------- 1b.2 One car: body, windows, doors, and two bogies with two wheels each ----------
function makeCar(color) {
  const car = new THREE.Group();

  const body = new THREE.Group(); // the part that can sway on its bogies
  body.position.y = 0.9 + 1.05;
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(CAR_LEN, 2.1, 2.4),
    new THREE.MeshStandardMaterial({ color })
  );
  body.add(shell);

  // Two windows with a light frame, one on each side of the door
  for (const x of [-1.35, 1.35]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 2.46), frameMat);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 2.52), glassMat);
    frame.position.set(x, 0.35, 0);
    pane.position.set(x, 0.35, 0);
    body.add(frame, pane);
  }

  // Doors, one on each side: a light frame, a lit doorway and two sliding leaves
  for (const side of [-1, 1]) {
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.75, 0.04), frameMat);
    doorFrame.position.set(0, -0.2, side * 1.23);
    const doorway = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.04), doorwayMat);
    doorway.position.set(0, -0.2, side * 1.26);
    body.add(doorFrame, doorway);
    for (const x of [-0.23, 0.23]) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.6, 0.04), doorLeafMat);
      leaf.position.set(x, -0.2, side * 1.235);
      body.add(leaf);
      trainDoors.push({ leaf, closedX: x, openX: x + Math.sign(x) * 0.45 });
    }
  }
  car.add(body);
  car.userData.body = body; // lets the engine attach its front parts to the swaying body
  carBodies.push(body);

  for (const x of [-1.4, 1.4]) {
    const bogie = new THREE.Group();
    bogie.position.set(x, 0.7, 0);
    for (const z of [-0.72, 0.72]) {
      const wheelGeo = new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.12, 24);
      wheelGeo.rotateX(Math.PI / 2); // the wheel axle now runs along z, across the track
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.z = z;
      const hub = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.09, 0.14), hubMat); // shows the spin
      wheel.add(hub);
      bogie.add(wheel);
      wheels.push(wheel);
    }
    car.add(bogie);
  }
  return car;
}

// ---------- 1b.3 Assemble: train > engine > coach 1 > coach 2 ----------
// Each coach is a child of the car in front of it, so moving the engine moves all of them.
const engine = makeCar(0xd9534f);
const coach1 = makeCar(0x2f6fb5);
const coach2 = makeCar(0x2f6fb5);
engine.position.x = CAR_GAP;
coach1.position.x = -CAR_GAP; // relative to the engine
coach2.position.x = -CAR_GAP; // relative to coach 1
engine.add(coach1);
coach1.add(coach2);
train.add(engine);

// Front parts go on the engine's body, so they sway together with the shell
const engineBody = engine.userData.body;

const headlight = new THREE.Mesh(
  new THREE.BoxGeometry(0.1, 0.35, 0.8),
  new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2b0, emissiveIntensity: 1.5 })
);
headlight.position.set(CAR_LEN / 2 + 0.05, -0.65, 0);
engineBody.add(headlight);

// Wide driver window on the front face (frame first, glass slightly in front)
const cabFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 2.0), frameMat);
const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 1.8), glassMat);
cabFrame.position.set(CAR_LEN / 2 + 0.03, 0.35, 0);
cabGlass.position.set(CAR_LEN / 2 + 0.07, 0.35, 0);
engineBody.add(cabFrame, cabGlass);

// ---------- 1b.4 Speed of the train, measured from how far it moved this frame ----------
let rawVel = 0; // exact change per frame, shows every jump
let trainVel = 0; // smoothed copy, used to spin the wheels
let lastX = train.position.x;

updates.push((dt) => {
  const dx = train.position.x - lastX;
  lastX = train.position.x;
  if (Math.abs(dx) > 5 || dt <= 0) return; // the train wrapped around the track end
  rawVel = dx / dt;
  trainVel += (rawVel - trainVel) * Math.min(1, dt * 10);
});
hudLines.push(() => "Velocity: " + rawVel.toFixed(1) + " units/s");

// ---------- 1b.5 Child motion inside the parent: wheels roll, bodies sway ----------
updates.push((dt) => {
  for (const wheel of wheels) wheel.rotation.z -= (trainVel * dt) / WHEEL_R;
  carBodies.forEach((body, i) => {
    body.rotation.z = Math.sin(clock.elapsedTime * 6 + i * 2) * 0.004 * Math.min(Math.abs(trainVel), 8);
  });
});

// ---------- 1b.6 Axes on every group (key X) ----------
// Each group shows its own axes, stacked by level, to make the parent-child chain visible.
const axes = [];
[train, engine, coach1, coach2].forEach((group, level) => {
  const helper = new THREE.AxesHelper(1.6);
  helper.position.y = 3.4 + level * 0.5;
  helper.visible = false;
  group.add(helper);
  axes.push(helper);
});
hudLines.push(() => "Hierarchy: train > engine > coach 1 > coach 2");

// ---------- 1b.7 Camera views (key C) ----------
const VIEWS = [
  { name: "Overview", pos: [0, 11, 16], target: [0, 3, -2] },
  { name: "Platform", pos: [0, 4.5, -15], target: [0, 1.4, -1.5] },
  { name: "Follow train", follow: true, offset: [7, 3, 9] },
];
let viewIndex = 0;
let followX = 0;

function setView(i) {
  viewIndex = i;
  const view = VIEWS[i];
  if (view.follow) {
    followX = train.position.x;
    camera.position.set(followX + view.offset[0], view.offset[1], view.offset[2]);
    controls.target.set(followX, 1.3, 0);
  } else {
    camera.position.set(...view.pos);
    controls.target.set(...view.target);
  }
  controls.update();
}

updates.push(() => {
  if (!VIEWS[viewIndex].follow) return;
  const dx = train.position.x - followX;
  if (Math.abs(dx) > 5) return setView(viewIndex); // the train wrapped around the track end
  camera.position.x += dx;
  controls.target.x += dx;
  followX = train.position.x;
});

addEventListener("keydown", (e) => {
  if (e.code === "KeyC") setView((viewIndex + 1) % VIEWS.length);
  if (e.code === "KeyX") axes.forEach((a) => (a.visible = !a.visible));
});
hudLines.push(() => "View: " + VIEWS[viewIndex].name);

// ----------------------------------------------------------------------------
// Resize and loop
// ----------------------------------------------------------------------------

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1); // a long pause (hidden tab) must not make a huge jump
  for (const update of updates) update(dt);
  controls.update();
  renderer.render(scene, camera);
  updateHud();
}
animate();
