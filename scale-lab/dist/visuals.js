import * as THREE from './vendor/three.module.min.js';

export const TAU = Math.PI * 2;
export const pointViewport = { value: 600 };
export const micro = { cyan: 0x21efff, aqua: 0x00ffd4, pink: 0xff2add, lime: 0xb3ff2c };

export function randomSeed(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function lightPoints(group, samples, opacity = 1) {
  const positions = [], colors = [], sizes = [];
  const color = new THREE.Color();
  for (const [x, y, z, tint, size, strength = 1] of samples) {
    positions.push(x, y, z);
    color.set(tint);
    colors.push(color.r * strength, color.g * strength, color.b * strength);
    sizes.push(size);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('tint', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('diameter', new THREE.Float32BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { viewport: pointViewport, opacity: { value: opacity } },
    vertexShader: `
      attribute vec3 tint;
      attribute float diameter;
      uniform float viewport;
      varying vec3 light;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.);
        float scale = length(modelViewMatrix[0].xyz);
        gl_PointSize = clamp(diameter * scale * viewport * projectionMatrix[1][1] / (-2. * view.z), 1., 90.);
        gl_Position = projectionMatrix * view;
        light = tint;
      }`,
    fragmentShader: `
      uniform float opacity;
      varying vec3 light;
      void main() {
        float r = length(gl_PointCoord - .5) * 2.;
        float core = 1. - smoothstep(.22, .44, r);
        float glow = exp(-5.2 * r * r) * (1. - smoothstep(.68, 1., r));
        gl_FragColor = vec4(light * (1. + core * .15), opacity * (core * .88 + glow * .29));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const cloud = new THREE.Points(geometry, material);
  group.add(cloud);
  return cloud;
}

export function particleField(target) {
  const random = randomSeed(1889);
  const points = [];
  const palette = [micro.aqua, micro.cyan, micro.aqua, micro.lime, micro.pink];
  for (let cluster = 0; cluster < 275; cluster++) {
    const x = (random() - .5) * 59;
    const y = (random() - .5) * 24;
    const z = -5 - random() * 11;
    const direction = random() * TAU;
    const tint = palette[cluster % palette.length];
    const chain = cluster % 13 !== 0;
    const count = chain ? 2 + Math.floor(random() * 7) : 24;
    const size = .08 + random() ** 2 * .29;
    for (let i = 0; i < count; i++) {
      const angle = direction + i * (chain ? .22 : TAU / count);
      const distance = chain ? (i - count / 2) * size * .83 : size * (2.4 + random());
      points.push([x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, z + (random() - .5) * size,
        chain || i % 3 ? tint : micro.pink, size * (.65 + random() * .56), .45 + random() * .55]);
    }
  }
  return lightPoints(target, points, .78);
}

export function starField(target) {
  const random = randomSeed(1177);
  const stars = [];
  const dust = [];
  const palette = [0xe6eaff, 0xafcfff, 0xffe0bf, 0xcbd5ef, 0xffeee2];
  for (let i = 0; i < 3700; i++) {
    const x = (random() - .5) * 78;
    const y = (random() - .5) * 31;
    const z = -8 - random() * 14;
    stars.push([x, y, z, palette[i % palette.length], .035 + random() ** 7 * .26, .16 + random() ** 2 * .84]);
  }
  for (let i = 0; i < 1900; i++) {
    const x = (random() - .5) * 67;
    const lane = x * .23 + Math.sin(x * .18) * 2.5 - 1;
    const y = lane + (random() - .5) * (2 + 10 * random() ** 2);
    const z = -16 - random() * 12;
    const tint = x > y * 2 ? 0xb2a0c2 : 0x7f9ec7;
    stars.push([x, y, z, palette[i % palette.length], .019 + random() ** 5 * .10, .21 + random() * .55]);
    if (i % 9 === 0) dust.push([x, y, z - 1, tint, .85 + random() * 3.1, .12 + random() * .20]);
  }
  lightPoints(target, dust, .13);
  lightPoints(target, stars, .78);
}

const surfaceNoise = `
  float hash(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
                   mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                   mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
`;

export function electronCloud(group) {
  const cloud = new THREE.Group();
  group.add(cloud);
  const random = randomSeed(131);
  const samples = Array.from({ length: 2350 }, (_, i) => {
    const angle = random() * TAU;
    const height = 2 * random() - 1;
    const inner = i < 520;
    const spread = inner ? .24 + .78 * random() ** .75 : .68 + 1.64 * random() ** 1.45;
    const horizontal = Math.sqrt(1 - height * height) * spread;
    return [horizontal * Math.cos(angle), height * spread, horizontal * Math.sin(angle),
      inner ? 0xb077ff : i % 7 ? micro.cyan : 0x6292ff, .016 + random() ** 2 * .049,
      .19 + random() * .48];
  });
  lightPoints(cloud, samples, .71);

  const fog = document.createElement('canvas');
  fog.width = fog.height = 128;
  const paint = fog.getContext('2d');
  const fade = paint.createRadialGradient(64, 64, 0, 64, 64, 62);
  fade.addColorStop(0, '#fff');
  fade.addColorStop(.28, '#ffffffad');
  fade.addColorStop(.55, '#ffffff40');
  fade.addColorStop(.80, '#ffffff0b');
  fade.addColorStop(1, '#fff0');
  paint.fillStyle = fade;
  paint.fillRect(0, 0, fog.width, fog.height);
  const map = new THREE.CanvasTexture(fog);
  const mistMaterials = [
    new THREE.SpriteMaterial({ map, color: 0x9c58fd, opacity: .085, depthWrite: false, blending: THREE.AdditiveBlending }),
    new THREE.SpriteMaterial({ map, color: 0x377cff, opacity: .095, depthWrite: false, blending: THREE.AdditiveBlending }),
    new THREE.SpriteMaterial({ map, color: 0x15dae6, opacity: .10, depthWrite: false, blending: THREE.AdditiveBlending }),
  ];
  // Overlapping soft sprites give the haze depth, with each sprite fading out on every side.
  for (let i = 0; i < 30; i++) {
    const inner = i < 8;
    const angle = i * 2.399963;
    const height = 1 - 2 * (inner ? (i + .5) / 8 : (i - 8 + .5) / 22);
    const radius = inner ? .34 + random() * .30 : .66 + random() * 1.05;
    const horizontal = Math.sqrt(1 - height * height) * radius;
    const puff = new THREE.Sprite(mistMaterials[inner ? 0 : 1 + i % 2]);
    const size = inner ? 1.6 + random() * .62 : 1.9 + random() * 1.03;
    puff.position.set(horizontal * Math.cos(angle), height * radius, horizontal * Math.sin(angle));
    puff.scale.set(size, size, 1);
    cloud.add(puff);
  }
  return elapsed => {
    cloud.rotation.y = elapsed * .060;
    cloud.rotation.z = Math.sin(elapsed * .16) * .13;
  };
}

export function sunSurface() {
  return new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 surface, normalView;
      void main() {
        surface = normalize(position);
        normalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 surface, normalView;
      ${surfaceNoise}
      void main() {
        vec3 p = normalize(surface);
        float flow = noise(p * 9.) + .5 * noise(p * 21.);
        float granular = noise(p * 150. + flow * 5.) * .35 + noise(p * 64. + flow * 7.) * .65;
        float heat = smoothstep(.26, .76, flow * .32 + granular * .64);
        float rim = pow(1. - abs(normalize(normalView).z), 3.2);
        vec3 fire = mix(vec3(.93, .18, .018), vec3(1., .87, .39), heat);
        gl_FragColor = vec4(mix(fire, vec3(1., .91, .61), rim * .83), 1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function planetSurface(tint, banded = false) {
  return new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(tint) }, banded: { value: banded }, light: { value: new THREE.Vector3(-.7, .4, 1) } },
    vertexShader: `
      varying vec3 surface, normalWorld, normalView;
      void main() {
        surface = normalize(position);
        normalWorld = normalize(mat3(modelMatrix) * normal);
        normalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform vec3 tint, light;
      uniform bool banded;
      varying vec3 surface, normalWorld, normalView;
      ${surfaceNoise}
      void main() {
        vec3 p = normalize(surface);
        float coarse = noise(p * 7.) * .63 + noise(p * 18.) * .37;
        float detail = noise(p * 73.);
        float bands = sin(p.y * 57. + coarse * 2.) * .5 + .5;
        float surfaceValue = banded ? .40 + bands * .40 + coarse * .45 : .32 + coarse * .95 + detail * .19;
        float day = pow(max(0., dot(normalize(normalWorld), normalize(light))), .59);
        float rim = pow(1. - abs(normalize(normalView).z), 3.4);
        gl_FragColor = vec4(tint * (surfaceValue * (.11 + day * 1.25) + rim * .22), 1.);
        #include <colorspace_fragment>
      }`,
  });
}
