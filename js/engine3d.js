// Three.js 3D Minecraft Dungeons-Style Overworld Engine (Camera Follow + Orbit, Real Shadows, Torches, Pets, Mobs, Portal, Buried X & Airdrops)
(function () {
  const CraftMath = (window.CraftMath = window.CraftMath || {});

  const MAP_W = 26;
  const MAP_H = 16;

  let canvas, miniCanvas, miniCtx;
  let renderer, scene, camera, raycaster;
  let worldGroup, dynGroup;
  let sunLight, hemiLight, heroLight;
  let torchLights = [];
  let torchMeshes = [];
  let gateMeshes = [];
  let gateCoords = [];
  let landmarkMeshes = [];

  let running = false;
  let paused = false;
  let lastTime = 0;

  let biome = null;
  let hero = { x: 3.5, y: 0, z: 7.5, vy: 0, onGround: true, rotY: Math.PI / 2, walkPhase: 0, slashTimer: 0, speed: 4.5, mesh: null, label: null };
  let swordFinisher = null; // Active 3D Sword Finisher animation { mesh, slashArc, vx, vz, timer, maxTime, isBoss, onDone }
  let lastSafePos = { x: 3.5, z: 7.5 };
  let heroFalling = false;
  let fallTimer = 0;
  let invulnTimer = 0;
  let shakeTimer = 0;
  let pet = { x: 2.5, y: 0, z: 7.8, vy: 0, rotY: Math.PI / 2, walkPhase: 0, mesh: null };

  // Angled Minecraft Dungeons Camera (smooth follow + orbit!)
  let camYaw = 0; // 0 = looking from South (+Z) toward North (-Z), East (+X) is right!
  let targetCamYaw = 0;
  let camZoom = 11.5;

  let mobs = [];
  let boss = null;
  let chests = [];
  let ores = [];
  let npcs = [];
  let buried = null;
  let portal = null;
  let airdrop = null;
  let airdropCooldown = 24;
  let traps = [];
  let ambushCreeper = null;
  let ambushCooldown = 20;
  let particles = [];
  let ambientParticles = [];
  let magneticDrops = [];
  let targetRing = null;
  let clickMarker = null;
  let nearbyTarget = null;
  let gateUnlocked = false;
  let stepTimer = 0;
  let dayTime = 0.15;

  const keys = {};
  let joyVec = { x: 0, y: 0 };
  let clickTarget = null;
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  function t(key, vars) {
    return CraftMath.I18n.t(key, vars);
  }

  // Solid blocks that cannot be walked through (Water/Lava/Void 'W' is NOT solid for Hero — you can fall in or jump over!)
  function isSolidTile(tx, tz, allowFallWater = false) {
    if (tx < 0 || tz < 0 || tx >= MAP_W || tz >= MAP_H) return true;
    const ch = biome.map[tz][tx];
    if (ch === '#' || ch === 'T') return true;
    if (ch === 'W' && !allowFallWater) return true;
    if (ch === 'G' && !gateUnlocked) return true;
    return false;
  }

  function canMoveTo(px, pz, allowFallWater = false) {
    const r = 0.26;
    const corners = [
      [px - r, pz - r],
      [px + r, pz - r],
      [px - r, pz + r],
      [px + r, pz + r]
    ];
    for (const [cx, cz] of corners) {
      if (isSolidTile(Math.floor(cx), Math.floor(cz), allowFallWater)) return false;
    }
    return true;
  }

  function damageHeroInWorld(reasonToast, knockX = 0, knockZ = 0) {
    if (invulnTimer > 0) return;
    const state = CraftMath.state;
    state.hp = Math.max(0, state.hp - 1);
    CraftMath.Data.persistSave(state);
    invulnTimer = 1.8;
    shakeTimer = 0.35;
    CraftMath.UI.updateHUD();

    if (knockX !== 0 || knockZ !== 0) {
      if (canMoveTo(hero.x + knockX, hero.z, false)) hero.x += knockX;
      if (canMoveTo(hero.x, hero.z + knockZ, false)) hero.z += knockZ;
    }

    if (state.hp <= 0) {
      CraftMath.Audio.wrong();
      respawnHeroSafe(t('toast_respawn_hurt', { reason: reasonToast }));
    } else {
      CraftMath.UI.showToast(`${reasonToast} (-1 ❤️)`);
    }
  }

  function disposeObject3D(obj) {
    if (!obj) return;
    if (obj.children) {
      for (let i = obj.children.length - 1; i >= 0; i--) {
        disposeObject3D(obj.children[i]);
      }
    }
    if (obj.geometry && !(obj.geometry.userData && obj.geometry.userData.shared)) {
      obj.geometry.dispose();
    }
    if (obj.isSprite && obj.material) {
      if (obj.material.map) obj.material.map.dispose();
      obj.material.dispose();
    }
  }

  function clearGroup(grp) {
    while (grp.children.length > 0) {
      const child = grp.children[0];
      grp.remove(child);
      disposeObject3D(child);
    }
  }

  function rebuildHeroAndPet() {
    if (!dynGroup) return;
    const state = CraftMath.state;
    const M = CraftMath.Models3D;

    if (hero.mesh) dynGroup.remove(hero.mesh);
    hero.mesh = M.createHeroMesh(CraftMath.Data.getSkin(state), state.equippedSword, state.equippedArmor);
    hero.label = M.createNameLabel(`${state.heroName} (Lv.${state.level || 1})`, '#4ade80');
    hero.label.position.set(0, 2.15, 0);
    hero.mesh.add(hero.label);
    hero.mesh.position.set(hero.x, 0, hero.z);
    hero.mesh.rotation.y = hero.rotY;
    dynGroup.add(hero.mesh);

    if (pet.mesh) dynGroup.remove(pet.mesh);
    pet.mesh = M.createPetMesh(state.activePet || 'wolf', state.wolfCollar, state.wolfLevel);
    pet.mesh.position.set(pet.x, 0, pet.z);
    pet.mesh.rotation.y = pet.rotY;
    dynGroup.add(pet.mesh);
  }

  function loadBiome(biomeId) {
    const Data = CraftMath.Data;
    const M = CraftMath.Models3D;
    const state = CraftMath.state;
    biome = Data.BIOMES.find(b => b.id === biomeId) || Data.BIOMES[0];
    state.currentBiomeId = biome.id;
    Data.persistSave(state);

    const prog = Data.getBiomeProgress(state, biome.id);
    gateUnlocked = prog.defeatedMobs.length >= biome.requiredMobs || state.defeatedBosses.includes(biome.id);

    clearGroup(worldGroup);
    clearGroup(dynGroup);
    torchLights = [];
    torchMeshes = [];
    gateMeshes = [];
    gateCoords = [];
    landmarkMeshes = [];
    particles = [];
    ambientParticles = [];
    magneticDrops = [];
    swordFinisher = null;
    nearbyTarget = null;
    clickTarget = null;
    Object.keys(keys).forEach(k => (keys[k] = false));
    joyVec.x = 0;
    joyVec.y = 0;
    const promptEl = document.getElementById('interact-prompt');
    if (promptEl) promptEl.classList.add('hidden');
    const openModals = document.querySelectorAll('.modal-overlay:not(.hidden)');
    paused = openModals.length > 0;

    // Build 3D Voxel Terrain!
    const tileGeom = new THREE.BoxGeometry(1, 1, 1);
    const waterGeom = new THREE.BoxGeometry(1, 0.72, 1);
    const wallGeom = new THREE.BoxGeometry(1, 1.85, 1);
    const bridgeGeom = new THREE.BoxGeometry(1, 0.28, 1);

    const grassMat = M.getBlockMaterial(`grass_${biome.id}`);
    const pathMat = M.getBlockMaterial(`path_${biome.id}`);
    const wallMat = M.getBlockMaterial(`wall_${biome.id}`);
    const bossMat = M.getBlockMaterial('boss_floor');
    const themedBridges = ['cherry', 'jungle', 'ocean', 'snow', 'crystal', 'nether', 'sky', 'end'];
    const bridgeMat = M.getBlockMaterial(themedBridges.includes(biome.id) ? `bridge_${biome.id}` : 'bridge');
    const waterMat = M.getBlockMaterial(biome.liquidType || (biome.id === 'nether' ? 'lava' : biome.id === 'end' ? 'void' : 'water'));
    const gateMat = M.getBlockMaterial('gate');

    for (let tz = 0; tz < MAP_H; tz++) {
      for (let tx = 0; tx < MAP_W; tx++) {
        const ch = biome.map[tz][tx];
        const cx = tx + 0.5;
        const cz = tz + 0.5;

        if (ch === 'W') {
          const w = new THREE.Mesh(waterGeom, waterMat);
          w.position.set(cx, -0.62, cz);
          w.receiveShadow = true;
          worldGroup.add(w);
        } else if (ch === 'R') {
          const w = new THREE.Mesh(waterGeom, waterMat);
          w.position.set(cx, -0.68, cz);
          worldGroup.add(w);
          const br = new THREE.Mesh(bridgeGeom, bridgeMat);
          br.position.set(cx, -0.1, cz);
          br.receiveShadow = true;
          br.castShadow = true;
          worldGroup.add(br);
        } else {
          const gMat = ch === 'P' ? pathMat : ch === 'B' ? bossMat : grassMat;
          const ground = new THREE.Mesh(tileGeom, gMat);
          ground.position.set(cx, -0.5, cz);
          ground.receiveShadow = true;
          worldGroup.add(ground);

          if (ch === '#') {
            const wall = new THREE.Mesh(wallGeom, wallMat);
            wall.position.set(cx, 0.92, cz);
            wall.castShadow = true;
            wall.receiveShadow = true;
            worldGroup.add(wall);
          } else if (ch === 'T') {
            const tree = M.createTreeMesh(biome.id);
            tree.position.set(cx, 0, cz);
            worldGroup.add(tree);
          } else if (ch === 'G' && !gateUnlocked) {
            const gate = new THREE.Mesh(wallGeom, gateMat);
            gate.position.set(cx, 0.92, cz);
            gate.castShadow = true;
            worldGroup.add(gate);
            gateMeshes.push(gate);
            gateCoords.push({ x: cx, z: cz });
          }
        }
      }
    }

    // Place Unique 3D Architectural Landmarks for this Biome!
    (biome.landmarks || []).forEach(lm => {
      const mesh = M.createLandmarkMesh(lm.type);
      mesh.position.set(lm.x, 0, lm.z);
      worldGroup.add(mesh);
      landmarkMeshes.push(mesh);
    });

    // Place 3D Biome Torches with real flickering warm PointLights!
    const torchCoords = biome.torchCoords || [[3.5, 5.5], [5.5, 10.5]];
    torchCoords.forEach(([tx, tz], idx) => {
      const tm = M.createTorchMesh();
      tm.position.set(tx, 0, tz);
      worldGroup.add(tm);
      torchMeshes.push(tm);
      if (idx % 2 === 0) {
        const pl = new THREE.PointLight(0xff9933, 0, 6.5);
        pl.position.set(tx, 1.3, tz);
        worldGroup.add(pl);
        torchLights.push(pl);
      }
    });

    // Spawn Hero & Active 3D Pet at this Biome's custom spawn point!
    const sp = biome.heroSpawn || { x: 3.5, z: 7.5 };
    hero.x = sp.x;
    hero.y = 0;
    hero.vy = 0;
    hero.onGround = true;
    hero.z = sp.z;
    hero.rotY = Math.PI / 2;
    hero.walkPhase = 0;
    lastSafePos = { x: sp.x, z: sp.z };
    heroFalling = false;
    fallTimer = 0;
    invulnTimer = 1.0;
    shakeTimer = 0;
    pet.x = sp.x - 0.9;
    pet.y = 0;
    pet.vy = 0;
    pet.z = sp.z + 0.3;
    pet.rotY = Math.PI / 2;
    clickTarget = null;
    rebuildHeroAndPet();

    // NPCs (Guide Villager + Blacksmith at custom biome coordinates!)
    const gPos = biome.guidePos || { x: 4.5, z: 5.5 };
    const sPos = biome.shopPos || { x: 4.5, z: 10.5 };
    const I18n = CraftMath.I18n;
    npcs = [
      { id: 'guide', type: 'guide', name: I18n.biomeGuideName(biome.id), x: gPos.x, z: gPos.z },
      { id: 'shop',  type: 'shop',  name: t('npc_blacksmith'), x: sPos.x, z: sPos.z }
    ];
    npcs.forEach(n => {
      n.mesh = M.createVillagerMesh(n.type);
      n.mesh.position.set(n.x, 0, n.z);
      const lbl = M.createNameLabel(n.name, n.type === 'shop' ? '#38bdf8' : '#fde047');
      lbl.position.set(0, 2.05, 0);
      n.mesh.add(lbl);
      if (n.type === 'guide') {
        n.questBadge = M.createNameLabel(t('npc_quest_tag'), '#facc15');
        n.questBadge.position.set(0, 2.6, 0);
        n.questBadge.scale.set(1.5, 0.36, 1);
        n.mesh.add(n.questBadge);
      }
      dynGroup.add(n.mesh);
    });

    // Chests
    chests = biome.chests.map(c => {
      const opened = prog.openedChests.includes(c.id);
      const mesh = M.createChestMesh(opened);
      mesh.position.set(c.x + 0.5, 0, c.y + 0.5);
      dynGroup.add(mesh);
      return { ...c, px: c.x + 0.5, pz: c.y + 0.5, opened, mesh };
    });

    // Ores
    ores = biome.ores.map(o => {
      const mined = prog.minedOres.includes(o.id);
      const mesh = M.createOreMesh(o.oreType, mined);
      mesh.position.set(o.x + 0.5, 0, o.y + 0.5);
      dynGroup.add(mesh);
      return { ...o, px: o.x + 0.5, pz: o.y + 0.5, mined, mesh };
    });

    // Secret Buried Treasure X
    if (biome.buriedTreasure) {
      const bt = biome.buriedTreasure;
      const dug = (state.dugTreasures || []).includes(bt.id);
      const mesh = M.createBuriedXMesh(dug);
      mesh.position.set(bt.x + 0.5, 0, bt.y + 0.5);
      dynGroup.add(mesh);
      buried = { ...bt, px: bt.x + 0.5, pz: bt.y + 0.5, dug, mesh };
    } else {
      buried = null;
    }

    const nextBiome = Data.BIOMES[biome.index + 1];
    if (nextBiome) {
      const active = state.defeatedBosses.includes(biome.id);
      const pPos = biome.portalPos || { x: 23.5, z: 7.5 };
      const nextName = I18n.biomeName(nextBiome.id);
      const mesh = M.createPortalMesh();
      mesh.position.set(pPos.x, 0, pPos.z);
      mesh.rotation.y = Math.PI / 2;
      const lbl = M.createNameLabel(t('tag_portal', { name: nextName }), '#e879f9');
      lbl.position.set(0, 2.75, 0);
      mesh.add(lbl);
      mesh.visible = active;
      dynGroup.add(mesh);
      portal = { px: pPos.x, pz: pPos.z, nextBiomeId: nextBiome.id, nextBiomeName: nextName, active, mesh };
    } else {
      portal = null;
    }

    // Roaming 3D Mobs
    mobs = biome.mobs.map(m => {
      const defeated = prog.defeatedMobs.includes(m.id);
      const mesh = M.createMobMesh(m.kind, false);
      mesh.position.set(m.x + 0.5, 0, m.y + 0.5);
      const mName = I18n.mobName(m);
      const lbl = M.createNameLabel(mName, '#f87171');
      lbl.position.set(0, 2.1, 0);
      mesh.add(lbl);
      mesh.visible = !defeated;
      dynGroup.add(mesh);
      return {
        ...m,
        name: mName,
        homeX: m.x + 0.5,
        homeZ: m.y + 0.5,
        px: m.x + 0.5,
        pz: m.y + 0.5,
        vx: 0,
        vz: 0,
        aiTimer: Math.random() * 2,
        defeated,
        mesh
      };
    });

    // Towering 3D Biome Boss!
    const bossDefeated = state.defeatedBosses.includes(biome.id);
    const bossMesh = M.createMobMesh(biome.boss.kind, true);
    bossMesh.position.set(biome.boss.x + 0.5, 0, biome.boss.y + 0.5);
    bossMesh.rotation.y = -Math.PI / 2;
    const bossLocName = I18n.biomeBossName(biome.id);
    const bossLbl = M.createNameLabel(`👑 ${bossLocName}`, '#facc15');
    bossLbl.position.set(0, 2.2, 0);
    bossMesh.add(bossLbl);
    bossMesh.visible = !bossDefeated;
    dynGroup.add(bossMesh);
    boss = {
      ...biome.boss,
      name: bossLocName,
      victoryMsg: I18n.biomeBossVictory(biome.id),
      px: biome.boss.x + 0.5,
      pz: biome.boss.y + 0.5,
      isBoss: true,
      defeated: bossDefeated,
      mesh: bossMesh
    };

    // Highlight rings (nearby target & click destination)
    const ringGeom = new THREE.RingGeometry(0.55, 0.72, 24);
    ringGeom.rotateX(-Math.PI / 2);
    targetRing = new THREE.Mesh(ringGeom, new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide }));
    targetRing.position.y = 0.04;
    targetRing.visible = false;
    dynGroup.add(targetRing);

    const clickGeom = new THREE.RingGeometry(0.22, 0.34, 16);
    clickGeom.rotateX(-Math.PI / 2);
    clickMarker = new THREE.Mesh(clickGeom, new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
    clickMarker.position.y = 0.05;
    clickMarker.visible = false;
    dynGroup.add(clickMarker);

    airdrop = null;
    airdropCooldown = 24;
    ambushCreeper = null;
    ambushCooldown = 18;

    // Place 3 Pulsing Jumpable Hazard Traps along adventure paths (never near spawn or NPCs!)
    traps = [];
    const trapCandidates = [];
    for (let tz = 2; tz < MAP_H - 2; tz++) {
      for (let tx = 2; tx < MAP_W - 2; tx++) {
        if (biome.map[tz][tx] === 'P') {
          const cx = tx + 0.5, cz = tz + 0.5;
          const farSpawn = Math.hypot(cx - sp.x, cz - sp.z) > 4.2;
          const farNpcs = npcs.every(n => Math.hypot(cx - n.x, cz - n.z) > 2.6);
          if (farSpawn && farNpcs) trapCandidates.push([cx, cz]);
        }
      }
    }
    for (let i = 0; i < 3 && trapCandidates.length > 0; i++) {
      const idx = Math.floor(((i + 0.5) / 3) * trapCandidates.length);
      const [tx, tz] = trapCandidates.splice(idx, 1)[0];
      if (traps.every(tr => Math.hypot(tr.px - tx, tr.pz - tz) > 3.2)) {
        const tm = M.createTrapMesh(biome.id);
        tm.position.set(tx, 0, tz);
        worldGroup.add(tm);
        traps.push({ px: tx, pz: tz, phase: i * 1.4, active: false, mesh: tm });
      }
    }

    // Spawn 3D Ambient Weather / Atmosphere Particles unique to this World!
    const wType = biome.weatherType || 'motes';
    const wCol = biome.weatherColor || 0xfef08a;
    const isFlatPetal = wType === 'petals';
    const ambGeom = isFlatPetal
      ? new THREE.BoxGeometry(0.16, 0.04, 0.12)
      : new THREE.BoxGeometry(0.11, 0.11, 0.11);
    const ambMat = new THREE.MeshBasicMaterial({ color: wCol, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 36; i++) {
      const pm = new THREE.Mesh(ambGeom, ambMat);
      const px = Math.random() * MAP_W;
      const py = 0.5 + Math.random() * 6.5;
      const pz = Math.random() * MAP_H;
      pm.position.set(px, py, pz);
      worldGroup.add(pm);
      ambientParticles.push({
        mesh: pm,
        phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 0.9,
        wType
      });
    }

    // Snap 3D Camera immediately to new world spawn so portal transitions feel crisp & instant!
    if (camera) {
      camera.position.set(
        hero.x + Math.sin(camYaw) * camZoom,
        camZoom * 0.92,
        hero.z + Math.cos(camYaw) * camZoom
      );
      camera.lookAt(hero.x, 0.75, hero.z);
    }

    CraftMath.Audio.startMusic('explore');
    CraftMath.UI.updateHUD();
    CraftMath.UI.showToast(t('toast_arrived', { name: I18n.biomeName(biome.id), tables: biome.tablesLabel }));
  }

  const SWORD_ARC_HEX = {
    wood: 0xd97706, stone: 0xcbd5e1, iron: 0xf8fafc,
    gold: 0xfacc15, diamond: 0x38bdf8, netherite: 0xc084fc
  };

  // 3-Beat Cinematic 3D Sword Finisher right in the 3D World!
  // Beat 1 (0..0.45s): Camera zooms in, Hero raises sword high & dashes/leaps toward mob
  // Beat 2 (0.45..1.05s): Giant glowing Cross-Slash X + expanding Ground Shockwave Ring + big sparks + screen shake!
  // Beat 3 (1.05..1.85s): Defeated mob launches high into the air spinning & explodes into voxel loot!
  function play3DSwordFinisher(targetMesh, tx, tz, isBoss, onDone) {
    const dx = tx - hero.x;
    const dz = tz - hero.z;
    const dist = Math.max(0.1, Math.hypot(dx, dz));
    hero.rotY = Math.atan2(dx, dz);
    hero.slashTimer = isBoss ? 2.0 : 1.75;

    const swordCol = SWORD_ARC_HEX[CraftMath.state.equippedSword] || 0x38bdf8;
    const arcScale = isBoss ? 2.4 : 1.75;

    // Cross-Slash Crescent Arcs (2 intersecting glowing rings!)
    const arcGeom = new THREE.RingGeometry(0.55, arcScale, 28, 1, -Math.PI * 0.5, Math.PI);
    const arcMat1 = new THREE.MeshBasicMaterial({ color: swordCol, side: THREE.DoubleSide, transparent: true, opacity: 0 });
    const arcMat2 = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0 });
    const slashArc1 = new THREE.Mesh(arcGeom, arcMat1);
    slashArc1.rotation.set(Math.PI * 0.35, hero.rotY, 0.45);
    slashArc1.position.set(tx, 1.15, tz);
    const slashArc2 = new THREE.Mesh(arcGeom, arcMat2);
    slashArc2.rotation.set(-Math.PI * 0.35, hero.rotY, -0.45);
    slashArc2.position.set(tx, 1.15, tz);
    dynGroup.add(slashArc1, slashArc2);

    // Expanding Golden Shockwave Ring on the ground!
    const shockGeom = new THREE.RingGeometry(0.3, 0.75, 28);
    shockGeom.rotateX(-Math.PI / 2);
    const shockMat = new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0 });
    const shockRing = new THREE.Mesh(shockGeom, shockMat);
    shockRing.position.set(tx, 0.08, tz);
    dynGroup.add(shockRing);

    CraftMath.Audio.jump();

    swordFinisher = {
      mesh: targetMesh,
      slashArc1,
      slashArc2,
      shockRing,
      swordCol,
      startHeroX: hero.x,
      startHeroZ: hero.z,
      dirX: dx / dist,
      dirZ: dz / dist,
      vx: (dx / dist) * (isBoss ? 4.4 : 5.4),
      vz: (dz / dist) * (isBoss ? 4.4 : 5.4),
      timer: 0,
      impactDone: false,
      maxTime: isBoss ? 2.05 : 1.75,
      startScale: targetMesh ? targetMesh.scale.x : 1,
      tx, tz, isBoss, onDone
    };
  }

  function spawnBurst3D(px, py, pz, colorHex, count = 14) {
    const geom = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geom, mat);
      m.position.set(px, py, pz);
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.6 + Math.random() * 2.4;
      dynGroup.add(m);
      particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 2.2 + Math.random() * 2.5,
        vz: Math.sin(ang) * spd,
        life: 0.65 + Math.random() * 0.3
      });
    }
  }

  function spawnMagneticDrops(px, pz, colors = [0x22c55e, 0x38bdf8, 0xa3e635, 0xeab308]) {
    const geom = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    colors.forEach((col, idx) => {
      const mat = new THREE.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: 0.35 });
      const m = new THREE.Mesh(geom, mat);
      m.position.set(px, 0.6, pz);
      dynGroup.add(m);
      const ang = (Math.PI * 2 * idx) / colors.length;
      magneticDrops.push({
        mesh: m,
        vx: Math.cos(ang) * 2.2,
        vy: 2.6,
        vz: Math.sin(ang) * 2.2,
        delay: 0.28 + idx * 0.06,
        age: 0
      });
    });
  }

  function triggerLevelUpFx(level) {
    spawnBurst3D(hero.x, 1.0, hero.z, 0xa3e635, 22);
    spawnBurst3D(hero.x, 1.2, hero.z, 0xfde047, 16);
    CraftMath.Audio.levelUp();
    CraftMath.Audio.cheer('levelup', CraftMath.state.heroName);
    rebuildHeroAndPet();
    CraftMath.UI.showToast(t('toast_levelup', { lvl: level }));
  }

  function getQuestState() {
    if (!biome || !biome.quest) return 'none';
    const state = CraftMath.state;
    if (state.completedQuests.includes(biome.quest.id)) return 'done';
    const prog = CraftMath.Data.getBiomeProgress(state, biome.id);
    return biome.quest.check(prog) ? 'ready' : 'active';
  }

  function checkGateUnlock() {
    if (gateUnlocked) return;
    const prog = CraftMath.Data.getBiomeProgress(CraftMath.state, biome.id);
    if (prog.defeatedMobs.length >= biome.requiredMobs) {
      gateUnlocked = true;
      gateMeshes.forEach(gm => worldGroup.remove(gm));
      gateMeshes = [];
      CraftMath.Audio.chestOpen();
      gateCoords.forEach(gc => spawnBurst3D(gc.x, 1.0, gc.z, 0xfacc15, 16));
      CraftMath.UI.showToast(t('toast_gate_open', { boss: boss.name }));
      CraftMath.UI.updateHUD();
    }
  }

  function findNearbyTarget() {
    let best = null;
    let bestDist = 1.6;

    const consider = (kind, obj, px, pz, label, maxD = 1.6) => {
      const d = Math.hypot(hero.x - px, hero.z - pz);
      if (d < maxD && d < bestDist) {
        bestDist = d;
        best = { kind, obj, px, pz, label };
      }
    };

    npcs.forEach(n => {
      let lbl = n.type === 'shop' ? t('interact_shop') : t('interact_talk', { name: n.name });
      if (n.type === 'guide' && getQuestState() === 'ready') lbl = t('interact_claim_quest', { name: n.name });
      consider('npc', n, n.x, n.z, lbl, 1.75);
    });
    chests.forEach(c => {
      if (!c.opened) consider('chest', c, c.px, c.pz, t('interact_chest'), 1.55);
    });
    ores.forEach(o => {
      if (!o.mined) consider('ore', o, o.px, o.pz, o.oreType === 'diamond' ? t('interact_ore_d') : t('interact_ore_e'), 1.55);
    });
    if (buried && !buried.dug) {
      consider('buried', buried, buried.px, buried.pz, t('interact_buried'), 1.55);
    }
    if (airdrop) {
      consider('airdrop', airdrop, airdrop.px, airdrop.pz, t('interact_airdrop'), 1.65);
    }
    if (ambushCreeper) {
      consider('ambush', ambushCreeper, ambushCreeper.px, ambushCreeper.pz, t('interact_ambush'), 2.2);
    }
    if (portal && portal.active) {
      consider('portal', portal, portal.px, portal.pz, t('interact_portal', { name: portal.nextBiomeName }), 1.75);
    }
    mobs.forEach(m => {
      if (!m.defeated) consider('mob', m, m.px, m.pz, t('interact_mob', { name: m.name }), 1.75);
    });
    if (boss && !boss.defeated && gateUnlocked) {
      consider('boss', boss, boss.px, boss.pz, t('interact_boss', { name: boss.name }), 2.3);
    }

    if (!best && !gateUnlocked && gateCoords.length > 0) {
      for (const gc of gateCoords) {
        if (Math.hypot(hero.x - gc.x, hero.z - gc.z) < 1.85) {
          const prog = CraftMath.Data.getBiomeProgress(CraftMath.state, biome.id);
          const left = Math.max(0, biome.requiredMobs - prog.defeatedMobs.length);
          best = { kind: 'gate', obj: null, px: gc.x, pz: gc.z, label: t('interact_gate_locked', { left }) };
          break;
        }
      }
    }
    return best;
  }

  function grantRewardsAndFx(px, pz, xpAmt, blockCount, rareBlocks = false) {
    const state = CraftMath.state;
    const Data = CraftMath.Data;
    const gainedBlocks = Data.grantBuildBlocks(state, blockCount, rareBlocks);
    const lvlRes = Data.addXp(state, xpAmt);
    const dropColors = [0xa3e635, 0x22c55e, 0x38bdf8, ...gainedBlocks.map(b => b.color)];
    spawnMagneticDrops(px, pz, dropColors);
    if (lvlRes.leveledUp) setTimeout(() => triggerLevelUpFx(lvlRes.level), 500);
    const unlocked = Data.checkAchievements(state);
    unlocked.forEach(a => CraftMath.UI.showAchievementToast(a));
    CraftMath.UI.updateHUD();
  }

  function triggerInteract(target) {
    const act = target || nearbyTarget;
    if (!act || paused) return;
    clickTarget = null;

    if (act.kind === 'gate') {
      CraftMath.Audio.wrong();
      CraftMath.UI.showToast(act.label);
      return;
    }

    if (act.kind === 'npc') {
      CraftMath.Audio.click();
      if (act.obj.type === 'shop') {
        CraftMath.UI.openShop();
      } else {
        const qState = getQuestState();
        CraftMath.UI.openGuideDialog(biome, qState, () => {
          const state = CraftMath.state;
          const q = biome.quest;
          if (!state.completedQuests.includes(q.id)) {
            state.completedQuests.push(q.id);
            state.emeralds += q.rewardE;
            state.diamonds += q.rewardD;
            Object.entries(q.rewardBlocks || {}).forEach(([bk, cnt]) => {
              state.blocks[bk] = (state.blocks[bk] || 0) + cnt;
            });
            const lvlRes = CraftMath.Data.addXp(state, q.rewardXp);
            CraftMath.Data.persistSave(state);
            CraftMath.Audio.victory();
            spawnMagneticDrops(act.obj.x, act.obj.z, [0xfde047, 0x38bdf8, 0x22c55e, 0xa3e635]);
            if (lvlRes.leveledUp) setTimeout(() => triggerLevelUpFx(lvlRes.level), 450);
            const unlocked = CraftMath.Data.checkAchievements(state);
            unlocked.forEach(a => CraftMath.UI.showAchievementToast(a));
            CraftMath.UI.updateHUD();
            CraftMath.UI.showToast(t('toast_quest_done', { title: CraftMath.I18n.biomeQuestTitle(biome.id) }));
          }
        });
      }
      return;
    }

    if (act.kind === 'chest') {
      CraftMath.Battle.startChestChallenge(act.obj, biome, () => {
        act.obj.opened = true;
        dynGroup.remove(act.obj.mesh);
        act.obj.mesh = CraftMath.Models3D.createChestMesh(true);
        act.obj.mesh.position.set(act.obj.px, 0, act.obj.pz);
        dynGroup.add(act.obj.mesh);
        const prog = CraftMath.Data.getBiomeProgress(CraftMath.state, biome.id);
        if (!prog.openedChests.includes(act.obj.id)) prog.openedChests.push(act.obj.id);
        CraftMath.Data.persistSave(CraftMath.state);
        spawnBurst3D(act.obj.px, 0.7, act.obj.pz, 0xfde047, 18);
        grantRewardsAndFx(act.obj.px, act.obj.pz, 22, 3, true);
      });
      return;
    }

    if (act.kind === 'ore') {
      CraftMath.Battle.startOreChallenge(act.obj, biome, () => {
        act.obj.mined = true;
        dynGroup.remove(act.obj.mesh);
        act.obj.mesh = CraftMath.Models3D.createOreMesh(act.obj.oreType, true);
        act.obj.mesh.position.set(act.obj.px, 0, act.obj.pz);
        dynGroup.add(act.obj.mesh);
        const prog = CraftMath.Data.getBiomeProgress(CraftMath.state, biome.id);
        if (!prog.minedOres.includes(act.obj.id)) prog.minedOres.push(act.obj.id);
        CraftMath.Data.persistSave(CraftMath.state);
        spawnBurst3D(act.obj.px, 0.7, act.obj.pz, act.obj.oreType === 'diamond' ? 0x38bdf8 : 0x22c55e, 18);
        grantRewardsAndFx(act.obj.px, act.obj.pz, 18, 2, act.obj.oreType === 'diamond');
      });
      return;
    }

    if (act.kind === 'buried') {
      CraftMath.Battle.startBuriedTreasureChallenge(act.obj, biome, () => {
        act.obj.dug = true;
        dynGroup.remove(act.obj.mesh);
        act.obj.mesh = CraftMath.Models3D.createBuriedXMesh(true);
        act.obj.mesh.position.set(act.obj.px, 0, act.obj.pz);
        dynGroup.add(act.obj.mesh);
        const state = CraftMath.state;
        if (!state.dugTreasures.includes(act.obj.id)) state.dugTreasures.push(act.obj.id);
        CraftMath.Data.persistSave(state);
        spawnBurst3D(act.obj.px, 0.5, act.obj.pz, 0xfde047, 24);
        grantRewardsAndFx(act.obj.px, act.obj.pz, 35, 4, true);
      });
      return;
    }

    if (act.kind === 'airdrop') {
      const dropPos = { x: act.obj.px, z: act.obj.pz };
      CraftMath.Battle.startAirdropChallenge(biome, () => {
        if (airdrop && airdrop.mesh) dynGroup.remove(airdrop.mesh);
        airdrop = null;
        airdropCooldown = 42;
        spawnBurst3D(dropPos.x, 1.0, dropPos.z, 0x38bdf8, 26);
        grantRewardsAndFx(dropPos.x, dropPos.z, 40, 4, true);
      });
      return;
    }

    if (act.kind === 'ambush' && ambushCreeper) {
      const targetCreeper = ambushCreeper;
      const cPos = { x: targetCreeper.px, z: targetCreeper.pz };
      CraftMath.Battle.startMobBattle(
        { id: 'ambush_creeper', kind: 'creeper', name: 'الكريبر المتفجر 💣', hp: 2, rewardE: 15, rewardD: 2 },
        biome,
        false,
        () => {
          ambushCreeper = null;
          ambushCooldown = 28;
          play3DSwordFinisher(targetCreeper.mesh, cPos.x, cPos.z, false, () => {
            if (targetCreeper.mesh) dynGroup.remove(targetCreeper.mesh);
            spawnBurst3D(cPos.x, 0.9, cPos.z, 0x4ade80, 24);
            grantRewardsAndFx(cPos.x, cPos.z, 25, 2, true);
          });
        }
      );
      return;
    }

    if (act.kind === 'portal') {
      const destId = act.obj && act.obj.nextBiomeId;
      if (!destId) return;
      if (!CraftMath.state.unlockedBiomes.includes(destId)) {
        CraftMath.state.unlockedBiomes.push(destId);
        CraftMath.Data.persistSave(CraftMath.state);
      }
      CraftMath.Audio.portalWarp();
      loadBiome(destId);
      spawnBurst3D(hero.x, 1.0, hero.z, 0xc084fc, 28);
      return;
    }

    if (act.kind === 'mob') {
      CraftMath.Battle.startMobBattle(act.obj, biome, false, () => {
        act.obj.defeated = true;
        const state = CraftMath.state;
        state.totalMobsDefeated = (state.totalMobsDefeated || 0) + 1;
        const prog = CraftMath.Data.getBiomeProgress(state, biome.id);
        if (!prog.defeatedMobs.includes(act.obj.id)) prog.defeatedMobs.push(act.obj.id);
        CraftMath.Data.persistSave(state);

        play3DSwordFinisher(act.obj.mesh, act.obj.px, act.obj.pz, false, () => {
          act.obj.mesh.visible = false;
          spawnBurst3D(act.obj.px, 0.9, act.obj.pz, 0x4ade80, 22);
          checkGateUnlock();
          grantRewardsAndFx(act.obj.px, act.obj.pz, 26, 2, false);
        });
      });
      return;
    }

    if (act.kind === 'boss') {
      CraftMath.Audio.bossRoar();
      CraftMath.Audio.startMusic('boss');
      CraftMath.Battle.startMobBattle(act.obj, biome, true, () => {
        CraftMath.Audio.startMusic('explore');
        act.obj.defeated = true;
        const state = CraftMath.state;
        state.totalMobsDefeated = (state.totalMobsDefeated || 0) + 1;
        state.blocks.trophy = (state.blocks.trophy || 0) + 1;
        if (!state.defeatedBosses.includes(biome.id)) state.defeatedBosses.push(biome.id);
        if (portal) {
          portal.active = true;
          portal.mesh.visible = true;
        }
        if (biome.id === 'end' && !state.ownedPets.includes('baby_dragon')) {
          state.ownedPets.push('baby_dragon');
          state.activePet = 'baby_dragon';
          rebuildHeroAndPet();
        }
        const nextBiome = CraftMath.Data.BIOMES[biome.index + 1];
        if (nextBiome && !state.unlockedBiomes.includes(nextBiome.id)) {
          state.unlockedBiomes.push(nextBiome.id);
        }
        CraftMath.Data.persistSave(state);

        play3DSwordFinisher(act.obj.mesh, act.obj.px, act.obj.pz, true, () => {
          act.obj.mesh.visible = false;
          spawnBurst3D(act.obj.px, 1.4, act.obj.pz, 0xfde047, 38);
          grantRewardsAndFx(act.obj.px, act.obj.pz, 75, 5, true);
          CraftMath.Audio.cheer('victory', state.heroName);
          CraftMath.UI.showVictoryModal(
            t('victory_boss_title', { boss: boss.name }),
            boss.victoryMsg,
            { emeralds: boss.rewardE, diamonds: boss.rewardD, blocks: 5, trophy: 1 },
            nextBiome ? nextBiome.id : null
          );
        });
      });
    }
  }

  function respawnHeroSafe(customMsg = null) {
    const sp = (biome && biome.heroSpawn) || { x: 3.5, z: 7.5 };
    hero.x = sp.x;
    hero.y = 0;
    hero.vy = 0;
    hero.onGround = true;
    hero.z = sp.z;
    lastSafePos = { x: sp.x, z: sp.z };
    heroFalling = false;
    invulnTimer = 2.0;
    pet.x = sp.x - 0.9;
    pet.z = sp.z + 0.3;
    clickTarget = null;
    if (ambushCreeper) {
      dynGroup.remove(ambushCreeper.mesh);
      ambushCreeper = null;
      ambushCooldown = 22;
    }
    CraftMath.state.hp = CraftMath.Data.getMaxHp(CraftMath.state);
    CraftMath.Data.persistSave(CraftMath.state);
    CraftMath.UI.updateHUD();
    CraftMath.UI.showToast(customMsg || t('toast_respawn'));
  }

  function updateLighting(time) {
    if (!biome) return;
    const isDarkBiome = !!biome.isDark || biome.id === 'nether' || biome.id === 'end' || biome.id === 'crystal';
    let nightFactor = 0;
    if (!isDarkBiome) {
      if (dayTime >= 0.5 && dayTime < 0.65) nightFactor = (dayTime - 0.5) / 0.15;
      else if (dayTime >= 0.65 && dayTime < 0.88) nightFactor = 1;
      else if (dayTime >= 0.88) nightFactor = (1 - dayTime) / 0.12;
    }

    const [dayHex, nightHex] = biome.skyColors || [0x60a5fa, 0x0f172a];
    const sky = new THREE.Color(dayHex).lerp(new THREE.Color(nightHex), nightFactor);
    scene.background = sky;
    scene.fog.color.copy(sky);

    sunLight.intensity = isDarkBiome ? 0.85 : 1.15 - nightFactor * 0.72;
    hemiLight.intensity = isDarkBiome ? 0.65 : 0.78 - nightFactor * 0.36;

    const torchStrength = isDarkBiome ? 1.4 : nightFactor * 1.9;
    const flick = Math.sin(time * 0.015) * 0.18;
    torchLights.forEach((pl, i) => {
      pl.intensity = Math.max(0, torchStrength + (i % 2 === 0 ? flick : -flick));
    });
    heroLight.intensity = isDarkBiome ? 0.9 : nightFactor * 1.5;
    heroLight.position.set(hero.x, 1.8, hero.z);

    // Flicker torch flames
    torchMeshes.forEach((tm, i) => {
      if (tm.userData.flame) {
        const s = 0.9 + Math.sin(time * 0.014 + i) * 0.16;
        tm.userData.flame.scale.set(s, s, s);
      }
    });
  }

  function triggerHeroJump() {
    if (paused || !hero.onGround) return;
    hero.vy = 6.6;
    hero.onGround = false;
    CraftMath.Audio.jump();
    spawnBurst3D(hero.x, 0.15, hero.z, 0xe2e8f0, 6);
    // Pet does an excited little hop right after the hero!
    if (pet.y <= 0.02) pet.vy = 5.2;
  }

  function update(dt, time) {
    if (paused || !biome) return;

    dayTime = (dayTime + dt / 140) % 1;
    camYaw += (targetCamYaw - camYaw) * Math.min(1, dt * 8);
    if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (hero.slashTimer > 0) hero.slashTimer = Math.max(0, hero.slashTimer - dt);

    // Animate 3-Beat Cinematic 3D Sword Finisher!
    if (swordFinisher) {
      const sf = swordFinisher;
      sf.timer += dt;
      const t = sf.timer;

      // Beat 1 (0..0.42s): Hero leaps forward with sword raised high!
      if (t < 0.42) {
        const p = t / 0.42;
        hero.y = Math.sin(p * Math.PI) * 0.85;
        const stepFwd = 0.65 * dt;
        if (canMoveTo(hero.x + sf.dirX * stepFwd, hero.z + sf.dirZ * stepFwd, false)) {
          hero.x += sf.dirX * stepFwd;
          hero.z += sf.dirZ * stepFwd;
        }
      } else {
        hero.y = Math.max(0, hero.y - 6 * dt);
      }

      // Beat 2 (0.42s): MASSIVE IMPACT SLASH + SHOCKWAVE + CAMERA SHAKE!
      if (t >= 0.42 && !sf.impactDone) {
        sf.impactDone = true;
        shakeTimer = sf.isBoss ? 0.65 : 0.48;
        CraftMath.Audio.swordHit();
        setTimeout(() => CraftMath.Audio.critHit(), 110);
        setTimeout(() => CraftMath.Audio.explosion(), 220);
        spawnBurst3D(sf.tx, 1.1, sf.tz, sf.swordCol, sf.isBoss ? 34 : 24);
        spawnBurst3D(sf.tx, 1.2, sf.tz, 0xffffff, 16);
      }

      if (t >= 0.42 && t < 1.15) {
        const ip = (t - 0.42) / 0.73;
        sf.slashArc1.material.opacity = Math.max(0, 1 - ip);
        sf.slashArc1.rotation.z += dt * 12;
        sf.slashArc1.scale.setScalar(1 + ip * 0.9);
        sf.slashArc2.material.opacity = Math.max(0, 1 - ip * 0.9);
        sf.slashArc2.rotation.z -= dt * 12;
        sf.slashArc2.scale.setScalar(1 + ip * 0.9);

        sf.shockRing.material.opacity = Math.max(0, 0.95 - ip);
        sf.shockRing.scale.setScalar(1 + ip * (sf.isBoss ? 5.5 : 4.0));

        // Enemy freezes & violently trembles on impact (Hit-Stop!)
        if (sf.mesh && t < 0.72) {
          sf.mesh.position.x = sf.tx + (Math.random() - 0.5) * 0.3;
          sf.mesh.position.z = sf.tz + (Math.random() - 0.5) * 0.3;
          sf.mesh.visible = Math.floor(time / 55) % 2 === 0;
        }
      }

      // Beat 3 (0.72s..maxTime): Enemy launches high into the air spinning & explodes!
      if (t >= 0.72 && sf.mesh) {
        sf.mesh.visible = true;
        const fp = Math.min(1, (t - 0.72) / (sf.maxTime - 0.72));
        sf.mesh.position.x += sf.vx * dt;
        sf.mesh.position.z += sf.vz * dt;
        sf.mesh.position.y = Math.sin(fp * Math.PI) * (sf.isBoss ? 2.8 : 2.2);
        sf.mesh.rotation.z = fp * 5.2;
        sf.mesh.rotation.x = fp * 3.1;
        sf.mesh.scale.setScalar(Math.max(0.05, sf.startScale * (1 - fp * 0.85)));
      }

      if (t >= sf.maxTime) {
        dynGroup.remove(sf.slashArc1, sf.slashArc2, sf.shockRing);
        hero.y = 0;
        hero.onGround = true;
        const cb = sf.onDone;
        swordFinisher = null;
        if (cb) cb();
      }
    }

    // Handle active Water / Lava / Void Fall animation!
    if (heroFalling) {
      fallTimer -= dt;
      hero.y -= 7.5 * dt;
      if (hero.mesh) hero.mesh.position.set(hero.x, hero.y, hero.z);
      if (fallTimer <= 0) {
        heroFalling = false;
        hero.x = lastSafePos.x;
        hero.z = lastSafePos.z;
        hero.y = 0.6;
        hero.vy = 0;
        hero.onGround = false;
        clickTarget = null;
        const msg = biome.id === 'nether'
          ? t('toast_fall_lava')
          : biome.id === 'end'
            ? t('toast_fall_void')
            : biome.id === 'sky'
              ? t('toast_fall_clouds')
              : t('toast_fall_water');
        damageHeroInWorld(msg);
      }
      updateLighting(time);
      return;
    }

    // Input (camera-relative!)
    let ix = 0;
    let iz = 0;
    if (keys['ArrowUp'] || keys['KeyW']) iz -= 1;
    if (keys['ArrowDown'] || keys['KeyS']) iz += 1;
    if (keys['ArrowLeft'] || keys['KeyA']) ix -= 1;
    if (keys['ArrowRight'] || keys['KeyD']) ix += 1;
    if (keys['KeyQ']) targetCamYaw -= dt * 1.6;
    if (keys['KeyR']) targetCamYaw += dt * 1.6;

    if (Math.abs(joyVec.x) > 0.1 || Math.abs(joyVec.y) > 0.1) {
      ix = joyVec.x;
      iz = joyVec.y;
      clickTarget = null;
    }

    let wx = 0;
    let wz = 0;
    if (ix !== 0 || iz !== 0) {
      clickTarget = null;
      const cos = Math.cos(camYaw);
      const sin = Math.sin(camYaw);
      wx = ix * cos + iz * sin;
      wz = -ix * sin + iz * cos;
    } else if (clickTarget) {
      const cdx = clickTarget.x - hero.x;
      const cdz = clickTarget.z - hero.z;
      const dist = Math.hypot(cdx, cdz);
      if (dist < 0.2) {
        clickTarget = null;
      } else {
        wx = cdx / dist;
        wz = cdz / dist;
      }
    }

    if (clickMarker) {
      clickMarker.visible = !!clickTarget;
      if (clickTarget) {
        clickMarker.position.set(clickTarget.x, 0.05, clickTarget.z);
        clickMarker.rotation.z = time * 0.004;
      }
    }

    const mag = Math.hypot(wx, wz);
    if (mag > 0.01) {
      const nx = wx / Math.max(1, mag);
      const nz = wz / Math.max(1, mag);
      const sx = nx * hero.speed * dt;
      const sz = nz * hero.speed * dt;
      // Hero CAN step off edges into Water/Lava/Void (allowFallWater = true)!
      if (canMoveTo(hero.x + sx, hero.z, true)) hero.x += sx;
      if (canMoveTo(hero.x, hero.z + sz, true)) hero.z += sz;

      hero.rotY = Math.atan2(nx, nz);
      hero.walkPhase += dt * 11;
      stepTimer += dt;
      if (stepTimer > 0.34) {
        stepTimer = 0;
        CraftMath.Audio.step();
      }
    } else {
      hero.walkPhase = 0;
    }

    // Check current tile under Hero: save lastSafePos OR trigger real Water/Lava/Void fall!
    const curTx = Math.floor(hero.x);
    const curTz = Math.floor(hero.z);
    const underCh = biome.map[curTz] && biome.map[curTz][curTx];
    if (underCh === 'W' && hero.y <= 0.12 && hero.vy <= 0) {
      heroFalling = true;
      fallTimer = 0.55;
      CraftMath.Audio.fallSplash();
      const splashCol = biome.id === 'nether'
        ? 0xf97316
        : biome.id === 'end'
          ? 0xa855f7
          : biome.id === 'sky'
            ? 0xf8fafc
            : biome.id === 'crystal'
              ? 0xe879f9
              : 0x38bdf8;
      spawnBurst3D(hero.x, 0.1, hero.z, splashCol, 18);
      return;
    } else if (underCh && underCh !== 'W' && hero.onGround) {
      lastSafePos = { x: hero.x, z: hero.z };
    }

    // Hero Jump Physics (gravity & landing dust!)
    if (!hero.onGround || hero.vy > 0) {
      hero.y += hero.vy * dt;
      hero.vy -= 18.5 * dt;
      if (hero.y <= 0) {
        hero.y = 0;
        hero.vy = 0;
        hero.onGround = true;
        CraftMath.Audio.land();
        spawnBurst3D(hero.x, 0.1, hero.z, 0xcbd5e1, 5);
      }
    }

    // Update Hero 3D mesh, invulnerability blink & limb swing
    if (hero.mesh) {
      const bob = hero.onGround ? Math.abs(Math.sin(hero.walkPhase)) * 0.08 : 0;
      hero.mesh.position.set(hero.x, hero.y + bob, hero.z);
      hero.mesh.rotation.y = hero.rotY;
      hero.mesh.visible = invulnTimer <= 0 || Math.floor(time / 90) % 2 === 0;
      const a = hero.mesh.userData.anim;
      if (a) {
        const sw = hero.onGround ? Math.sin(hero.walkPhase) * 0.55 : 0.35;
        a.legL.rotation.x = sw;
        a.legR.rotation.x = -sw;
        a.armL.rotation.x = hero.onGround ? -sw * 0.7 : -0.8;
        if (swordFinisher) {
          // Dramatic wind-up (arm raised high above head) then massive downward chop!
          if (swordFinisher.timer < 0.42) {
            const wp = swordFinisher.timer / 0.42;
            a.armR.rotation.x = -2.85 * wp;
            a.armR.rotation.z = -0.35 * wp;
          } else if (swordFinisher.timer < 1.1) {
            const cp = Math.min(1, (swordFinisher.timer - 0.42) / 0.22);
            a.armR.rotation.x = -2.85 + 3.9 * cp;
            a.armR.rotation.z = 0.85 * cp;
          } else {
            a.armR.rotation.x = 0.4;
            a.armR.rotation.z = 0.2;
          }
        } else {
          a.armR.rotation.x = hero.onGround ? sw * 0.5 : -0.6;
          a.armR.rotation.z = 0;
        }
      }
    }

    // Pet smooth 3D follow, hop & animation
    if (pet.y > 0 || pet.vy > 0) {
      pet.y += pet.vy * dt;
      pet.vy -= 18.5 * dt;
      if (pet.y < 0) { pet.y = 0; pet.vy = 0; }
    }
    const pdx = hero.x - pet.x;
    const pdz = hero.z - pet.z;
    const pdist = Math.hypot(pdx, pdz);
    if (pdist > 1.05) {
      const spd = Math.min(hero.speed * 1.08, (pdist - 0.85) * 4.2);
      pet.x += (pdx / pdist) * spd * dt;
      pet.z += (pdz / pdist) * spd * dt;
      pet.rotY = Math.atan2(pdx, pdz);
      pet.walkPhase += dt * 13;
    } else {
      pet.walkPhase = 0;
    }
    if (pet.mesh) {
      pet.mesh.position.set(pet.x, pet.y + Math.abs(Math.sin(pet.walkPhase)) * 0.09, pet.z);
      pet.mesh.rotation.y = pet.rotY;
      const pa = pet.mesh.userData.anim;
      if (pa) {
        if (pa.tail) pa.tail.rotation.y = Math.sin(time * 0.012) * 0.45;
        if (pa.hoverBody) pa.hoverBody.position.y = 1.1 + Math.sin(time * 0.006) * 0.16;
        if (pa.wingL && pa.wingR) {
          const fl = Math.sin(time * 0.018) * 0.55;
          pa.wingL.rotation.z = fl;
          pa.wingR.rotation.z = -fl;
        }
      }
    }

    // Guide Quest Badge visibility
    const qState = getQuestState();
    npcs.forEach(n => {
      if (n.questBadge) {
        n.questBadge.visible = qState !== 'done';
        n.questBadge.position.y = 2.6 + Math.sin(time * 0.006) * 0.14;
      }
    });

    // Roaming 3D Mobs (actively chase Hero when he gets close!)
    mobs.forEach(m => {
      if (m.defeated) return;
      const distHero = Math.hypot(hero.x - m.px, hero.z - m.pz);
      if (distHero < 4.2 && distHero > 0.4) {
        // Chase the hero!
        m.vx = ((hero.x - m.px) / distHero) * 1.65;
        m.vz = ((hero.z - m.pz) / distHero) * 1.65;
      } else {
        m.aiTimer -= dt;
        if (m.aiTimer <= 0) {
          m.aiTimer = 1.4 + Math.random() * 2;
          if (Math.random() < 0.45) {
            m.vx = 0;
            m.vz = 0;
          } else {
            const ang = Math.random() * Math.PI * 2;
            m.vx = Math.cos(ang) * 0.85;
            m.vz = Math.sin(ang) * 0.85;
          }
        }
      }
      const nx = m.px + m.vx * dt;
      const nz = m.pz + m.vz * dt;
      const maxRange = distHero < 4.2 ? 3.2 : 1.4;
      if (Math.hypot(nx - m.homeX, nz - m.homeZ) < maxRange && canMoveTo(nx, nz, false)) {
        m.px = nx;
        m.pz = nz;
      } else {
        m.vx = -m.vx;
        m.vz = -m.vz;
      }
      m.mesh.position.set(m.px, Math.abs(Math.sin(time * 0.005 + m.homeX)) * 0.12, m.pz);
      if (Math.abs(m.vx) > 0.05 || Math.abs(m.vz) > 0.05) {
        m.mesh.rotation.y = Math.atan2(m.vx, m.vz);
      }
      if (m.mesh.userData.anim) {
        if (m.mesh.userData.anim.spinGroup) {
          m.mesh.userData.anim.spinGroup.rotation.y = time * 0.004;
        }
        if (m.mesh.userData.anim.hoverBody) {
          const baseY = m.mesh.userData.anim.hoverBaseY !== undefined ? m.mesh.userData.anim.hoverBaseY : 0.85;
          m.mesh.userData.anim.hoverBody.position.y = baseY + Math.sin(time * 0.005 + m.homeX) * 0.16;
        }
      }
      if (Math.hypot(hero.x - m.px, hero.z - m.pz) < 0.65) {
        triggerInteract({ kind: 'mob', obj: m, px: m.px, pz: m.pz });
      }
    });

    // Pulsing 3D Jumpable Traps!
    traps.forEach(tr => {
      const cycle = ((time * 0.001 + tr.phase) % 4.4);
      tr.active = cycle < 2.2;
      if (tr.mesh && tr.mesh.userData.spikes) {
        tr.mesh.userData.spikes.position.y = tr.active ? 0 : -0.34;
        tr.mesh.userData.spikes.visible = tr.active;
      }
      if (tr.active && hero.y <= 0.32 && Math.hypot(hero.x - tr.px, hero.z - tr.pz) < 0.56) {
        CraftMath.Audio.hurt();
        spawnBurst3D(hero.x, 0.5, hero.z, 0xef4444, 14);
        const ang = Math.atan2(hero.z - tr.pz, hero.x - tr.px);
        damageHeroInWorld(t('toast_trap_hit'), Math.cos(ang) * 0.85, Math.sin(ang) * 0.85);
      }
    });

    // 💣 Wild Ambush Creeper (Chases Hero, Hisses "Tsssss!" & Explodes unless dodged, fought with E, or scared off by Cat!)
    if (ambushCreeper) {
      const ac = ambushCreeper;
      ac.life -= dt;
      const dx = hero.x - ac.px;
      const dz = hero.z - ac.pz;
      const dist = Math.hypot(dx, dz);
      const hasCat = CraftMath.state.activePet === 'cat';

      if (hasCat && dist < 5.5) {
        if (!ac.scaredToast) {
          ac.scaredToast = true;
          CraftMath.UI.showToast(t('toast_creeper_cat'));
        }
        const rx = ac.px - (dx / Math.max(0.1, dist)) * 3.2 * dt;
        const rz = ac.pz - (dz / Math.max(0.1, dist)) * 3.2 * dt;
        if (canMoveTo(rx, rz, false)) { ac.px = rx; ac.pz = rz; }
        ac.mesh.rotation.y = Math.atan2(-dx, -dz);
        ac.fuse = 0;
      } else if (ac.fuse > 0) {
        ac.fuse -= dt;
        const swell = 1 + (1.6 - Math.max(0, ac.fuse)) * 0.28;
        ac.mesh.scale.set(swell, swell, swell);
        ac.mesh.visible = Math.floor(time / 70) % 2 === 0;
        if (dist > 3.1) {
          ac.fuse = 0;
          ac.mesh.scale.setScalar(1);
          ac.mesh.visible = true;
        } else if (ac.fuse <= 0) {
          CraftMath.Audio.explosion();
          spawnBurst3D(ac.px, 0.8, ac.pz, 0x4ade80, 26);
          spawnBurst3D(ac.px, 1.0, ac.pz, 0xf97316, 20);
          dynGroup.remove(ac.mesh);
          ambushCreeper = null;
          ambushCooldown = 26;
          if (dist < 2.6 && hero.y < 1.1) {
            damageHeroInWorld(t('toast_creeper_boom'), (dx / Math.max(0.1, dist)) * 1.1, (dz / Math.max(0.1, dist)) * 1.1);
          } else {
            shakeTimer = 0.3;
            CraftMath.UI.showToast(t('toast_creeper_dodge'));
          }
        }
      } else {
        if (dist > 0.6) {
          const nx = ac.px + (dx / dist) * 2.45 * dt;
          const nz = ac.pz + (dz / dist) * 2.45 * dt;
          if (canMoveTo(nx, ac.pz, false)) ac.px = nx;
          if (canMoveTo(ac.px, nz, false)) ac.pz = nz;
          ac.mesh.rotation.y = Math.atan2(dx, dz);
        }
        if (dist < 1.65) {
          ac.fuse = 1.65;
          CraftMath.Audio.creeperHiss();
          CraftMath.UI.showToast(t('toast_creeper_hiss'));
        }
      }

      if (ambushCreeper) {
        ac.mesh.position.set(ac.px, Math.abs(Math.sin(time * 0.012)) * 0.14, ac.pz);
        if (ac.life <= 0) {
          dynGroup.remove(ac.mesh);
          ambushCreeper = null;
          ambushCooldown = 24;
        }
      }
    } else {
      ambushCooldown -= dt;
      const sp = biome.heroSpawn || { x: 3.5, z: 7.5 };
      if (ambushCooldown <= 0 && Math.hypot(hero.x - sp.x, hero.z - sp.z) > 2.2) {
        // Spawn an Ambush Creeper on a walkable tile ~4.5-6.5 blocks from Hero!
        const spots = [];
        for (let sz = 2; sz < MAP_H - 2; sz++) {
          for (let sx = 2; sx < MAP_W - 2; sx++) {
            const ch = biome.map[sz][sx];
            const d = Math.hypot(sx + 0.5 - hero.x, sz + 0.5 - hero.z);
            if ((ch === '.' || ch === 'P') && d > 4.2 && d < 7.2) spots.push([sx + 0.5, sz + 0.5]);
          }
        }
        if (spots.length > 0) {
          const [cx, cz] = spots[Math.floor(Math.random() * spots.length)];
          const cm = CraftMath.Models3D.createMobMesh('creeper', false);
          cm.position.set(cx, 0, cz);
          const lbl = CraftMath.Models3D.createNameLabel(t('tag_ambush'), '#4ade80');
          lbl.position.set(0, 2.05, 0);
          cm.add(lbl);
          dynGroup.add(cm);
          ambushCreeper = { px: cx, pz: cz, fuse: 0, life: 22, scaredToast: false, mesh: cm };
          CraftMath.Audio.creeperHiss();
          CraftMath.UI.showToast(t('toast_creeper_spawn'));
        } else {
          ambushCooldown = 10;
        }
      }
    }

    // Boss animations & proximity fight
    if (boss && !boss.defeated) {
      const ba = boss.mesh.userData.anim;
      if (ba) {
        if (ba.spinGroup) ba.spinGroup.rotation.y = time * 0.005;
        if (ba.hoverBody) {
          const baseY = ba.hoverBaseY !== undefined ? ba.hoverBaseY : 1.4;
          ba.hoverBody.position.y = baseY + Math.sin(time * 0.004) * 0.22;
        }
        if (ba.wingL && ba.wingR) {
          const fl = Math.sin(time * 0.009) * 0.48;
          ba.wingL.rotation.z = fl;
          ba.wingR.rotation.z = -fl;
        }
      }
      if (gateUnlocked && Math.hypot(hero.x - boss.px, hero.z - boss.pz) < 1.2) {
        triggerInteract({ kind: 'boss', obj: boss, px: boss.px, pz: boss.pz });
      }
    }

    // Portal & End Crystal landmark animations (+ walk-through portal auto-warp!)
    if (portal && portal.active) {
      if (portal.mesh && portal.mesh.userData.core) {
        portal.mesh.userData.core.material.opacity = 0.65 + Math.sin(time * 0.007) * 0.22;
      }
      if (!swordFinisher && invulnTimer <= 0.1 && Math.hypot(hero.x - portal.px, hero.z - portal.pz) < 0.72) {
        triggerInteract({ kind: 'portal', obj: portal, px: portal.px, pz: portal.pz });
        return;
      }
    }
    landmarkMeshes.forEach(lm => {
      if (lm.userData.crystal) {
        const baseY = lm.userData.crystalBaseY || 5.05;
        lm.userData.crystal.rotation.y = time * 0.0025;
        lm.userData.crystal.position.y = baseY + Math.sin(time * 0.005) * 0.22;
      }
    });

    // Animate 3D Ambient Weather / Atmosphere Particles!
    for (let i = 0; i < ambientParticles.length; i++) {
      const ap = ambientParticles[i];
      const m = ap.mesh;
      const wt = ap.wType;
      if (wt === 'petals' || wt === 'snow') {
        m.position.y -= dt * (wt === 'snow' ? 1.5 : 0.9) * ap.speed;
        m.position.x += Math.sin(time * 0.002 + ap.phase) * dt * 0.85;
        m.position.z += Math.cos(time * 0.0018 + ap.phase) * dt * 0.55;
        m.rotation.x += dt * 1.4;
        m.rotation.y += dt * 1.8;
        if (m.position.y < 0.2) {
          m.position.y = 6.5 + Math.random() * 1.5;
          m.position.x = Math.random() * MAP_W;
          m.position.z = Math.random() * MAP_H;
        }
      } else if (wt === 'embers' || wt === 'bubbles' || wt === 'void_sparks') {
        m.position.y += dt * (wt === 'bubbles' ? 1.2 : 1.0) * ap.speed;
        m.position.x += Math.sin(time * 0.003 + ap.phase) * dt * 0.45;
        m.rotation.y += dt * 2.0;
        if (m.position.y > 7.2) {
          m.position.y = 0.25;
          m.position.x = Math.random() * MAP_W;
          m.position.z = Math.random() * MAP_H;
        }
      } else if (wt === 'sand') {
        m.position.x += dt * 2.2 * ap.speed;
        m.position.y += Math.sin(time * 0.004 + ap.phase) * dt * 0.25;
        if (m.position.x > MAP_W) m.position.x = 0.2;
      } else {
        // Fireflies, crystal sparkles, sky stars, sun motes — gentle bobbing & twinkling!
        m.position.y += Math.sin(time * 0.003 + ap.phase) * dt * 0.5;
        m.position.x += Math.cos(time * 0.002 + ap.phase) * dt * 0.35;
        m.rotation.y += dt * 1.6;
        const sc = 0.75 + Math.sin(time * 0.006 + ap.phase) * 0.35;
        m.scale.setScalar(sc);
      }
    }

    // Parachute Airdrop spawner & bobbing (dynamically picks walkable tile in current biome!)
    if (airdrop) {
      airdrop.ttl -= dt;
      airdrop.mesh.position.y = Math.max(0, airdrop.mesh.position.y - dt * 2.2) + Math.sin(time * 0.006) * 0.06;
      airdrop.mesh.rotation.y = time * 0.0015;
      if (airdrop.ttl <= 0) {
        dynGroup.remove(airdrop.mesh);
        airdrop = null;
        airdropCooldown = 40;
        CraftMath.UI.showToast(t('toast_airdrop_gone'));
      }
    } else {
      airdropCooldown -= dt;
      if (airdropCooldown <= 0) {
        const spots = [];
        for (let sz = 2; sz < MAP_H - 2; sz++) {
          for (let sx = 2; sx < MAP_W - 2; sx++) {
            const ch = biome.map[sz][sx];
            if ((ch === '.' || ch === 'P') && Math.hypot(sx + 0.5 - hero.x, sz + 0.5 - hero.z) > 3.5) {
              spots.push([sx, sz]);
            }
          }
        }
        const pick = spots[Math.floor(Math.random() * spots.length)] || [Math.floor(hero.x), Math.floor(hero.z)];
        const am = CraftMath.Models3D.createAirdropMesh();
        am.position.set(pick[0] + 0.5, 4.5, pick[1] + 0.5);
        const lbl = CraftMath.Models3D.createNameLabel(t('tag_airdrop'), '#38bdf8');
        lbl.position.set(0, 2.5, 0);
        am.add(lbl);
        dynGroup.add(am);
        airdrop = { px: pick[0] + 0.5, pz: pick[1] + 0.5, ttl: 30, mesh: am };
        CraftMath.Audio.airdropChime();
        spawnBurst3D(airdrop.px, 0.8, airdrop.pz, 0x38bdf8, 16);
        CraftMath.UI.showToast(t('toast_airdrop_spawn'));
      }
    }

    // 3D Magnetic Loot Cubes flying into Hero!
    for (let i = magneticDrops.length - 1; i >= 0; i--) {
      const d = magneticDrops[i];
      d.age += dt;
      d.mesh.rotation.y += dt * 5;
      if (d.age < d.delay) {
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.position.y = Math.max(0.25, d.mesh.position.y + d.vy * dt);
        d.vy -= 9.5 * dt;
      } else {
        const dx = hero.x - d.mesh.position.x;
        const dy = 0.85 - d.mesh.position.y;
        const dz = hero.z - d.mesh.position.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < 0.45) {
          CraftMath.Audio.pickupPop();
          dynGroup.remove(d.mesh);
          magneticDrops.splice(i, 1);
          continue;
        }
        const pull = 8.5 + d.age * 7;
        d.mesh.position.x += (dx / dist) * pull * dt;
        d.mesh.position.y += (dy / dist) * pull * dt;
        d.mesh.position.z += (dz / dist) * pull * dt;
      }
    }

    // 3D Explosion Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 8.0 * dt;
      p.life -= dt;
      p.mesh.scale.setScalar(Math.max(0.01, p.life * 1.4));
      if (p.life <= 0) {
        dynGroup.remove(p.mesh);
        particles.splice(i, 1);
      }
    }

    // Nearby Interact Target & 3D Highlight Ring
    nearbyTarget = findNearbyTarget();
    const promptBtn = document.getElementById('interact-prompt');
    if (nearbyTarget) {
      document.getElementById('interact-label').textContent = nearbyTarget.label;
      promptBtn.classList.remove('hidden');
      targetRing.visible = true;
      targetRing.position.set(nearbyTarget.px, 0.05, nearbyTarget.pz);
      const s = 1 + Math.sin(time * 0.008) * 0.1;
      targetRing.scale.set(s, s, s);
    } else {
      promptBtn.classList.add('hidden');
      if (targetRing) targetRing.visible = false;
    }

    // Smooth Minecraft Dungeons 3D Camera Follow (+ Cinematic Zoom-In during Sword Finisher + Shake!)
    const dist = swordFinisher ? 7.2 : camZoom;
    const camHeight = swordFinisher ? 5.8 : camZoom * 0.92;
    const lookX = swordFinisher ? (hero.x + swordFinisher.tx) * 0.5 : hero.x;
    const lookZ = swordFinisher ? (hero.z + swordFinisher.tz) * 0.5 : hero.z;
    const shX = shakeTimer > 0 ? (Math.random() - 0.5) * 0.65 : 0;
    const shZ = shakeTimer > 0 ? (Math.random() - 0.5) * 0.65 : 0;
    const desiredX = lookX + Math.sin(camYaw) * dist + shX;
    const desiredZ = lookZ + Math.cos(camYaw) * dist + shZ;
    camera.position.x += (desiredX - camera.position.x) * Math.min(1, dt * 6.5);
    camera.position.y += (camHeight - camera.position.y) * Math.min(1, dt * 6.5);
    camera.position.z += (desiredZ - camera.position.z) * Math.min(1, dt * 6.5);
    camera.lookAt(lookX, 0.75, lookZ);

    // Keep Directional Sun centered around Hero so crisp shadows follow everywhere!
    sunLight.position.set(hero.x + 8, 16, hero.z + 7);
    sunLight.target.position.set(hero.x, 0, hero.z);
    sunLight.target.updateMatrixWorld();

    updateLighting(time);
  }

  function renderMinimap() {
    if (!miniCtx || !biome) return;
    const cw = miniCanvas.width;
    const ch = miniCanvas.height;
    const sx = cw / MAP_W;
    const sy = ch / MAP_H;

    miniCtx.clearRect(0, 0, cw, ch);
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const c = biome.map[y][x];
        if (c === 'W') {
          miniCtx.fillStyle = biome.id === 'nether'
            ? '#ea580c'
            : biome.id === 'end'
              ? '#1e1b4b'
              : biome.id === 'sky'
                ? '#bae6fd'
                : biome.id === 'crystal'
                  ? '#7e22ce'
                  : biome.id === 'cherry'
                    ? '#14b8a6'
                    : '#2563eb';
        }
        else if (c === '#' || c === 'T') miniCtx.fillStyle = '#334155';
        else if (c === 'G' && !gateUnlocked) miniCtx.fillStyle = '#ef4444';
        else if (c === 'R' || c === 'P') miniCtx.fillStyle = '#a16207';
        else if (c === 'B') miniCtx.fillStyle = '#4c1d95';
        else miniCtx.fillStyle = biome.color;
        miniCtx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
      }
    }
    chests.forEach(c => { if (!c.opened) { miniCtx.fillStyle = '#fde047'; miniCtx.fillRect(c.px * sx - 2, c.pz * sy - 2, 4, 4); } });
    mobs.forEach(m => { if (!m.defeated) { miniCtx.fillStyle = '#ef4444'; miniCtx.fillRect(m.px * sx - 2, m.pz * sy - 2, 4, 4); } });
    if (boss && !boss.defeated) { miniCtx.fillStyle = '#facc15'; miniCtx.fillRect(boss.px * sx - 3, boss.pz * sy - 3, 6, 6); }
    if (portal && portal.active) { miniCtx.fillStyle = '#e879f9'; miniCtx.fillRect(portal.px * sx - 3, portal.pz * sy - 3, 6, 6); }
    if (airdrop) { miniCtx.fillStyle = Math.floor(Date.now() / 250) % 2 === 0 ? '#38bdf8' : '#ffffff'; miniCtx.fillRect(airdrop.px * sx - 3, airdrop.pz * sy - 3, 6, 6); }
    if (ambushCreeper) { miniCtx.fillStyle = Math.floor(Date.now() / 160) % 2 === 0 ? '#4ade80' : '#ef4444'; miniCtx.fillRect(ambushCreeper.px * sx - 3, ambushCreeper.pz * sy - 3, 6, 6); }
    miniCtx.fillStyle = '#ffffff';
    miniCtx.fillRect(hero.x * sx - 2.5, hero.z * sy - 2.5, 5, 5);
  }

  function updateTouchMode() {
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const isSmall = window.innerWidth <= 920 || window.innerHeight <= 520;
    document.body.classList.toggle('touch-mode', hasTouch || isSmall);
  }

  function resize() {
    if (!renderer || !camera || !canvas) return;
    updateTouchMode();
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    const aspect = w / Math.max(1, h);
    camera.aspect = aspect;
    // Widen FOV slightly on portrait phones so the 3D world feels spacious & clear!
    camera.fov = aspect < 0.85 ? 58 : aspect < 1.15 ? 52 : 46;
    camZoom = aspect < 0.85 ? 12.6 : 11.5;
    camera.updateProjectionMatrix();
  }

  function loop(ts) {
    if (!running) return;
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;
    try {
      update(dt, ts);
      if (renderer && scene && camera) {
        renderer.render(scene, camera);
      }
      renderMinimap();
    } catch (err) {
      console.error('CraftMath loop error:', err);
    }
  }

  function setupInput() {
    window.addEventListener('keydown', e => {
      keys[e.code] = true;
      if (paused) return;
      if (e.code === 'Space') {
        e.preventDefault();
        triggerHeroJump();
      } else if (e.code === 'KeyE' || e.code === 'Enter') {
        if (nearbyTarget) {
          e.preventDefault();
          triggerInteract();
        }
      }
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });

    // Click / tap anywhere on 3D terrain to walk or interact!
    canvas.addEventListener('pointerdown', e => {
      if (paused || !biome) return;
      const rect = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, hit)) {
        if (nearbyTarget && Math.hypot(hit.x - nearbyTarget.px, hit.z - nearbyTarget.pz) < 1.2) {
          triggerInteract();
          return;
        }
        clickTarget = { x: hit.x, z: hit.z };
      }
    });

    // Camera rotate buttons
    const btnRotL = document.getElementById('btn-cam-left');
    const btnRotR = document.getElementById('btn-cam-right');
    if (btnRotL) btnRotL.addEventListener('click', () => { targetCamYaw -= Math.PI / 4; CraftMath.Audio.click(); });
    if (btnRotR) btnRotR.addEventListener('click', () => { targetCamYaw += Math.PI / 4; CraftMath.Audio.click(); });

    document.getElementById('interact-prompt').addEventListener('click', () => triggerInteract());
    const btnJumpTouch = document.getElementById('touch-btn-jump');
    if (btnJumpTouch) btnJumpTouch.addEventListener('click', () => triggerHeroJump());
    document.getElementById('touch-btn-interact').addEventListener('click', () => {
      if (nearbyTarget) triggerInteract();
      else {
        CraftMath.Audio.wolfBark();
        CraftMath.UI.showToast(t('toast_approach_hint'));
      }
    });

    // Virtual Touch Joystick
    const joyZone = document.getElementById('joystick-zone');
    const knob = document.getElementById('joystick-knob');
    let activeTouchId = null;
    let center = { x: 0, y: 0 };
    const maxR = 38;

    function updateJoy(clientX, clientY) {
      const dx = clientX - center.x;
      const dy = clientY - center.y;
      const d = Math.hypot(dx, dy);
      const clamped = Math.min(d, maxR);
      const ang = Math.atan2(dy, dx);
      const kx = Math.cos(ang) * clamped;
      const ky = Math.sin(ang) * clamped;
      knob.style.transform = `translate(${kx}px, ${ky}px)`;
      joyVec.x = kx / maxR;
      joyVec.y = ky / maxR;
    }

    joyZone.addEventListener('pointerdown', e => {
      e.preventDefault();
      joyZone.setPointerCapture(e.pointerId);
      activeTouchId = e.pointerId;
      const r = joyZone.getBoundingClientRect();
      center = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      updateJoy(e.clientX, e.clientY);
    });
    joyZone.addEventListener('pointermove', e => {
      if (e.pointerId !== activeTouchId) return;
      e.preventDefault();
      updateJoy(e.clientX, e.clientY);
    });
    function endJoy(e) {
      if (e.pointerId !== activeTouchId) return;
      activeTouchId = null;
      joyVec.x = 0;
      joyVec.y = 0;
      knob.style.transform = 'translate(0px, 0px)';
    }
    joyZone.addEventListener('pointerup', endJoy);
    joyZone.addEventListener('pointercancel', endJoy);

    updateTouchMode();
    window.addEventListener('orientationchange', () => setTimeout(resize, 150));
  }

  CraftMath.Engine = {
    init() {
      canvas = document.getElementById('game-canvas');
      miniCanvas = document.getElementById('minimap-canvas');
      miniCtx = miniCanvas.getContext('2d');

      renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x60a5fa);
      scene.fog = new THREE.Fog(0x60a5fa, 18, 42);

      camera = new THREE.PerspectiveCamera(46, 1, 0.1, 90);
      raycaster = new THREE.Raycaster();

      hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3f6212, 0.78);
      scene.add(hemiLight);

      sunLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
      sunLight.position.set(10, 16, 10);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 1024;
      sunLight.shadow.mapSize.height = 1024;
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 40;
      sunLight.shadow.camera.left = -12;
      sunLight.shadow.camera.right = 12;
      sunLight.shadow.camera.top = 12;
      sunLight.shadow.camera.bottom = -12;
      scene.add(sunLight);
      scene.add(sunLight.target);

      heroLight = new THREE.PointLight(0xfef08a, 0, 7.5);
      scene.add(heroLight);

      worldGroup = new THREE.Group();
      dynGroup = new THREE.Group();
      scene.add(worldGroup, dynGroup);

      window.addEventListener('resize', resize);
      setupInput();
      resize();
    },
    start() {
      resize();
      loadBiome(CraftMath.state.currentBiomeId);
      running = true;
      paused = false;
      lastTime = performance.now();
      requestAnimationFrame(loop);
    },
    loadBiome,
    refreshHeroAndPet: rebuildHeroAndPet,
    onLanguageChanged() {
      if (running && biome) {
        const savedPos = { x: hero.x, z: hero.z };
        loadBiome(biome.id);
        hero.x = savedPos.x;
        hero.z = savedPos.z;
      }
    },
    setPaused(val) {
      paused = !!val;
      if (paused) {
        Object.keys(keys).forEach(k => (keys[k] = false));
        joyVec.x = 0;
        joyVec.y = 0;
        clickTarget = null;
      }
    },
    respawnHeroSafe,
    triggerLevelUpFx,
    getCurrentBiome() {
      return biome;
    }
  };
})();
