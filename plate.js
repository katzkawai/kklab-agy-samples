import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const stage = document.getElementById('plate-stage');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// レンダラー（背景は透明にしてページの演出を活かす）
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0, 2.2, 3.8);
const viewDistance = camera.position.length();

// ライト：白いメインライト＋カラフルなポイントライト
scene.add(new THREE.HemisphereLight(0xffffff, 0x8338ec, 1.2));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(3, 5, 2);
scene.add(key);
const pink = new THREE.PointLight(0xff006e, 18, 10);
const blue = new THREE.PointLight(0x3a86ff, 18, 10);
scene.add(pink, blue);

const plate = new THREE.Group();
scene.add(plate);

// お皿本体：断面の輪郭を回転させて作る（上面 → 縁 → 裏面）
const profile = [
  [0.0, 0.06], [1.0, 0.06], [1.25, 0.1], [1.6, 0.24], [1.82, 0.31],
  [1.9, 0.3], [1.86, 0.26], [1.55, 0.16], [1.1, 0.04], [0.95, 0.0],
  [0.9, -0.04], [0.8, -0.04], [0.78, 0.0], [0.0, 0.0],
].map(([x, y]) => new THREE.Vector2(x, y));

const porcelain = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  roughness: 0.25,
  clearcoat: 1,
  clearcoatRoughness: 0.08,
  side: THREE.DoubleSide,
});
plate.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 96), porcelain));

// 金色のふち飾り（外側と内側の2本）
const gold = new THREE.MeshStandardMaterial({ color: 0xffbe0b, metalness: 1, roughness: 0.2 });
for (const [radius, y] of [[1.84, 0.315], [1.02, 0.07]]) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.022, 16, 128), gold);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = y;
  plate.add(ring);
}

// お皿の真ん中にワンコの絵
const dogTexture = new THREE.TextureLoader().load('dog.jpg');
dogTexture.colorSpace = THREE.SRGBColorSpace;
const dog = new THREE.Mesh(
  new THREE.CircleGeometry(0.85, 64),
  new THREE.MeshStandardMaterial({ map: dogTexture, roughness: 0.35 }),
);
dog.rotation.x = -Math.PI / 2;
dog.position.y = 0.062;
plate.add(dog);

// マウスやタッチで回せる（ズームはオフ）
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableZoom = false;
controls.enablePan = false;
controls.enableDamping = true;
controls.autoRotate = !reduceMotion;
controls.autoRotateSpeed = 3;
controls.target.set(0, 0.1, 0);

function resize() {
  const { clientWidth: w, clientHeight: h } = stage;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  // 細い画面でもお皿がはみ出さないよう、カメラの距離を幅に合わせる
  const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
  const fitWidth = 2.1 / (Math.tan(halfFov) * camera.aspect);
  camera.position.setLength(Math.max(viewDistance, fitWidth));
}
new ResizeObserver(resize).observe(stage);
resize();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime();
  if (!reduceMotion) {
    plate.position.y = Math.sin(t * 2) * 0.08; // ふわふわ浮く
    pink.position.set(Math.cos(t) * 3, 2, Math.sin(t) * 3);
    blue.position.set(Math.cos(t + Math.PI) * 3, 2, Math.sin(t + Math.PI) * 3);
  } else {
    pink.position.set(3, 2, 0);
    blue.position.set(-3, 2, 0);
  }
  controls.update();
  renderer.render(scene, camera);
});
