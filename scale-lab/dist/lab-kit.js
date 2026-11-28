import { Group, Mesh, SphereGeometry, MeshStandardMaterial, BufferGeometry, BufferAttribute,
  Line, LineBasicMaterial, Vector3, Sprite, SpriteMaterial, CanvasTexture, AdditiveBlending } from './vendor/three.module.min.js';

export const tau = Math.PI * 2;
export const radians = Math.PI / 180;
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const fixed = (value, places = 1) => value.toFixed(places);
const sphere = new SphereGeometry(1, 24, 16);

export function dot(group, color, radius = 1, options = {}) {
  const mesh = new Mesh(sphere, new MeshStandardMaterial({
    color, roughness: .48, emissive: color, emissiveIntensity: .26, ...options,
  }));
  mesh.scale.setScalar(radius);
  mesh.userData.sharedGeometry = true;
  group.add(mesh);
  return mesh;
}

export function dots(group, count, color, radius, options) {
  return Array.from({ length: count }, () => dot(group, color, radius, options));
}

const image = document.createElement('canvas');
image.width = image.height = 64;
const canvas = image.getContext('2d');
const gradient = canvas.createRadialGradient(32, 32, 0, 32, 32, 32);
gradient.addColorStop(0, '#fff');
gradient.addColorStop(.22, '#fffc');
gradient.addColorStop(1, '#fff0');
canvas.fillStyle = gradient;
canvas.fillRect(0, 0, 64, 64);
const texture = new CanvasTexture(image);

export function halo(group, color, size, opacity = .65) {
  const sprite = new Sprite(new SpriteMaterial({
    map: texture, color, opacity, blending: AdditiveBlending, depthWrite: false,
  }));
  sprite.scale.set(size, size, 1);
  group.add(sprite);
  return sprite;
}

export function segment(group, color, opacity = .72, capacity = 2) {
  const geometry = new BufferGeometry();
  const positions = new BufferAttribute(new Float32Array(capacity * 3), 3);
  geometry.setAttribute('position', positions);
  geometry.setDrawRange(0, 0);
  const line = new Line(geometry, new LineBasicMaterial({ color, transparent: true, opacity }));
  line.frustumCulled = false;
  group.add(line);
  return {
    line,
    draw(points) {
      const count = Math.min(capacity, points.length);
      for (let i = 0; i < count; i++) positions.setXYZ(i, points[i][0], points[i][1], points[i][2] ?? 0);
      positions.needsUpdate = true;
      geometry.setDrawRange(0, count);
    },
  };
}

export function loop(group, color, radius, yRadius = radius, opacity = .38) {
  const orbit = segment(group, color, opacity, 97);
  orbit.draw(Array.from({ length: 97 }, (_, i) => [
    Math.cos(i * tau / 96) * radius, Math.sin(i * tau / 96) * yRadius, 0,
  ]));
  return orbit.line;
}

export function label(group, text, x, y, color = '#b9dace') {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 74;
  const ctx = canvas.getContext('2d');
  ctx.font = '600 27px monospace';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 192, 37);
  const map = new CanvasTexture(canvas);
  const sprite = new Sprite(new SpriteMaterial({ map, depthTest: false }));
  sprite.userData.ownedTexture = map;
  sprite.position.set(x, y, .15);
  sprite.scale.set(2.3, .45, 1);
  group.add(sprite);
  return sprite;
}

export function nearest(items, target, maxDistance = Infinity) {
  let index = -1;
  let distance = maxDistance;
  items.forEach(({ x, y }, i) => {
    const candidate = Math.hypot(x - target.x, y - target.y);
    if (candidate < distance) {
      distance = candidate;
      index = i;
    }
  });
  return index;
}

export function range(label, min, max, step, get, set, display = (value) => String(value)) {
  return { type: 'range', label, min, max, step, get, set, display };
}
export const choice = (label, options, get, set) => ({ type: 'choice', label, options, get, set });
export const toggle = (label, get, set) => ({ type: 'toggle', label, get, set });
export const button = (label, run) => ({ type: 'button', label, run });

export { Group, Vector3 };
