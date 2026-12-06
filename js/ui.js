// UI Controller (Multilingual AR / FA / EN / FR): Title Screen, HUD + XP Bar, World Map, Shop, Achievements, Quests & Victory
(function () {
  const CraftMath = (window.CraftMath = window.CraftMath || {});

  let selectedSkinId = 'steve';
  let selectedTimerSec = 15;
  let selectedPracticeTables = [3, 4];
  let pendingNextBiomeId = null;

  function el(id) {
    return document.getElementById(id);
  }
  function t(key, vars) {
    return CraftMath.I18n.t(key, vars);
  }

  function showToast(msg) {
    const container = el('toast-container');
    const div = document.createElement('div');
    div.className = 'toast-item';
    div.textContent = msg;
    container.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.25s';
      setTimeout(() => div.remove(), 260);
    }, 3200);
  }

  function showAchievementToast(ach) {
    CraftMath.Audio.achievement();
    const slot = el('achievement-toast');
    if (!slot) return;
    const info = CraftMath.I18n.achInfo(ach.id);
    slot.innerHTML = `
      <div class="adv-icon">${ach.icon}</div>
      <div class="adv-body">
        <div class="adv-kicker">${t('adv_kicker', { xp: ach.rewardXp })}</div>
        <div class="adv-title">${info.title}</div>
      </div>
    `;
    slot.classList.remove('hidden');
    clearTimeout(slot._timer);
    slot._timer = setTimeout(() => slot.classList.add('hidden'), 4200);
  }

  // ==================== TITLE SCREEN ====================
  function renderHeroPreview() {
    const canvas = el('preview-hero-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const skin = CraftMath.Data.SKINS.find(s => s.id === selectedSkinId) || CraftMath.Data.SKINS[0];
    CraftMath.Sprites.drawWolf(ctx, 4, 52, 34, { collar: '#ef4444', level: 1 });
    CraftMath.Sprites.drawHero(ctx, 26, 16, 66, { skin, sword: 'diamond', armor: 'none', facing: 'down' });
  }

  function updateTitleDynamicLabels() {
    const existing = CraftMath.Data.loadSave();
    if (existing) {
      el('saved-hero-name').textContent = t('btn_continue', { name: existing.heroName });
    }
    el('btn-title-sound').textContent = CraftMath.Audio.isEnabled() ? t('sound_on') : t('sound_off');
  }

  function initTitleScreen() {
    // Wire all language picker pills (Title Screen & Report Modal)
    document.querySelectorAll('.lang-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        CraftMath.Audio.click();
        CraftMath.I18n.setLang(btn.dataset.lang);
      });
    });

    const picker = el('skin-picker');
    picker.innerHTML = '';
    CraftMath.Data.SKINS.forEach(skin => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skin-dot' + (skin.id === selectedSkinId ? ' active' : '');
      btn.style.background = skin.swatch;
      btn.title = skin.name;
      btn.addEventListener('click', () => {
        selectedSkinId = skin.id;
        picker.querySelectorAll('.skin-dot').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        CraftMath.Audio.click();
        renderHeroPreview();
      });
      picker.appendChild(btn);
    });

    el('timer-pills').querySelectorAll('.mc-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedTimerSec = Number(btn.dataset.sec);
        el('timer-pills').querySelectorAll('.mc-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        CraftMath.Audio.click();
      });
    });

    const existing = CraftMath.Data.loadSave();
    if (existing) {
      el('btn-continue-adventure').classList.remove('hidden');
      el('btn-new-save').classList.remove('hidden');
      el('hero-name-input').value = existing.heroName;
      selectedSkinId = existing.skinId || 'steve';
      selectedTimerSec = existing.timerSec || 15;
      picker.querySelectorAll('.skin-dot').forEach((b, i) => {
        b.classList.toggle('active', CraftMath.Data.SKINS[i].id === selectedSkinId);
      });
      el('timer-pills').querySelectorAll('.mc-pill').forEach(b => {
        b.classList.toggle('active', Number(b.dataset.sec) === selectedTimerSec);
      });
    }

    updateTitleDynamicLabels();
    renderHeroPreview();

    el('btn-start-adventure').addEventListener('click', () => {
      CraftMath.Audio.victory();
      const nameVal = el('hero-name-input').value.trim() || t('default_hero');
      const existingSave = CraftMath.Data.loadSave();
      if (existingSave) {
        existingSave.heroName = nameVal;
        existingSave.skinId = selectedSkinId;
        existingSave.timerSec = selectedTimerSec;
        CraftMath.state = existingSave;
      } else {
        CraftMath.state = CraftMath.Data.createDefaultSave(nameVal, selectedSkinId, selectedTimerSec);
      }
      CraftMath.Data.persistSave(CraftMath.state);
      enterGame();
    });

    el('btn-continue-adventure').addEventListener('click', () => {
      CraftMath.Audio.click();
      const saved = CraftMath.Data.loadSave();
      if (saved) {
        saved.timerSec = selectedTimerSec;
        CraftMath.state = saved;
        CraftMath.Data.persistSave(CraftMath.state);
        enterGame();
      }
    });

    el('btn-new-save').addEventListener('click', () => {
      if (confirm(t('confirm_new_save'))) {
        CraftMath.Data.clearSave();
        el('btn-continue-adventure').classList.add('hidden');
        el('btn-new-save').classList.add('hidden');
        el('hero-name-input').value = '';
        CraftMath.Audio.click();
      }
    });

    el('btn-title-sound').addEventListener('click', () => {
      const on = CraftMath.Audio.toggle();
      el('btn-title-sound').textContent = on ? t('sound_on') : t('sound_off');
      el('btn-toggle-sound').textContent = on ? '🔊' : '🔇';
    });
  }

  function enterGame() {
    el('screen-title').classList.remove('active');
    el('screen-game').classList.add('active');
    CraftMath.Engine.start();
    updateHUD();
  }

  // ==================== HUD & MINECRAFT XP BAR ====================
  function updateHUD() {
    const state = CraftMath.state;
    if (!state) return;
    const Data = CraftMath.Data;
    const I18n = CraftMath.I18n;
    const biome = CraftMath.Engine.getCurrentBiome() || Data.BIOMES[0];

    el('hud-hero-name').textContent = state.heroName;
    el('hud-emeralds').textContent = state.emeralds;
    el('hud-diamonds').textContent = state.diamonds;
    el('hud-sword-label').textContent = I18n.swordInfo(state.equippedSword).name;

    const lvl = state.level || 1;
    const need = Data.xpForNextLevel(lvl);
    const pct = Math.min(100, Math.round(((state.xp || 0) / need) * 100));
    el('hud-xp-level').textContent = lvl;
    el('hud-xp-fill').style.width = `${pct}%`;

    const maxHp = Data.getMaxHp(state);
    const heartsDiv = el('hud-hearts');
    heartsDiv.innerHTML = '';
    for (let i = 0; i < maxHp; i++) {
      const span = document.createElement('span');
      span.textContent = i < state.hp ? '❤️' : '🖤';
      heartsDiv.appendChild(span);
    }

    const avCanvas = el('hud-avatar');
    const actx = avCanvas.getContext('2d');
    actx.clearRect(0, 0, 32, 32);
    CraftMath.Sprites.drawHero(actx, 2, 2, 28, {
      skin: Data.getSkin(state),
      sword: state.equippedSword,
      armor: state.equippedArmor,
      facing: 'down'
    });

    const bName = I18n.biomeName(biome.id);
    const bossName = I18n.biomeBossName(biome.id);
    el('hud-biome-name').textContent = `${biome.icon} ${bName}`;
    el('hud-biome-tables').textContent = biome.tablesLabel;
    el('hud-biome-dot').style.background = biome.color;

    const prog = Data.getBiomeProgress(state, biome.id);
    const bossDefeated = state.defeatedBosses.includes(biome.id);
    const mText = el('mission-text');
    const mProg = el('mission-progress');

    if (bossDefeated) {
      mText.textContent = t('mission_done', { biome: bName });
      mProg.textContent = t('mission_done_tag');
    } else if (prog.defeatedMobs.length >= biome.requiredMobs) {
      mText.textContent = t('mission_boss_open', { boss: bossName });
      mProg.textContent = t('mission_boss_tag');
    } else {
      mText.textContent = t('mission_mobs', { req: biome.requiredMobs, boss: bossName });
      mProg.textContent = `${prog.defeatedMobs.length}/${biome.requiredMobs}`;
    }
  }

  // ==================== WORLD MAP & PRACTICE ====================
  function openMapModal() {
    CraftMath.Audio.click();
    CraftMath.Engine.setPaused(true);
    renderBiomesGrid();
    renderPracticeTables();
    el('modal-map').classList.remove('hidden');
  }

  function renderBiomesGrid() {
    const state = CraftMath.state;
    const I18n = CraftMath.I18n;
    const grid = el('biomes-grid');
    grid.innerHTML = '';

    const summaryEl = el('biomes-progress-summary');
    if (summaryEl) {
      const unlockedCount = CraftMath.Data.BIOMES.filter(b => state.unlockedBiomes.includes(b.id)).length;
      const defeatedCount = CraftMath.Data.BIOMES.filter(b => state.defeatedBosses.includes(b.id)).length;
      summaryEl.textContent = t('map_progress_summary', { u: unlockedCount, d: defeatedCount });
    }

    CraftMath.Data.BIOMES.forEach(b => {
      const unlocked = state.unlockedBiomes.includes(b.id);
      const defeated = state.defeatedBosses.includes(b.id);
      const isCurrent = state.currentBiomeId === b.id;
      const tableNum = b.tables[0];
      const st = (state.tableStats && state.tableStats[tableNum]) || { correct: 0, attempts: 0 };
      const masteryPct = st.attempts > 0 ? Math.round((st.correct / st.attempts) * 100) + '%' : t('table_new');

      const card = document.createElement('div');
      card.className = 'biome-card' + (isCurrent ? ' current' : '') + (defeated ? ' cleared' : '') + (!unlocked ? ' locked' : '');
      card.style.setProperty('--biome-accent', b.color);
      card.innerHTML = `
        <div class="biome-card-banner" style="background:${b.bgStage}">
          <span class="biome-stage-pill">${t('biome_stage_lbl', { n: b.stageNum || (b.index + 1) })}</span>
          <span class="biome-tables-hero" dir="ltr">${b.tablesLabel}</span>
        </div>
        <div class="biome-card-top">
          <div class="biome-swatch" style="background:${b.color}">${b.icon}</div>
          <div class="biome-title-col">
            <h3>${I18n.biomeName(b.id)} ${defeated ? '👑' : ''}</h3>
            <div class="biome-mastery-chip">${t('biome_mastery_lbl', { tbl: b.tablesLabel, pct: masteryPct })}</div>
          </div>
        </div>
        <div class="biome-meta">${t('biome_boss_lbl', { boss: I18n.biomeBossName(b.id) })}</div>
      `;

      const btn = document.createElement('button');
      btn.className = 'mc-btn ' + (isCurrent ? 'mc-btn-stone' : unlocked ? 'mc-btn-emerald' : 'mc-btn-stone');
      btn.textContent = isCurrent ? t('biome_here') : unlocked ? t('biome_travel') : t('biome_locked');
      btn.disabled = !unlocked || isCurrent;
      btn.addEventListener('click', () => {
        CraftMath.Audio.click();
        closeModal('modal-map');
        CraftMath.Engine.loadBiome(b.id);
      });
      card.appendChild(btn);
      grid.appendChild(card);
    });
  }

  function renderPracticeTables() {
    const state = CraftMath.state;
    const grid = el('practice-tables-grid');
    grid.innerHTML = '';

    for (let tNum = 1; tNum <= 10; tNum++) {
      const st = state.tableStats[tNum] || { correct: 0, attempts: 0 };
      const acc = st.attempts > 0 ? Math.round((st.correct / st.attempts) * 100) + '%' : t('table_new');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'table-pick-btn' + (selectedPracticeTables.includes(tNum) ? ' selected' : '');
      btn.innerHTML = `<span>×${tNum}</span><span class="table-pick-acc">${acc}</span>`;
      btn.addEventListener('click', () => {
        CraftMath.Audio.click();
        if (selectedPracticeTables.includes(tNum)) {
          if (selectedPracticeTables.length > 1) {
            selectedPracticeTables = selectedPracticeTables.filter(x => x !== tNum);
          }
        } else {
          selectedPracticeTables.push(tNum);
          selectedPracticeTables.sort((a, b) => a - b);
        }
        renderPracticeTables();
      });
      grid.appendChild(btn);
    }
  }

  // ==================== VILLAGER SHOP ====================
  function openShop() {
    CraftMath.Audio.click();
    CraftMath.Engine.setPaused(true);
    renderShop();
    el('modal-shop').classList.remove('hidden');
  }

  function renderShop() {
    const state = CraftMath.state;
    const I18n = CraftMath.I18n;
    el('shop-emeralds').textContent = state.emeralds;
    el('shop-diamonds').textContent = state.diamonds;

    const sGrid = el('shop-swords-grid');
    sGrid.innerHTML = '';
    CraftMath.Data.SWORDS.forEach(raw => {
      const loc = I18n.swordInfo(raw.id);
      const item = { ...raw, name: loc.name, desc: loc.desc };
      const owned = state.ownedSwords.includes(item.id);
      const equipped = state.equippedSword === item.id;
      const canBuy = state.emeralds >= item.costEmerald && state.diamonds >= item.costDiamond;

      sGrid.appendChild(makeShopCard(item, owned, equipped, canBuy, () => {
        if (owned) {
          state.equippedSword = item.id;
          CraftMath.Audio.click();
        } else if (canBuy) {
          state.emeralds -= item.costEmerald;
          state.diamonds -= item.costDiamond;
          state.ownedSwords.push(item.id);
          state.equippedSword = item.id;
          CraftMath.Audio.buy();
          showToast(t('toast_buy_sword', { name: item.name }));
        }
        CraftMath.Data.persistSave(state);
        if (CraftMath.Engine.refreshHeroAndPet) CraftMath.Engine.refreshHeroAndPet();
        renderShop();
        updateHUD();
      }));
    });

    const aGrid = el('shop-armor-grid');
    aGrid.innerHTML = '';
    CraftMath.Data.ARMORS.forEach(raw => {
      const loc = I18n.armorInfo(raw.id);
      const item = { ...raw, name: loc.name, desc: loc.desc };
      const owned = state.ownedArmors.includes(item.id);
      const equipped = state.equippedArmor === item.id;
      const canBuy = state.emeralds >= item.costEmerald && state.diamonds >= item.costDiamond;

      aGrid.appendChild(makeShopCard(item, owned, equipped, canBuy, () => {
        if (owned) {
          state.equippedArmor = item.id;
          state.hp = CraftMath.Data.getMaxHp(state);
          CraftMath.Audio.click();
        } else if (canBuy) {
          state.emeralds -= item.costEmerald;
          state.diamonds -= item.costDiamond;
          state.ownedArmors.push(item.id);
          state.equippedArmor = item.id;
          state.hp = CraftMath.Data.getMaxHp(state);
          CraftMath.Audio.buy();
          showToast(t('toast_buy_armor', { name: item.name }));
        }
        CraftMath.Data.persistSave(state);
        if (CraftMath.Engine.refreshHeroAndPet) CraftMath.Engine.refreshHeroAndPet();
        renderShop();
        updateHUD();
      }));
    });

    const wGrid = el('shop-wolf-grid');
    wGrid.innerHTML = '';
    CraftMath.Data.WOLF_ITEMS.forEach(raw => {
      const loc = I18n.wolfItemInfo(raw.id);
      const item = { ...raw, name: loc.name, desc: loc.desc };
      let owned = false;
      let equipped = false;
      if (item.kind === 'wolf_lvl') {
        owned = state.wolfLevel >= item.level;
        equipped = owned;
      } else if (item.kind === 'collar') {
        owned = state.ownedCollars.includes(item.color);
        equipped = state.wolfCollar === item.color;
      }
      const canBuy = state.emeralds >= item.costEmerald && state.diamonds >= item.costDiamond;

      wGrid.appendChild(makeShopCard(item, owned, equipped, canBuy, () => {
        if (item.kind === 'consumable') {
          if (!canBuy) return;
          state.emeralds -= item.costEmerald;
          state.diamonds -= item.costDiamond;
          state.potions++;
          CraftMath.Audio.buy();
          showToast(t('toast_buy_potion', { n: state.potions }));
        } else if (item.kind === 'wolf_lvl') {
          if (owned || !canBuy) return;
          state.emeralds -= item.costEmerald;
          state.diamonds -= item.costDiamond;
          state.wolfLevel = item.level;
          CraftMath.Audio.wolfBark();
          showToast(t('toast_buy_wolf', { lvl: item.level }));
        } else if (item.kind === 'collar') {
          if (owned) {
            state.wolfCollar = item.color;
            CraftMath.Audio.wolfBark();
          } else if (canBuy) {
            state.emeralds -= item.costEmerald;
            state.diamonds -= item.costDiamond;
            state.ownedCollars.push(item.color);
            state.wolfCollar = item.color;
            CraftMath.Audio.wolfBark();
            showToast(t('toast_buy_collar', { name: item.name }));
          }
        }
        CraftMath.Data.persistSave(state);
        if (CraftMath.Engine.refreshHeroAndPet) CraftMath.Engine.refreshHeroAndPet();
        const unlocked = CraftMath.Data.checkAchievements(state);
        unlocked.forEach(a => showAchievementToast(a));
        renderShop();
        updateHUD();
      }, item.kind === 'consumable' ? t('shop_have_count', { n: state.potions }) : null));
    });

    const pGrid = el('shop-pets-grid');
    if (pGrid) {
      pGrid.innerHTML = '';
      CraftMath.Data.PETS.forEach(pet => {
        const loc = I18n.petInfo(pet.id);
        const owned = (state.ownedPets || ['wolf']).includes(pet.id);
        const active = (state.activePet || 'wolf') === pet.id;
        const canBuy = state.emeralds >= pet.costEmerald && state.diamonds >= pet.costDiamond;

        const item = {
          name: owned ? loc.name : loc.eggName,
          icon: owned ? pet.icon : '🥚',
          desc: loc.powerText,
          costEmerald: pet.costEmerald,
          costDiamond: pet.costDiamond
        };

        const card = makeShopCard(item, owned, active, canBuy, () => {
          if (owned) {
            state.activePet = pet.id;
            state.hp = Math.min(CraftMath.Data.getMaxHp(state), Math.max(state.hp, CraftMath.Data.getMaxHp(state)));
            CraftMath.Audio.wolfBark();
            showToast(t('toast_pet_switch', { icon: pet.icon, name: loc.name }));
          } else if (canBuy) {
            state.emeralds -= pet.costEmerald;
            state.diamonds -= pet.costDiamond;
            if (!state.ownedPets.includes(pet.id)) state.ownedPets.push(pet.id);
            state.activePet = pet.id;
            state.hp = CraftMath.Data.getMaxHp(state);
            CraftMath.Audio.eggHatch();
            CraftMath.Audio.cheer('victory', state.heroName);
            showToast(t('toast_pet_hatch', { icon: pet.icon, name: loc.name }));
          }
          CraftMath.Data.persistSave(state);
          if (CraftMath.Engine.refreshHeroAndPet) CraftMath.Engine.refreshHeroAndPet();
          const unlocked = CraftMath.Data.checkAchievements(state);
          unlocked.forEach(a => showAchievementToast(a));
          renderShop();
          updateHUD();
        });

        const btn = card.querySelector('button');
        if (!owned && btn) btn.textContent = t('shop_hatch');
        else if (active && btn) btn.textContent = t('shop_companion_active');
        else if (owned && btn) btn.textContent = t('shop_companion_pick');

        pGrid.appendChild(card);
      });
    }
  }

  function makeShopCard(item, owned, equipped, canBuy, onClick, extraBadge = null) {
    const card = document.createElement('div');
    card.className = 'shop-item-card' + (equipped ? ' equipped' : '');

    let priceHtml = '';
    if (!owned || extraBadge) {
      if (item.costEmerald > 0) priceHtml += `<span class="price-tag"><span class="res-icon res-emerald"></span><span dir="ltr">${item.costEmerald}</span></span>`;
      if (item.costDiamond > 0) priceHtml += `<span class="price-tag"><span class="res-icon res-diamond"></span><span dir="ltr">${item.costDiamond}</span></span>`;
      if (!priceHtml) priceHtml = `<span class="price-tag">${t('shop_free')}</span>`;
    } else {
      priceHtml = `<span class="price-tag" style="color:#4ade80">${t('shop_owned')}</span>`;
    }

    card.innerHTML = `
      <div>
        <div class="shop-item-head">
          <div class="shop-item-icon">${item.icon}</div>
          <div>
            <div class="shop-item-title">${item.name}</div>
            <div class="shop-item-desc">${item.desc}${extraBadge ? ` • <b>${extraBadge}</b>` : ''}</div>
          </div>
        </div>
      </div>
      <div class="shop-price-row">
        <div style="display:flex;gap:10px">${priceHtml}</div>
      </div>
    `;

    const btn = document.createElement('button');
    if (extraBadge) {
      btn.className = 'mc-btn mc-btn-emerald mc-btn-sm';
      btn.textContent = t('shop_buy');
      btn.disabled = !canBuy;
    } else if (equipped) {
      btn.className = 'mc-btn mc-btn-stone mc-btn-sm';
      btn.textContent = t('shop_equipped');
      btn.disabled = true;
    } else if (owned) {
      btn.className = 'mc-btn mc-btn-diamond mc-btn-sm';
      btn.textContent = t('shop_equip');
    } else {
      btn.className = 'mc-btn mc-btn-emerald mc-btn-sm';
      btn.textContent = t('shop_buy');
      btn.disabled = !canBuy;
    }
    btn.addEventListener('click', onClick);
    card.querySelector('.shop-price-row').appendChild(btn);
    return card;
  }

  // ==================== PARENT PROGRESS REPORT & ACHIEVEMENTS ====================
  function openReportModal() {
    CraftMath.Audio.click();
    CraftMath.Engine.setPaused(true);
    renderReportContent();
    el('modal-report').classList.remove('hidden');
  }

  function renderReportContent() {
    const state = CraftMath.state;
    if (!state) return;
    const I18n = CraftMath.I18n;

    const acc = state.totalAttempts > 0 ? Math.round((state.totalCorrect / state.totalAttempts) * 100) : 0;
    el('report-summary').innerHTML = `
      <div class="stat-card"><div class="stat-val" dir="ltr">Lv.${state.level || 1}</div><div class="stat-lbl">${t('stat_level')}</div></div>
      <div class="stat-card"><div class="stat-val" dir="ltr">${state.totalCorrect}</div><div class="stat-lbl">${t('stat_correct')}</div></div>
      <div class="stat-card"><div class="stat-val" dir="ltr">${acc}%</div><div class="stat-lbl">${t('stat_accuracy')}</div></div>
      <div class="stat-card"><div class="stat-val" dir="ltr">${state.bestStreak} 🔥</div><div class="stat-lbl">${t('stat_streak')}</div></div>
    `;

    const tGrid = el('report-tables-grid');
    tGrid.innerHTML = '';
    for (let tNum = 1; tNum <= 10; tNum++) {
      const st = state.tableStats[tNum] || { correct: 0, attempts: 0 };
      const pct = st.attempts > 0 ? Math.round((st.correct / st.attempts) * 100) : null;
      let cls = '';
      if (pct !== null) {
        if (pct >= 80) cls = 'mastered';
        else if (pct >= 55) cls = 'learning';
        else cls = 'needs-work';
      }
      const cell = document.createElement('div');
      cell.className = `report-table-cell ${cls}`;
      cell.innerHTML = `
        <div class="rt-num">×${tNum}</div>
        <div class="rt-pct">${pct !== null ? pct + '%' : '—'}</div>
        <div class="rt-cnt">${st.correct}/${st.attempts}</div>
      `;
      tGrid.appendChild(cell);
    }

    const weakList = Object.values(state.factStats || {})
      .filter(f => f.wrong > 0)
      .sort((a, b) => (b.wrong - b.correct) - (a.wrong - a.correct))
      .slice(0, 6);

    const weakBox = el('report-weak-box');
    if (weakList.length === 0) {
      weakBox.innerHTML = t('report_no_weak');
    } else {
      const pills = weakList.map(f => `<span style="display:inline-block;background:#1e293b;border:1px solid #f87171;padding:2px 9px;border-radius:4px;margin:3px" dir="ltr">${f.a} × ${f.b} = ${f.a * f.b}</span>`).join('');
      weakBox.innerHTML = `<div><b>${t('report_weak_title')}</b></div><div style="margin-top:6px">${pills}</div>`;
    }

    const achGrid = el('achievements-grid');
    achGrid.innerHTML = '';
    CraftMath.Data.ACHIEVEMENTS.forEach(ach => {
      const info = I18n.achInfo(ach.id);
      const done = (state.achievements || []).includes(ach.id);
      const card = document.createElement('div');
      card.className = 'ach-card' + (done ? ' unlocked' : '');
      card.innerHTML = `
        <div class="ach-icon">${ach.icon}</div>
        <div>
          <div class="ach-title">${info.title} ${done ? '✅' : '🔒'}</div>
          <div class="ach-desc">${info.desc}</div>
        </div>
      `;
      achGrid.appendChild(card);
    });

    el('report-timer-pills').querySelectorAll('.mc-pill').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.sec) === state.timerSec);
    });
    el('btn-toggle-voice').textContent = CraftMath.Audio.isVoiceEnabled() ? t('voice_on') : t('voice_off');
  }

  // ==================== GUIDE DIALOG & QUESTS ====================
  function openGuideDialog(biome, questState, onClaim) {
    CraftMath.Engine.setPaused(true);
    const I18n = CraftMath.I18n;
    el('dialog-npc-name').textContent = I18n.biomeGuideName(biome.id);

    let bodyHtml = `<p>${I18n.biomeGuideGreeting(biome.id)}</p>`;
    if (biome.quest) {
      const q = biome.quest;
      const statusBadge =
        questState === 'done' ? `<span style="color:#4ade80">${t('quest_done')}</span>` :
        questState === 'ready' ? `<span style="color:#fde047">${t('quest_ready')}</span>` :
        `<span style="color:#38bdf8">${t('quest_active')}</span>`;
      bodyHtml += `
        <div class="quest-box">
          <div class="quest-head"><b>${I18n.biomeQuestTitle(biome.id)}</b> ${statusBadge}</div>
          <div class="quest-desc">${I18n.biomeQuestDesc(biome.id)}</div>
          <div class="quest-reward">${t('quest_reward_line', { e: q.rewardE, d: q.rewardD, xp: q.rewardXp })}</div>
        </div>
      `;
    }

    el('dialog-npc-text').innerHTML = bodyHtml;

    const c = el('dialog-npc-canvas');
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    CraftMath.Sprites.drawVillager(ctx, 4, 4, 56, 'guide');

    const actions = el('dialog-actions');
    actions.innerHTML = '';
    if (questState === 'ready' && onClaim) {
      const claimBtn = document.createElement('button');
      claimBtn.className = 'mc-btn mc-btn-gold';
      claimBtn.textContent = t('btn_claim_quest');
      claimBtn.addEventListener('click', () => {
        closeModal('modal-dialog');
        onClaim();
      });
      actions.appendChild(claimBtn);
    }
    const okBtn = document.createElement('button');
    okBtn.className = 'mc-btn mc-btn-emerald';
    okBtn.textContent = t('btn_ok');
    okBtn.addEventListener('click', () => {
      CraftMath.Audio.click();
      closeModal('modal-dialog');
    });
    actions.appendChild(okBtn);

    el('modal-dialog').classList.remove('hidden');
  }

  function showVictoryModal(title, message, rewards, nextBiomeId) {
    CraftMath.Engine.setPaused(true);
    pendingNextBiomeId = nextBiomeId;
    el('victory-title').textContent = title;
    el('victory-message').textContent = message;
    let rHtml = '';
    if (rewards.emeralds) rHtml += `<span class="reward-pill"><span class="res-icon res-emerald"></span> <span dir="ltr">+${rewards.emeralds}</span> ${t('reward_emeralds')}</span>`;
    if (rewards.diamonds) rHtml += `<span class="reward-pill"><span class="res-icon res-diamond"></span> <span dir="ltr">+${rewards.diamonds}</span> ${t('reward_diamonds')}</span>`;
    if (rewards.blocks) rHtml += `<span class="reward-pill">🧱 <span dir="ltr">+${rewards.blocks}</span> ${t('reward_blocks')}</span>`;
    if (rewards.trophy) rHtml += `<span class="reward-pill">${t('reward_trophy')}</span>`;
    el('victory-rewards').innerHTML = rHtml;

    const btn = el('btn-victory-continue');
    btn.textContent = nextBiomeId ? t('victory_next_biome') : t('victory_continue');
    el('modal-victory').classList.remove('hidden');
  }

  function closeModal(id) {
    if (id === 'modal-builder') {
      CraftMath.Builder.close();
      return;
    }
    el(id).classList.add('hidden');
    const openModals = document.querySelectorAll('.modal-overlay:not(.hidden)');
    if (openModals.length === 0) {
      CraftMath.Engine.setPaused(false);
    }
  }

  function initModalsAndTabs() {
    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        CraftMath.Audio.click();
        closeModal(btn.dataset.close);
      });
    });

    document.querySelectorAll('.modal-card').forEach(card => {
      const tabs = card.querySelectorAll('.mc-tab');
      tabs.forEach(tab => {
        tab.addEventListener('click', () => {
          CraftMath.Audio.click();
          tabs.forEach(tBtn => tBtn.classList.remove('active'));
          tab.classList.add('active');
          card.querySelectorAll('.tab-panel').forEach(p => {
            p.classList.toggle('hidden', p.id !== tab.dataset.tab);
            p.classList.toggle('active', p.id === tab.dataset.tab);
          });
        });
      });
    });

    const mobileDrawer = el('hud-collapsible-btns');
    const closeDrawer = () => { if (mobileDrawer) mobileDrawer.classList.remove('open'); };

    el('btn-mobile-menu').addEventListener('click', e => {
      e.stopPropagation();
      CraftMath.Audio.click();
      if (mobileDrawer) mobileDrawer.classList.toggle('open');
    });

    document.addEventListener('pointerdown', e => {
      if (mobileDrawer && mobileDrawer.classList.contains('open')) {
        if (!mobileDrawer.contains(e.target) && e.target !== el('btn-mobile-menu')) {
          closeDrawer();
        }
      }
    });

    el('btn-toggle-minimap').addEventListener('click', () => {
      CraftMath.Audio.click();
      document.body.classList.toggle('show-mobile-map');
      closeDrawer();
    });

    el('btn-open-builder').addEventListener('click', () => { closeDrawer(); CraftMath.Builder.open(); });
    el('btn-open-map').addEventListener('click', () => { closeDrawer(); openMapModal(); });
    el('btn-open-shop').addEventListener('click', () => { closeDrawer(); openShop(); });
    el('btn-open-report').addEventListener('click', () => { closeDrawer(); openReportModal(); });

    el('btn-cycle-lang').addEventListener('click', () => {
      CraftMath.Audio.click();
      CraftMath.I18n.cycleLang();
      const meta = CraftMath.I18n.getMeta();
      showToast(`${meta.flag} ${meta.label}`);
      closeDrawer();
    });

    el('btn-toggle-music').addEventListener('click', () => {
      const on = CraftMath.Audio.toggleMusic();
      el('btn-toggle-music').textContent = on ? '🎵' : '🔇🎵';
      showToast(on ? t('toast_music_on') : t('toast_music_off'));
    });

    el('btn-toggle-sound').addEventListener('click', () => {
      const on = CraftMath.Audio.toggle();
      el('btn-toggle-sound').textContent = on ? '🔊' : '🔇';
      el('btn-title-sound').textContent = on ? t('sound_on') : t('sound_off');
    });

    el('btn-toggle-voice').addEventListener('click', () => {
      const on = CraftMath.Audio.toggleVoice();
      el('btn-toggle-voice').textContent = on ? t('voice_on') : t('voice_off');
      if (on && CraftMath.state) CraftMath.Audio.cheer('victory', CraftMath.state.heroName);
    });

    el('btn-start-practice').addEventListener('click', () => {
      CraftMath.Audio.click();
      closeModal('modal-map');
      CraftMath.Battle.startPracticeRound([...selectedPracticeTables], false);
    });

    el('btn-practice-weak').addEventListener('click', () => {
      CraftMath.Audio.click();
      closeModal('modal-map');
      CraftMath.Battle.startPracticeRound([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], true);
    });

    el('report-timer-pills').querySelectorAll('.mc-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        CraftMath.state.timerSec = Number(btn.dataset.sec);
        CraftMath.Data.persistSave(CraftMath.state);
        el('report-timer-pills').querySelectorAll('.mc-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        CraftMath.Audio.click();
        showToast(t('toast_timer_set', { sec: CraftMath.state.timerSec }));
      });
    });

    el('btn-unlock-all-biomes').addEventListener('click', () => {
      CraftMath.state.unlockedBiomes = CraftMath.Data.BIOMES.map(b => b.id);
      CraftMath.Data.persistSave(CraftMath.state);
      CraftMath.Audio.chestOpen();
      showToast(t('toast_unlock_all'));
    });

    el('btn-victory-continue').addEventListener('click', () => {
      CraftMath.Audio.click();
      const nextId = pendingNextBiomeId;
      pendingNextBiomeId = null;
      closeModal('modal-victory');
      if (nextId) CraftMath.Engine.loadBiome(nextId);
    });
  }

  function onLanguageChanged() {
    updateTitleDynamicLabels();
    if (CraftMath.state) {
      updateHUD();
      if (!el('modal-shop').classList.contains('hidden')) renderShop();
      if (!el('modal-map').classList.contains('hidden')) {
        renderBiomesGrid();
        renderPracticeTables();
      }
      if (!el('modal-report').classList.contains('hidden')) renderReportContent();
    }
  }

  CraftMath.UI = {
    init() {
      initTitleScreen();
      initModalsAndTabs();
      CraftMath.I18n.applyDOM();
      updateTitleDynamicLabels();
    },
    updateHUD,
    openShop,
    openMapModal,
    openReportModal,
    openGuideDialog,
    showVictoryModal,
    showToast,
    showAchievementToast,
    onLanguageChanged
  };
})();
