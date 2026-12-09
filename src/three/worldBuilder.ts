import * as THREE from 'three';
import { FlightRouteConfig } from '../data/flightRoutes';
import {
  DEST_RUNWAY_END_M,
  DEST_RUNWAY_START_M,
  DEST_RUNWAY_TARGET_X,
  ORIGIN_RUNWAY_END_M,
  ORIGIN_RUNWAY_START_M,
} from '../utils/flightPhysics';

export interface WorldEnvironment {
  group: THREE.Group;
  oceanMesh: THREE.Mesh | null;
  cloudGroup: THREE.Group;
  updateWorld: (elapsedSec: number) => void;
  dispose: () => void;
}

function createRunwayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Asphalt base with subtle grain
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(
        Math.random() * canvas.width,
        Math.random() * canvas.height,
        2,
        2
      );
    }

    // Side white edge lines
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 12, canvas.width, 8);
    ctx.fillRect(0, canvas.height - 20, canvas.width, 8);

    // Threshold piano keys (both ends)
    for (let y = 30; y < canvas.height - 30; y += 22) {
      ctx.fillRect(18, y, 42, 12);
      ctx.fillRect(canvas.width - 60, y, 42, 12);
    }

    // Touchdown zone aiming blocks
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(190, 56, 70, 20);
    ctx.fillRect(190, canvas.height - 76, 70, 20);

    // Dashed centerline
    for (let x = 95; x < canvas.width - 95; x += 64) {
      ctx.fillRect(x, canvas.height / 2 - 4, 34, 8);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTerrainTexture(baseHex: number, accentHex: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const baseColor = new THREE.Color(baseHex);
  const accentColor = new THREE.Color(accentHex);

  if (ctx) {
    ctx.fillStyle = `#${baseColor.getHexString()}`;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = `#${accentColor.getHexString()}`;
    ctx.globalAlpha = 0.25;
    for (let x = 0; x < 512; x += 64) {
      for (let y = 0; y < 512; y += 64) {
        if ((x + y) % 128 === 0) {
          ctx.fillRect(x + 4, y + 4, 56, 56);
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 18);
  return tex;
}

function buildAirportComplex(
  startX: number,
  endX: number,
  isDestination: boolean,
  runwayTex: THREE.CanvasTexture
): THREE.Group {
  const grp = new THREE.Group();
  const length = endX - startX;
  const centerX = startX + length / 2;

  // Concrete apron strip
  const apronMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.85,
    metalness: 0.05,
  });
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(length + 30, 0.25, 36),
    apronMat
  );
  apron.position.set(centerX, -0.09, 0);
  apron.receiveShadow = true;
  grp.add(apron);

  // Asphalt Runway with polygonOffset to avoid Z-fighting
  const rwMat = new THREE.MeshStandardMaterial({
    map: runwayTex,
    roughness: 0.78,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const runway = new THREE.Mesh(new THREE.PlaneGeometry(length, 24), rwMat);
  runway.rotation.x = -Math.PI / 2;
  runway.position.set(centerX, 0.05, 0);
  runway.receiveShadow = true;
  grp.add(runway);

  // Target Touchdown Zone highlight strip on destination runway
  if (isDestination) {
    const targetMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const targetZone = new THREE.Mesh(new THREE.PlaneGeometry(150, 22), targetMat);
    targetZone.rotation.x = -Math.PI / 2;
    targetZone.position.set(DEST_RUNWAY_TARGET_X, 0.07, 0);
    grp.add(targetZone);

    // PAPI approach lights (4 glowing indicator beacons along runway entrance)
    for (let i = 0; i < 4; i++) {
      const papi = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.0, 1.4),
        new THREE.MeshBasicMaterial({ color: i < 2 ? 0xfef08a : 0xef4444 })
      );
      papi.position.set(startX + 45 + i * 8, 0.55, -16);
      grp.add(papi);
    }
  }

  // Runway Edge Beacon Lights
  const lightGeo = new THREE.SphereGeometry(0.45, 8, 8);
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let x = startX + 20; x <= endX - 20; x += 65) {
    const leftBeacon = new THREE.Mesh(lightGeo, edgeMat);
    leftBeacon.position.set(x, 0.35, -12.5);
    const rightBeacon = new THREE.Mesh(lightGeo, edgeMat);
    rightBeacon.position.set(x, 0.35, 12.5);
    grp.add(leftBeacon, rightBeacon);
  }

  // Control Tower (Composite multi-part group)
  const tower = new THREE.Group();
  const towerX = isDestination ? startX + 160 : startX + 190;
  tower.position.set(towerX, 0, -44);

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.12,
    metalness: 0.3,
    clearcoat: 0.9,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 24, 12), concreteMat);
  shaft.position.y = 12;
  shaft.castShadow = true;

  const cab = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 4.4, 5.2, 12), glassMat);
  cab.position.y = 26.5;
  cab.castShadow = true;

  const roof = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 1.2, 12), roofMat);
  roof.position.y = 29.6;

  const radar = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 10), concreteMat);
  radar.position.y = 31.4;

  tower.add(shaft, cab, roof, radar);
  grp.add(tower);

  // Airport Terminal Building
  const terminal = new THREE.Group();
  terminal.position.set(towerX + 65, 0, -52);
  const hall = new THREE.Mesh(new THREE.BoxGeometry(68, 11, 22), concreteMat);
  hall.position.y = 5.5;
  hall.castShadow = true;
  const facade = new THREE.Mesh(new THREE.BoxGeometry(66, 7, 1), glassMat);
  facade.position.set(0, 5.5, 11.1);
  const termRoof = new THREE.Mesh(
    new THREE.BoxGeometry(74, 1.8, 28),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.2 })
  );
  termRoof.position.y = 11.8;
  terminal.add(hall, facade, termRoof);
  grp.add(terminal);

  return grp;
}

export function buildRouteWorld(
  route: FlightRouteConfig,
  maxAnisotropy: number
): WorldEnvironment {
  const group = new THREE.Group();
  const runwayTex = createRunwayTexture();
  runwayTex.anisotropy = maxAnisotropy;

  const terrainTex = createTerrainTexture(route.groundHex, route.accentTerrainHex);
  terrainTex.anisotropy = maxAnisotropy;

  // 1. Expansive Ground Base (beyond playable corridor)
  const groundMat = new THREE.MeshStandardMaterial({
    map: terrainTex,
    roughness: 0.92,
    metalness: 0.02,
  });

  if (route.hasOcean) {
    // Land strips around origin & destination, open tropical ocean in between & flanking!
    const originLand = new THREE.Mesh(
      new THREE.PlaneGeometry(1450, 2600),
      groundMat
    );
    originLand.rotation.x = -Math.PI / 2;
    originLand.position.set(350, -0.1, 0);
    originLand.receiveShadow = true;
    group.add(originLand);

    const destLand = new THREE.Mesh(
      new THREE.PlaneGeometry(1650, 2600),
      groundMat
    );
    destLand.rotation.x = -Math.PI / 2;
    destLand.position.set(2750, -0.1, 0);
    destLand.receiveShadow = true;
    group.add(destLand);

    // Sandy coastal beaches bordering runways
    const beachMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.95 });
    const beach1 = new THREE.Mesh(new THREE.PlaneGeometry(60, 2600), beachMat);
    beach1.rotation.x = -Math.PI / 2;
    beach1.position.set(1075, -0.05, 0);
    const beach2 = new THREE.Mesh(new THREE.PlaneGeometry(60, 2600), beachMat);
    beach2.rotation.x = -Math.PI / 2;
    beach2.position.set(1925, -0.05, 0);
    group.add(beach1, beach2);
  } else {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(5200, 3200),
      groundMat
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(1600, -0.1, 0);
    ground.receiveShadow = true;
    group.add(ground);
  }

  // Optional Ocean Plane for coastal / archipelago routes
  let oceanMesh: THREE.Mesh | null = null;
  if (route.hasOcean) {
    const oceanMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      roughness: 0.18,
      metalness: 0.15,
      clearcoat: 0.8,
      clearcoatRoughness: 0.15,
    });
    oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(5200, 3600), oceanMat);
    oceanMesh.rotation.x = -Math.PI / 2;
    oceanMesh.position.set(1600, -0.8, 0);
    oceanMesh.receiveShadow = true;
    group.add(oceanMesh);

    // Archipelago islands along corridor
    if (route.biome === 'archipelago') {
      const islandMat = new THREE.MeshStandardMaterial({
        color: 0x84cc16,
        roughness: 0.88,
      });
      const sandMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.95 });
      const islands = [
        { x: 1280, z: -160, r: 95, h: 32 },
        { x: 1520, z: 180, r: 120, h: 48 },
        { x: 1760, z: -130, r: 85, h: 28 },
      ];
      islands.forEach((isl) => {
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(isl.r * 0.85, isl.r * 1.1, 2.5, 18),
          sandMat
        );
        base.position.set(isl.x, -0.2, isl.z);
        const peak = new THREE.Mesh(
          new THREE.ConeGeometry(isl.r * 0.78, isl.h, 14),
          islandMat
        );
        peak.position.set(isl.x, isl.h / 2 - 0.5, isl.z);
        group.add(base, peak);
      });
    }
  }

  // 2. Origin & Destination Airports
  group.add(
    buildAirportComplex(ORIGIN_RUNWAY_START_M, ORIGIN_RUNWAY_END_M, false, runwayTex)
  );
  group.add(
    buildAirportComplex(DEST_RUNWAY_START_M, DEST_RUNWAY_END_M, true, runwayTex)
  );

  // 3. Route-Specific Landmarks (Volcanoes / Mountain Ridges)
  const mountainMat = new THREE.MeshStandardMaterial({
    color: route.biome === 'volcano' ? 0x475569 : 0x15803d,
    roughness: 0.92,
  });

  if (route.biome === 'volcano') {
    // Iconic volcanic cone off to the side
    const volcano = new THREE.Mesh(new THREE.ConeGeometry(240, 210, 20), mountainMat);
    volcano.position.set(1500, 95, -390);
    const craterCap = new THREE.Mesh(
      new THREE.CylinderGeometry(36, 55, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.95 })
    );
    craterCap.position.set(1500, 194, -390);
    group.add(volcano, craterCap);
  } else if (route.biome === 'mountain') {
    // Flanking mountain valleys along corridor (safe distance on Z so runway stays open!)
    const ridgeSpecs = [
      { x: 950, z: -260, r: 170, h: 175 },
      { x: 1450, z: -300, r: 210, h: 215 },
      { x: 1950, z: -270, r: 185, h: 185 },
      { x: 1120, z: 275, r: 190, h: 180 },
      { x: 1680, z: 280, r: 220, h: 220 },
      { x: 2550, z: -320, r: 200, h: 165 },
    ];
    ridgeSpecs.forEach((m) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(m.r, m.h, 12), mountainMat);
      cone.position.set(m.x, m.h / 2 - 4, m.z);
      group.add(cone);
    });
  }

  // 4. Instanced Tropical Trees near both airports (never blocking runways!)
  const treeCount = 160;
  const trunkGeo = new THREE.CylinderGeometry(0.4, 0.65, 4.5, 6);
  trunkGeo.translate(0, 2.25, 0);
  const canopyGeo = new THREE.ConeGeometry(2.6, 6.2, 7);
  canopyGeo.translate(0, 6.5, 0);

  const trunkInst = new THREE.InstancedMesh(
    trunkGeo,
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }),
    treeCount
  );
  const canopyInst = new THREE.InstancedMesh(
    canopyGeo,
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 }),
    treeCount
  );

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < treeCount; i++) {
    const nearOrigin = i < treeCount / 2;
    const xBase = nearOrigin ? 50 + Math.random() * 820 : 2100 + Math.random() * 980;
    const zSide = (Math.random() > 0.5 ? 1 : -1) * (58 + Math.random() * 210);
    const scale = 0.85 + Math.random() * 0.45;
    dummy.position.set(xBase, 0, zSide);
    dummy.rotation.y = Math.random() * Math.PI * 2;
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    canopyInst.setMatrixAt(i, dummy.matrix);

    color.setHSL(0.32 + (Math.random() - 0.5) * 0.06, 0.62, 0.36 + Math.random() * 0.12);
    canopyInst.setColorAt(i, color);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  group.add(trunkInst, canopyInst);

  // 5. 3D Fluffy Procedural Clouds
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
  });
  const puffGeo = new THREE.SphereGeometry(14, 12, 10);

  for (let c = 0; c < 26; c++) {
    const cluster = new THREE.Group();
    cluster.position.set(
      180 + c * 125,
      82 + (c % 5) * 26,
      (c % 2 === 0 ? 1 : -1) * (55 + (c % 4) * 58)
    );
    for (let p = 0; p < 3; p++) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set((p - 1) * 14, p === 1 ? 5 : 0, (p % 2) * 5);
      puff.scale.set(1.2, 0.72, 1.0);
      cluster.add(puff);
    }
    cloudGroup.add(cluster);
  }
  group.add(cloudGroup);

  const updateWorld = (elapsedSec: number) => {
    cloudGroup.children.forEach((cluster, idx) => {
      cluster.position.z += Math.sin(elapsedSec * 0.12 + idx) * 0.015;
    });
  };

  const dispose = () => {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    runwayTex.dispose();
    terrainTex.dispose();
  };

  return { group, oceanMesh, cloudGroup, updateWorld, dispose };
}
