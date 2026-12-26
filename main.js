// ----------------------------------------------------------------------------
// Smart Metro Simulation: keyframes, hierarchies, interpolation and user control
// CS 4406 Unit 7 | Three.js r160 | single file for CodePen
// ----------------------------------------------------------------------------

import * as THREE from "https://esm.sh/three@0.160.0";
import { OrbitControls } from "https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "https://esm.sh/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";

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
const KEY_TIMES = [0, 5.5, 9.5, 15, 18];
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
      trainDoors.push({ leaf, side, closedX: x, openX: x + Math.sign(x) * 0.45 });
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
// 1c. Coordinated platform animation: train doors, screen doors, signal and warning strip
// ----------------------------------------------------------------------------

// ---------- 1c.1 Platform barrier: a fixed glass wall with sliding screen doors ----------
const DOOR_Z = EDGE_Z - 0.12; // the sliding doors
const WALL_Z = DOOR_Z - 0.12; // the fixed wall sits just behind them, so open doors slide in front of it
const BARRIER_H = 1.9;
const doorMat = new THREE.MeshStandardMaterial({ color: 0xb5e3f2, transparent: true, opacity: 0.55, depthWrite: false });
const wallMat = new THREE.MeshStandardMaterial({ color: 0x3f7fa3, transparent: true, opacity: 0.4, depthWrite: false });

// The wall runs along the whole platform, with a gap in front of each train door
const OPENING = 0.95; // half-width of each opening
const wallEdges = [-10, ...[-CAR_GAP, 0, CAR_GAP].flatMap((cx) => [cx - OPENING, cx + OPENING]), 10];
for (let i = 0; i < wallEdges.length; i += 2) {
  const x0 = wallEdges[i];
  const x1 = wallEdges[i + 1];
  const wall = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, BARRIER_H, 0.06), wallMat);
  wall.position.set((x0 + x1) / 2, PLATFORM_TOP + BARRIER_H / 2, WALL_Z);
  scene.add(wall);
}

const rail = new THREE.Mesh(new THREE.BoxGeometry(20, 0.1, 0.3), darkMat); // top rail holds it together
rail.position.set(STATION_X, PLATFORM_TOP + BARRIER_H + 0.05, (DOOR_Z + WALL_Z) / 2);
scene.add(rail);

const doors = [];
for (const cx of [-CAR_GAP, 0, CAR_GAP]) {
  for (const side of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.9, BARRIER_H, 0.06), doorMat);
    panel.position.set(cx + side * 0.46, PLATFORM_TOP + BARRIER_H / 2, DOOR_Z);
    doors.push({ panel, closedX: cx + side * 0.46, openX: cx + side * 1.4 });
  }
}
doors.forEach((d) => scene.add(d.panel));

// ---------- 1c.2 Signal post with red, yellow and green lamps ----------
const LAMP_COLORS = { red: 0xff3030, yellow: 0xffb020, green: 0x30e060 };
const lamps = {};
const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.6, 0.4), darkMat);
post.position.set(SIGNAL_X, 2.3, -2.2);
scene.add(post);
Object.entries(LAMP_COLORS).forEach(([name, color], i) => {
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 16, 12),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.1 })
  );
  lamp.position.set(SIGNAL_X + 0.25, 4.1 - i * 0.55, -2.2);
  scene.add(lamp);
  lamps[name] = lamp;
});

// ---------- 1c.3 Warning strip along the platform edge ----------
const strip = new THREE.Mesh(
  new THREE.BoxGeometry(20, 0.03, 0.25),
  new THREE.MeshStandardMaterial({ color: 0xf2c200, emissive: 0xf2c200, emissiveIntensity: 0.1 })
);
strip.position.set(STATION_X, PLATFORM_TOP + 0.016, EDGE_Z - 0.15);
scene.add(strip);

// ---------- 1c.4 Doors and signal follow the station stop ----------
let signalHold = false; // set by the operator in section 3c
let doorAmount = 0; // 0 = closed, 1 = fully open

// Where the train is in its station stop: 0 = just arrived, 1 = about to leave, -1 = not stopping.
// Later steps replace these two functions when they add new motion modes.
let dwellPhase = () => {
  const t = action.time;
  return t >= KEY_TIMES[1] && t <= KEY_TIMES[2] ? (t - KEY_TIMES[1]) / (KEY_TIMES[2] - KEY_TIMES[1]) : -1;
};
let clockSpeed = () => 1; // how many times faster than normal the simulation runs
let stopsHere = () => true; // false for a train that runs through the station without stopping

// The door program: wait a moment, open, stay open, then close and lock before the train leaves.
const doorTarget = (p) => (p > 0.1 && p < 0.7 ? 1 : 0);

function signalState() {
  if (signalHold) return "red";
  if (!stopsHere()) return "green"; // a train that does not stop needs no stop signal
  const gap = Math.abs(train.position.x - STATION_X);
  const approaching = (STATION_X - train.position.x) * trainVel > 0;
  const p = dwellPhase();
  if (p >= 0) return p > 0.5 && doorAmount < 0.02 ? "green" : "red"; // green once the doors are locked
  if (gap < 8 && approaching) return "red"; // the train is entering the station block
  if (gap < 18 && approaching) return "yellow";
  return "green";
}

updates.push((dt) => {
  // The doors move at a fixed speed toward their target, so they always finish before the train leaves.
  const step = 1.25 * dt * clockSpeed(); // fully open or closed in 0.8 s
  doorAmount += THREE.MathUtils.clamp(doorTarget(dwellPhase()) - doorAmount, -step, step);
  for (const d of doors) d.panel.position.x = THREE.MathUtils.lerp(d.closedX, d.openX, doorAmount);
  for (const d of trainDoors) {
    if (d.side < 0) d.leaf.position.x = THREE.MathUtils.lerp(d.closedX, d.openX, doorAmount); // only the platform side opens
  }
  const state = signalState();
  for (const name in lamps) lamps[name].material.emissiveIntensity = name === state ? 2 : 0.1;

  const near = Math.abs(train.position.x - STATION_X) < 18;
  strip.material.emissiveIntensity = near ? 0.7 + 0.4 * Math.sin(clock.elapsedTime * 3) : 0.1;
});

hudLines.push(() => "Signal: " + signalState().toUpperCase() + (signalHold ? " (held)" : ""));
hudLines.push(() => "Doors: " + (doorAmount > 0.9 ? "OPEN" : doorAmount < 0.1 ? "CLOSED" : "MOVING"));

// ----------------------------------------------------------------------------
// 2a. Linear movement: a fixed step every frame
// ----------------------------------------------------------------------------

// ---------- 2a.1 Simulation state and motion modes ----------
// sim is changed by the keys in section 3.
const sim = { running: true, speed: 1, dir: 1 };
let mode = "keyframe";
let timeline = 0; // seconds into the cycle, shared by the keyframe and eased modes
let linearX = -TRACK_END;
let frameCount = 0;
const LINEAR_STEP = 0.1; // units per frame, 6 units per second at 60 frames per second

const simTime = (dt) => (sim.running ? dt * sim.speed * sim.dir : 0);
const wrapTime = (t) => ((t % CYCLE) + CYCLE) % CYCLE;

const modes = {
  keyframe: {
    label: "1a  Keyframes with linear segments",
    step(dt) {
      timeline = wrapTime(timeline + simTime(dt));
      mixer.setTime(timeline);
    },
  },
  linear: {
    label: "2a  Linear: a fixed step every frame",
    step() {
      if (!sim.running) return;
      linearX += LINEAR_STEP * sim.speed * sim.dir;
      if (Math.abs(linearX) > TRACK_END) linearX = -Math.sign(linearX) * TRACK_END;
      train.position.x = linearX;
    },
  },
};

// ---------- 2a.2 Switch mode (keys 1 to 4) ----------
function setMode(name) {
  mode = name;
  timeline = 0;
  linearX = -TRACK_END;
  Object.assign(ctl, { x: -TRACK_END, v: 0, dwell: 0, served: false });
  for (const g of ghosts) g.visible = false;
  modes[mode].step(0);
}
addEventListener("keydown", (e) => {
  const names = ["keyframe", "linear", "eased", "controlled"];
  const name = names[Number(e.key) - 1];
  if (name && modes[name]) setMode(name);
});

// The mixer update from 1a is replaced by the mode of the moment.
let fps = 60; // frames per second, smoothed

// ---------- 3c.2 Signal hold: modes 1-3 refuse to cross a red signal ----------
function stepTrain(dt) {
  const x0 = train.position.x;
  const saved = { timeline, linearX };
  modes[mode].step(dt);
  if (mode === "controlled" || !signalHold) return; // the controlled mode brakes by itself
  const x1 = train.position.x;
  const moved = x1 - x0;
  if (moved === 0 || Math.abs(moved) > 5) return;
  const front0 = x0 + Math.sign(moved) * HALF_LEN;
  const front1 = x1 + Math.sign(moved) * HALF_LEN;
  if ((SIGNAL_X - front0) * (SIGNAL_X - front1) < 0) {
    timeline = saved.timeline; // undo this frame's move
    linearX = saved.linearX;
    if (mode === "keyframe") mixer.setTime(timeline);
    train.position.x = x0;
  }
}

updates[0] = (dt) => {
  frameCount++;
  if (dt > 0) fps += (1 / dt - fps) * 0.1;
  stepTrain(dt);
};

hudLines[1] = () => "Mode: " + modes[mode].label;
hudLines.splice(2, 0, () => "Frame: " + frameCount + "   fps: " + fps.toFixed(0) + (mode === "linear" ? "   Step: " + (LINEAR_STEP * sim.speed).toFixed(2) + " units per frame" : ""));

// The station stop is now read from the timeline of the active mode, and the doors follow the simulation speed.
dwellPhase = () =>
  (mode === "keyframe" || mode === "eased") && timeline >= KEY_TIMES[1] && timeline <= KEY_TIMES[2]
    ? (timeline - KEY_TIMES[1]) / (KEY_TIMES[2] - KEY_TIMES[1])
    : -1;
clockSpeed = () => (sim.running ? sim.speed : 1);
stopsHere = () => mode !== "linear"; // the linear mode runs straight through the station

// ---------- Key legend in the text box (later steps add their keys to these lists) ----------
const modeKeys = ["1 keyframes", "2 linear"];
const otherKeys = ["C view", "X axes"];
hudLines.push(() => "Modes: " + modeKeys.join(" | "));
hudLines.push(() => "Keys: " + otherKeys.join(" | "));

// ---------- 2a.3 Position trail: a marker every few frames ----------
const GHOST_EVERY = 6;
const GHOST_MAX = 40;
const ghosts = [];
const ghostGeo = new THREE.BoxGeometry(0.3, 0.12, 0.5);
const ghostMat = new THREE.MeshStandardMaterial({ color: 0xff8a00 });
for (let i = 0; i < GHOST_MAX; i++) {
  const g = new THREE.Mesh(ghostGeo, ghostMat);
  g.position.set(0, 0.13, 2.1);
  g.visible = false;
  scene.add(g);
  ghosts.push(g);
}
let ghostNext = 0;
updates.push(() => {
  if (!sim.running || frameCount % GHOST_EVERY) return;
  const g = ghosts[ghostNext++ % GHOST_MAX];
  g.position.x = train.position.x;
  g.visible = true;
});

// ---------- 2a.4 Velocity graph (last 6 seconds) ----------
const plot = document.createElement("canvas");
plot.width = 300;
plot.height = 110;
Object.assign(plot.style, {
  position: "fixed", left: "10px", bottom: "10px", background: "rgba(0,0,0,0.6)",
  borderRadius: "4px", pointerEvents: "none",
});
document.body.appendChild(plot);
const plotCtx = plot.getContext("2d");
const velHistory = []; // { t, v }
const PLOT_SECONDS = 6;

updates.push(() => {
  velHistory.push({ t: clock.elapsedTime, v: rawVel });
  while (velHistory.length && clock.elapsedTime - velHistory[0].t > PLOT_SECONDS) velHistory.shift();

  const w = plot.width, h = plot.height;
  const vMax = Math.max(8, ...velHistory.map((s) => Math.abs(s.v))) * 1.1;
  plotCtx.clearRect(0, 0, w, h);
  plotCtx.strokeStyle = "#666";
  plotCtx.beginPath();
  plotCtx.moveTo(0, h / 2);
  plotCtx.lineTo(w, h / 2);
  plotCtx.stroke();
  plotCtx.strokeStyle = "#7CFC9A";
  plotCtx.beginPath();
  velHistory.forEach((s, i) => {
    const x = ((s.t - (clock.elapsedTime - PLOT_SECONDS)) / PLOT_SECONDS) * w;
    const y = h / 2 - (s.v / vMax) * (h / 2 - 14);
    if (i === 0) plotCtx.moveTo(x, y);
    else plotCtx.lineTo(x, y);
  });
  plotCtx.stroke();
  plotCtx.fillStyle = "#fff";
  plotCtx.font = "11px monospace";
  plotCtx.fillText("velocity (units/s), last " + PLOT_SECONDS + " s, scale +-" + vMax.toFixed(0), 6, 12);
});

// ---------- 2a.5 Slow-frame test (key B): wastes time every frame to imitate a slow computer ----------
// The keyframe mode moves by elapsed time, so it keeps its speed. The linear mode moves by frame, so it slows down.
let slowFrames = false;
addEventListener("keydown", (e) => {
  if (e.code === "KeyB") slowFrames = !slowFrames;
});
updates.push(() => {
  if (!slowFrames) return;
  const t0 = performance.now();
  while (performance.now() - t0 < 60); // about 60 ms lost per frame
});
otherKeys.push("B slow frames");
hudLines.push(() => (slowFrames ? "Slow-frame test: ON" : null));

// ----------------------------------------------------------------------------
// 2b. Interpolated movement: easing between the same keyframe positions
// ----------------------------------------------------------------------------

// ---------- 2b.1 Easing function ----------
// Slow start, fast middle, slow end (ease in-out cubic). u runs from 0 to 1.
const easeInOutCubic = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

// ---------- 2b.2 Position at a time: interpolate between two keyframes ----------
function easedX(t) {
  let i = 0;
  while (i < KEY_TIMES.length - 2 && t >= KEY_TIMES[i + 1]) i++;
  const u = (t - KEY_TIMES[i]) / (KEY_TIMES[i + 1] - KEY_TIMES[i]);
  return THREE.MathUtils.lerp(KEY_X[i], KEY_X[i + 1], easeInOutCubic(u));
}

modeKeys.push("3 eased");
modes.eased = {
  label: "2b  Interpolated: eased between keyframes",
  step(dt) {
    timeline = wrapTime(timeline + simTime(dt));
    train.position.x = easedX(timeline);
  },
};

// ----------------------------------------------------------------------------
// 2c. Controlled speed: accelerate, cruise and brake at the station
// ----------------------------------------------------------------------------

// ---------- 2c.1 Speed limits ----------
const CRUISE = 8; // units per second
const ACCEL = 2.0; // units per second, each second
const BRAKE = 2.4;
const DWELL = KEY_TIMES[2] - KEY_TIMES[1]; // seconds waiting at the station, same as the keyframes
const ctl = { x: -TRACK_END, v: 0, dwell: 0, served: false };

// In this mode the station stop is the dwell timer of the controller.
const timelinePhase = dwellPhase;
dwellPhase = () => (mode === "controlled" ? (ctl.dwell > 0 ? 1 - ctl.dwell / DWELL : -1) : timelinePhase());

// ---------- 2c.2 Speed controller ----------
// The train chooses a target speed, then speeds up or slows down toward it at a limited rate.
modeKeys.push("4 controlled");
modes.controlled = {
  label: "2c  Controlled: accelerate, cruise, brake",
  step(dt) {
    const dir = sim.dir;
    if (ctl.dwell > 0 && sim.running) ctl.dwell -= dt;

    // Target speed: cruise, unless waiting or running out of room before a stop point.
    let target = sim.running && ctl.dwell <= 0 ? dir * CRUISE * sim.speed : 0;
    const stops = [];
    if (!ctl.served) stops.push(STATION_X);
    if (signalHold) stops.push(SIGNAL_X - dir * HALF_LEN); // the front of the train stops at the signal
    for (const s of stops) {
      const dist = (s - ctl.x) * dir; // distance still to go in the travel direction
      if (dist > -0.3) target = dir * Math.min(Math.abs(target), Math.sqrt(2 * BRAKE * 0.8 * Math.max(dist, 0)));
    }

    // Move the speed toward the target, limited by the acceleration or braking rate.
    const speedingUp = Math.abs(target) > Math.abs(ctl.v) && (ctl.v === 0 || Math.sign(target) === Math.sign(ctl.v));
    const rate = (speedingUp ? ACCEL : BRAKE) * dt;
    ctl.v += THREE.MathUtils.clamp(target - ctl.v, -rate, rate);

    const prevX = ctl.x;
    ctl.x += ctl.v * dt;

    // Stop exactly on a stop point if the train would roll past it.
    for (const s of stops) {
      if ((s - prevX) * dir >= 0 && (s - ctl.x) * dir <= 0) {
        ctl.x = s;
        ctl.v = 0;
        if (s === STATION_X) {
          ctl.served = true;
          ctl.dwell = DWELL;
        }
      }
    }
    if (Math.abs(ctl.x) > TRACK_END) {
      ctl.x = -Math.sign(ctl.x) * TRACK_END;
      ctl.served = false;
    }
    train.position.x = ctl.x;
  },
};

// ----------------------------------------------------------------------------
// 3a / 3b. Keyboard control: start and stop, speed, direction
// ----------------------------------------------------------------------------

// ---------- 3a.1 Start and stop (Space) ----------
addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    sim.running = !sim.running;
  }
});
otherKeys.unshift("Space go/stop");
hudLines.splice(2, 0, () => "State: " + (sim.running ? "RUNNING" : "STOPPED"));

// ---------- 3b.1 Speed (Up and Down) and direction (R) ----------
const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 3];
addEventListener("keydown", (e) => {
  let i = SPEEDS.indexOf(sim.speed);
  if (e.code === "ArrowUp") sim.speed = SPEEDS[Math.min(i + 1, SPEEDS.length - 1)];
  if (e.code === "ArrowDown") sim.speed = SPEEDS[Math.max(i - 1, 0)];
  if (e.code === "KeyR") sim.dir *= -1;
});
otherKeys.splice(1, 0, "Up/Down speed", "R reverse");
hudLines.splice(3, 0, () => "Speed: x" + sim.speed + "   Direction: " + (sim.dir > 0 ? "forward" : "reverse"));

// ----------------------------------------------------------------------------
// 3c. The scene reacts to the operator: signal hold
// ----------------------------------------------------------------------------

// ---------- 3c.1 Hold the signal (G) ----------
addEventListener("keydown", (e) => {
  if (e.code === "KeyG") signalHold = !signalHold;
});
otherKeys.splice(3, 0, "G hold signal");

// ----------------------------------------------------------------------------
// Bonus. Helipad and air ambulance
// ----------------------------------------------------------------------------

// ---------- B.1 Helipad ----------
const PAD_POS = new THREE.Vector3(21, 0, -9); // right of the platform, away from the track
const PAD_R = 3.6;
const helipad = new THREE.Group();
helipad.position.copy(PAD_POS);
scene.add(helipad);

const padBase = new THREE.Mesh(
  new THREE.CylinderGeometry(PAD_R, PAD_R, 0.12, 48),
  new THREE.MeshStandardMaterial({ color: 0x4a4f55 })
);
padBase.position.y = 0.06;
helipad.add(padBase);

const padCanvas = document.createElement("canvas"); // the white H is drawn once and used as a texture
padCanvas.width = padCanvas.height = 256;
const pc = padCanvas.getContext("2d");
pc.fillStyle = "#4a4f55";
pc.fillRect(0, 0, 256, 256);
pc.fillStyle = "#ffffff";
pc.fillRect(78, 60, 22, 136); // left bar of the H
pc.fillRect(156, 60, 22, 136); // right bar
pc.fillRect(78, 116, 100, 22); // crossbar
const padMark = new THREE.Mesh(
  new THREE.CircleGeometry(PAD_R - 0.5, 48),
  new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(padCanvas) })
);
padMark.rotation.x = -Math.PI / 2;
padMark.position.y = 0.14;
helipad.add(padMark);

const padRing = new THREE.Mesh( // the yellow ring; the medevac step makes it pulse
  new THREE.RingGeometry(PAD_R - 0.45, PAD_R - 0.25, 64),
  new THREE.MeshStandardMaterial({ color: 0xffcc00, emissive: 0xffcc00, emissiveIntensity: 0.1 })
);
padRing.rotation.x = -Math.PI / 2;
padRing.position.y = 0.16;
helipad.add(padRing);

// ---------- B.2 Air ambulance model ----------
// "Air Ambulance" by vinish.dev, CC BY 4.0, colours changed to red and white (see README).
// For the shared CodePen use: https://cdn.jsdelivr.net/gh/heloflier/cs4406-unit-7@main/models/air-ambulance.gltf
const HELI_URL = "models/air-ambulance.gltf";
const HELI_SCALE = 0.55; // the real model is about 11 units long, the train is about 14
const heli = new THREE.Group(); // the group stays on the pad; the model inside is the part that moves later
heli.position.copy(PAD_POS);
heli.position.y = 0.14;
heli.rotation.y = -0.6; // turned a little so the Overview shows its side
scene.add(heli);
const heliParts = { main: null, tail: null }; // the two rotors, spun in the medevac step

new GLTFLoader().load(
  HELI_URL,
  (gltf) => {
    const model = gltf.scene;
    model.scale.setScalar(HELI_SCALE);
    const redPaint = { Paint_Lime: 0xd32f2f, Paint_Green: 0x8e1b1b }; // white paint stays white
    model.traverse((o) => {
      if (o.isMesh && redPaint[o.material.name] !== undefined) {
        o.material = o.material.clone();
        o.material.color.set(redPaint[o.material.name]);
      }
    });
    heliParts.main = model.getObjectByName("Main_Rotor");
    heliParts.tail = model.getObjectByName("Tail_Rotor");
    heli.add(model);
  },
  undefined,
  () => {
    console.warn("Helicopter model not found, using the simple shape instead");
    heli.add(makeFallbackHeli());
  }
);

// ---------- B.3 Fallback shape, used only if the model fails to load ----------
function makeFallbackHeli() {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xd32f2f });
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f2f2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x222222 });
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 2.6), white);
  cabin.position.set(0, 1.3, 0.4);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 3.2), red);
  boom.position.set(0, 1.6, -2.2);
  const skidL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.8), dark);
  skidL.position.set(-0.7, 0.25, 0.4);
  const skidR = skidL.clone();
  skidR.position.x = 0.7;
  const main = new THREE.Mesh(new THREE.BoxGeometry(5, 0.05, 0.25), dark);
  main.position.set(0, 2.2, 0.4);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, 0.15), dark);
  tail.position.set(0.2, 1.7, -3.7);
  g.add(cabin, boom, skidL, skidR, main, tail);
  heliParts.main = main;
  heliParts.tail = tail;
  return g;
}

// ----------------------------------------------------------------------------
// Bonus. Medevac scenario (key H)
// ----------------------------------------------------------------------------

// ---------- B.4 Phases of the scenario ----------
// Each phase runs for a fixed time; "scene" waits for the second press of H.
const SCENE_POS = new THREE.Vector3(2, 6.5, -6); // hover point above the station
const CRUISE_Y = 7;
const ROTOR_FULL = 18; // radians per second at full power (more would look like a frozen wheel at 60 fps)
const PHASES = [
  { name: "SPOOLING UP", time: 3 },
  { name: "CLIMBING", time: 3 },
  { name: "TO THE STATION", time: 5 },
  { name: "ON SCENE", time: Infinity }, // ends when H is pressed again
  { name: "DEPARTING", time: 6 }, // the helicopter leaves for its next call
  { name: "AWAY ON A CALL", time: 4 }, // out of sight
  { name: "RETURNING", time: 7 },
  { name: "LANDING", time: 3 },
  { name: "SPOOLING DOWN", time: 3 },
];
const AWAY_POS = new THREE.Vector3(-60, 30, -50); // where it disappears to
const BACK_POS = new THREE.Vector3(70, 25, -45); // where it comes back from
const medevac = { phase: -1, t: 0, rotor: 0, holdBefore: false, runBefore: true }; // phase -1 = parked
const PARKED_YAW = heli.rotation.y;
const shortest = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)); // signed angle from a to b, the short way round

// ---------- B.5 Key H: start the scenario, or release the helicopter from the scene ----------
addEventListener("keydown", (e) => {
  if (e.code !== "KeyH") return;
  if (medevac.phase === -1) {
    medevac.phase = 0;
    medevac.t = 0;
    medevac.holdBefore = signalHold; // remember a hold the operator may already have set with G
    signalHold = true; // the signal goes red and the train brakes
    medevac.runBefore = sim.running; // and the train stops wherever it is, as with Space
    sim.running = false;
  } else if (PHASES[medevac.phase].name === "ON SCENE") {
    medevac.phase++;
    medevac.t = 0;
    signalHold = medevac.holdBefore; // the scene is cleared: the signal and the train are released
    sim.running = medevac.runBefore;
  }
});
otherKeys.splice(4, 0, "H medevac");
hudLines.splice(10, 0, () => "Medevac: " + (medevac.phase < 0 ? "STANDBY" : PHASES[medevac.phase].name));

// ---------- B.6 Motion of the helicopter and its rotors ----------
const outDir = SCENE_POS.clone().sub(PAD_POS).setY(0);
const OUT_YAW = Math.atan2(outDir.x, outDir.z); // the nose points along +z in the model
const AWAY_YAW = Math.atan2(AWAY_POS.x - SCENE_POS.x, AWAY_POS.z - SCENE_POS.z);
const BACK_YAW = Math.atan2(PAD_POS.x - BACK_POS.x, PAD_POS.z - BACK_POS.z);
const above = (y) => PAD_POS.clone().setY(y);

updates.push((dt) => {
  const m = medevac;
  const quiet = ["DEPARTING", "AWAY ON A CALL", "SPOOLING DOWN"];
  const pulse = m.phase >= 0 && !quiet.includes(PHASES[m.phase].name);
  padRing.material.emissiveIntensity = pulse ? 0.7 + 0.4 * Math.sin(clock.elapsedTime * 6) : 0.1;

  if (m.phase >= 0) {
    m.t += dt;
    const ph = PHASES[m.phase];
    const u = Math.min(m.t / ph.time, 1);
    const k = easeInOutCubic(u);
    const pos = heli.position;
    const yawTo = (a, b) => (heli.rotation.y = a + shortest(a, b) * k);
    if (ph.name === "SPOOLING UP") m.rotor = k;
    if (ph.name === "CLIMBING") pos.y = THREE.MathUtils.lerp(0.14, CRUISE_Y, k);
    if (ph.name === "TO THE STATION") {
      pos.lerpVectors(above(CRUISE_Y), SCENE_POS, k);
      yawTo(PARKED_YAW, OUT_YAW);
    }
    if (ph.name === "ON SCENE") pos.y = SCENE_POS.y + Math.sin(clock.elapsedTime * 1.5) * 0.15; // a small hover drift
    if (ph.name === "DEPARTING") {
      pos.lerpVectors(SCENE_POS, AWAY_POS, k);
      yawTo(OUT_YAW, AWAY_YAW);
    }
    heli.visible = ph.name !== "AWAY ON A CALL";
    if (ph.name === "RETURNING") {
      pos.lerpVectors(BACK_POS, above(CRUISE_Y), k);
      heli.rotation.y = BACK_YAW;
    }
    if (ph.name === "LANDING") {
      pos.y = THREE.MathUtils.lerp(CRUISE_Y, 0.14, k);
      yawTo(BACK_YAW, PARKED_YAW);
    }
    if (ph.name === "SPOOLING DOWN") m.rotor = 1 - k;
    if (u >= 1 && ph.time !== Infinity) {
      m.phase++;
      m.t = 0;
      if (m.phase >= PHASES.length) {
        m.phase = -1;
        heli.rotation.y = PARKED_YAW;
      }
    }
  }

  const spin = m.rotor * ROTOR_FULL * dt;
  if (heliParts.main) heliParts.main.rotation.y += spin;
  if (heliParts.tail) heliParts.tail.rotation.x += spin * 1.6;
});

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
