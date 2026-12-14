import * as THREE from "three";
import type { AvatarConfig } from "@/types/game";
import { createFabricTexture } from "./textures";
import { makePortraitHead } from "./portraitHead";
import { hingedGarment, illustratedFabric, tailoredGeometry } from "./tailoring";

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Object3D;
  rightForearm: THREE.Object3D;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Object3D;
  rightShin: THREE.Object3D;
  setBlink: (amount: number) => void;
  swayExtras: { obj: THREE.Object3D; baseRotZ: number; baseRotX: number; side: number }[];
  blinkOffset: number;
  dispose: () => void;
}

function createStarShapeGeo(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = -Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.25,
    bevelSize: outerR * 0.08,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function darkenHex(hex: string, factor = 0.78): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

export function buildCharacterRig(
  config: AvatarConfig,
  options?: { withBackpack?: boolean; scale?: number }
): CharacterRig {
  const withBackpack = options?.withBackpack ?? true;
  const scale = options?.scale ?? 1;

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const makeStandard = (
    hex: string,
    roughness = 0.62,
    metalness = 0.04,
    map?: THREE.Texture
  ) =>
    track(
      new THREE.MeshStandardMaterial({
        color: map ? new THREE.Color("#FFFFFF") : new THREE.Color(hex),
        map,
        roughness,
        metalness,
      })
    );

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.78;
  bodyGroup.add(torsoGroup);

  const swayExtras: CharacterRig["swayExtras"] = [];
  const isGirl = config.avatarId.startsWith("girl");
  const isHijab = config.avatarId === "girl_3";

  // Rich tactile PBR materials
  const skinMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(config.skinColor),
      roughness: 0.56,
      metalness: 0.0,
      clearcoat: 0.06,
      clearcoatRoughness: 0.65,
      sheen: 0.25,
      sheenColor: new THREE.Color("#FFD5C8"),
    })
  );
  const shirtTex = track(createFabricTexture(config.shirtColor));
  const shirtMat = makeStandard(config.shirtColor, 0.68, 0.02, shirtTex);
  const shirtDarkMat = makeStandard(darkenHex(config.shirtColor, 0.82), 0.72);
  const whiteClothTex = track(createFabricTexture("#F8FAFC"));
  const whiteMat = makeStandard("#F8FAFC", 0.66, 0.02, whiteClothTex);
  const pureWhiteMat = makeStandard("#FFFFFF", 0.42, 0.02);
  const pantsTex = track(createFabricTexture(config.pantsColor));
  const pantsMat = makeStandard(config.pantsColor, 0.74, 0.02, pantsTex);
  const shoeMainColor = config.avatarId === "boy_1" ? "#29374B" : config.avatarId === "boy_3" ? "#B97242" : config.avatarId === "girl_3" || config.avatarId === "boy_2" ? "#D0C4AE" : config.shirtColor;
  const shoeMat = makeStandard(shoeMainColor, 0.46, 0.08);
  const rubberMat = makeStandard("#F1F5F9", 0.72, 0.02);
  const soleDarkMat = makeStandard("#334155", 0.85);
  const goldMat = makeStandard("#FACC15", 0.24, 0.62);
  const silverMat = makeStandard("#CBD5E1", 0.25, 0.72);
  const leatherMat = makeStandard("#334155", 0.45, 0.12);

  // Soft ground contact shadow disc (radial fade)
  const shCanvas = document.createElement("canvas");
  shCanvas.width = 64;
  shCanvas.height = 64;
  const sctx = shCanvas.getContext("2d");
  if (sctx) {
    const g = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, "rgba(15,23,42,0.34)");
    g.addColorStop(0.65, "rgba(15,23,42,0.14)");
    g.addColorStop(1, "rgba(15,23,42,0)");
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 64, 64);
  }
  const shTex = track(new THREE.CanvasTexture(shCanvas));
  const shadowMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.15, 1.15)),
    track(
      new THREE.MeshBasicMaterial({
        map: shTex,
        transparent: true,
        depthWrite: false,
      })
    )
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.025;
  root.add(shadowMesh);

  // =========================================================================
  // 1. TWO-SEGMENT ARTICULATED LEGS + REALISTIC SNEAKERS
  // =========================================================================
  const sockGeo = track(new THREE.CylinderGeometry(0.094, 0.088, 0.13, 14));
  const cuffGeo = track(new THREE.TorusGeometry(0.096, 0.022, 8, 14));
  cuffGeo.rotateX(Math.PI / 2);

  const isBareShinGirl = !isHijab && (config.shirtStyle === "sporty" || (isGirl && config.shirtStyle === "uniform"));

  const createLeg = (xOffset: number) => {
    const hip = new THREE.Group();
    hip.position.set(xOffset, 0.78, 0);

    // Denim is a single weighted surface from hip to ankle, with a rolled hem.
    const denim = hingedGarment([
      [.095,.082,.104], [.045,.137,.156], [-.07,.148,.161], [-.18,.141,.151],
      [-.27,.128,.143], [-.315,.119,.129], [-.35,.12,.132], [-.40,.111,.13],
      [-.465,.113,.124], [-.524,.108,.116], [-.555,.103,.112],
      [-.566,.117,.118], [-.611,.113,.116], [-.62,.096,.098], [-.64,.085,.092]
    ],-.34,isBareShinGirl ? [pantsMat,skinMat] : pantsMat,.125,-.27);
    track(denim);hip.add(denim.mesh);
    const shinPivot = denim.joint;

    // Ankle cuff (trouser hem or ribbed sock band)
    if (isBareShinGirl) {
      const sock = new THREE.Mesh(sockGeo, pureWhiteMat);
      sock.position.y = -0.27;
      shinPivot.add(sock);
      const sockBand = new THREE.Mesh(cuffGeo, shirtMat);
      sockBand.position.y = -0.21;
      shinPivot.add(sockBand);
    } else {
      const sock = new THREE.Mesh(sockGeo, pureWhiteMat);
      sock.scale.set(0.95, 0.55, 0.95);
      sock.position.y = -0.31;
      shinPivot.add(sock);
      const hem = new THREE.Mesh(cuffGeo, pantsMat);
      hem.scale.set(1.06, 1, 1.06);
      hem.position.y = -0.26;
      shinPivot.add(hem);
    }

    // ---- Sculpted 3D Sneaker / School Shoe ----
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.363, 0.045);
    shoeGroup.scale.set(1.12,1.09,1.22);
    shinPivot.add(shoeGroup);

    // Upper heel body
    const heelBody = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.118, 14, 12)),
      shoeMat
    );
    heelBody.scale.set(0.95, 0.78, 1.28);
    heelBody.position.set(0, 0.02, -0.02);
    heelBody.castShadow = true;
    shoeGroup.add(heelBody);

    // Rounded forefoot & toe box
    const toeBox = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.105, 14, 12)),
      shoeMat
    );
    toeBox.scale.set(0.98, 0.62, 1.18);
    toeBox.position.set(0, 0.0, 0.095);
    toeBox.castShadow = true;
    shoeGroup.add(toeBox);

    // White rubber toe cap bumper
    const toeCap = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.098, 12, 10)),
      rubberMat
    );
    toeCap.scale.set(0.96, 0.42, 0.72);
    toeCap.position.set(0, -0.015, 0.155);
    shoeGroup.add(toeCap);

    // Padded ankle collar & tongue
    const tongue = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.11, 0.075, 0.06)),
      pureWhiteMat
    );
    tongue.position.set(0, 0.072, 0.05);
    tongue.rotation.x = 0.55;
    shoeGroup.add(tongue);

    // 2 cute shoelace straps
    const laceGeo = track(new THREE.CapsuleGeometry(0.011, 0.075, 4, 8));
    laceGeo.rotateZ(Math.PI / 2);
    for (let l = 0; l < 2; l++) {
      const lace = new THREE.Mesh(laceGeo, pureWhiteMat);
      lace.position.set(0, 0.056 - l * 0.018, 0.075 + l * 0.036);
      shoeGroup.add(lace);
    }

    // Thick white midsole + dark rubber tread
    const midsole = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.098, 0.15, 6, 12)),
      rubberMat
    );
    midsole.rotation.x = Math.PI / 2;
    midsole.scale.set(1.12, 1, 0.44);
    midsole.position.set(0, -0.038, 0.045);
    shoeGroup.add(midsole);
    const highTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.105, 0.14, 12)), shoeMat);
    highTop.position.set(0, 0.10, -0.02);
    highTop.castShadow = true;
    shoeGroup.add(highTop);

    const tread = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.096, 0.15, 6, 12)),
      soleDarkMat
    );
    tread.rotation.x = Math.PI / 2;
    tread.scale.set(1.1, 1, 0.22);
    tread.position.set(0, -0.058, 0.045);
    shoeGroup.add(tread);

    return { hip, shinPivot };
  };

  const leftLegBuilt = createLeg(-0.133);
  const rightLegBuilt = createLeg(0.133);
  bodyGroup.add(leftLegBuilt.hip, rightLegBuilt.hip);

  // Pelvis / Shorts base bridging the two hips smoothly
  const pelvis = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.24, 16, 12)),
    pantsMat
  );
  pelvis.scale.set(1.18, 0.54, 0.84);
  pelvis.position.set(0, 0.0, 0);
  pelvis.castShadow = true;
  torsoGroup.add(pelvis);

  // =========================================================================
  // 2. ANATOMICAL SCULPTED TORSO & 4 DETAILED OUTFIT STYLES
  // =========================================================================
  const isShirtUniform = config.shirtStyle === "uniform" && !isHijab;
  const painted = isShirtUniform ? null : track(illustratedFabric(config));
  const torsoGeo = track(tailoredGeometry([
    [.728,.105,.115],[.7,.17,.15],[.664,.243,.168],[.61,.306,.18],
    [.53,.319,.196],[.40,.3,.208],[.27,.283,.205],[.14,.294,.211],
    [.055,.301,.224],[-.018,.308,.222],[-.062,.298,.211],[-.071,.285,.20],
    [-.111,.28,.198],[-.12,.264,.19]
  ],36));
  const torsoMesh = new THREE.Mesh(torsoGeo, painted?.material ?? whiteMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Girls: graceful sculpted pleated skirt! Boys: tailored belt & metal buckle
  if (isGirl && !isHijab && config.shirtStyle === "uniform") {
    const skirtProfile = [
      new THREE.Vector2(0.26, 0.08),
      new THREE.Vector2(0.31, -0.02),
      new THREE.Vector2(0.38, -0.15),
      new THREE.Vector2(0.42, -0.26),
      new THREE.Vector2(0.39, -0.27),
    ];
    const skirtGeo = track(new THREE.LatheGeometry(skirtProfile, 36));
    // Add crisp soft school-skirt pleats around the circumference!
    const posAttr = skirtGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const vz = posAttr.getZ(i);
      const a = Math.atan2(vz, vx);
      const depth = Math.max(0, (0.06 - vy) / 0.33);
      const pleat = 1 + Math.sin(a * 14) * 0.045 * depth;
      posAttr.setX(i, vx * pleat * 1.05);
      posAttr.setZ(i, vz * pleat * 0.85);
    }
    skirtGeo.computeVertexNormals();
    const skirt = new THREE.Mesh(skirtGeo, pantsMat);
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    torsoGroup.add(skirt);

    // Waistband ribbon with cute gold clasp
    const band = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.265, 0.032, 8, 24)),
      shirtDarkMat
    );
    band.rotation.x = Math.PI / 2;
    band.scale.set(1.06, 0.78, 1);
    band.position.y = 0.07;
    torsoGroup.add(band);
  } else if (isShirtUniform) {
    // Sleek leather belt + metallic gold buckle
    const belt = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.262, 0.034, 8, 24)),
      leatherMat
    );
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.07, 0.76, 1);
    belt.position.y = 0.04;
    torsoGroup.add(belt);

    const buckle = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.11, 0.075, 0.04)),
      goldMat
    );
    buckle.position.set(0, 0.04, 0.215);
    torsoGroup.add(buckle);
  }

  // Shirt collar and necktie; other tops carry the original illustrated fabric.
  if (isShirtUniform) {
    // Crisp folded collar ring
    const collarRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.155, 0.042, 10, 20)),
      whiteMat
    );
    collarRing.rotation.x = Math.PI / 2 + 0.16;
    collarRing.scale.set(1.1, 0.92, 1);
    collarRing.position.set(0, 0.65, 0.01);
    torsoGroup.add(collarRing);

    // Two angled shirt collar flaps
    const flapGeo = track(new THREE.BoxGeometry(0.12, 0.09, 0.035));
    const flapL = new THREE.Mesh(flapGeo, shirtMat);
    flapL.position.set(-0.085, 0.61, 0.145);
    flapL.rotation.set(-0.3, -0.25, 0.35);
    const flapR = new THREE.Mesh(flapGeo, shirtMat);
    flapR.position.set(0.085, 0.61, 0.145);
    flapR.rotation.set(-0.3, 0.25, -0.35);
    torsoGroup.add(flapL, flapR);

    // Realistic tapered necktie with knot
    const knot = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.045, 10, 10)),
      shirtMat
    );
    knot.scale.set(1.0, 0.9, 0.7);
    knot.position.set(0, 0.59, 0.185);
    torsoGroup.add(knot);

    const tieShape = new THREE.Shape();
    tieShape.moveTo(-0.025, 0);
    tieShape.lineTo(0.025, 0);
    tieShape.lineTo(0.052, -0.29);
    tieShape.lineTo(0, -0.36);
    tieShape.lineTo(-0.052, -0.29);
    tieShape.closePath();
    const tieGeo = track(
      new THREE.ExtrudeGeometry(tieShape, {
        depth: 0.02,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.005,
        bevelSegments: 2,
      })
    );
    const tie = new THREE.Mesh(tieGeo, shirtMat);
    tie.position.set(0, 0.58, 0.195);
    tie.rotation.x = -0.09;
    torsoGroup.add(tie);

    // Left chest pocket with golden SD school badge
    const pocket = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.11, 0.11, 0.028)),
      shirtMat
    );
    pocket.position.set(0.155, 0.43, 0.195);
    pocket.rotation.y = 0.32;
    torsoGroup.add(pocket);

    const emblem = new THREE.Mesh(
      track(createStarShapeGeo(0.036, 0.018, 0.01)),
      goldMat
    );
    emblem.position.set(0.16, 0.43, 0.214);
    emblem.rotation.y = 0.32;
    torsoGroup.add(emblem);
  } else if (config.shirtStyle === "hoodie") {
    // Folded hood, slightly higher at the back of the neck.
    const hoodGeo = track(tailoredGeometry([[.75,.145,.15,0,-.085],[.73,.19,.18,0,-.075],[.68,.214,.194,0,-.08],[.59,.199,.155,0,-.13],[.50,.146,.103,0,-.18],[.45,.08,.06,0,-.19]],28));
    const hood = new THREE.Mesh(hoodGeo, shirtMat); hood.castShadow=true;torsoGroup.add(hood);
  }

  // =========================================================================
  // 3. DETAILED EXPLORER BACKPACK (with straps & water bottle!)
  // =========================================================================
  if (withBackpack) {
    const packColor = "#99643E";
    const packAccent = "#785037";
    const packMat = makeStandard(packColor, 0.56, 0.04);
    const packAccMat = makeStandard(packAccent, 0.52, 0.05);

    const packGroup = new THREE.Group();
    packGroup.position.set(0, 0.36, -0.26);
    torsoGroup.add(packGroup);

    packGroup.scale.set(1.06, 1.08, 1.12);
    // Molded rounded main shell
    const shell = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.185, 0.17, 10, 16)),
      packMat
    );
    shell.scale.set(1.18, 1.0, 0.64);
    shell.castShadow = true;
    packGroup.add(shell);

    // Top curved flap & carrying loop
    const topCap = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      packAccMat
    );
    topCap.scale.set(1.18, 0.72, 0.68);
    topCap.position.y = 0.09;
    packGroup.add(topCap);

    const handleLoop = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.055, 0.016, 6, 12, Math.PI)),
      packAccMat
    );
    handleLoop.position.set(0, 0.23, 0.0);
    packGroup.add(handleLoop);

    // Front zippered pouch
    const frontPouch = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.115, 0.09, 6, 12)),
      pureWhiteMat
    );
    frontPouch.rotation.z = Math.PI / 2;
    frontPouch.scale.set(0.85, 1, 0.52);
    frontPouch.position.set(0, -0.07, -0.11);
    packGroup.add(frontPouch);

    const zipPull = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.022, 8, 8)),
      goldMat
    );
    zipPull.position.set(0.06, -0.01, -0.165);
    packGroup.add(zipPull);

    // Cute side water bottle tucked in right mesh pouch!
    const bottle = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.042, 0.042, 0.17, 10)),
      makeStandard("#38BDF8", 0.25, 0.1)
    );
    bottle.position.set(0.23, -0.04, 0.0);
    packGroup.add(bottle);
    const bottleCap = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.028, 0.032, 0.04, 10)),
      pureWhiteMat
    );
    bottleCap.position.set(0.23, 0.065, 0.0);
    packGroup.add(bottleCap);

    // Hanging golden star keychain
    const charm = new THREE.Mesh(
      track(createStarShapeGeo(0.04, 0.018, 0.01)),
      goldMat
    );
    charm.position.set(-0.21, -0.12, -0.06);
    packGroup.add(charm);
    swayExtras.push({ obj: charm, baseRotZ: 0, baseRotX: 0, side: -1 });

    // The front straps are baked into each garment. Add the rear straps only.
    const strapGeo = track(new THREE.TorusGeometry(0.145, 0.022, 8, 18, Math.PI * 1.02));
    strapGeo.rotateY(Math.PI / 2);
    for (const sx of [-0.19, 0.19]) {
      const strap = new THREE.Mesh(strapGeo, packAccMat);
      strap.position.set(sx, 0.14, 0.105);
      strap.rotation.x = -0.12;
      strap.scale.set(1, 1.18, 1.05);
      packGroup.add(strap);
    }
  }

  // =========================================================================
  // 4. TWO-SEGMENT ARTICULATED ARMS + SCULPTED HANDS WITH THUMBS
  // =========================================================================
  const sleeveMat = config.shirtStyle === "uniform" ? whiteMat : shirtMat;
  const isLongSleeve =
    isHijab ||
    config.shirtStyle === "jacket" ||
    config.shirtStyle === "hoodie";

  const palmGeo = track(new THREE.SphereGeometry(0.072, 12, 10));
  const thumbGeo = track(new THREE.CapsuleGeometry(0.022, 0.036, 4, 8));

  const createArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * .282, .562, 0);

    // Soft sleeves bend at the elbow without exposed ball joints.
    const sleeve = hingedGarment([
      [.077,.035,.041,-side*.034],[.058,.079,.084,-side*.022],[.018,.101,.111],
      [-.058,.111,.118,side*.009],[-.13,.106,.115,side*.018],[-.191,.095,.106,side*.024],
      [-.215,.1,.102,side*.025],[-.247,.097,.103,side*.026],[-.278,.094,.104,side*.026],
      [-.32,.098,.105,side*.022],[-.384,.091,.102,side*.02],[-.419,.1,.104,side*.016],
      [-.44,.081,.08,side*.014],[-.475,.076,.076,side*.01]
    ],-.25,isLongSleeve ? sleeveMat : [sleeveMat,skinMat],.105,-.215);
    track(sleeve);shoulder.add(sleeve.mesh);
    const forearmPivot = sleeve.joint;

    if (isLongSleeve) {
      const cuff = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.072, 0.018, 6, 12)),
        config.shirtStyle === "uniform" ? whiteMat : shirtDarkMat
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.21;
      forearmPivot.add(cuff);
    } else if (side === -1 && config.shirtStyle === "sporty") {
      // Cute smartwatch/wristband on left wrist
      const band = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.076, 0.076, 0.04, 12)),
        makeStandard("#0F172A", 0.4)
      );
      band.position.y = -0.19;
      forearmPivot.add(band);
    }

    // Sculpted hand and thumb
    const hand = new THREE.Group();
    hand.position.set(side*.012, -.258, .01);
    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.scale.set(0.88, 1.08, 0.72);
    palm.castShadow = true;
    hand.add(palm);

    const thumb = new THREE.Mesh(thumbGeo, skinMat);
    thumb.position.set(-side * 0.056, 0.008, 0.032);
    thumb.rotation.set(0.45, 0, side * 0.55);
    hand.add(thumb);
    forearmPivot.add(hand);

    return { shoulder, forearmPivot };
  };

  const leftArmBuilt = createArm(-1);
  const rightArmBuilt = createArm(1);
  torsoGroup.add(leftArmBuilt.shoulder, rightArmBuilt.shoulder);

  // =========================================================================
  // 5. LIFELIKE SCULPTED HEAD, NECK, 3D BLINKING EYES, NOSE & SMILE
  // =========================================================================
  const neck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.092, 0.106, 0.12, 20)),
    skinMat
  );
  neck.position.set(0, 0.73, 0);
  neck.castShadow = true;
  torsoGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.735, 0.018);
  torsoGroup.add(headGroup);

  const portrait = makePortraitHead(config, withBackpack);
  headGroup.add(portrait.group);
  swayExtras.push(...portrait.extras);
  disposables.push(portrait);

  const dispose = () => {
    for (const d of disposables) {
      d.dispose();
    }
  };

  return {
    root,
    bodyGroup,
    torsoGroup,
    headGroup,
    leftArm: leftArmBuilt.shoulder,
    rightArm: rightArmBuilt.shoulder,
    leftForearm: leftArmBuilt.forearmPivot,
    rightForearm: rightArmBuilt.forearmPivot,
    leftLeg: leftLegBuilt.hip,
    rightLeg: rightLegBuilt.hip,
    leftShin: leftLegBuilt.shinPivot,
    rightShin: rightLegBuilt.shinPivot,
    setBlink: portrait.setBlink,
    swayExtras,
    blinkOffset: Math.random() * 5.0,
    dispose,
  };
}

export function animateCharacterRig(
  rig: CharacterRig,
  time: number,
  speedRatio: number, // 0 = idle, 0.6 = walk, 1.0 = sprint
  grounded: boolean,
  waving = false
) {
  // Natural periodic eye blinking (every ~3.8 seconds, 140ms quick friendly blink)
  const blinkCycle = (time + rig.blinkOffset) % 3.8;
  rig.setBlink(blinkCycle > 3.64 ? Math.sin(((blinkCycle - 3.64) / 0.16) * Math.PI) : 0);

  // Secondary physics bounce for twin-tails, bandana tails & backpack charm
  for (const ex of rig.swayExtras) {
    const bounce =
      speedRatio > 0.05
        ? Math.sin(time * (speedRatio > 0.8 ? 13 : 9) + ex.side) *
          (speedRatio > 0.8 ? 0.24 : 0.13)
        : Math.sin(time * 2.4 + ex.side) * 0.04;
    ex.obj.rotation.z = ex.baseRotZ + bounce * ex.side;
    ex.obj.rotation.x =
      ex.baseRotX + (grounded ? speedRatio * 0.28 : 0.42) + Math.abs(bounce) * 0.35;
  }

  if (!grounded) {
    // Dynamic joyful jump pose with bent knees & elbows!
    rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -2.05, 0.22);
    rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -2.05, 0.22);
    rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.45, 0.2);
    rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.45, 0.2);
    rig.leftForearm.rotation.x = THREE.MathUtils.lerp(rig.leftForearm.rotation.x, -0.55, 0.2);
    rig.rightForearm.rotation.x = THREE.MathUtils.lerp(rig.rightForearm.rotation.x, -0.55, 0.2);

    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, -0.55, 0.22);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0.32, 0.22);
    rig.leftShin.rotation.x = THREE.MathUtils.lerp(rig.leftShin.rotation.x, 0.92, 0.22);
    rig.rightShin.rotation.x = THREE.MathUtils.lerp(rig.rightShin.rotation.x, 0.65, 0.22);

    rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(rig.torsoGroup.rotation.x, 0.08, 0.18);
    rig.torsoGroup.rotation.y = THREE.MathUtils.lerp(rig.torsoGroup.rotation.y, 0, 0.18);
    rig.bodyGroup.position.y = THREE.MathUtils.lerp(rig.bodyGroup.position.y, 0.04, 0.2);
    return;
  }

  if (waving) {
    // Expressive friendly elbow wave!
    rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, 0.05, 0.16);
    rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.18, 0.16);
    rig.leftForearm.rotation.x = THREE.MathUtils.lerp(rig.leftForearm.rotation.x, -0.25, 0.16);

    rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -1.9, 0.2);
    rig.rightArm.rotation.z = 0.65 + Math.sin(time * 7.2) * 0.2;
    rig.rightForearm.rotation.x = -0.35;
    rig.rightForearm.rotation.z = Math.sin(time * 7.2 - 0.5) * 0.35;

    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, 0.2);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, 0.2);
    rig.leftShin.rotation.x = THREE.MathUtils.lerp(rig.leftShin.rotation.x, 0, 0.2);
    rig.rightShin.rotation.x = THREE.MathUtils.lerp(rig.rightShin.rotation.x, 0, 0.2);

    rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(rig.torsoGroup.rotation.x, 0, 0.15);
    rig.torsoGroup.rotation.y = Math.sin(time * 3.6) * 0.06;
    rig.bodyGroup.position.y = Math.abs(Math.sin(time * 3.2)) * 0.035;
    rig.headGroup.rotation.z = Math.sin(time * 3.2) * 0.08;
    return;
  }

  // Reset forearm Z after waving
  rig.rightForearm.rotation.z = THREE.MathUtils.lerp(rig.rightForearm.rotation.z, 0, 0.2);

  if (speedRatio > 0.05) {
    // Natural articulated walk / sprint cycle with knee & elbow bending + torso twist!
    const sprinting = speedRatio > 0.8;
    const freq = sprinting ? 13.2 : 9.2;
    const phase = time * freq;
    const legAmp = sprinting ? 0.92 : 0.58;
    const armAmp = sprinting ? 0.88 : 0.5;

    const swingL = Math.sin(phase);
    const swingR = -swingL;

    rig.leftLeg.rotation.x = swingL * legAmp;
    rig.rightLeg.rotation.x = swingR * legAmp;

    // Bend knee as leg lifts/recovers behind body (positive rotation bends shin backward!)
    const kneeL = Math.max(0, Math.cos(phase - 0.35)) * (sprinting ? 1.15 : 0.65);
    const kneeR = Math.max(0, Math.cos(phase + Math.PI - 0.35)) * (sprinting ? 1.15 : 0.65);
    rig.leftShin.rotation.x = kneeL;
    rig.rightShin.rotation.x = kneeR;

    // Counter-swinging arms with natural bent elbows
    rig.leftArm.rotation.x = swingR * armAmp;
    rig.rightArm.rotation.x = swingL * armAmp;
    rig.leftArm.rotation.z = -0.14 - (sprinting ? 0.08 : 0);
    rig.rightArm.rotation.z = 0.14 + (sprinting ? 0.08 : 0);

    const elbowBase = sprinting ? -0.95 : -0.38;
    rig.leftForearm.rotation.x = elbowBase - Math.max(0, -swingR) * (sprinting ? 0.45 : 0.25);
    rig.rightForearm.rotation.x = elbowBase - Math.max(0, -swingL) * (sprinting ? 0.45 : 0.25);

    // Subtle athletic forward lean & realistic shoulder counter-twist
    rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(
      rig.torsoGroup.rotation.x,
      sprinting ? 0.18 : 0.07,
      0.16
    );
    rig.torsoGroup.rotation.y = swingL * (sprinting ? 0.14 : 0.08);
    rig.headGroup.rotation.y = -rig.torsoGroup.rotation.y * 0.65;
    rig.headGroup.rotation.z = swingL * 0.03;

    // Vertical gait bounce
    rig.bodyGroup.position.y = Math.abs(Math.sin(phase)) * (sprinting ? 0.11 : 0.055);
  } else {
    // Alive, relaxed breathing idle animation
    const breath = Math.sin(time * 2.4);
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, 0.16);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, 0.16);
    rig.leftShin.rotation.x = THREE.MathUtils.lerp(rig.leftShin.rotation.x, 0, 0.16);
    rig.rightShin.rotation.x = THREE.MathUtils.lerp(rig.rightShin.rotation.x, 0, 0.16);

    rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, breath * 0.04, 0.14);
    rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -breath * 0.04, 0.14);
    rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.16 - breath * 0.025, 0.14);
    rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.16 + breath * 0.025, 0.14);
    rig.leftForearm.rotation.x = THREE.MathUtils.lerp(rig.leftForearm.rotation.x, -0.32, 0.14);
    rig.rightForearm.rotation.x = THREE.MathUtils.lerp(rig.rightForearm.rotation.x, -0.80, 0.14);

    rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(rig.torsoGroup.rotation.x, 0, 0.14);
    rig.torsoGroup.rotation.y = THREE.MathUtils.lerp(
      rig.torsoGroup.rotation.y,
      Math.sin(time * 1.1) * 0.03,
      0.1
    );
    rig.headGroup.rotation.y = Math.sin(time * 0.85) * 0.06;
    rig.headGroup.rotation.z = Math.sin(time * 1.35) * 0.03;
    rig.bodyGroup.position.y = breath * 0.018;
  }
}

export function createFloatingLabelSprite(
  title: string,
  subtitle?: string,
  bgColor = "#0F172A",
  borderColor = "#FACC15"
): { sprite: THREE.Sprite; dispose: () => void } {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = subtitle ? 160 : 112;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const w = canvas.width - 24;
    const h = canvas.height - 24;
    const r = 42;

    // Soft drop shadow
    ctx.fillStyle = "rgba(15,23,42,0.32)";
    ctx.beginPath();
    ctx.roundRect(14, 18, w, h, r);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(12, 10, w, h, r);
    ctx.fill();

    // Subtle top glossy highlight bar
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.roundRect(22, 16, w - 20, h * 0.36, 26);
    ctx.fill();

    ctx.lineWidth = 7;
    ctx.strokeStyle = borderColor;
    ctx.beginPath();
    ctx.roundRect(12, 10, w, h, r);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#FFFFFF";

    const cleanTitle = title.length > 22 ? title.slice(0, 21) + "…" : title;
    ctx.font = "900 44px system-ui, -apple-system, sans-serif";
    ctx.fillText(cleanTitle, canvas.width / 2, subtitle ? 60 : canvas.height / 2 + 2);

    if (subtitle) {
      ctx.fillStyle = "#FEF08A";
      ctx.font = "800 28px system-ui, -apple-system, sans-serif";
      const cleanSub = subtitle.length > 28 ? subtitle.slice(0, 27) + "…" : subtitle;
      ctx.fillText(cleanSub, canvas.width / 2, 110);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(subtitle ? 3.2 : 2.6, subtitle ? 1.0 : 0.62, 1);

  return {
    sprite,
    dispose: () => {
      texture.dispose();
      material.dispose();
    },
  };
}
