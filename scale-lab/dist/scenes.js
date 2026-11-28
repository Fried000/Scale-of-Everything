import * as THREE from './vendor/three.module.min.js';

const TAU = Math.PI * 2;
const randomSeed = (seed) => () => {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
};
const sphereGeometry = new THREE.SphereGeometry(1, 40, 28);
const particle = document.createElement('canvas');
particle.width = particle.height = 64;
const context = particle.getContext('2d');
const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
gradient.addColorStop(0, 'rgba(255,255,255,1)');
gradient.addColorStop(.24, 'rgba(255,255,255,.8)');
gradient.addColorStop(1, 'rgba(255,255,255,0)');
context.fillStyle = gradient;
context.fillRect(0, 0, 64, 64);
const glowMap = new THREE.CanvasTexture(particle);

function sphere(group, radius, color, x = 0, y = 0, z = 0, options = {}) {
  const object = new THREE.Mesh(sphereGeometry, new THREE.MeshStandardMaterial({
    color, roughness: .55, metalness: .08, ...options,
  }));
  object.scale.setScalar(radius);
  object.position.set(x, y, z);
  group.add(object);
  return object;
}

function glow(group, color, size, x = 0, y = 0, z = 0, opacity = .75) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowMap, color, opacity, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  sprite.position.set(x, y, z);
  sprite.scale.set(size, size, 1);
  group.add(sprite);
}

function line(group, points, color, opacity, closed = false) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const object = closed ? new THREE.LineLoop(geometry, material) : new THREE.Line(geometry, material);
  group.add(object);
  return object;
}

function ring(group, a, b, color, opacity) {
  const positions = Array.from({length: 128}, (_, i) => {
    const angle = i * TAU / 128;
    return new THREE.Vector3(a * Math.cos(angle), b * Math.sin(angle), 0);
  });
  return line(group, positions, color, opacity, true);
}

function points(group, positions, colors, size, opacity = 1) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({ size, map: glowMap, vertexColors: true,
    transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  group.add(new THREE.Points(geometry, material));
}

function atom(group) {
  const random = randomSeed(131);
  glow(group, 0x44d9a5, 3.6, 0, 0, -.25, .28);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    const y = (i / 15 - .5) * .63;
    const r = Math.sqrt(.15 - y * y) * (.65 + random() * .35);
    const color = i % 3 === 0 ? 0xfad297 : i % 2 ? 0x7aebbb : 0x3e9e86;
    sphere(group, .135 + random() * .045, color, r * Math.cos(a), y, r * Math.sin(a), {emissive: color, emissiveIntensity: .17});
  }
  const electrons = [];
  for (let i = 0; i < 3; i++) {
    const orbital = new THREE.Group();
    orbital.rotation.set(.61 - i * .59, i * .49 - .45, i * Math.PI / 3 - .24);
    group.add(orbital);
    ring(orbital, 2.35, .88, 0x75dcb6, .79);
    ring(orbital, 2.41, .93, 0x4b9178, .27);
    const electron = new THREE.Group();
    orbital.add(electron);
    const color = [0xafefca, 0x77eec3, 0xf5d7a0][i];
    sphere(electron, .1, color, 0, 0, 0, { emissive: color, emissiveIntensity: 1.2 });
    glow(electron, color, .75);
    electrons.push(electron);
  }
  const locations = [];
  const colors = [];
  for (let i = 0; i < 700; i++) {
    const a = random() * TAU;
    const y = random() * 2 - 1;
    const r = .47 + random() ** 2.5 * 1.86;
    const planar = Math.sqrt(1 - y * y) * r;
    locations.push(planar * Math.cos(a), y * r, planar * Math.sin(a));
    const power = .23 + random() * .36;
    colors.push(.14 * power, power, .61 * power);
  }
  points(group, locations, colors, .07, .85);
  return (t) => electrons.forEach((electron, i) => {
    const angle = t * (.38 + .17 * i) + [2.0, 4.6, .32][i];
    electron.position.set(2.35 * Math.cos(angle), .88 * Math.sin(angle), 0);
  });
}

function cell(group) {
  sphere(group, 1.8, 0x50d8b4, 0, 0, 0, { transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide })
    .scale.set(2, 1.58, 1.25);
  sphere(group, .67, 0xb482e8, -.35, .12, .28, { emissive: 0x6a3294, emissiveIntensity: .35 });
  sphere(group, .25, 0xf1b0ed, -.58, .19, .74);
  const random = randomSeed(315);
  for (let i = 0; i < 17; i++) {
    const angle = i * 2.4;
    const radius = .84 + random() * .66;
    const organelle = sphere(group, 1, i % 3 ? 0x5acfa5 : 0xf5a572,
      Math.cos(angle) * radius, Math.sin(angle) * radius * .77, (random() - .5) * 1.45);
    organelle.scale.set(.18 + random() * .23, .1, .11);
    organelle.rotation.z = angle + .5;
  }
  ring(group, 2.01, 1.58, 0x9ff1d3, .68);
  glow(group, 0x66dfa9, 4.9, 0, 0, -.8, .26);
}

function human(group) {
  const skin = 0xe4aa7f;
  const shirt = 0x56ae97;
  const trousers = 0x406f92;
  const joint = (a, b, radius, color) => {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const segment = new THREE.Mesh(new THREE.CapsuleGeometry(radius, start.distanceTo(end), 8, 16),
      new THREE.MeshStandardMaterial({ color, roughness: .7 }));
    segment.position.copy(start).lerp(end, .5);
    segment.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.sub(start).normalize());
    group.add(segment);
  };
  sphere(group, .31, skin, 0, 1.5, 0).scale.set(.29, .35, .285);
  sphere(group, .28, 0x3f3530, 0, 1.65, -.045).scale.set(.285, .23, .264);
  joint([0, 1.09, 0], [0, 1.25, 0], .11, skin);
  sphere(group, 1, shirt, 0, .63, 0).scale.set(.47, .63, .28);
  sphere(group, 1, trousers, 0, .02, 0).scale.set(.39, .27, .24);
  for (const side of [-1, 1]) {
    const elbow = [side * .65, .38, -.02];
    joint([side * .36, .98, 0], elbow, .116, shirt);
    joint(elbow, [side * .82, -.12, .09], .088, skin);
    const knee = [side * .23, -.73, .03];
    joint([side * .19, .01, 0], knee, .15, trousers);
    joint(knee, [side * .25, -1.49, -.03], .115, trousers);
    sphere(group, 1, 0x9dc5ac, side * .25, -1.55, .08).scale.set(.14, .1, .24);
  }
  glow(group, 0x81e3ba, 4.9, 0, 0, -.8, .17);
}

const continents = [
  [[-164,65],[-140,72],[-102,74],[-79,58],[-57,52],[-66,44],[-84,27],[-91,18],[-78,9],[-83,8],[-104,21],[-121,36],[-125,49],[-154,57]],
  [[-82,12],[-66,11],[-48,1],[-35,-6],[-44,-22],[-58,-36],[-66,-55],[-74,-49],[-73,-31],[-81,-9]],
  [[-72,80],[-29,83],[-20,72],[-42,60],[-61,68]],
  [[-12,36],[-12,48],[5,58],[28,71],[62,70],[105,77],[166,67],[178,54],[146,45],[128,31],[114,24],[107,8],[99,3],[90,24],[77,8],[68,23],[56,24],[49,30],[35,34],[25,43],[12,38]],
  [[-16,34],[10,37],[31,30],[44,11],[54,10],[39,-15],[35,-28],[19,-35],[11,-29],[4,-11],[-13,3],[-18,17]],
  [[113,-23],[120,-16],[136,-12],[150,-19],[154,-28],[145,-40],[130,-33],[114,-35]],
  [[95,5],[112,7],[129,-3],[149,-6],[147,-11],[115,-9],[101,-4]],
  [[-179,-71],[-130,-74],[-88,-74],[-50,-67],[0,-73],[60,-68],[120,-72],[179,-70],[179,-90],[-179,-90]],
];

export function earthTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const paint = canvas.getContext('2d');
  const ocean = paint.createLinearGradient(0, 0, 0, 512);
  ocean.addColorStop(0, '#173b60');
  ocean.addColorStop(.43, '#28749b');
  ocean.addColorStop(1, '#21385a');
  paint.fillStyle = ocean;
  paint.fillRect(0, 0, 1024, 512);
  for (const [i, continent] of continents.entries()) {
    paint.beginPath();
    for (const [j, [longitude, latitude]] of continent.entries()) {
      paint[j ? 'lineTo' : 'moveTo']((longitude + 180) / 360 * 1024, (90 - latitude) / 180 * 512);
    }
    paint.closePath();
    paint.fillStyle = [2, 7].includes(i) ? '#bee4db' : ['#6ca67f', '#82a873', '#c1d4bc'][i % 3];
    paint.strokeStyle = '#94c4a6';
    paint.lineWidth = 3;
    paint.stroke();
    paint.fill();
  }
  const random = randomSeed(416);
  for (let i = 0; i < 205; i++) {
    const x = random() * 1024;
    const y = random() * 512;
    paint.fillStyle = 'rgba(226,250,250,' + (random() * .18) + ')';
    paint.beginPath();
    paint.ellipse(x, y, 7 + random() * 32, 1 + random() * 4, -.14, 0, TAU);
    paint.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function earth(group) {
  const map = earthTexture();
  const globe = sphere(group, 1.78, 0xffffff, 0, 0, 0, { map, emissive: 0x154662, emissiveIntensity: .24 });
  const atmosphere = new THREE.Mesh(sphereGeometry, new THREE.ShaderMaterial({
    uniforms: { shade: { value: new THREE.Color(0x75dbee) } },
    vertexShader: 'varying vec3 n; void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 n; uniform vec3 shade; void main(){float rim=pow(1.-abs(n.z),3.);gl_FragColor=vec4(shade,rim*.55);}',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  atmosphere.scale.setScalar(1.82);
  group.add(atmosphere);
  glow(group, 0x3a9ebf, 5.2, 0, 0, -1, .22);
  return (t) => { globe.rotation.y = -.65 + t * .18; };
}

function solar(group) {
  const orbital = new THREE.Group();
  orbital.rotation.set(.83, -.14, -.29);
  group.add(orbital);
  sphere(orbital, .37, 0xffd88d, 0, 0, 0, { emissive: 0xffab49, emissiveIntensity: 1.2 });
  glow(orbital, 0xffba62, 2.3);
  const colors = [0xc3b1a0, 0xe6c48a, 0x78c6de, 0xe98064, 0xcfad8c, 0xe6c79b, 0x91dfdb, 0x7b9be6];
  const planets = colors.map((color, i) => {
    const radius = .63 + i * .255;
    ring(orbital, radius, radius, 0xb4dbc4, .28);
    const planet = new THREE.Group();
    orbital.add(planet);
    sphere(planet, [.055,.075,.09,.064,.18,.14,.105,.105][i], color, 0, 0, 0,
      {emissive: color, emissiveIntensity: .2});
    if (i === 5) {
      const rings = new THREE.Group();
      rings.rotation.x = .65;
      planet.add(rings);
      for (let j = 0; j < 5; j++) ring(rings, .19 + .012 * j, .19 + .012 * j, 0xdac699, .5);
    }
    return { planet, radius };
  });
  return (t) => planets.forEach(({ planet, radius }, i) => {
    const angle = i * 2.35 + t * .39 / radius ** 1.4;
    planet.position.set(radius * Math.cos(angle), radius * Math.sin(angle), 0);
  });
}

export function galaxy(group) {
  const random = randomSeed(92);
  const locations = [];
  const colors = [];
  const disc = new THREE.Group();
  disc.rotation.set(.77, -.26, -.22);
  group.add(disc);
  for (let i = 0; i < 7200; i++) {
    const radius = random() ** 1.24 * 2.54;
    const angle = (i % 4) * TAU / 4 + radius * 2.02 + (random() - .5) * (.5 + .9 / (.25 + radius));
    locations.push(Math.cos(angle) * radius, Math.sin(angle) * radius, (random() - .5) * (.12 + .18 * (1 - radius / 2.54)));
    const brightness = .26 + random() * .74;
    colors.push(brightness * (.53 + .46 * (1 - radius / 2.54)), brightness * .68, brightness * (.65 + .34 * radius / 2.54));
  }
  points(disc, locations, colors, .067, .72);
  glow(disc, 0xffdca3, 1.47, 0, 0, 0, .92);
  glow(disc, 0x8ae4d3, 5.35, 0, 0, -.6, .13);
  return (t) => { disc.rotation.z = -.22 + t * .035; };
}

function universe(group) {
  const random = randomSeed(272);
  const locations = [];
  const colors = [];
  const knots = Array.from({length: 23}, () => {
    const a = random() * TAU;
    const h = 2 * random() - 1;
    const r = 2.35 * Math.cbrt(random());
    return new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - h * h) * r, Math.sin(a) * Math.sqrt(1 - h * h) * r, h * r);
  });
  for (let i = 0; i < knots.length; i++) {
    const origin = knots[i];
    const neighbors = knots.slice(i + 1).filter(knot => origin.distanceTo(knot) < 1.58);
    for (const end of neighbors) {
      for (let j = 0; j < 110; j++) {
        const p = origin.clone().lerp(end, random());
        const scatter = (random() ** 2) * .42;
        locations.push(p.x + (random() - .5) * scatter, p.y + (random() - .5) * scatter, p.z + (random() - .5) * scatter);
        const light = .27 + random() * .73;
        colors.push(light * (.42 + .48 * random()), light * .81, light);
      }
    }
    glow(group, i % 3 ? 0x85d9f1 : 0xffc786, .38, origin.x, origin.y, origin.z, .48);
  }
  points(group, locations, colors, .078, .8);
  ring(group, 2.43, 2.43, 0xa0dad2, .24).rotation.x = .59;
  ring(group, 2.43, 2.43, 0xa0dad2, .15).rotation.y = 1.2;
}

export const makeModels = [atom, cell, human, earth, solar, galaxy, universe].map(build => {
  const group = new THREE.Group();
  return { group, update: build(group) };
});

export function createWorld(container) {
  const renderer = new THREE.WebGLRenderer({alpha: true, antialias: true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 60);
  const raycaster = new THREE.Raycaster();
  const interactionPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  camera.position.z = 9.2;
  scene.add(new THREE.HemisphereLight(0xd0fff0, 0x284053, 2.25));
  const key = new THREE.DirectionalLight(0xffe9c9, 2.45);
  key.position.set(-3, 5, 5);
  scene.add(key);
  const backdrop = new THREE.Group();
  scene.add(backdrop);
  const random = randomSeed(1177);
  const locations = [];
  const colors = [];
  for (let i = 0; i < 365; i++) {
    locations.push((random() - .5) * 34, (random() - .5) * 14, -4 - random() * 5);
    const value = .2 + random() * .7;
    colors.push(value * .44, value, value * .83);
  }
  points(backdrop, locations, colors, .105, .8);
  const grid = new THREE.GridHelper(26, 32, 0x458478, 0x3e736b);
  grid.material.transparent = true;
  grid.material.opacity = .23;
  grid.material.depthWrite = false;
  grid.position.set(0, -2.42, -4);
  backdrop.add(grid);
  for (const radius of [2.7, 3.05]) {
    const guide = ring(backdrop, radius, radius, 0x63a794, .19);
    guide.userData.frameGuide = true;
  }
  let aspect = 1;
  const resize = () => {
    const {width, height} = container.getBoundingClientRect();
    aspect = Math.max(width, 1) / Math.max(height, 1);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };
  new ResizeObserver(resize).observe(container);
  resize();
  const frameGuides = backdrop.children.filter(child => child.userData.frameGuide);
  return {
    scene,
    render() { renderer.render(scene, camera); },
    pick(group, clientX, clientY, targets) {
      const rect = container.getBoundingClientRect();
      const cursor = new THREE.Vector2((clientX - rect.left) / rect.width * 2 - 1,
        (rect.top - clientY) / rect.height * 2 + 1);
      raycaster.setFromCamera(cursor, camera);
      if (!targets) {
        const intersection = raycaster.ray.intersectPlane(interactionPlane, new THREE.Vector3());
        return intersection ? group.worldToLocal(intersection) : null;
      }
      group.updateWorldMatrix(true, true);
      const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(group.getWorldQuaternion(new THREE.Quaternion()));
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, group.getWorldPosition(new THREE.Vector3()));
      const intersection = raycaster.ray.intersectPlane(plane, new THREE.Vector3());
      if (!intersection) return null;
      const point = group.worldToLocal(intersection);
      point.atomId = raycaster.intersectObjects(targets, false)[0]?.object.userData.atomId;
      return point;
    },
    frame(group, zoom, isLab, narrow, centered = false) {
      const x = narrow || centered ? 0 : Math.min(2.65, aspect * (isLab ? 1.40 : 1.12));
      const y = narrow && !isLab ? 1.32 : 0;
      const scale = centered ? Math.min(1.24, aspect * 1.12)
        : narrow ? Math.min(isLab ? 1.24 : .96, aspect * 1.04) : Math.min(1.15, aspect * .76);
      group.position.set(x, y, 0);
      group.scale.setScalar(scale * zoom);
      for (const guide of frameGuides) {
        guide.visible = !isLab;
        guide.position.set(x, y, -1.45);
        guide.scale.setScalar(scale);
      }
    },
  };
}
