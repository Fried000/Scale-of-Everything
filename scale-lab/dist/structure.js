import * as THREE from './vendor/three.module.min.js';
import { Group, dot, halo, loop, tau } from './lab-kit.js';
import { lightPoints, micro } from './visuals.js';

export const structureNotes = [
  '',
  'Atoms bond into molecules. Many molecules make up a cell.',
  'Cells form tissues. Different tissues work together in organs.',
  'On Earth, humans and other life inhabit a thin layer near the surface.',
  'Earth is one of eight planets orbiting the same star.',
  'Billions of stars and their systems fill the Milky Way.',
  'Galaxies gather in groups, clusters, and vast filaments.',
];

function seeded(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function populate(group, points, shape, size, palette) {
  const mesh = new THREE.InstancedMesh(shape, new THREE.MeshStandardMaterial({
    roughness: .63, emissive: 0x2c665a, emissiveIntensity: .32,
  }), points.length);
  const marker = new THREE.Object3D();
  const color = new THREE.Color();
  const random = seeded(112);
  points.forEach(([x, y, z], i) => {
    marker.position.set(x, y, z);
    marker.rotation.set(random() * tau, random() * tau, random() * tau);
    marker.scale.setScalar(size * (.75 + random() * .5));
    marker.updateMatrix();
    mesh.setMatrixAt(i, marker.matrix);
    mesh.setColorAt(i, color.setHex(palette[i % palette.length]));
  });
  group.add(mesh);
}

function shell(count, rx, ry, rz) {
  return Array.from({ length: count }, (_, i) => {
    const v = 1 - (i + .5) / count * 2;
    const rad = Math.sqrt(1 - v * v);
    const a = i * 2.399963;
    return [Math.cos(a) * rx * rad, v * ry, Math.sin(a) * rz * rad];
  });
}

function moleculeCell(group) {
  const random = seeded(93);
  const membrane = shell(145, 2.14, 1.54, 1.06);
  const cytoplasm = shell(175, 1.93, 1.40, .96).map(point => {
    const r = Math.cbrt(random());
    return point.map(v => v * r);
  });
  const centers = [...membrane, ...cytoplasm];
  const atoms = centers.flatMap(([x, y, z], i) => {
    const a = i * 2.399;
    return [[x, y, z], [x + Math.cos(a) * .09, y + Math.sin(a) * .09, z + .018],
      [x - Math.sin(a) * .084, y + Math.cos(a) * .084, z - .03]];
  });
  lightPoints(group, atoms.map(([x, y, z], index) => [x, y, z,
    [micro.cyan, micro.aqua, micro.lime][index % 3], .092 + random() * .09]));
  const nucleus = shell(85, .61, .59, .59).map(([x, y, z]) => [x - .34, y + .13, z + .31]);
  lightPoints(group, nucleus.map(([x, y, z]) => [x, y, z, micro.pink, .19]));
  loop(group, micro.lime, 2.22, 1.63, .28);
}

export function humanCellLocations() {
  const random = seeded(534);
  const zones = [
    [0,1.6,0,.35,.39,.28], [0,.77,0,.49,.65,.28], [0,.15,0,.39,.39,.25],
    [-.52,.70,0,.23,.32,.15], [.52,.70,0,.23,.32,.15],
    [-.70,.40,0,.19,.32,.14], [.70,.40,0,.19,.32,.14],
    [-.82,.13,0,.13,.25,.12], [.82,.13,0,.13,.25,.12],
    [-.24,-.45,0,.19,.61,.20], [.24,-.45,0,.19,.61,.20],
    [-.27,-1.18,0,.16,.57,.15], [.27,-1.18,0,.16,.57,.15],
    [-.27,-1.66,.08,.17,.15,.24], [.27,-1.66,.08,.17,.15,.24],
  ];
  const locations = [];
  for (const [cx,cy,cz,rx,ry,rz] of zones) {
    const n = Math.max(22, Math.round(rx * ry * rz * 2980));
    const seeds = shell(n, rx, ry, rz);
    seeds.forEach(([x, y, z], i) => {
      const depth = i % 3 ? .80 + random() * .20 : Math.cbrt(random());
      locations.push([cx + x * depth, cy + y * depth, cz + z * depth]);
    });
  }
  return locations;
}

function cellularHuman(group) {
  const locations = humanCellLocations();
  populate(group, locations, new THREE.DodecahedronGeometry(1), .065, [micro.cyan, micro.aqua, 0x357ea8, 0x139974, micro.lime]);
  const nuclei = locations.map(([x,y,z]) => [x + .018, y + .013, z + .041]);
  lightPoints(group, nuclei.map(([x, y, z], i) => [x, y, z, i % 8 ? micro.lime : micro.pink, .09]));
}

function livingEarth(group) {
  dot(group, 0x2d6984, 1.69, { emissiveIntensity: .17, wireframe: true });
  dot(group, 0x113844, 1.68, { emissiveIntensity: .12 });
  const locations = shell(260, 1.74, 1.74, 1.74).filter(([x,y,z]) => Math.sin(x * 4 + y) + Math.cos(y * 4 - z * 2) > .45);
  populate(group, locations, new THREE.IcosahedronGeometry(1), .049, [0xa3e8a8,0x63cba4,0xe1d18b]);
  loop(group, 0x78c8b0, 1.81, 1.81, .31);
}

function planets(group) {
  dot(group, 0xffc679, .27, { emissiveIntensity: 1.1 });
  halo(group, 0xf4b16e, 1.9);
  for (let i = 0; i < 8; i++) {
    const radius = .56 + i * .235;
    const a = i * 2.399 + .53;
    const orbit = loop(group, 0x8cc6bb, radius, radius * .69, .50);
    orbit.rotation.z = -.30;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius * .69;
    dot(group, [0xb3bcaf,0xffd48a,0x8bd6e9,0xe58c77,0xeaad83,0xeaca9e,0x9cdbd5,0x9abaf7][i],
      i === 4 ? .147 : .09, { emissiveIntensity: .6 }).position.set(x * Math.cos(.3) + y * Math.sin(.3),
      -x * Math.sin(.3) + y * Math.cos(.3), .06);
  }
}

function starSystems(group) {
  const random = seeded(223);
  const locations = Array.from({length: 315}, (_, i) => {
    const r = .22 + Math.sqrt(random()) * 2.37;
    const a = i % 4 * tau / 4 + r * 2.38 + (random() - .5) * .8;
    return [Math.cos(a) * r, Math.sin(a) * r * .66, (random() - .5) * .42];
  });
  populate(group, locations, new THREE.IcosahedronGeometry(1), .041, [0xffd6a0,0x90ccf5,0xb5d8ef]);
  for (const [x,y,z] of locations.filter((_, i) => i % 24 === 0)) {
    const system = loop(group, 0xaadbde, .15, .11, .60);
    system.position.set(x, y, z);
  }
  halo(group, 0xffca89, 1.65, .82);
}

function galaxyFilaments(group) {
  const random = seeded(746);
  const knots = shell(12, 2.4, 1.9, .74);
  const nodes = [];
  knots.forEach(([x,y,z], i) => {
    const [a,b,c] = knots[(i + 3) % knots.length];
    for (let j = 0; j < 8; j++) {
      const t = j / 8;
      nodes.push([x + (a - x) * t + random() * .18, y + (b - y) * t + random() * .18, z + (c - z) * t]);
    }
  });
  nodes.forEach(([x, y, z], i) => {
    const color = [0x9ecded,0xd6aaf7,0xf6cd9e][i % 3];
    const object = dot(group, color, 1, { emissiveIntensity: .62 });
    object.scale.set(.105,.033,.037);
    object.rotation.z = i * 2.399;
    object.position.set(x,y,z);
    if (i % 5 === 0) halo(group, color, .5, .68).position.set(x,y,z);
  });
}

const builders = [null, moleculeCell, cellularHuman, livingEarth, planets, starSystems, galaxyFilaments];
export const structureModels = builders.map((build) => {
  if (!build) return null;
  const group = new Group();
  build(group);
  return { group };
});
