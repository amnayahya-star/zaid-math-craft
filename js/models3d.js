// Three.js 3D Minecraft Voxel Textures, Articulated Hero, 5 Pets, Villagers, Mobs, Bosses & Props
(function () {
  const CraftMath = (window.CraftMath = window.CraftMath || {});

  const texCache = {};
  const matCache = {};

  function makePixelTex(key, drawFn, size = 16) {
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    texCache[key] = tex;
    return tex;
  }

  function speckle(ctx, size, base, dark, light) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const h = ((x * 37 + y * 73) ^ (x * 13)) & 15;
        if (h < 3) {
          ctx.fillStyle = dark;
          ctx.fillRect(x, y, 2, 2);
        } else if (h > 12) {
          ctx.fillStyle = light;
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
  }

  function getBlockMaterial(id) {
    if (matCache[id]) return matCache[id];

    const std = (tex, extra = {}) =>
      new THREE.MeshLambertMaterial(Object.assign({ map: tex }, extra));

    let mat;
    if (id === 'grass_village') {
      const top = makePixelTex('grass_top', (c, s) => speckle(c, s, '#4fa83c', '#3d8b2e', '#65c44e'));
      const side = makePixelTex('grass_side', (c, s) => {
        speckle(c, s, '#855734', '#6b4426', '#9a6840');
        c.fillStyle = '#4fa83c';
        c.fillRect(0, 0, s, 4);
        c.fillStyle = '#3d8b2e';
        c.fillRect(2, 4, 3, 2);
        c.fillRect(9, 4, 4, 2);
      });
      const bot = makePixelTex('dirt', (c, s) => speckle(c, s, '#855734', '#6b4426', '#9a6840'));
      mat = [std(side), std(side), std(top), std(bot), std(side), std(side)];
    } else if (id === 'grass_desert') {
      const t = makePixelTex('sand', (c, s) => speckle(c, s, '#e5c97b', '#cfa855', '#f5e1a4'));
      mat = std(t);
    } else if (id === 'grass_snow') {
      const top = makePixelTex('snow_top', (c, s) => speckle(c, s, '#eef6ff', '#cbd5e1', '#ffffff'));
      const side = makePixelTex('snow_side', (c, s) => {
        speckle(c, s, '#7c5538', '#634027', '#946847');
        c.fillStyle = '#eef6ff';
        c.fillRect(0, 0, s, 5);
      });
      mat = [std(side), std(side), std(top), std(side), std(side), std(side)];
    } else if (id === 'grass_nether') {
      const t = makePixelTex('netherrack', (c, s) => speckle(c, s, '#7f1d1d', '#5c1111', '#9e2a2a'));
      mat = std(t);
    } else if (id === 'grass_end') {
      const t = makePixelTex('endstone', (c, s) => speckle(c, s, '#dad49c', '#beb77d', '#ede9be'));
      mat = std(t);
    } else if (id.startsWith('path_')) {
      const colors = {
        path_village: ['#b68a5a', '#966d42', '#cc9f6d'],
        path_desert:  ['#c99c52', '#a87d39', '#deb56d'],
        path_snow:    ['#94a3b8', '#708299', '#b0bece'],
        path_nether:  ['#3f3f46', '#27272a', '#52525b'],
        path_end:     ['#581c87', '#3b0764', '#7e22ce']
      };
      const [b, d, l] = colors[id] || colors.path_village;
      mat = std(makePixelTex(id, (c, s) => speckle(c, s, b, d, l)));
    } else if (id === 'boss_floor') {
      const t = makePixelTex('boss_floor', (c, s) => {
        speckle(c, s, '#334155', '#1e293b', '#475569');
        c.strokeStyle = '#facc15';
        c.lineWidth = 1;
        c.strokeRect(2, 2, s - 4, s - 4);
      });
      mat = std(t);
    } else if (id === 'planks' || id === 'bridge') {
      const t = makePixelTex('planks', (c, s) => {
        c.fillStyle = '#bd8449';
        c.fillRect(0, 0, s, s);
        c.fillStyle = '#8c5c2d';
        for (let y = 0; y < s; y += 4) c.fillRect(0, y, s, 1);
        c.fillRect(7, 0, 1, 8);
        c.fillRect(3, 8, 1, 8);
      });
      mat = std(t);
    } else if (id === 'wood') {
      const side = makePixelTex('wood_side', (c, s) => {
        c.fillStyle = '#6f4219';
        c.fillRect(0, 0, s, s);
        c.fillStyle = '#523011';
        c.fillRect(3, 0, 2, s);
        c.fillRect(10, 0, 2, s);
        c.fillStyle = '#8a5526';
        c.fillRect(6, 0, 2, s);
      });
      const top = makePixelTex('wood_top', (c, s) => {
        c.fillStyle = '#6f4219';
        c.fillRect(0, 0, s, s);
        c.fillStyle = '#c29058';
        c.fillRect(2, 2, s - 4, s - 4);
        c.fillStyle = '#8c5a2b';
        c.fillRect(5, 5, s - 10, s - 10);
      });
      mat = [std(side), std(side), std(top), std(top), std(side), std(side)];
    } else if (id === 'stone' || id === 'wall_village' || id === 'wall_snow') {
      const t = makePixelTex('stone_brick', (c, s) => {
        speckle(c, s, '#64748b', '#475569', '#94a3b8');
        c.fillStyle = '#334155';
        c.fillRect(0, 7, s, 1);
        c.fillRect(0, 15, s, 1);
        c.fillRect(8, 0, 1, 8);
        c.fillRect(3, 8, 1, 8);
      });
      mat = std(t);
    } else if (id === 'wall_desert') {
      const t = makePixelTex('sand_brick', (c, s) => {
        speckle(c, s, '#d4a359', '#b0823d', '#ecc37b');
        c.fillStyle = '#8f6528';
        c.fillRect(0, 7, s, 1);
        c.fillRect(8, 0, 1, 8);
      });
      mat = std(t);
    } else if (id === 'wall_nether') {
      const t = makePixelTex('nether_brick', (c, s) => {
        speckle(c, s, '#450a0a', '#2b0505', '#7f1d1d');
        c.fillStyle = '#1c0303';
        c.fillRect(0, 7, s, 1);
        c.fillRect(7, 0, 1, 8);
      });
      mat = std(t);
    } else if (id === 'wall_end') {
      const t = makePixelTex('end_brick', (c, s) => {
        speckle(c, s, '#3b0764', '#1e0338', '#6b21a8');
        c.fillStyle = '#140226';
        c.fillRect(0, 7, s, 1);
      });
      mat = std(t);
    } else if (id === 'glass') {
      const t = makePixelTex('glass', (c, s) => {
        c.fillStyle = 'rgba(125,211,252,0.45)';
        c.fillRect(0, 0, s, s);
        c.strokeStyle = '#e0f2fe';
        c.lineWidth = 2;
        c.strokeRect(1, 1, s - 2, s - 2);
        c.fillStyle = '#ffffff';
        c.fillRect(3, 3, 4, 2);
      });
      mat = std(t, { transparent: true, opacity: 0.78 });
    } else if (id === 'door') {
      const t = makePixelTex('door', (c, s) => {
        c.fillStyle = '#78350f';
        c.fillRect(0, 0, s, s);
        c.fillStyle = '#a16207';
        c.fillRect(2, 2, s - 4, 5);
        c.fillRect(2, 9, s - 4, 5);
        c.fillStyle = '#facc15';
        c.fillRect(s - 5, 8, 2, 2);
      });
      mat = std(t);
    } else if (id === 'roof') {
      const t = makePixelTex('roof_red', (c, s) => {
        speckle(c, s, '#b91c1c', '#991b1b', '#ef4444');
        c.fillStyle = '#7f1d1d';
        c.fillRect(0, 4, s, 1);
        c.fillRect(0, 9, s, 1);
        c.fillRect(0, 14, s, 1);
        c.fillRect(6, 0, 1, 5);
        c.fillRect(11, 5, 1, 5);
        c.fillRect(4, 10, 1, 5);
      });
      mat = std(t);
    } else if (id === 'crafting') {
      const top = makePixelTex('craft_top', (c, s) => {
        c.fillStyle = '#b47b44';
        c.fillRect(0, 0, s, s);
        c.strokeStyle = '#5c3a1e';
        c.lineWidth = 1;
        c.strokeRect(1, 1, s - 2, s - 2);
        c.fillStyle = '#5c3a1e';
        c.fillRect(5, 1, 1, s - 2);
        c.fillRect(10, 1, 1, s - 2);
        c.fillRect(1, 5, s - 2, 1);
        c.fillRect(1, 10, s - 2, 1);
      });
      const side = makePixelTex('craft_side', (c, s) => {
        c.fillStyle = '#9a6332';
        c.fillRect(0, 0, s, s);
        c.fillStyle = '#5c3a1e';
        c.fillRect(0, 0, s, 3);
        c.fillStyle = '#cbd5e1';
        c.fillRect(3, 5, 4, 6);
        c.fillStyle = '#475569';
        c.fillRect(9, 5, 4, 2);
        c.fillRect(10, 7, 2, 6);
      });
      mat = [std(side), std(side), std(top), std(side), std(side), std(side)];
    } else if (id === 'gold_block') {
      const t = makePixelTex('gold_block', (c, s) => {
        speckle(c, s, '#eab308', '#ca8a04', '#fef08a');
        c.strokeStyle = '#fef08a';
        c.strokeRect(1, 1, s - 2, s - 2);
      });
      mat = std(t, { emissive: 0x3b2a00 });
    } else if (id === 'diamond_block') {
      const t = makePixelTex('diamond_block', (c, s) => {
        speckle(c, s, '#0ea5e9', '#0284c7', '#bae6fd');
        c.strokeStyle = '#e0f2fe';
        c.strokeRect(1, 1, s - 2, s - 2);
      });
      mat = std(t, { emissive: 0x063854 });
    } else if (id === 'ore_emerald' || id === 'ore_diamond') {
      const isD = id === 'ore_diamond';
      const t = makePixelTex(id, (c, s) => {
        speckle(c, s, '#64748b', '#475569', '#94a3b8');
        c.fillStyle = isD ? '#38bdf8' : '#22c55e';
        [[3, 3], [10, 4], [6, 9], [11, 11], [3, 11]].forEach(([ox, oy]) => {
          c.fillRect(ox, oy, 3, 3);
        });
      });
      mat = std(t, { emissive: isD ? 0x053a54 : 0x073b1a });
    } else if (id === 'water') {
      mat = new THREE.MeshLambertMaterial({ color: 0x2563eb, transparent: true, opacity: 0.85 });
    } else if (id === 'lava') {
      mat = new THREE.MeshLambertMaterial({ color: 0xea580c, emissive: 0xb91c1c });
    } else if (id === 'void') {
      mat = new THREE.MeshLambertMaterial({ color: 0x090714, emissive: 0x1e1b4b });
    } else if (id === 'gate') {
      const t = makePixelTex('gate', (c, s) => {
        c.fillStyle = '#334155';
        c.fillRect(0, 0, s, s);
        c.fillStyle = '#facc15';
        c.fillRect(2, 0, 3, s);
        c.fillRect(7, 0, 3, s);
        c.fillRect(12, 0, 3, s);
        c.fillStyle = '#ef4444';
        c.fillRect(5, 5, 6, 6);
      });
      mat = std(t, { emissive: 0x2a0808 });
    } else {
      mat = new THREE.MeshLambertMaterial({ color: 0x64748b });
    }

    matCache[id] = mat;
    return mat;
  }

  function box(w, h, d, colorOrMat, x = 0, y = 0, z = 0) {
    const geom = new THREE.BoxGeometry(w, h, d);
    const mat =
      typeof colorOrMat === 'number' || typeof colorOrMat === 'string'
        ? new THREE.MeshLambertMaterial({ color: colorOrMat })
        : colorOrMat;
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // Crisp RTL Arabic Floating Name Tag Sprite
  function createNameLabel(text, color = '#4ade80') {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 56;
    const ctx = c.getContext('2d');
    ctx.font = '800 24px Cairo, Tahoma, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = Math.min(248, ctx.measureText(text).width + 26);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fillRect((256 - w) / 2, 8, w, 40);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect((256 - w) / 2, 8, w, 40);
    ctx.fillStyle = color;
    ctx.fillText(text, 128, 29);

    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(2.2, 0.48, 1);
    sp.renderOrder = 10;
    return sp;
  }

  const SWORD_HEX = {
    wood: 0xb47b44,
    stone: 0x94a3b8,
    iron: 0xe2e8f0,
    gold: 0xfacc15,
    diamond: 0x38bdf8,
    netherite: 0xa855f7
  };

  const ARMOR_HEX = {
    none: null,
    leather: 0x9a5b2c,
    iron: 0xcbd5e1,
    gold: 0xfacc15,
    diamond: 0x38bdf8
  };

  // ==================== 3D ARTICULATED HERO ====================
  function createHeroMesh(skin, swordId = 'wood', armorId = 'none') {
    const g = new THREE.Group();
    const armorCol = ARMOR_HEX[armorId];
    const bodyCol = armorCol || skin.shirt;

    const legL = box(0.22, 0.5, 0.22, skin.pants, -0.13, 0.25, 0);
    const legR = box(0.22, 0.5, 0.22, skin.pants, 0.13, 0.25, 0);
    const torso = box(0.5, 0.56, 0.28, bodyCol, 0, 0.78, 0);
    const armL = box(0.18, 0.5, 0.2, bodyCol, -0.35, 0.78, 0);

    const armRGroup = new THREE.Group();
    armRGroup.position.set(0.35, 0.96, 0);
    const armR = box(0.18, 0.5, 0.2, bodyCol, 0, -0.18, 0);
    armRGroup.add(armR);

    // 3D Pixel Sword held in right hand!
    const swordCol = SWORD_HEX[swordId] || SWORD_HEX.wood;
    const swordGrp = new THREE.Group();
    swordGrp.position.set(0.05, -0.36, 0.26);
    swordGrp.rotation.x = Math.PI * 0.25;
    swordGrp.add(box(0.08, 0.2, 0.08, 0x5c3a1e, 0, -0.05, 0));
    swordGrp.add(box(0.26, 0.07, 0.09, swordCol, 0, 0.08, 0));
    const blade = box(0.1, 0.62, 0.06, swordCol, 0, 0.42, 0);
    if (swordId === 'diamond' || swordId === 'netherite' || swordId === 'gold') {
      blade.material.emissive = new THREE.Color(swordCol).multiplyScalar(0.22);
    }
    swordGrp.add(blade);
    armRGroup.add(swordGrp);

    // Head + eyes + hair/helmet
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 1.32, 0);
    headGrp.add(box(0.48, 0.48, 0.48, skin.face, 0, 0, 0));
    if (armorCol && armorId !== 'leather') {
      headGrp.add(box(0.54, 0.2, 0.54, armorCol, 0, 0.18, 0));
      headGrp.add(box(0.54, 0.34, 0.14, armorCol, 0, 0.05, -0.21));
    } else {
      headGrp.add(box(0.51, 0.18, 0.51, skin.hair, 0, 0.17, 0));
      headGrp.add(box(0.51, 0.28, 0.14, skin.hair, 0, 0.05, -0.2));
    }
    // Eyes on +Z front face
    headGrp.add(box(0.1, 0.08, 0.04, 0xffffff, -0.11, 0.0, 0.24));
    headGrp.add(box(0.06, 0.08, 0.05, 0x1e3a8a, -0.09, 0.0, 0.245));
    headGrp.add(box(0.1, 0.08, 0.04, 0xffffff, 0.11, 0.0, 0.24));
    headGrp.add(box(0.06, 0.08, 0.05, 0x1e3a8a, 0.09, 0.0, 0.245));

    g.add(legL, legR, torso, armL, armRGroup, headGrp);
    g.userData.anim = { legL, legR, armL, armR: armRGroup };
    return g;
  }

  // ==================== 3D PET COMPANIONS (5 PETS!) ====================
  function createPetMesh(petId = 'wolf', collarColor = '#ef4444', wolfLevel = 1) {
    const g = new THREE.Group();

    if (petId === 'wolf') {
      const fur = wolfLevel >= 3 ? 0xf8fafc : 0xe2e8f0;
      g.add(box(0.42, 0.34, 0.68, fur, 0, 0.42, 0));
      g.add(box(0.46, 0.36, 0.12, collarColor, 0, 0.42, 0.28));
      // Legs
      const legFL = box(0.12, 0.3, 0.12, 0x94a3b8, -0.13, 0.15, 0.22);
      const legFR = box(0.12, 0.3, 0.12, 0x94a3b8, 0.13, 0.15, 0.22);
      const legBL = box(0.12, 0.3, 0.12, 0x94a3b8, -0.13, 0.15, -0.22);
      const legBR = box(0.12, 0.3, 0.12, 0x94a3b8, 0.13, 0.15, -0.22);
      // Head, snout, ears
      g.add(box(0.38, 0.36, 0.34, 0xf1f5f9, 0, 0.56, 0.46));
      g.add(box(0.2, 0.16, 0.18, 0xcbd5e1, 0, 0.48, 0.68));
      g.add(box(0.08, 0.07, 0.05, 0x0f172a, 0, 0.52, 0.77));
      g.add(box(0.07, 0.07, 0.04, 0x0f172a, -0.1, 0.6, 0.63));
      g.add(box(0.07, 0.07, 0.04, 0x0f172a, 0.1, 0.6, 0.63));
      g.add(box(0.1, 0.14, 0.08, 0xcbd5e1, -0.12, 0.79, 0.44));
      g.add(box(0.1, 0.14, 0.08, 0xcbd5e1, 0.12, 0.79, 0.44));
      if (wolfLevel >= 3) g.add(box(0.24, 0.08, 0.24, 0xfacc15, 0, 0.8, 0.46));
      const tail = box(0.12, 0.14, 0.32, 0xcbd5e1, 0, 0.5, -0.45);
      g.add(legFL, legFR, legBL, legBR, tail);
      g.userData.anim = { tail, legs: [legFL, legFR, legBL, legBR] };
    } else if (petId === 'cat') {
      g.add(box(0.32, 0.26, 0.58, 0xfb923c, 0, 0.34, 0));
      g.add(box(0.34, 0.27, 0.1, 0xea580c, 0, 0.34, 0.04));
      g.add(box(0.3, 0.28, 0.28, 0xfb923c, 0, 0.46, 0.38));
      g.add(box(0.08, 0.12, 0.06, 0xea580c, -0.1, 0.64, 0.36));
      g.add(box(0.08, 0.12, 0.06, 0xea580c, 0.1, 0.64, 0.36));
      g.add(box(0.07, 0.07, 0.04, 0x22c55e, -0.08, 0.48, 0.52));
      g.add(box(0.07, 0.07, 0.04, 0x22c55e, 0.08, 0.48, 0.52));
      const tail = box(0.08, 0.34, 0.08, 0xf97316, 0, 0.5, -0.34);
      tail.rotation.x = -0.4;
      const legs = [
        box(0.09, 0.24, 0.09, 0xfed7aa, -0.1, 0.12, 0.18),
        box(0.09, 0.24, 0.09, 0xfed7aa, 0.1, 0.12, 0.18),
        box(0.09, 0.24, 0.09, 0xfed7aa, -0.1, 0.12, -0.18),
        box(0.09, 0.24, 0.09, 0xfed7aa, 0.1, 0.12, -0.18)
      ];
      g.add(tail, ...legs);
      g.userData.anim = { tail, legs };
    } else if (petId === 'parrot') {
      const body = new THREE.Group();
      body.position.y = 1.15;
      body.add(box(0.28, 0.36, 0.28, 0xef4444, 0, 0, 0));
      body.add(box(0.24, 0.16, 0.24, 0xfacc15, 0, -0.08, 0.03));
      body.add(box(0.24, 0.24, 0.24, 0xef4444, 0, 0.28, 0.05));
      body.add(box(0.1, 0.1, 0.14, 0x334155, 0, 0.24, 0.2));
      const wingL = box(0.32, 0.08, 0.22, 0x2563eb, -0.26, 0.05, 0);
      const wingR = box(0.32, 0.08, 0.22, 0x2563eb, 0.26, 0.05, 0);
      body.add(wingL, wingR);
      g.add(body);
      g.userData.anim = { hoverBody: body, wingL, wingR };
    } else if (petId === 'golem') {
      const legL = box(0.26, 0.48, 0.26, 0xcbd5e1, -0.2, 0.24, 0);
      const legR = box(0.26, 0.48, 0.26, 0xcbd5e1, 0.2, 0.24, 0);
      g.add(legL, legR);
      g.add(box(0.76, 0.56, 0.42, 0xe2e8f0, 0, 0.76, 0));
      g.add(box(0.2, 0.36, 0.44, 0x22c55e, -0.2, 0.76, 0));
      g.add(box(0.2, 0.74, 0.24, 0xcbd5e1, -0.48, 0.68, 0));
      g.add(box(0.2, 0.74, 0.24, 0xcbd5e1, 0.48, 0.68, 0));
      g.add(box(0.42, 0.42, 0.4, 0xf1f5f9, 0, 1.24, 0.04));
      g.add(box(0.09, 0.07, 0.04, 0xef4444, -0.1, 1.27, 0.25));
      g.add(box(0.09, 0.07, 0.04, 0xef4444, 0.1, 1.27, 0.25));
      g.add(box(0.12, 0.18, 0.1, 0x94a3b8, 0, 1.18, 0.26));
      g.userData.anim = { legs: [legL, legR] };
    } else if (petId === 'baby_dragon') {
      const body = new THREE.Group();
      body.position.y = 1.1;
      body.add(box(0.38, 0.3, 0.56, 0x111827, 0, 0, 0));
      body.add(box(0.36, 0.28, 0.36, 0x1f2937, 0, 0.16, 0.38));
      body.add(box(0.08, 0.07, 0.04, 0xe879f9, -0.1, 0.2, 0.56));
      body.add(box(0.08, 0.07, 0.04, 0xe879f9, 0.1, 0.2, 0.56));
      body.add(box(0.08, 0.12, 0.08, 0x94a3b8, -0.12, 0.35, 0.34));
      body.add(box(0.08, 0.12, 0.08, 0x94a3b8, 0.12, 0.35, 0.34));
      const wingL = box(0.56, 0.07, 0.34, 0x4c1d95, -0.44, 0.1, 0);
      const wingR = box(0.56, 0.07, 0.34, 0x4c1d95, 0.44, 0.1, 0);
      body.add(wingL, wingR);
      g.add(body);
      g.userData.anim = { hoverBody: body, wingL, wingR };
    }

    return g;
  }

  // ==================== 3D VILLAGER ====================
  function createVillagerMesh(type = 'guide') {
    const g = new THREE.Group();
    const robe = type === 'shop' ? 0x475569 : 0x854d0e;
    g.add(box(0.52, 0.9, 0.36, robe, 0, 0.45, 0));
    g.add(box(0.68, 0.24, 0.3, robe, 0, 0.68, 0.14));
    g.add(box(0.44, 0.5, 0.44, 0xd6a47c, 0, 1.15, 0));
    g.add(box(0.12, 0.22, 0.14, 0xc08b65, 0, 1.08, 0.26));
    g.add(box(0.08, 0.07, 0.04, 0x16a34a, -0.11, 1.18, 0.22));
    g.add(box(0.08, 0.07, 0.04, 0x16a34a, 0.11, 1.18, 0.22));
    if (type === 'guide') {
      g.add(box(0.72, 0.08, 0.72, 0xeab308, 0, 1.42, 0));
      g.add(box(0.48, 0.18, 0.48, 0xca8a04, 0, 1.52, 0));
    } else {
      g.add(box(0.48, 0.14, 0.48, 0x1e293b, 0, 1.42, 0));
    }
    return g;
  }

  // ==================== 3D MOBS & TOWERING BOSSES ====================
  function createMobMesh(kind, isBoss = false) {
    const g = new THREE.Group();
    const sc = isBoss ? 1.7 : 1.0;

    if (kind === 'slime') {
      const outer = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.78, 0.85),
        new THREE.MeshLambertMaterial({ color: 0x4ade80, transparent: true, opacity: 0.75 })
      );
      outer.position.y = 0.42;
      outer.castShadow = true;
      g.add(outer);
      g.add(box(0.56, 0.52, 0.56, 0x16a34a, 0, 0.42, 0));
      g.add(box(0.14, 0.14, 0.05, 0x14532d, -0.18, 0.5, 0.43));
      g.add(box(0.14, 0.14, 0.05, 0x14532d, 0.18, 0.5, 0.43));
    } else if (kind === 'zombie' || kind === 'boss_zombie') {
      g.add(box(0.22, 0.5, 0.22, 0x3b4cca, -0.13, 0.25, 0));
      g.add(box(0.22, 0.5, 0.22, 0x3b4cca, 0.13, 0.25, 0));
      g.add(box(0.5, 0.56, 0.28, 0x0d9488, 0, 0.78, 0));
      g.add(box(0.18, 0.18, 0.52, 0x65a30d, -0.34, 0.9, 0.26));
      g.add(box(0.18, 0.18, 0.52, 0x65a30d, 0.34, 0.9, 0.26));
      g.add(box(0.48, 0.48, 0.48, 0x65a30d, 0, 1.32, 0));
      g.add(box(0.12, 0.08, 0.05, 0x14532d, -0.11, 1.34, 0.24));
      g.add(box(0.12, 0.08, 0.05, 0x14532d, 0.11, 1.34, 0.24));
      if (isBoss) g.add(box(0.54, 0.16, 0.54, 0xfacc15, 0, 1.62, 0));
    } else if (kind === 'skeleton' || kind === 'boss_skeleton') {
      g.add(box(0.14, 0.54, 0.14, 0xe2e8f0, -0.13, 0.27, 0));
      g.add(box(0.14, 0.54, 0.14, 0xe2e8f0, 0.13, 0.27, 0));
      g.add(box(0.42, 0.54, 0.22, 0xcbd5e1, 0, 0.8, 0));
      g.add(box(0.12, 0.48, 0.12, 0xe2e8f0, -0.3, 0.82, 0.1));
      g.add(box(0.12, 0.48, 0.12, 0xe2e8f0, 0.3, 0.82, 0.1));
      g.add(box(0.46, 0.46, 0.46, 0xf8fafc, 0, 1.32, 0));
      g.add(box(0.11, 0.1, 0.05, 0x0f172a, -0.11, 1.35, 0.23));
      g.add(box(0.11, 0.1, 0.05, 0x0f172a, 0.11, 1.35, 0.23));
      if (isBoss) g.add(box(0.5, 0.15, 0.5, 0xfde047, 0, 1.6, 0));
    } else if (kind === 'spider') {
      g.add(box(0.68, 0.42, 0.78, 0x1e293b, 0, 0.36, 0));
      for (let i = -1; i <= 1; i++) {
        g.add(box(0.44, 0.1, 0.1, 0x0f172a, -0.5, 0.22, i * 0.25));
        g.add(box(0.44, 0.1, 0.1, 0x0f172a, 0.5, 0.22, i * 0.25));
      }
      g.add(box(0.1, 0.09, 0.04, 0xef4444, -0.16, 0.4, 0.4));
      g.add(box(0.1, 0.09, 0.04, 0xef4444, 0.16, 0.4, 0.4));
    } else if (kind === 'creeper' || kind === 'boss_creeper') {
      g.add(box(0.22, 0.34, 0.22, 0x15803d, -0.14, 0.17, 0.14));
      g.add(box(0.22, 0.34, 0.22, 0x15803d, 0.14, 0.17, 0.14));
      g.add(box(0.22, 0.34, 0.22, 0x15803d, -0.14, 0.17, -0.14));
      g.add(box(0.22, 0.34, 0.22, 0x15803d, 0.14, 0.17, -0.14));
      g.add(box(0.42, 0.68, 0.3, 0x22c55e, 0, 0.68, 0));
      g.add(box(0.48, 0.48, 0.48, 0x4ade80, 0, 1.26, 0));
      // Classic Creeper Face
      g.add(box(0.12, 0.12, 0.05, 0x052e16, -0.11, 1.32, 0.24));
      g.add(box(0.12, 0.12, 0.05, 0x052e16, 0.11, 1.32, 0.24));
      g.add(box(0.14, 0.16, 0.05, 0x052e16, 0, 1.18, 0.24));
      if (isBoss) {
        const aura = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 1.75, 0.68),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true })
        );
        aura.position.y = 0.88;
        g.add(aura);
      }
    } else if (kind === 'blaze' || kind === 'boss_blaze') {
      const head = box(0.46, 0.46, 0.46, 0xfacc15, 0, 1.25, 0);
      head.material.emissive = new THREE.Color(0xea580c);
      g.add(head);
      g.add(box(0.1, 0.08, 0.05, 0x1c1917, -0.11, 1.28, 0.24));
      g.add(box(0.1, 0.08, 0.05, 0x1c1917, 0.11, 1.28, 0.24));
      const rods = new THREE.Group();
      rods.position.y = 0.78;
      for (let i = 0; i < 4; i++) {
        const ang = (Math.PI / 2) * i;
        const rod = box(0.1, 0.64, 0.1, 0xf59e0b, Math.cos(ang) * 0.42, 0, Math.sin(ang) * 0.42);
        rod.material.emissive = new THREE.Color(0xb45309);
        rods.add(rod);
      }
      g.add(rods);
      g.userData.anim = { spinGroup: rods };
    } else if (kind === 'enderman') {
      g.add(box(0.12, 0.9, 0.12, 0x111827, -0.12, 0.45, 0));
      g.add(box(0.12, 0.9, 0.12, 0x111827, 0.12, 0.45, 0));
      g.add(box(0.44, 0.64, 0.24, 0x1f2937, 0, 1.22, 0));
      g.add(box(0.1, 0.95, 0.1, 0x111827, -0.3, 1.1, 0));
      g.add(box(0.1, 0.95, 0.1, 0x111827, 0.3, 1.1, 0));
      g.add(box(0.44, 0.44, 0.44, 0x111827, 0, 1.76, 0));
      const eL = box(0.12, 0.06, 0.05, 0xe879f9, -0.1, 1.78, 0.22);
      const eR = box(0.12, 0.06, 0.05, 0xe879f9, 0.1, 1.78, 0.22);
      eL.material.emissive = new THREE.Color(0xc026d3);
      eR.material.emissive = new THREE.Color(0xc026d3);
      g.add(eL, eR);
    } else if (kind === 'boss_dragon') {
      const body = new THREE.Group();
      body.position.y = 1.4;
      body.add(box(0.7, 0.56, 1.25, 0x111827, 0, 0, 0));
      body.add(box(0.54, 0.46, 0.72, 0x1f2937, 0, 0.28, 0.85));
      body.add(box(0.12, 0.22, 0.12, 0x94a3b8, -0.18, 0.58, 0.72));
      body.add(box(0.12, 0.22, 0.12, 0x94a3b8, 0.18, 0.58, 0.72));
      const eL = box(0.12, 0.09, 0.05, 0xf0abfc, -0.15, 0.35, 1.22);
      const eR = box(0.12, 0.09, 0.05, 0xf0abfc, 0.15, 0.35, 1.22);
      eL.material.emissive = new THREE.Color(0xd946ef);
      eR.material.emissive = new THREE.Color(0xd946ef);
      body.add(eL, eR);
      body.add(box(0.28, 0.24, 0.9, 0x1e1b4b, 0, -0.05, -1.0));
      const wingL = box(1.35, 0.1, 0.76, 0x4c1d95, -1.0, 0.2, 0);
      const wingR = box(1.35, 0.1, 0.76, 0x4c1d95, 1.0, 0.2, 0);
      body.add(wingL, wingR);
      g.add(body);
      g.userData.anim = { hoverBody: body, wingL, wingR };
    }

    g.scale.setScalar(sc);
    return g;
  }

  // ==================== 3D WORLD PROPS ====================
  function createTreeMesh(biomeId) {
    const g = new THREE.Group();
    if (biomeId === 'desert') {
      const c = box(0.62, 1.8, 0.62, 0x16a34a, 0, 0.9, 0);
      g.add(c);
      g.add(box(0.32, 0.26, 0.32, 0x15803d, 0.44, 1.05, 0));
      g.add(box(0.28, 0.52, 0.28, 0x16a34a, 0.46, 1.38, 0));
    } else if (biomeId === 'nether') {
      g.add(box(0.75, 2.0, 0.75, 0x27272a, 0, 1.0, 0));
      const mag = box(0.5, 0.45, 0.78, 0xf97316, 0, 1.15, 0);
      mag.material.emissive = new THREE.Color(0xea580c);
      g.add(mag);
    } else if (biomeId === 'end') {
      g.add(box(0.78, 2.3, 0.78, 0x1e1b4b, 0, 1.15, 0));
      const cry = box(0.45, 0.45, 0.45, 0xd946ef, 0, 2.55, 0);
      cry.material.emissive = new THREE.Color(0xa855f7);
      cry.rotation.y = Math.PI / 4;
      g.add(cry);
    } else if (biomeId === 'snow') {
      g.add(box(0.36, 0.9, 0.36, getBlockMaterial('wood'), 0, 0.45, 0));
      g.add(box(1.15, 0.65, 1.15, 0x166534, 0, 1.15, 0));
      g.add(box(0.86, 0.58, 0.86, 0x166534, 0, 1.72, 0));
      g.add(box(0.55, 0.36, 0.55, 0xf8fafc, 0, 2.12, 0));
    } else {
      g.add(box(0.38, 0.95, 0.38, getBlockMaterial('wood'), 0, 0.47, 0));
      g.add(box(1.25, 0.85, 1.25, 0x15803d, 0, 1.32, 0));
      g.add(box(0.95, 0.55, 0.95, 0x22c55e, 0, 1.92, 0));
    }
    return g;
  }

  function createChestMesh(opened = false) {
    const g = new THREE.Group();
    g.add(box(0.78, 0.45, 0.68, 0x92400e, 0, 0.225, 0));
    const lid = box(0.78, 0.24, 0.68, 0xb45309, 0, opened ? 0.64 : 0.56, opened ? -0.25 : 0);
    if (opened) lid.rotation.x = -0.9;
    g.add(lid);
    g.add(box(0.14, 0.2, 0.08, 0xfde047, 0, 0.45, 0.36));
    g.userData.lid = lid;
    return g;
  }

  function createOreMesh(oreType = 'emerald', mined = false) {
    const g = new THREE.Group();
    if (mined) {
      g.add(box(0.68, 0.26, 0.68, 0x475569, 0, 0.13, 0));
    } else {
      g.add(box(0.86, 0.86, 0.86, getBlockMaterial(oreType === 'diamond' ? 'ore_diamond' : 'ore_emerald'), 0, 0.43, 0));
    }
    return g;
  }

  function createTorchMesh() {
    const g = new THREE.Group();
    g.add(box(0.14, 0.68, 0.14, 0x78350f, 0, 0.34, 0));
    const flame = box(0.22, 0.24, 0.22, 0xf97316, 0, 0.78, 0);
    flame.material.emissive = new THREE.Color(0xfacc15);
    g.add(flame);
    g.userData.flame = flame;
    return g;
  }

  function createPortalMesh() {
    const g = new THREE.Group();
    g.add(box(0.28, 2.2, 0.34, 0x1e1b4b, -0.76, 1.1, 0));
    g.add(box(0.28, 2.2, 0.34, 0x1e1b4b, 0.76, 1.1, 0));
    g.add(box(1.8, 0.3, 0.34, 0x1e1b4b, 0, 2.15, 0));
    g.add(box(1.8, 0.26, 0.34, 0x1e1b4b, 0, 0.13, 0));
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 1.8, 0.16),
      new THREE.MeshLambertMaterial({ color: 0xa855f7, emissive: 0x7e22ce, transparent: true, opacity: 0.78 })
    );
    core.position.y = 1.12;
    g.add(core);
    g.userData.core = core;
    return g;
  }

  function createBuriedXMesh(dug = false) {
    const g = new THREE.Group();
    if (dug) {
      g.add(box(0.75, 0.08, 0.75, 0x451a03, 0, 0.04, 0));
      return g;
    }
    const bar1 = box(0.85, 0.1, 0.18, 0xef4444, 0, 0.06, 0);
    bar1.material.emissive = new THREE.Color(0x991b1b);
    bar1.rotation.y = Math.PI / 4;
    const bar2 = box(0.85, 0.1, 0.18, 0xef4444, 0, 0.06, 0);
    bar2.material.emissive = new THREE.Color(0x991b1b);
    bar2.rotation.y = -Math.PI / 4;
    g.add(bar1, bar2);
    return g;
  }

  function createAirdropMesh() {
    const g = new THREE.Group();
    const crate = box(0.72, 0.72, 0.72, getBlockMaterial('gold_block'), 0, 0.45, 0);
    g.add(crate);
    const canopy = box(1.3, 0.26, 1.1, 0xef4444, 0, 1.75, 0);
    canopy.material.emissive = new THREE.Color(0x7f1d1d);
    g.add(canopy);
    g.add(box(0.45, 0.28, 1.12, 0xf8fafc, 0, 1.75, 0));
    g.add(box(0.05, 0.9, 0.05, 0xe2e8f0, -0.45, 1.25, 0));
    g.add(box(0.05, 0.9, 0.05, 0xe2e8f0, 0.45, 1.25, 0));
    return g;
  }

  function createBuildBlockMesh(id) {
    if (id === 'torch') return createTorchMesh();
    if (id === 'tree_sapling') return createTreeMesh('village');
    if (id === 'bed') {
      // Iconic Red Minecraft Bed!
      const g = new THREE.Group();
      g.add(box(0.88, 0.24, 0.94, 0x78350f, 0, 0.14, 0));
      g.add(box(0.84, 0.22, 0.62, 0xdc2626, 0, 0.34, 0.14));
      g.add(box(0.76, 0.24, 0.28, 0xf8fafc, 0, 0.36, -0.3));
      g.add(box(0.14, 0.16, 0.14, 0x5c3a1e, -0.36, 0.08, -0.38));
      g.add(box(0.14, 0.16, 0.14, 0x5c3a1e, 0.36, 0.08, -0.38));
      g.add(box(0.14, 0.16, 0.14, 0x5c3a1e, -0.36, 0.08, 0.38));
      g.add(box(0.14, 0.16, 0.14, 0x5c3a1e, 0.36, 0.08, 0.38));
      return g;
    }
    if (id === 'fence') {
      const g = new THREE.Group();
      g.add(box(0.26, 0.95, 0.26, getBlockMaterial('wood'), 0, 0.475, 0));
      g.add(box(0.96, 0.16, 0.14, getBlockMaterial('planks'), 0, 0.72, 0));
      g.add(box(0.96, 0.16, 0.14, getBlockMaterial('planks'), 0, 0.34, 0));
      return g;
    }
    if (id === 'flowers') {
      const g = new THREE.Group();
      g.add(box(0.1, 0.35, 0.1, 0x15803d, -0.18, 0.17, 0.1));
      g.add(box(0.24, 0.2, 0.24, 0xf43f5e, -0.18, 0.4, 0.1));
      g.add(box(0.1, 0.42, 0.1, 0x15803d, 0.16, 0.21, -0.12));
      g.add(box(0.24, 0.2, 0.24, 0xfde047, 0.16, 0.48, -0.12));
      return g;
    }
    if (id === 'trophy') {
      const g = new THREE.Group();
      g.add(box(0.72, 0.24, 0.72, 0x4c1d95, 0, 0.12, 0));
      const cup = box(0.46, 0.42, 0.46, 0xfacc15, 0, 0.56, 0);
      cup.material.emissive = new THREE.Color(0x854d0e);
      g.add(box(0.2, 0.2, 0.2, 0xeab308, 0, 0.32, 0));
      g.add(cup);
      return g;
    }
    const m = box(1, 1, 1, getBlockMaterial(id), 0, 0.5, 0);
    return m;
  }

  // Personalized 3D Wooden Minecraft Sign ("بيت زيد" / "خانه زید" / "Zaid's House" / "Maison de Zaid")
  function createHouseSignMesh(heroName) {
    const g = new THREE.Group();
    g.add(box(0.14, 0.9, 0.14, 0x78350f, 0, 0.45, 0));
    g.add(box(1.5, 0.65, 0.12, 0xb47b44, 0, 1.05, 0));
    const text = CraftMath.I18n
      ? CraftMath.I18n.t('house_sign', { name: heroName || CraftMath.I18n.t('default_hero') })
      : `🏡 بيت ${heroName || 'البطل'}`;
    const lbl = createNameLabel(text, '#fde047');
    lbl.position.set(0, 1.08, 0.12);
    lbl.scale.set(1.9, 0.46, 1);
    g.add(lbl);
    return g;
  }

  // Unique 3D Architectural Landmarks per Biome!
  function createLandmarkMesh(type) {
    const g = new THREE.Group();
    if (type === 'village_house') {
      // Cozy 3D Minecraft Villager Cottage
      g.add(box(2.2, 1.5, 2.0, getBlockMaterial('planks'), 0, 0.75, 0));
      g.add(box(0.25, 1.55, 0.25, getBlockMaterial('wood'), -1.05, 0.77, -0.95));
      g.add(box(0.25, 1.55, 0.25, getBlockMaterial('wood'), 1.05, 0.77, -0.95));
      g.add(box(0.25, 1.55, 0.25, getBlockMaterial('wood'), -1.05, 0.77, 0.95));
      g.add(box(0.25, 1.55, 0.25, getBlockMaterial('wood'), 1.05, 0.77, 0.95));
      // Pitched stepped roof
      g.add(box(2.55, 0.45, 2.35, 0x78350f, 0, 1.72, 0));
      g.add(box(1.9, 0.45, 1.8, 0x92400e, 0, 2.15, 0));
      g.add(box(1.1, 0.35, 1.2, 0x78350f, 0, 2.52, 0));
      // Door & warm glowing window
      g.add(box(0.5, 0.95, 0.1, getBlockMaterial('door'), 0, 0.48, 1.02));
      const win = box(0.45, 0.45, 0.1, 0xfef08a, 0.65, 0.95, 1.02);
      win.material.emissive = new THREE.Color(0xfacc15);
      g.add(win);
    } else if (type === 'desert_pyramid') {
      // Iconic 4-Tier Stepped Desert Pyramid with Golden Capstone!
      const sm = getBlockMaterial('wall_desert');
      g.add(box(3.4, 0.8, 3.4, sm, 0, 0.4, 0));
      g.add(box(2.5, 0.8, 2.5, sm, 0, 1.2, 0));
      g.add(box(1.6, 0.8, 1.6, sm, 0, 2.0, 0));
      const cap = box(0.85, 0.7, 0.85, getBlockMaterial('gold_block'), 0, 2.75, 0);
      g.add(cap);
    } else if (type === 'palm_tree') {
      g.add(box(0.32, 0.8, 0.32, 0x92400e, 0, 0.4, 0));
      g.add(box(0.3, 0.8, 0.3, 0xa16207, 0.12, 1.15, 0.08));
      g.add(box(0.28, 0.7, 0.28, 0x92400e, 0.22, 1.85, 0.14));
      g.add(box(1.5, 0.22, 0.45, 0x22c55e, 0.22, 2.25, 0.14));
      g.add(box(0.45, 0.22, 1.5, 0x16a34a, 0.22, 2.25, 0.14));
    } else if (type === 'snow_igloo') {
      // Stepped Snow Igloo with Warm Lantern Entrance!
      g.add(box(2.2, 0.7, 2.2, 0xeef6ff, 0, 0.35, 0));
      g.add(box(1.6, 0.65, 1.6, 0xf8fafc, 0, 1.0, 0));
      g.add(box(0.9, 0.45, 0.9, 0xffffff, 0, 1.52, 0));
      const arch = box(0.7, 0.65, 0.55, 0xcbd5e1, 0, 0.32, 1.15);
      const glow = box(0.42, 0.45, 0.12, 0xfef08a, 0, 0.26, 1.42);
      glow.material.emissive = new THREE.Color(0xf59e0b);
      g.add(arch, glow);
    } else if (type === 'nether_tower') {
      const nm = getBlockMaterial('wall_nether');
      g.add(box(1.6, 3.2, 1.6, nm, 0, 1.6, 0));
      g.add(box(2.0, 0.45, 2.0, nm, 0, 3.3, 0));
      const fire = box(0.95, 0.95, 0.95, 0xf97316, 0, 3.9, 0);
      fire.material.emissive = new THREE.Color(0xea580c);
      g.add(fire);
    } else if (type === 'end_spire') {
      // Towering Obsidian Pillar with Floating Glowing End Crystal!
      g.add(box(1.2, 4.2, 1.2, 0x1e1b4b, 0, 2.1, 0));
      g.add(box(1.4, 0.3, 1.4, 0x312e81, 0, 4.25, 0));
      const cry = box(0.68, 0.68, 0.68, 0xe879f9, 0, 5.05, 0);
      cry.material.emissive = new THREE.Color(0xc026d3);
      cry.rotation.set(Math.PI / 4, Math.PI / 4, 0);
      g.add(cry);
      g.userData.crystal = cry;
    }
    return g;
  }

  // 3D Pulsing Jumpable Hazard Trap (Spike/Magma Pressure Plate)
  function createTrapMesh(biomeId) {
    const g = new THREE.Group();
    const base = box(0.92, 0.08, 0.92, 0x334155, 0, 0.04, 0);
    const activeCol = biomeId === 'snow' ? 0x38bdf8 : biomeId === 'end' ? 0xd946ef : 0xef4444;
    const spikes = new THREE.Group();
    const coords = [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]];
    coords.forEach(([sx, sz]) => {
      const sp = box(0.16, 0.42, 0.16, activeCol, sx, 0.22, sz);
      sp.material.emissive = new THREE.Color(activeCol).multiplyScalar(0.55);
      spikes.add(sp);
    });
    g.add(base, spikes);
    g.userData.spikes = spikes;
    return g;
  }

  CraftMath.Models3D = {
    getBlockMaterial,
    createNameLabel,
    createHeroMesh,
    createPetMesh,
    createVillagerMesh,
    createMobMesh,
    createTreeMesh,
    createChestMesh,
    createOreMesh,
    createTorchMesh,
    createPortalMesh,
    createBuriedXMesh,
    createAirdropMesh,
    createBuildBlockMesh,
    createHouseSignMesh,
    createLandmarkMesh,
    createTrapMesh
  };
})();
