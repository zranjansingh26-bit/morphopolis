import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { OrbitControls } from "https://unpkg.com/three@0.160.0/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";

const toast = (m) => (window.appToast ? window.appToast(m) : console.log(m));

const container = document.getElementById("sceneStage");
const canvas = document.getElementById("viewerCanvas");

// Model path (because your pages run under /project/ and you have <base href="/project/">)
const MODEL_URL = "assets/models/house.glb";

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();

// Camera
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000);
camera.position.set(6, 5, 8);

// Controls (rotate/zoom/pan)
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = true;
controls.minDistance = 2;
controls.maxDistance = 60;

// Lights (make it look realistic)
scene.add(new THREE.AmbientLight(0xffffff, 0.75));

const dir = new THREE.DirectionalLight(0xffffff, 1.1);
dir.position.set(6, 10, 6);
dir.castShadow = true;
dir.shadow.mapSize.set(2048, 2048);
dir.shadow.camera.near = 0.1;
dir.shadow.camera.far = 50;
dir.shadow.radius = 3;
scene.add(dir);

// Ground (soft shadow plane)
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.ShadowMaterial({ opacity: 0.25 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = 0;
ground.receiveShadow = true;
scene.add(ground);

// Load model
const loader = new GLTFLoader();

let modelRoot = null;

loader.load(
  MODEL_URL,
  (gltf) => {
    modelRoot = gltf.scene;

    // Enable shadows
    modelRoot.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        // Ensure correct color space for textures
        if (obj.material?.map) obj.material.map.colorSpace = THREE.SRGBColorSpace;
      }
    });

    scene.add(modelRoot);

    // Auto frame the model in the camera
    fitToObject(modelRoot);

    toast("3D model loaded");
  },
  (evt) => {
    // progress
  },
  (err) => {
    console.error(err);
    toast("Model load failed (check path/assets/models/house.glb)");
  }
);

function fitToObject(object3D) {
  const box = new THREE.Box3().setFromObject(object3D);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  // Place model on ground
  object3D.position.y -= box.min.y;

  // Set controls target
  controls.target.copy(center);
  controls.update();

  // Camera distance
  const maxDim = Math.max(size.x, size.y, size.z);
  const fov = camera.fov * (Math.PI / 180);
  let camZ = Math.abs(maxDim / Math.tan(fov / 2));
  camZ *= 1.2;

  camera.position.set(center.x + camZ, center.y + camZ * 0.4, center.z + camZ);
  camera.near = maxDim / 100;
  camera.far = maxDim * 50;
  camera.updateProjectionMatrix();
}

// Resize to fit the frame
function resize() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(container);
resize();

// Render loop
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();