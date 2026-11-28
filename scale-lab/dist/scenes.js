import * as THREE from './vendor/three.module.min.js';
import { TAU, lightPoints, micro, particleField, planetSurface, pointViewport, randomSeed, starField, sunSurface } from './visuals.js';
import { humanCellLocations } from './structure.js';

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
  glow(group, micro.pink, 2.5, 0, 0, -.23, .33);
  glow(group, micro.cyan, 5.4, 0, 0, -.85, .16);
  const nucleus = [];
  for (let i = 0; i < 126; i++) {
    const a = i * 2.4;
    const y = (i / 125 - .5) * .78;
    const r = Math.sqrt(Math.max(0, .16 - y * y)) * (.52 + random() * .55);
    nucleus.push([r * Math.cos(a), y, r * Math.sin(a), i % 6 ? micro.pink : 0xffb1fc, .055 + random() * .11]);
  }
  lightPoints(group, nucleus);
  const electrons = [];
  for (let i = 0; i < 3; i++) {
    const orbital = new THREE.Group();
    orbital.rotation.set(.56 - i * .55, i * .46 - .42, i * Math.PI / 3 - .23);
    group.add(orbital);
    const orbitDots = [];
    for (let j = 0; j < 81; j++) {
      const a = j * TAU / 81 + i * .22;
      const spread = .94 + random() * .13;
      orbitDots.push([Math.cos(a) * 2.35 * spread, Math.sin(a) * .89 * spread, (random() - .5) * .15,
        j % 13 === 0 ? micro.lime : i === 1 ? micro.aqua : micro.cyan, .042 + random() * .10, .37 + random() * .63]);
    }
    lightPoints(orbital, orbitDots);
    const electron = new THREE.Group();
    orbital.add(electron);
    const color = i === 1 ? micro.cyan : micro.lime;
    lightPoints(electron, Array.from({length: 8}, (_, j) => {
      const angle = j * TAU / 8;
      return [Math.cos(angle) * .105, Math.sin(angle) * .105, (random() - .5) * .12, color, .14 + random() * .06];
    }));
    glow(electron, color, .96, 0, 0, -.10, .54);
    electrons.push(electron);
  }
  const cloud = [];
  for (let i = 0; i < 515; i++) {
    const a = random() * TAU;
    const y = random() * 2 - 1;
    const r = .44 + random() ** 2.1 * 1.82;
    const planar = Math.sqrt(1 - y * y) * r;
    cloud.push([planar * Math.cos(a), y * r, planar * Math.sin(a), i % 11 ? micro.cyan : micro.lime,
      .018 + random() * .045, .12 + random() * .64]);
  }
  lightPoints(group, cloud, .80);
  return (t) => electrons.forEach((electron, i) => {
    const angle = t * (.38 + .17 * i) + [2.0, 4.6, .32][i];
    electron.position.set(2.35 * Math.cos(angle), .88 * Math.sin(angle), 0);
  });
}

function cell(group) {
  const random = randomSeed(315);
  const samples = [];
  for (let i = 0; i < 840; i++) {
    const h = 1 - 2 * (i + .5) / 840;
    const a = i * 2.399963;
    const r = Math.sqrt(1 - h * h) * (.96 + random() * .07);
    samples.push([2.05 * r * Math.cos(a), 1.52 * h, 1.13 * r * Math.sin(a),
      i % 8 ? micro.lime : micro.aqua, .047 + random() * .078, .33 + random() * .65]);
  }
  for (let i = 0; i < 325; i++) {
    const h = random() * 2 - 1;
    const a = random() * TAU;
    const r = Math.cbrt(random()) * .76;
    samples.push([-.38 + r * Math.cos(a) * Math.sqrt(1 - h * h), .18 + h * r,
      .26 + r * Math.sin(a) * Math.sqrt(1 - h * h), i % 8 ? micro.cyan : 0x91faff, .052 + random() * .085]);
  }
  for (let i = 0; i < 66; i++) {
    samples.push([-.38 + (random() - .5) * .43, .18 + (random() - .5) * .43, .91 + (random() - .5) * .37,
      micro.pink, .083 + random() * .10]);
  }
  for (let i = 0; i < 14; i++) {
    const angle = i * 2.4;
    const radius = .91 + random() * .68;
    for (let j = 0; j < 18; j++) {
      const a = j * TAU / 18;
      samples.push([Math.cos(angle) * radius + Math.cos(a) * .19, Math.sin(angle) * radius * .73 + Math.sin(a) * .095,
        Math.sin(i * 11.13) * .61 + Math.sin(a) * .12, i % 4 ? micro.aqua : micro.pink, .04 + random() * .08]);
    }
  }
  lightPoints(group, samples);
  glow(group, micro.lime, 5.45, 0, 0, -1.12, .20);
  glow(group, micro.cyan, 2.7, -.35, .18, -.33, .29);
}

function human(group) {
  const random = randomSeed(534);
  const outline = humanCellLocations().map(([x, y, z], i) => [
    x, y, z, i % 17 === 0 ? micro.lime : i % 8 === 0 ? micro.pink : y > .5 ? micro.cyan : micro.aqua,
    .045 + random() * .068, .55 + random() * .45,
  ]);
  lightPoints(group, outline);
  glow(group, micro.cyan, 4.9, 0, .18, -.8, .23);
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
  orbital.rotation.set(1.03, -.10, -.21);
  group.add(orbital);
  const sun = new THREE.Mesh(sphereGeometry, sunSurface());
  sun.scale.setScalar(.56);
  orbital.add(sun);
  glow(group, 0xff872e, 5.9, 0, 0, -1.12, .46);
  glow(group, 0xffbc65, 3.55, 0, 0, -.73, .61);
  glow(group, 0xffde9a, 1.83, 0, 0, -.16, .57);
  const colors = [0xb8a99a, 0xffcf89, 0x4ebcf3, 0xfe7651, 0xedbd88, 0xe9c995, 0x85dcf1, 0x506ef9];
  const radii = [.86, 1.10, 1.35, 1.61, 2.02, 2.38, 2.77, 3.18];
  const random = randomSeed(712);
  const grains = [];
  for (let i = 0; i < 950; i++) {
    const a = random() * TAU;
    const radius = (i % 4 ? 1.78 : 3.18) + (random() - .5) * (i % 4 ? .28 : .53);
    grains.push([Math.cos(a) * radius, Math.sin(a) * radius, (random() - .5) * .16,
      i % 3 ? 0xdfb693 : 0xb6d4ff, .014 + random() ** 3 * .052, .18 + random() * .57]);
  }
  lightPoints(orbital, grains, .70);
  const planets = colors.map((color, i) => {
    const radius = radii[i];
    ring(orbital, radius, radius, i < 5 ? 0xf5bd83 : 0xb8a2a8, .54 - i * .035);
    ring(orbital, radius + .018, radius + .018, 0xd6935d, .14);
    const planet = new THREE.Group();
    orbital.add(planet);
    const surface = planetSurface(color, i >= 4);
    const mesh = new THREE.Mesh(sphereGeometry, surface);
    mesh.scale.setScalar([.063,.092,.11,.08,.208,.166,.120,.116][i]);
    planet.add(mesh);
    glow(planet, color, i < 4 ? .30 : .54, 0, 0, -.16, .30);
    if (i === 5) {
      const rings = new THREE.Group();
      rings.rotation.set(-.28, .15, 0);
      planet.add(rings);
      for (let j = 0; j < 8; j++) ring(rings, .219 + .014 * j, .219 + .014 * j, 0xffd2a5, .63 - .047 * j);
    }
    return { planet, radius, surface, mesh };
  });
  const orientation = new THREE.Quaternion();
  return (t) => {
    orbital.getWorldQuaternion(orientation);
    sun.rotation.y = t * .075;
    planets.forEach(({ planet, radius, surface, mesh }, i) => {
      const angle = i * 2.35 + .68 + t * .29 / radius ** 1.4;
      planet.position.set(radius * Math.cos(angle), radius * Math.sin(angle), 0);
      surface.uniforms.light.value.copy(planet.position).negate().applyQuaternion(orientation);
      mesh.rotation.y = t * (.20 + i * .02);
    });
  };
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
  const cosmos = new THREE.Group();
  const matter = new THREE.Group();
  scene.add(cosmos, matter);
  starField(cosmos);
  const particles = particleField(matter);
  let aspect = 1;
  const drawingSize = new THREE.Vector2();
  const resize = () => {
    const {width, height} = container.getBoundingClientRect();
    aspect = Math.max(width, 1) / Math.max(height, 1);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    pointViewport.value = renderer.getDrawingBufferSize(drawingSize).y;
  };
  new ResizeObserver(resize).observe(container);
  resize();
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
    frame(group, zoom, isLab, narrow, centered, stop, time) {
      const closeUp = stop < 3;
      matter.visible = closeUp;
      cosmos.visible = !closeUp;
      particles.material.uniforms.opacity.value = isLab ? .25 : .82;
      matter.rotation.z = Math.sin(time * .12) * .044;
      matter.position.x = Math.sin(time * .16) * .57;
      const x = narrow || centered ? 0 : Math.min(isLab ? 2.6 : 1.45, aspect * (isLab ? 1.40 : .79));
      const y = isLab ? 0 : narrow ? 1.39 : .36;
      const scale = centered ? Math.min(1.27, aspect * 1.12)
        : narrow ? Math.min(isLab ? 1.24 : 1.03, aspect * (stop === 4 ? 1.0 : 1.23))
          : Math.min(isLab ? 1.32 : 1.50, aspect * (stop === 4 ? .96 : 1.14));
      group.position.set(x, y, 0);
      group.scale.setScalar(scale * zoom);
    },
  };
}
