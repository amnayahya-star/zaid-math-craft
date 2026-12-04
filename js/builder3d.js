// True 3D Minecraft Hero Walk-and-Build Island ("بيتي 3D"):
// The Hero walks freely around the island (with Pet!) and physically places/stacks/breaks 3D blocks right in front of him!
(function () {
  const CraftMath = (window.CraftMath = window.CraftMath || {});

  const SIZE = 12;
  const MAX_H = 6;

  const BLUEPRINT_STAGES = [
    {
      id: 'bp_1',
      title: 'المرحلة 1: الأركان والباب',
      desc: 'امشِ للأركان الأربعة واضغط (Space / ضع بلوكة) لبناء الأعمدة والباب!',
      rewardE: 15, rewardD: 1, rewardXp: 25,
      cells: [[4, 0, 4], [7, 0, 4], [4, 0, 7], [7, 0, 7], [5, 0, 7]]
    },
    {
      id: 'bp_2',
      title: 'المرحلة 2: الجدران والنوافذ والسرير',
      desc: 'أكمل جدران الدور الأول وضع سريراً أحمر داخل بيتك!',
      rewardE: 20, rewardD: 2, rewardXp: 35,
      cells: [[5, 0, 4], [6, 0, 4], [4, 0, 5], [4, 0, 6], [7, 0, 5], [7, 0, 6], [6, 0, 7], [5, 0, 5]]
    },
    {
      id: 'bp_3',
      title: 'المرحلة 3: الطابق الثاني والمشاعل',
      desc: 'قف أمام الجدار واضغط (ضع بلوكة) ليرص طابقاً ثانياً فوقه وضع مشعلين أمام الباب!',
      rewardE: 30, rewardD: 4, rewardXp: 55, grantTrophy: true,
      cells: [
        [4, 1, 4], [5, 1, 4], [6, 1, 4], [7, 1, 4],
        [4, 1, 7], [5, 1, 7], [6, 1, 7], [7, 1, 7],
        [4, 0, 8], [7, 0, 8]
      ]
    }
  ];

  let canvas = null;
  let renderer, scene, camera, raycaster;
  let groundGroup, blocksGroup, blueprintGroup, dynGroup;
  let sunLight, hemiLight;
  let blockMeshes = {};
  let targetBoxMesh = null;
  let signMesh = null;

  // Controllable 3D Hero & Pet on the island (with real 3D Jump & Roof-Climbing Physics!)
  let heroObj = { x: 5.5, y: 0, z: 9.5, vy: 0, onGround: true, rotY: Math.PI, walkPhase: 0, swingTimer: 0, mesh: null };
  let petObj = { x: 4.4, y: 0, z: 9.8, rotY: Math.PI, walkPhase: 0, mesh: null };
  let walkClickTarget = null;
  let bedHealCooldown = 0;

  let selectedBlock = 'wood'; // Always a real block ID (break is its own action button / X key!)
  let nightPreview = false;
  let blueprintOn = false;
  let earnMode = false;
  let earnQ = null;
  let isOpen = false;
  let animRaf = null;
  let lastTs = 0;
  let orbitAngle = 0;
  let targetOrbitAngle = 0;
  let particles = [];
  let defense = null;

  const walkKeys = {};
  const touchDir = { x: 0, z: 0 };

  function el(id) {
    return document.getElementById(id);
  }

  function ensureGrid3D(state) {
    if (!state.islandGrid3D) {
      state.islandGrid3D = {};
      Object.entries(state.islandGrid || {}).forEach(([k, blkId]) => {
        const [gx, gz] = k.split(',').map(Number);
        if (gx >= 0 && gx < SIZE && gz >= 0 && gz < SIZE) {
          state.islandGrid3D[`${gx},0,${gz}`] = blkId;
        }
      });
    }
    return state.islandGrid3D;
  }

  function clearGroup(grp) {
    while (grp.children.length > 0) grp.remove(grp.children[0]);
  }

  function spawnParticles3D(x, y, z, colorHex, count = 10) {
    const geom = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geom, mat);
      m.position.set(x, y, z);
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      dynGroup.add(m);
      particles.push({
        mesh: m,
        vx: Math.cos(ang) * (1.4 + Math.random() * 1.8),
        vy: 1.8 + Math.random() * 2.2,
        vz: Math.sin(ang) * (1.4 + Math.random() * 1.8),
        life: 0.55
      });
    }
  }

  function addBlockVisual(gx, gy, gz, blkId) {
    const key = `${gx},${gy},${gz}`;
    removeBlockVisual(key);
    const mesh = CraftMath.Models3D.createBuildBlockMesh(blkId);
    mesh.position.set(gx + 0.5, gy, gz + 0.5);
    blocksGroup.add(mesh);

    let light = null;
    const def = CraftMath.Data.BUILD_BLOCKS.find(b => b.id === blkId);
    if (def && def.glows) {
      light = new THREE.PointLight(blkId === 'diamond_block' ? 0x38bdf8 : 0xffaa33, nightPreview || defense ? 1.8 : 0.2, 5.5);
      light.position.set(gx + 0.5, gy + 0.9, gz + 0.5);
      blocksGroup.add(light);
    }
    blockMeshes[key] = { mesh, light, id: blkId };
  }

  function removeBlockVisual(key) {
    const entry = blockMeshes[key];
    if (!entry) return;
    blocksGroup.remove(entry.mesh);
    if (entry.light) blocksGroup.remove(entry.light);
    delete blockMeshes[key];
  }

  // Compute the 3D grid cell directly in front of where the Hero is facing!
  function getFrontCell() {
    const fx = Math.sin(heroObj.rotY);
    const fz = Math.cos(heroObj.rotY);
    const gx = Math.floor(heroObj.x + fx * 1.12);
    const gz = Math.floor(heroObj.z + fz * 1.12);
    if (gx < 0 || gx >= SIZE || gz < 0 || gz >= SIZE) return null;
    // Prevent placing directly on top of the hero's own standing cell
    if (gx === Math.floor(heroObj.x) && gz === Math.floor(heroObj.z)) return null;

    const grid = ensureGrid3D(CraftMath.state);
    // Find lowest open Y for smart vertical stacking (0..MAX_H-1) & topmost existing Y for breaking
    let nextEmptyY = 0;
    let topFilledY = -1;
    for (let y = 0; y < MAX_H; y++) {
      if (grid[`${gx},${y},${gz}`]) {
        topFilledY = y;
        nextEmptyY = y + 1;
      } else {
        break;
      }
    }
    return { gx, gz, nextEmptyY, topFilledY };
  }

  function heroPlaceBlockInFront() {
    if (!isOpen || defense || earnMode) return;
    const cell = getFrontCell();
    if (!cell || cell.nextEmptyY >= MAX_H) {
      CraftMath.Audio.wrong();
      CraftMath.UI.showToast('🧱 وجّه البطل نحو مكان فارغ داخل الجزيرة (أو الحد الأقصى 6 طوابق)!');
      return;
    }

    const state = CraftMath.state;
    const qty = (state.blocks && state.blocks[selectedBlock]) || 0;
    if (qty <= 0) {
      CraftMath.Audio.wrong();
      CraftMath.UI.showToast('🧱 نفدت هذه البلوكة! اضغط "➕ اربح 5 بلوكات" لحل سؤال ضرب وربحها فوراً!');
      return;
    }

    const grid = ensureGrid3D(state);
    const key = `${cell.gx},${cell.nextEmptyY},${cell.gz}`;
    state.blocks[selectedBlock]--;
    grid[key] = selectedBlock;
    state.placedBlocksCount = Object.keys(grid).length;
    addBlockVisual(cell.gx, cell.nextEmptyY, cell.gz, selectedBlock);

    // Animate Hero arm swing!
    heroObj.swingTimer = 0.25;
    const def = CraftMath.Data.BUILD_BLOCKS.find(b => b.id === selectedBlock);
    CraftMath.Audio.placeBlock();
    spawnParticles3D(cell.gx + 0.5, cell.nextEmptyY + 0.5, cell.gz + 0.5, def ? def.color : 0xfde047, 10);
    CraftMath.Data.persistSave(state);
    renderHotbar();
    refreshBlueprintVisuals();

    const unlocked = CraftMath.Data.checkAchievements(state);
    unlocked.forEach(a => CraftMath.UI.showAchievementToast(a));
    CraftMath.UI.updateHUD();
  }

  function heroBreakBlockInFront() {
    if (!isOpen || defense || earnMode) return;
    const cell = getFrontCell();
    if (!cell || cell.topFilledY < 0) {
      CraftMath.Audio.wrong();
      CraftMath.UI.showToast('⛏️ قف أمام بلوكة مبنية واضغط (كسر) لإزالتها وإرجاعها لمخزونك!');
      return;
    }

    const state = CraftMath.state;
    const grid = ensureGrid3D(state);
    const key = `${cell.gx},${cell.topFilledY},${cell.gz}`;
    const oldId = grid[key];
    if (!oldId) return;

    delete grid[key];
    state.blocks[oldId] = (state.blocks[oldId] || 0) + 1;
    state.placedBlocksCount = Object.keys(grid).length;
    removeBlockVisual(key);

    heroObj.swingTimer = 0.25;
    CraftMath.Audio.breakBlock();
    spawnParticles3D(cell.gx + 0.5, cell.topFilledY + 0.5, cell.gz + 0.5, 0xcbd5e1, 10);
    CraftMath.Data.persistSave(state);
    renderHotbar();
    refreshBlueprintVisuals();
  }

  // ==================== INTERACTIVE 3-STAGE HOLOGRAPHIC BLUEPRINT ====================
  function getActiveBlueprintStage(state) {
    const claimed = state.blueprintStagesClaimed || [];
    return BLUEPRINT_STAGES.find(st => !claimed.includes(st.id)) || null;
  }

  function refreshBlueprintVisuals() {
    clearGroup(blueprintGroup);
    const banner = el('builder-blueprint-bar');
    const state = CraftMath.state;
    if (!blueprintOn || !state || defense) {
      if (banner) banner.classList.add('hidden');
      return;
    }

    const stage = getActiveBlueprintStage(state);
    if (!stage) {
      if (banner) {
        banner.classList.remove('hidden');
        banner.innerHTML = '🏆 <b>مبروك! أكملت كل مراحل مخطط بيت الأحلام!</b> الآن زيّن جزيرتك كما تحب!';
      }
      return;
    }

    const grid = ensureGrid3D(state);
    let filled = 0;
    const holoGeom = new THREE.BoxGeometry(0.9, 0.9, 0.9);
    const holoMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.34, depthWrite: false });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, wireframe: true });

    stage.cells.forEach(([cx, cy, cz]) => {
      if (grid[`${cx},${cy},${cz}`]) {
        filled++;
      } else {
        const boxM = new THREE.Mesh(holoGeom, holoMat);
        boxM.position.set(cx + 0.5, cy + 0.5, cz + 0.5);
        const wireM = new THREE.Mesh(holoGeom, wireMat);
        wireM.position.copy(boxM.position);
        blueprintGroup.add(boxM, wireM);
      }
    });

    if (banner) {
      banner.classList.remove('hidden');
      banner.innerHTML = `📐 <b>${stage.title}:</b> ${stage.desc} <span class="bp-prog" dir="ltr">${filled}/${stage.cells.length}</span>`;
    }

    if (filled >= stage.cells.length) {
      if (!state.blueprintStagesClaimed) state.blueprintStagesClaimed = [];
      state.blueprintStagesClaimed.push(stage.id);
      state.emeralds += stage.rewardE;
      state.diamonds += stage.rewardD;
      if (stage.grantTrophy) state.blocks.trophy = (state.blocks.trophy || 0) + 1;
      CraftMath.Data.grantBuildBlocks(state, 4, true);
      const lvlRes = CraftMath.Data.addXp(state, stage.rewardXp);
      CraftMath.Data.persistSave(state);

      CraftMath.Audio.victory();
      CraftMath.Audio.cheer('victory', state.heroName);
      spawnParticles3D(5.5, 1.5, 5.5, 0xfde047, 24);
      CraftMath.UI.showToast(`📐🎉 أكملت ${stage.title}! (+${stage.rewardE} زمرد + ${stage.rewardD} ألماس + 4 بلوكات!)`);
      if (lvlRes.leveledUp) CraftMath.Engine.triggerLevelUpFx(lvlRes.level);
      renderHotbar();
      CraftMath.UI.updateHUD();
      setTimeout(refreshBlueprintVisuals, 350);
    }
  }

  function rebuildSceneBlocks() {
    Object.keys(blockMeshes).forEach(removeBlockVisual);
    const st = CraftMath.state;
    const grid = ensureGrid3D(st);
    Object.entries(grid).forEach(([k, blkId]) => {
      const [gx, gy, gz] = k.split(',').map(Number);
      addBlockVisual(gx, gy, gz, blkId);
    });

    // Personalized 3D Name Sign ("🏡 بيت زيد")
    if (signMesh) dynGroup.remove(signMesh);
    signMesh = CraftMath.Models3D.createHouseSignMesh(st.heroName);
    signMesh.position.set(1.5, 0, SIZE - 0.8);
    dynGroup.add(signMesh);

    // Ensure Hero spawns on a safe walkable spot
    if (getSurfaceHeightAt(heroObj.x, heroObj.z) > 0) {
      heroObj.x = 5.5;
      heroObj.y = 0;
      heroObj.vy = 0;
      heroObj.onGround = true;
      heroObj.z = 10.2;
      petObj.x = 4.5;
      petObj.y = 0;
      petObj.z = 10.4;
    }

    if (heroObj.mesh) dynGroup.remove(heroObj.mesh);
    if (petObj.mesh) dynGroup.remove(petObj.mesh);
    heroObj.mesh = CraftMath.Models3D.createHeroMesh(CraftMath.Data.getSkin(st), st.equippedSword, st.equippedArmor);
    heroObj.mesh.position.set(heroObj.x, heroObj.y, heroObj.z);
    heroObj.mesh.rotation.y = heroObj.rotY;
    dynGroup.add(heroObj.mesh);

    petObj.mesh = CraftMath.Models3D.createPetMesh(st.activePet || 'wolf', st.wolfCollar, st.wolfLevel);
    petObj.mesh.position.set(petObj.x, petObj.y, petObj.z);
    petObj.mesh.rotation.y = petObj.rotY;
    dynGroup.add(petObj.mesh);

    refreshBlueprintVisuals();
  }

  function renderHotbar() {
    const state = CraftMath.state;
    const bar = el('builder-hotbar');
    if (!bar || !state) return;
    bar.innerHTML = '';

    CraftMath.Data.BUILD_BLOCKS.forEach(blk => {
      const qty = (state.blocks && state.blocks[blk.id]) || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotbar-slot' + (selectedBlock === blk.id ? ' active' : '') + (qty <= 0 ? ' empty' : '');
      btn.title = blk.name;
      btn.innerHTML = `
        <span class="slot-icon">${blk.icon}</span>
        <span class="slot-count" dir="ltr">${qty}</span>
        <span class="slot-name">${blk.name}</span>
      `;
      btn.addEventListener('click', () => {
        selectedBlock = blk.id;
        CraftMath.Audio.click();
        renderHotbar();
      });
      bar.appendChild(btn);
    });

    // Update Place button label with currently selected block!
    const selDef = CraftMath.Data.BUILD_BLOCKS.find(b => b.id === selectedBlock);
    const placeBtn = el('btn-hero-place');
    if (placeBtn && selDef) {
      placeBtn.textContent = `${selDef.icon} ضع ${selDef.name} (E)`;
    }
  }

  // ==================== ➕ INSTANT "+5 BLOCKS FOR 1 MATH QUESTION" ====================
  function getUnlockedTables() {
    const state = CraftMath.state;
    const tables = [];
    CraftMath.Data.BIOMES.forEach(b => {
      if (state.unlockedBiomes.includes(b.id)) {
        b.tables.forEach(t => { if (!tables.includes(t)) tables.push(t); });
      }
    });
    return tables.length ? tables : [1, 2];
  }

  function openEarnBlocksPanel() {
    if (defense) return;
    earnMode = true;
    el('builder-hotbar').classList.add('hidden');
    el('builder-tip').classList.add('hidden');
    el('builder-earn-panel').classList.remove('hidden');
    renderEarnQuestion();
  }

  function closeEarnBlocksPanel() {
    earnMode = false;
    earnQ = null;
    el('builder-earn-panel').classList.add('hidden');
    if (!defense) {
      el('builder-hotbar').classList.remove('hidden');
      el('builder-tip').classList.remove('hidden');
    }
  }

  function renderEarnQuestion(feedback = '') {
    const q = CraftMath.Data.generateQuestion(getUnlockedTables(), CraftMath.state, false);
    earnQ = q;
    const blkDef = CraftMath.Data.BUILD_BLOCKS.find(b => b.id === selectedBlock);
    const targetName = blkDef && blkDef.id !== 'trophy' ? `${blkDef.icon} 5× ${blkDef.name}` : '🧱 5 بلوكات بناء متنوعة';
    el('earn-target-badge').textContent = `الجائزة: ${targetName}`;
    el('earn-equation').textContent = `${q.a} × ${q.b} = ?`;
    el('earn-feedback').textContent = feedback || 'حل مسألة الضرب واربح البلوكات فوراً لتكمل بيتك!';

    const grid = el('earn-choices');
    grid.innerHTML = '';
    q.choices.forEach(val => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-block-btn defense-choice-btn';
      btn.setAttribute('dir', 'ltr');
      btn.textContent = val;
      btn.addEventListener('click', () => {
        const state = CraftMath.state;
        const ok = val === earnQ.answer;
        CraftMath.Data.recordAnswer(state, earnQ.a, earnQ.b, ok);
        if (ok) {
          CraftMath.Audio.chestOpen();
          if (blkDef && blkDef.id !== 'trophy') {
            state.blocks[blkDef.id] = (state.blocks[blkDef.id] || 0) + 5;
          } else {
            CraftMath.Data.grantBuildBlocks(state, 5, false);
          }
          const lvlRes = CraftMath.Data.addXp(state, 10);
          CraftMath.Data.persistSave(state);
          spawnParticles3D(heroObj.x, 1.4, heroObj.z, 0x4ade80, 18);
          renderHotbar();
          CraftMath.UI.updateHUD();
          if (lvlRes.leveledUp) CraftMath.Engine.triggerLevelUpFx(lvlRes.level);
          CraftMath.UI.showToast(`🎉 أحسنت! ربحت ${targetName} و +10 XP!`);
          closeEarnBlocksPanel();
        } else {
          CraftMath.Audio.wrong();
          renderEarnQuestion(`💡 تذكّر: ${earnQ.a} × ${earnQ.b} = ${earnQ.answer} — جرّب هذا السؤال الآن!`);
        }
      });
      grid.appendChild(btn);
    });
  }

  // ==================== 🛡️ 3D NIGHT WAVE DEFENSE ====================
  function startDefenseWave() {
    closeEarnBlocksPanel();
    const kinds = ['zombie', 'skeleton', 'creeper', 'spider', 'zombie'];
    const invaders = kinds.map((kind, i) => {
      const m = CraftMath.Models3D.createMobMesh(kind, false);
      const startX = SIZE - 0.8 + i * 1.4;
      const startZ = 2 + (i % 4) * 2.2;
      m.position.set(startX, 0, startZ);
      m.rotation.y = -Math.PI / 2;
      dynGroup.add(m);
      return { id: i, kind, mesh: m, x: startX, z: startZ, speed: 0.42 + i * 0.04, alive: true };
    });

    defense = { invaders, projectiles: [], remaining: invaders.length, total: invaders.length, currentQ: null, hintText: '' };
    CraftMath.Audio.bossRoar();
    CraftMath.Audio.startMusic('boss');
    el('builder-hotbar').classList.add('hidden');
    el('builder-tip').classList.add('hidden');
    el('builder-action-strip').classList.add('hidden');
    el('builder-defense-panel').classList.remove('hidden');
    el('btn-builder-defend').textContent = '⏹️ إنهاء الدفاع';
    refreshBlueprintVisuals();
    nextDefenseQuestion();
  }

  function stopDefenseWave(restoreExploreMusic = true) {
    if (defense) {
      defense.invaders.forEach(inv => dynGroup.remove(inv.mesh));
      defense.projectiles.forEach(pr => dynGroup.remove(pr.mesh));
    }
    defense = null;
    if (restoreExploreMusic) CraftMath.Audio.startMusic('explore');
    el('builder-defense-panel').classList.add('hidden');
    el('builder-action-strip').classList.remove('hidden');
    el('builder-hotbar').classList.remove('hidden');
    el('builder-tip').classList.remove('hidden');
    el('btn-builder-defend').textContent = '🛡️ هجوم الليل';
    refreshBlueprintVisuals();
  }

  function nextDefenseQuestion() {
    if (!defense) return;
    const q = CraftMath.Data.generateQuestion(getUnlockedTables(), CraftMath.state, false);
    defense.currentQ = q;
    el('defense-wave-status').textContent = `👾 الوحوش المتبقية: ${defense.remaining} / ${defense.total}`;
    el('defense-equation').textContent = `${q.a} × ${q.b} = ?`;
    el('defense-hint').textContent = defense.hintText || 'أجب بسرعة لإطلاق سهم البرق وحماية بيتك 3D!';

    const grid = el('defense-choices');
    grid.innerHTML = '';
    q.choices.forEach(val => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-block-btn defense-choice-btn';
      btn.setAttribute('dir', 'ltr');
      btn.textContent = val;
      btn.addEventListener('click', () => handleDefenseAnswer(val));
      grid.appendChild(btn);
    });
  }

  function handleDefenseAnswer(val) {
    if (!defense || !defense.currentQ) return;
    const q = defense.currentQ;
    const isCorrect = val === q.answer;
    CraftMath.Data.recordAnswer(CraftMath.state, q.a, q.b, isCorrect);

    if (isCorrect) {
      defense.hintText = '⚡ ضربة موفقة! السهم أصاب الوحش!';
      CraftMath.Audio.arrowShoot();
      heroObj.swingTimer = 0.25;
      const target = defense.invaders.filter(i => i.alive).sort((a, b) => a.x - b.x)[0];
      if (target) {
        target.alive = false;
        target.mesh.visible = false;
        defense.remaining--;
        const bolt = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.16, 0.16),
          new THREE.MeshBasicMaterial({ color: 0xfde047 })
        );
        bolt.position.set(heroObj.x, 1.1, heroObj.z);
        dynGroup.add(bolt);
        defense.projectiles.push({ mesh: bolt, sx: heroObj.x, sz: heroObj.z, tx: target.x, tz: target.z, progress: 0 });
        spawnParticles3D(target.x, 1.0, target.z, 0xfde047, 16);
      }
      if (defense.remaining <= 0) finishDefenseVictory();
      else nextDefenseQuestion();
    } else {
      CraftMath.Audio.wrong();
      defense.hintText = `💡 تذكّر: ${q.a} × ${q.b} = ${q.answer} — الوحوش اقتربت قليلاً!`;
      defense.invaders.forEach(inv => { if (inv.alive) inv.x -= 0.7; });
      nextDefenseQuestion();
    }
  }

  function finishDefenseVictory() {
    const state = CraftMath.state;
    state.emeralds += 25;
    state.diamonds += 3;
    state.houseDefensesWon = (state.houseDefensesWon || 0) + 1;
    CraftMath.Data.grantBuildBlocks(state, 4, true);
    const lvlRes = CraftMath.Data.addXp(state, 45);
    CraftMath.Data.persistSave(state);

    stopDefenseWave(true);
    CraftMath.Audio.victory();
    CraftMath.Audio.cheer('victory', state.heroName);
    renderHotbar();
    CraftMath.UI.updateHUD();
    if (lvlRes.leveledUp) CraftMath.Engine.triggerLevelUpFx(lvlRes.level);
    const unlocked = CraftMath.Data.checkAchievements(state);
    unlocked.forEach(a => CraftMath.UI.showAchievementToast(a));
    CraftMath.UI.showToast('🛡️ بطل! حميت بيتك الـ 3D بنجاح! (+25 زمرد + 3 ألماس + 4 بلوكات نادرة!)');
  }

  // ==================== CONTINUOUS HERO WALK, JUMP & CLIMB MOVEMENT ====================
  function getSurfaceHeightAt(px, pz) {
    if (px < 0.35 || px > SIZE - 0.35 || pz < 0.35 || pz > SIZE - 0.35) return 99;
    const gx = Math.floor(px);
    const gz = Math.floor(pz);
    const grid = ensureGrid3D(CraftMath.state);
    let topH = 0;
    for (let y = 0; y < MAX_H; y++) {
      const blkId = grid[`${gx},${y},${gz}`];
      if (!blkId) continue;
      const def = CraftMath.Data.BUILD_BLOCKS.find(b => b.id === blkId);
      if (def && def.walkable) continue;
      topH = y + 1;
    }
    return topH;
  }

  function canStepTo(px, pz, curY) {
    const h = getSurfaceHeightAt(px, pz);
    return h <= curY + 0.35;
  }

  function triggerBuilderJump() {
    if (!isOpen || defense || earnMode || !heroObj.onGround) return;
    heroObj.vy = 7.4; // High enough to smoothly jump onto 1-block-tall walls & roofs!
    heroObj.onGround = false;
    CraftMath.Audio.jump();
    spawnParticles3D(heroObj.x, heroObj.y + 0.15, heroObj.z, 0xe2e8f0, 6);
  }

  function updateHeroAndPet(dt, ts) {
    if (bedHealCooldown > 0) bedHealCooldown -= dt;
    if (heroObj.swingTimer > 0) heroObj.swingTimer = Math.max(0, heroObj.swingTimer - dt);

    if (!defense && !earnMode) {
      let ix = touchDir.x;
      let iz = touchDir.z;
      if (walkKeys['ArrowUp'] || walkKeys['KeyW']) iz -= 1;
      if (walkKeys['ArrowDown'] || walkKeys['KeyS']) iz += 1;
      if (walkKeys['ArrowLeft'] || walkKeys['KeyA']) ix -= 1;
      if (walkKeys['ArrowRight'] || walkKeys['KeyD']) ix += 1;
      if (walkKeys['KeyQ']) targetOrbitAngle -= dt * 1.6;
      if (walkKeys['KeyR']) targetOrbitAngle += dt * 1.6;

      let wx = 0, wz = 0;
      if (ix !== 0 || iz !== 0) {
        walkClickTarget = null;
        const cos = Math.cos(orbitAngle), sin = Math.sin(orbitAngle);
        wx = ix * cos + iz * sin;
        wz = -ix * sin + iz * cos;
      } else if (walkClickTarget) {
        const dx = walkClickTarget.x - heroObj.x;
        const dz = walkClickTarget.z - heroObj.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.18) walkClickTarget = null;
        else { wx = dx / d; wz = dz / d; }
      }

      const mag = Math.hypot(wx, wz);
      if (mag > 0.01) {
        const nx = wx / Math.max(1, mag), nz = wz / Math.max(1, mag);
        const sx = nx * 4.0 * dt, sz = nz * 4.0 * dt;
        if (canStepTo(heroObj.x + sx, heroObj.z, heroObj.y)) heroObj.x += sx;
        if (canStepTo(heroObj.x, heroObj.z + sz, heroObj.y)) heroObj.z += sz;
        heroObj.rotY = Math.atan2(nx, nz);
        heroObj.walkPhase += dt * 11;
      } else {
        heroObj.walkPhase = 0;
      }
    }

    // Real 3D Gravity & Landing on Ground or Top of Any Block/Roof!
    const floorY = getSurfaceHeightAt(heroObj.x, heroObj.z);
    if (!heroObj.onGround || heroObj.y > floorY + 0.02 || heroObj.vy > 0) {
      heroObj.y += heroObj.vy * dt;
      heroObj.vy -= 19.5 * dt;
      if (heroObj.y <= floorY) {
        if (!heroObj.onGround && heroObj.vy < -2) {
          CraftMath.Audio.land();
          spawnParticles3D(heroObj.x, floorY + 0.1, heroObj.z, 0xcbd5e1, 5);
        }
        heroObj.y = floorY;
        heroObj.vy = 0;
        heroObj.onGround = true;
      }
    } else {
      heroObj.y = floorY;
      heroObj.onGround = true;
    }

    if (heroObj.mesh) {
      const bob = heroObj.onGround ? Math.abs(Math.sin(heroObj.walkPhase)) * 0.08 : 0;
      heroObj.mesh.position.set(heroObj.x, heroObj.y + bob, heroObj.z);
      heroObj.mesh.rotation.y = heroObj.rotY;
      const a = heroObj.mesh.userData.anim;
      if (a) {
        const sw = heroObj.onGround ? Math.sin(heroObj.walkPhase) * 0.55 : 0.35;
        a.legL.rotation.x = sw;
        a.legR.rotation.x = -sw;
        a.armL.rotation.x = heroObj.onGround ? -sw * 0.6 : -0.75;
        a.armR.rotation.x = heroObj.swingTimer > 0
          ? -1.45 * Math.sin((heroObj.swingTimer / 0.25) * Math.PI)
          : (heroObj.onGround ? sw * 0.5 : -0.55);
      }
    }

    // Pet smoothly follows Hero everywhere (even climbing up onto roofs!)
    const pdx = heroObj.x - petObj.x, pdz = heroObj.z - petObj.z;
    const pd = Math.hypot(pdx, pdz);
    if (pd > 1.05) {
      petObj.x += (pdx / pd) * 3.8 * dt;
      petObj.z += (pdz / pd) * 3.8 * dt;
      petObj.rotY = Math.atan2(pdx, pdz);
      petObj.walkPhase += dt * 12;
    } else {
      petObj.walkPhase = 0;
    }
    const petFloor = getSurfaceHeightAt(petObj.x, petObj.z);
    petObj.y += (petFloor - petObj.y) * Math.min(1, dt * 10);
    if (petObj.mesh) {
      petObj.mesh.position.set(petObj.x, petObj.y + Math.abs(Math.sin(petObj.walkPhase)) * 0.08, petObj.z);
      petObj.mesh.rotation.y = petObj.rotY;
      const pa = petObj.mesh.userData.anim;
      if (pa) {
        if (pa.tail) pa.tail.rotation.y = Math.sin(ts * 0.012) * 0.4;
        if (pa.hoverBody) pa.hoverBody.position.y = 1.1 + Math.sin(ts * 0.006) * 0.14;
        if (pa.wingL && pa.wingR) {
          const fl = Math.sin(ts * 0.018) * 0.5;
          pa.wingL.rotation.z = fl; pa.wingR.rotation.z = -fl;
        }
      }
    }

    // Update glowing 3D Target Frame right in front of the Hero!
    if (targetBoxMesh) {
      const cell = !defense && !earnMode ? getFrontCell() : null;
      if (cell && cell.nextEmptyY < MAX_H) {
        targetBoxMesh.visible = true;
        targetBoxMesh.position.set(cell.gx + 0.5, cell.nextEmptyY + 0.5, cell.gz + 0.5);
        const pulse = 0.96 + Math.sin(ts * 0.009) * 0.04;
        targetBoxMesh.scale.set(pulse, pulse, pulse);
      } else {
        targetBoxMesh.visible = false;
      }
    }

    // Cozy Red Bed Healing when stepping onto bed!
    if (bedHealCooldown <= 0 && !defense) {
      const gx = Math.floor(heroObj.x), gz = Math.floor(heroObj.z);
      const grid = ensureGrid3D(CraftMath.state);
      if (grid[`${gx},0,${gz}`] === 'bed') {
        const maxHp = CraftMath.Data.getMaxHp(CraftMath.state);
        if (CraftMath.state.hp < maxHp) {
          CraftMath.state.hp = maxHp;
          CraftMath.Data.persistSave(CraftMath.state);
          CraftMath.Audio.chestOpen();
          spawnParticles3D(heroObj.x, 1.0, heroObj.z, 0x4ade80, 14);
          CraftMath.UI.updateHUD();
          CraftMath.UI.showToast('🛏️ ارتحت على سريرك الأحمر واستعدت كل قلوبك!');
        } else {
          CraftMath.Audio.pickupPop();
          CraftMath.UI.showToast('🛏️ يا له من سرير مريح داخل بيتك!');
        }
        bedHealCooldown = 4.0;
      }
    }
  }

  function loop(ts) {
    if (!isOpen) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;

    updateHeroAndPet(dt, ts);

    // Camera follows Hero smoothly (or shows whole island during Night Defense)
    orbitAngle += (targetOrbitAngle - orbitAngle) * Math.min(1, dt * 8);
    const focusX = defense ? SIZE / 2 : heroObj.x;
    const focusZ = defense ? SIZE / 2 : heroObj.z;
    const radius = defense ? 14.5 : 8.5;
    const camY = defense ? 11.5 : 7.6;

    camera.position.x += (focusX + Math.sin(orbitAngle) * radius - camera.position.x) * Math.min(1, dt * 7);
    camera.position.y += ((camY + (defense ? 0 : heroObj.y * 0.7)) - camera.position.y) * Math.min(1, dt * 7);
    camera.position.z += (focusZ + Math.cos(orbitAngle) * radius - camera.position.z) * Math.min(1, dt * 7);
    camera.lookAt(focusX, 0.85 + (defense ? 0 : heroObj.y * 0.6), focusZ);

    const isNight = nightPreview || !!defense;
    scene.background = new THREE.Color(isNight ? 0x0b1026 : 0x60a5fa);
    sunLight.intensity = isNight ? 0.35 : 1.15;
    hemiLight.intensity = isNight ? 0.38 : 0.8;
    Object.values(blockMeshes).forEach(entry => {
      if (entry.light) entry.light.intensity = isNight ? 1.9 + Math.sin(ts * 0.014) * 0.2 : 0.15;
    });

    if (defense) {
      let breached = false;
      defense.invaders.forEach(inv => {
        if (!inv.alive) return;
        inv.x -= inv.speed * dt;
        inv.mesh.position.set(inv.x, Math.abs(Math.sin(ts * 0.008 + inv.id)) * 0.14, inv.z);
        if (inv.x < 1.6) breached = true;
      });
      for (let i = defense.projectiles.length - 1; i >= 0; i--) {
        const pr = defense.projectiles[i];
        pr.progress += dt * 4.5;
        const p = Math.min(1, pr.progress);
        pr.mesh.position.set(pr.sx + (pr.tx - pr.sx) * p, 1.1 + Math.sin(p * Math.PI) * 0.6, pr.sz + (pr.tz - pr.sz) * p);
        if (pr.progress >= 1) { dynGroup.remove(pr.mesh); defense.projectiles.splice(i, 1); }
      }
      if (breached) {
        CraftMath.Audio.wrong();
        stopDefenseWave(true);
        CraftMath.UI.showToast('🛡️ اقترب الوحش من بيتك! درع الجزيرة حماه ولم يتضرر — جرّب مرة ثانية!');
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 7.5 * dt;
      p.life -= dt;
      p.mesh.scale.setScalar(Math.max(0.01, p.life * 1.6));
      if (p.life <= 0) { dynGroup.remove(p.mesh); particles.splice(i, 1); }
    }

    renderer.render(scene, camera);
    animRaf = requestAnimationFrame(loop);
  }

  function bindDpadBtn(id, dx, dz) {
    const b = el(id);
    if (!b) return;
    const start = e => { e.preventDefault(); touchDir.x = dx; touchDir.z = dz; };
    const end = e => { e.preventDefault(); touchDir.x = 0; touchDir.z = 0; };
    b.addEventListener('pointerdown', start);
    b.addEventListener('pointerup', end);
    b.addEventListener('pointerleave', end);
    b.addEventListener('pointercancel', end);
  }

  function resizeBuilder() {
    if (!renderer || !camera || !canvas) return;
    const wrap = canvas.parentElement;
    const cw = Math.min(640, (wrap ? wrap.clientWidth - 12 : 640) || 640);
    const isCompact = window.innerWidth <= 600 || window.innerHeight <= 620;
    const ch = isCompact ? Math.round(cw * 0.56) : Math.round(cw * 0.625);
    const w = Math.max(260, cw);
    const h = Math.max(175, Math.min(400, ch));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 1.35 ? 48 : 42;
    camera.updateProjectionMatrix();
  }

  function init() {
    canvas = el('builder-canvas');
    if (!canvas) return;

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(640, 400, false);
    renderer.shadowMap.enabled = true;
    window.addEventListener('resize', () => { if (isOpen) resizeBuilder(); });

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x60a5fa);

    camera = new THREE.PerspectiveCamera(42, 640 / 400, 0.1, 80);
    raycaster = new THREE.Raycaster();

    hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3f6212, 0.8);
    scene.add(hemiLight);

    sunLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
    sunLight.position.set(14, 20, 14);
    sunLight.castShadow = true;
    scene.add(sunLight);

    groundGroup = new THREE.Group();
    blocksGroup = new THREE.Group();
    blueprintGroup = new THREE.Group();
    dynGroup = new THREE.Group();
    scene.add(groundGroup, blocksGroup, blueprintGroup, dynGroup);

    // Glowing Green Target Box always in front of the Hero!
    targetBoxMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 1.02, 1.02),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, wireframe: true })
    );
    targetBoxMesh.visible = false;
    scene.add(targetBoxMesh);

    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(48, 48),
      new THREE.MeshLambertMaterial({ color: 0x1d4ed8 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(SIZE / 2, -0.75, SIZE / 2);
    groundGroup.add(sea);

    const tileGeom = new THREE.BoxGeometry(1, 1, 1);
    const grassMat = CraftMath.Models3D.getBlockMaterial('grass_village');
    for (let z = 0; z < SIZE; z++) {
      for (let x = 0; x < SIZE; x++) {
        const tile = new THREE.Mesh(tileGeom, grassMat);
        tile.position.set(x + 0.5, -0.5, z + 0.5);
        tile.receiveShadow = true;
        groundGroup.add(tile);
      }
    }

    // Click/tap anywhere on the island to walk Hero right there!
    canvas.addEventListener('pointerdown', e => {
      if (!isOpen || defense || earnMode) return;
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const pt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(plane, pt)) {
        walkClickTarget = {
          x: Math.max(0.5, Math.min(SIZE - 0.5, pt.x)),
          z: Math.max(0.5, Math.min(SIZE - 0.5, pt.z))
        };
      }
    });

    // Keyboard controls inside House Island: WASD/Arrows move, Space jump, E/Enter place, X/Backspace break!
    window.addEventListener('keydown', e => {
      if (!isOpen) return;
      walkKeys[e.code] = true;
      if (defense || earnMode) return;
      if (e.code === 'Space') {
        e.preventDefault();
        triggerBuilderJump();
      } else if (e.code === 'KeyE' || e.code === 'Enter') {
        e.preventDefault();
        heroPlaceBlockInFront();
      } else if (e.code === 'KeyX' || e.code === 'Backspace') {
        e.preventDefault();
        heroBreakBlockInFront();
      }
    });
    window.addEventListener('keyup', e => { walkKeys[e.code] = false; });

    // On-screen D-Pad + Jump / Place / Break action buttons!
    bindDpadBtn('btn-pad-up', 0, -1);
    bindDpadBtn('btn-pad-down', 0, 1);
    bindDpadBtn('btn-pad-left', -1, 0);
    bindDpadBtn('btn-pad-right', 1, 0);
    el('btn-hero-jump').addEventListener('click', triggerBuilderJump);
    el('btn-hero-place').addEventListener('click', heroPlaceBlockInFront);
    el('btn-hero-break').addEventListener('click', heroBreakBlockInFront);

    el('btn-builder-earn').addEventListener('click', () => {
      CraftMath.Audio.click();
      if (earnMode) closeEarnBlocksPanel();
      else openEarnBlocksPanel();
    });
    el('btn-earn-close').addEventListener('click', () => { CraftMath.Audio.click(); closeEarnBlocksPanel(); });

    el('btn-builder-blueprint').addEventListener('click', () => {
      blueprintOn = !blueprintOn;
      CraftMath.Audio.click();
      el('btn-builder-blueprint').textContent = blueprintOn ? '📐 إخفاء المخطط' : '📐 مخطط بيت الأحلام';
      refreshBlueprintVisuals();
    });

    el('btn-builder-defend').addEventListener('click', () => {
      CraftMath.Audio.click();
      if (defense) stopDefenseWave(true);
      else startDefenseWave();
    });

    el('btn-builder-night').addEventListener('click', () => {
      nightPreview = !nightPreview;
      CraftMath.Audio.click();
      el('btn-builder-night').textContent = nightPreview ? '☀️ نهار' : '🌙 ليل';
    });

    el('btn-builder-rot-l').addEventListener('click', () => { targetOrbitAngle -= Math.PI / 4; CraftMath.Audio.click(); });
    el('btn-builder-rot-r').addEventListener('click', () => { targetOrbitAngle += Math.PI / 4; CraftMath.Audio.click(); });

    el('btn-builder-starter').addEventListener('click', () => {
      if (defense) return;
      const state = CraftMath.state;
      const grid = ensureGrid3D(state);
      const plan = [
        [4, 0, 4, 'wood'], [5, 0, 4, 'planks'], [6, 0, 4, 'planks'], [7, 0, 4, 'wood'],
        [4, 0, 5, 'planks'], [5, 0, 5, 'bed'], [6, 0, 5, 'crafting'], [7, 0, 5, 'planks'],
        [4, 0, 6, 'planks'], [7, 0, 6, 'planks'],
        [4, 0, 7, 'wood'], [5, 0, 7, 'door'], [6, 0, 7, 'planks'], [7, 0, 7, 'wood'],
        [4, 1, 4, 'wood'], [5, 1, 4, 'glass'], [6, 1, 4, 'glass'], [7, 1, 4, 'wood'],
        [4, 1, 5, 'glass'], [7, 1, 5, 'glass'],
        [4, 1, 6, 'planks'], [7, 1, 6, 'planks'],
        [4, 1, 7, 'wood'], [5, 1, 7, 'planks'], [6, 1, 7, 'glass'], [7, 1, 7, 'wood'],
        [4, 2, 4, 'roof'], [5, 2, 4, 'roof'], [6, 2, 4, 'roof'], [7, 2, 4, 'roof'],
        [4, 2, 7, 'roof'], [5, 2, 7, 'roof'], [6, 2, 7, 'roof'], [7, 2, 7, 'roof'],
        [4, 0, 8, 'torch'], [7, 0, 8, 'torch'], [2, 0, 4, 'tree_sapling']
      ];
      let placed = 0;
      plan.forEach(([x, y, z, id]) => {
        const key = `${x},${y},${z}`;
        if (!grid[key] && (state.blocks[id] || 0) > 0) {
          state.blocks[id]--;
          grid[key] = id;
          addBlockVisual(x, y, z, id);
          placed++;
        }
      });
      if (placed > 0) {
        state.placedBlocksCount = Object.keys(grid).length;
        CraftMath.Audio.chestOpen();
        CraftMath.Data.persistSave(state);
        renderHotbar();
        refreshBlueprintVisuals();
        const unlocked = CraftMath.Data.checkAchievements(state);
        unlocked.forEach(a => CraftMath.UI.showAchievementToast(a));
        CraftMath.UI.showToast('🏡 تم بناء بيت 3D! تحرك بالبطل وادخل من الباب الآن!');
      } else {
        CraftMath.UI.showToast('لديك بلوكات مبنية في هذا المكان بالفعل أو اضغط "➕ اربح 5 بلوكات"!');
      }
    });

    el('btn-builder-clear').addEventListener('click', () => {
      if (defense) return;
      const state = CraftMath.state;
      const grid = ensureGrid3D(state);
      const keys = Object.keys(grid);
      if (keys.length === 0) return;
      if (!confirm('هل تريد إزالة كل البلوكات الـ 3D وإرجاعها لمخزونك؟')) return;
      keys.forEach(k => {
        const id = grid[k];
        state.blocks[id] = (state.blocks[id] || 0) + 1;
        removeBlockVisual(k);
      });
      state.islandGrid3D = {};
      state.placedBlocksCount = 0;
      CraftMath.Audio.breakBlock();
      CraftMath.Data.persistSave(state);
      renderHotbar();
      refreshBlueprintVisuals();
    });
  }

  function open() {
    CraftMath.Audio.click();
    CraftMath.Engine.setPaused(true);
    isOpen = true;
    lastTs = performance.now();
    rebuildSceneBlocks();
    renderHotbar();
    el('modal-builder').classList.remove('hidden');
    resizeBuilder();
    animRaf = requestAnimationFrame(loop);
  }

  function close() {
    if (defense) stopDefenseWave(true);
    closeEarnBlocksPanel();
    Object.keys(walkKeys).forEach(k => (walkKeys[k] = false));
    touchDir.x = 0;
    touchDir.z = 0;
    walkClickTarget = null;
    isOpen = false;
    if (animRaf) cancelAnimationFrame(animRaf);
    animRaf = null;
    el('modal-builder').classList.add('hidden');
    CraftMath.Engine.setPaused(false);
  }

  CraftMath.Builder = { init, open, close };
})();
