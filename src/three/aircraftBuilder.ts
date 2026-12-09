import * as THREE from 'three';
import { ForceMagnitudes } from '../types/learning';

export interface AircraftRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  gearGroup: THREE.Group;
  fanBlades: THREE.Object3D[];
  exhaustCones: THREE.Mesh[];
  vectorsGroup: THREE.Group;
  liftArrow: THREE.Group;
  weightArrow: THREE.Group;
  thrustArrow: THREE.Group;
  dragArrow: THREE.Group;
  contactShadow: THREE.Mesh;
  updateVisuals: (params: {
    throttle: number;
    gearDeployed: boolean;
    showVectors: boolean;
    forces: ForceMagnitudes;
    altitude: number;
    brakeActive: boolean;
    dt: number;
  }) => void;
  dispose: () => void;
}

function createWindowStripTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Airline cheatline stripe
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(0, 74, canvas.width, 16);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(0, 92, canvas.width, 6);
    // Passenger windows
    ctx.fillStyle = '#0F172A';
    for (let x = 32; x < 480; x += 24) {
      ctx.beginPath();
      ctx.roundRect(x, 46, 11, 16, 4);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.22)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createForceArrow(colorHex: number, dir: THREE.Vector3): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.28,
    roughness: 0.3,
    metalness: 0.1,
  });

  const shaftGeo = new THREE.CylinderGeometry(0.14, 0.14, 1, 12);
  shaftGeo.translate(0, 0.5, 0);
  const shaft = new THREE.Mesh(shaftGeo, mat);
  shaft.name = 'shaft';

  const headGeo = new THREE.ConeGeometry(0.38, 0.9, 14);
  headGeo.translate(0, 0.45, 0);
  const head = new THREE.Mesh(headGeo, mat);
  head.name = 'head';

  group.add(shaft, head);
  const up = new THREE.Vector3(0, 1, 0);
  group.quaternion.setFromUnitVectors(up, dir.clone().normalize());
  return group;
}

export function buildAircraft(maxAnisotropy: number): AircraftRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const windowTex = createWindowStripTexture();
  windowTex.anisotropy = maxAnisotropy;

  const fuselageMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: windowTex,
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });

  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.38,
    metalness: 0.35,
  });

  const accentBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.25,
    metalness: 0.18,
    clearcoat: 0.7,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.16,
    metalness: 0.92,
  });

  const cockpitGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.88,
    metalness: 0.05,
  });

  // 1. Primary Silhouette: Tapered Lathe Fuselage along +X
  // Profile points in (radius, y) rotated around Y, then rotated so +Y becomes +X
  const lathePoints: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -9.2), // Tail tip
    new THREE.Vector2(0.32, -8.3),
    new THREE.Vector2(0.82, -5.8),
    new THREE.Vector2(1.06, -3.5),
    new THREE.Vector2(1.08, 3.2),
    new THREE.Vector2(0.96, 5.2),
    new THREE.Vector2(0.65, 6.7),
    new THREE.Vector2(0.28, 7.6),
    new THREE.Vector2(0.01, 7.95), // Nose tip
  ];
  const fuselageGeo = new THREE.LatheGeometry(lathePoints, 28);
  fuselageGeo.rotateZ(-Math.PI / 2); // Now nose points +X, tail points -X
  const fuselage = new THREE.Mesh(fuselageGeo, fuselageMat);
  fuselage.castShadow = true;
  fuselage.receiveShadow = true;
  bodyGroup.add(fuselage);

  // Belly fairing
  const bellyGeo = new THREE.CapsuleGeometry(0.65, 4.2, 8, 14);
  bellyGeo.rotateZ(Math.PI / 2);
  const belly = new THREE.Mesh(bellyGeo, accentBlueMat);
  belly.position.set(0.2, -0.58, 0);
  belly.scale.set(1, 0.55, 0.92);
  bodyGroup.add(belly);

  // Cockpit Windshield Wrap
  const windshieldGeo = new THREE.SphereGeometry(0.84, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45);
  windshieldGeo.rotateZ(-Math.PI / 2);
  const windshield = new THREE.Mesh(windshieldGeo, cockpitGlassMat);
  windshield.position.set(5.35, 0.34, 0);
  windshield.scale.set(1.25, 0.65, 0.86);
  bodyGroup.add(windshield);

  // 2. Swept Main Wings (ExtrudeGeometry)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(1.8, 0);
  wingShape.lineTo(-2.6, 8.6);
  wingShape.lineTo(-3.9, 8.6);
  wingShape.lineTo(-1.4, 0);
  wingShape.closePath();

  const wingExtrude = {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.08,
    bevelSegments: 2,
  };
  const leftWingGeo = new THREE.ExtrudeGeometry(wingShape, wingExtrude);
  leftWingGeo.rotateX(Math.PI / 2);
  const leftWing = new THREE.Mesh(leftWingGeo, wingMat);
  leftWing.position.set(0.4, -0.25, -0.55);
  leftWing.rotation.z = 0.04; // slight dihedral visual
  leftWing.castShadow = true;
  leftWing.receiveShadow = true;
  bodyGroup.add(leftWing);

  const rightWing = leftWing.clone();
  rightWing.scale.z = -1;
  rightWing.position.set(0.4, -0.25, 0.55);
  bodyGroup.add(rightWing);

  // Winglets
  const wingletGeo = new THREE.BoxGeometry(0.95, 1.05, 0.12);
  const wingletLeft = new THREE.Mesh(wingletGeo, accentBlueMat);
  wingletLeft.position.set(-2.9, 0.25, -9.05);
  wingletLeft.rotation.z = -0.32;
  wingletLeft.rotation.x = 0.18;
  bodyGroup.add(wingletLeft);

  const wingletRight = wingletLeft.clone();
  wingletRight.position.z = 9.05;
  wingletRight.rotation.x = -0.18;
  bodyGroup.add(wingletRight);

  // Wingtip Navigation Lights
  const navGeo = new THREE.SphereGeometry(0.16, 10, 10);
  const redLight = new THREE.Mesh(
    navGeo,
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  redLight.position.set(-3.1, 0.72, -9.15);
  const greenLight = new THREE.Mesh(
    navGeo,
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  greenLight.position.set(-3.1, 0.72, 9.15);
  bodyGroup.add(redLight, greenLight);

  // 3. Vertical Tail Fin & Horizontal Stabilizers
  const vTailShape = new THREE.Shape();
  vTailShape.moveTo(0, 0);
  vTailShape.lineTo(-2.3, 3.2);
  vTailShape.lineTo(-3.5, 3.2);
  vTailShape.lineTo(-2.4, 0);
  vTailShape.closePath();

  const vTailGeo = new THREE.ExtrudeGeometry(vTailShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  vTailGeo.translate(0, 0, -0.07);
  const vTail = new THREE.Mesh(vTailGeo, accentBlueMat);
  vTail.position.set(-5.6, 0.55, 0);
  vTail.castShadow = true;
  bodyGroup.add(vTail);

  const hStabShape = new THREE.Shape();
  hStabShape.moveTo(0.8, 0);
  hStabShape.lineTo(-1.2, 3.1);
  hStabShape.lineTo(-2.1, 3.1);
  hStabShape.lineTo(-0.8, 0);
  hStabShape.closePath();
  const hStabGeo = new THREE.ExtrudeGeometry(hStabShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.04,
    bevelSegments: 1,
  });
  hStabGeo.rotateX(Math.PI / 2);
  const hStabL = new THREE.Mesh(hStabGeo, wingMat);
  hStabL.position.set(-7.1, 0.35, -0.2);
  const hStabR = hStabL.clone();
  hStabR.scale.z = -1;
  hStabR.position.z = 0.2;
  bodyGroup.add(hStabL, hStabR);

  // 4. Twin Underwing Turbofan Engines + Rotating Blades + Exhaust Glow
  const fanBlades: THREE.Object3D[] = [];
  const exhaustCones: THREE.Mesh[] = [];
  const engineMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.3,
    metalness: 0.3,
  });
  const exhaustMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.65,
  });

  [-3.25, 3.25].forEach((zSide) => {
    const engineGroup = new THREE.Group();
    engineGroup.position.set(0.55, -0.78, zSide);

    // Pylon
    const pylon = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.5, 0.16),
      wingMat
    );
    pylon.position.set(-0.2, 0.45, 0);
    engineGroup.add(pylon);

    // Cowling
    const cowlGeo = new THREE.CylinderGeometry(0.54, 0.46, 2.2, 20, 1, false);
    cowlGeo.rotateZ(Math.PI / 2);
    const cowl = new THREE.Mesh(cowlGeo, engineMat);
    cowl.castShadow = true;
    engineGroup.add(cowl);

    // Chrome intake lip
    const lipGeo = new THREE.TorusGeometry(0.52, 0.06, 10, 22);
    lipGeo.rotateY(Math.PI / 2);
    const lip = new THREE.Mesh(lipGeo, chromeMat);
    lip.position.x = 1.08;
    engineGroup.add(lip);

    // Rotating fan hub
    const fanHub = new THREE.Group();
    fanHub.position.x = 0.92;
    const spinner = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.35, 12).rotateZ(-Math.PI / 2),
      tireMat
    );
    fanHub.add(spinner);
    const bladeGeo = new THREE.BoxGeometry(0.05, 0.42, 0.12);
    for (let b = 0; b < 6; b++) {
      const blade = new THREE.Mesh(bladeGeo, chromeMat);
      blade.rotation.x = (b * Math.PI) / 3;
      fanHub.add(blade);
    }
    engineGroup.add(fanHub);
    fanBlades.push(fanHub);

    // Exhaust glow cone
    const coneGeo = new THREE.ConeGeometry(0.32, 1.8, 12);
    coneGeo.rotateZ(Math.PI / 2);
    coneGeo.translate(-0.9, 0, 0);
    const exhaust = new THREE.Mesh(coneGeo, exhaustMat);
    exhaust.position.x = -1.1;
    engineGroup.add(exhaust);
    exhaustCones.push(exhaust);

    bodyGroup.add(engineGroup);
  });

  // 5. Retractable Landing Gear (Nose + Twin Main)
  const gearGroup = new THREE.Group();
  const buildWheelAssembly = (x: number, z: number, radius: number, strutLen: number) => {
    const asm = new THREE.Group();
    asm.position.set(x, -0.5, z);
    const strut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.07, strutLen, 10),
      chromeMat
    );
    strut.position.y = -strutLen / 2;
    const wheelGeo = new THREE.CylinderGeometry(radius, radius, 0.24, 16);
    wheelGeo.rotateX(Math.PI / 2);
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    wheel.position.y = -strutLen;
    wheel.castShadow = true;
    asm.add(strut, wheel);
    return asm;
  };

  gearGroup.add(buildWheelAssembly(4.6, 0, 0.28, 1.15));
  gearGroup.add(buildWheelAssembly(-0.6, -1.65, 0.38, 1.15));
  gearGroup.add(buildWheelAssembly(-0.6, 1.65, 0.38, 1.15));
  bodyGroup.add(gearGroup);

  // Offset bodyGroup so wheels sit cleanly at y=0 when altitude=0
  bodyGroup.position.y = 1.98;

  // 6. Ground Contact Shadow Plane
  const shadowTex = createContactShadowTexture();
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.04;
  root.add(contactShadow);

  // 7. Live 3D 4-Force Arrows
  const vectorsGroup = new THREE.Group();
  vectorsGroup.position.set(0, 2.0, 0);
  const liftArrow = createForceArrow(0x0284c7, new THREE.Vector3(0, 1, 0));
  const weightArrow = createForceArrow(0xd97706, new THREE.Vector3(0, -1, 0));
  const thrustArrow = createForceArrow(0x059669, new THREE.Vector3(1, 0, 0));
  const dragArrow = createForceArrow(0xdc2626, new THREE.Vector3(-1, 0, 0));
  vectorsGroup.add(liftArrow, weightArrow, thrustArrow, dragArrow);
  root.add(vectorsGroup);

  const scaleArrow = (arrow: THREE.Group, magnitude: number, baseLen = 2.0) => {
    const len = baseLen + (magnitude / 100) * 5.2;
    const shaft = arrow.getObjectByName('shaft');
    const head = arrow.getObjectByName('head');
    if (shaft && head) {
      shaft.scale.set(1, len, 1);
      head.position.set(0, len, 0);
    }
  };

  let gearExtension = 1;

  const updateVisuals: AircraftRig['updateVisuals'] = ({
    throttle,
    gearDeployed,
    showVectors,
    forces,
    altitude,
    brakeActive,
    dt,
  }) => {
    // Spin turbofan blades proportional to throttle
    const spinSpeed = 4 + (throttle / 100) * 32;
    fanBlades.forEach((hub) => {
      hub.rotation.x += spinSpeed * dt;
    });

    // Exhaust glow scales with throttle
    const exhaustScale = throttle > 4 ? 0.35 + (throttle / 100) * 1.1 : 0.001;
    exhaustCones.forEach((cone) => {
      cone.visible = throttle > 4;
      cone.scale.set(exhaustScale, 0.7 + (throttle / 100) * 0.5, 0.7 + (throttle / 100) * 0.5);
    });

    // Smooth landing gear retract/extend animation
    const targetGear = gearDeployed ? 1 : 0;
    gearExtension = THREE.MathUtils.damp(gearExtension, targetGear, 5.5, dt);
    gearGroup.scale.y = Math.max(0.05, gearExtension);
    gearGroup.visible = gearExtension > 0.08;

    // Contact shadow height & fade with altitude
    contactShadow.position.y = Math.max(0.05, -altitude + 0.05);
    const shadowFade = THREE.MathUtils.clamp(1 - altitude / 90, 0, 1);
    (contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.52 * shadowFade;
    const shadowSpread = 1 + altitude * 0.015;
    contactShadow.scale.set(shadowSpread, shadowSpread, 1);

    // 4 Force Arrows
    vectorsGroup.visible = showVectors;
    if (showVectors) {
      scaleArrow(liftArrow, forces.angkat, 1.8);
      scaleArrow(weightArrow, forces.berat, 1.8);
      scaleArrow(thrustArrow, forces.dorong, 2.2);
      scaleArrow(dragArrow, forces.hambatan + (brakeActive ? 15 : 0), 2.2);
    }
  };

  const dispose = () => {
    root.traverse((obj) => {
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
    windowTex.dispose();
    shadowTex.dispose();
  };

  return {
    root,
    bodyGroup,
    gearGroup,
    fanBlades,
    exhaustCones,
    vectorsGroup,
    liftArrow,
    weightArrow,
    thrustArrow,
    dragArrow,
    contactShadow,
    updateVisuals,
    dispose,
  };
}
