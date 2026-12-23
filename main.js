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
