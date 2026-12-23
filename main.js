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

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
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

// ---------- 1a.1 Train root, with one placeholder box (1b replaces it with the real cars) ----------
const train = new THREE.Group();
scene.add(train);

const placeholder = new THREE.Mesh(
  new THREE.BoxGeometry(13.4, 2.1, 2.4),
  new THREE.MeshStandardMaterial({ color: 0x2f6fb5 })
);
placeholder.position.y = 0.9 + 1.05; // the floor is at platform height
train.add(placeholder);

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
