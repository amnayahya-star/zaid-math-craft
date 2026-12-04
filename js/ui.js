// UI Controller: Title Screen, HUD + XP Bar, World Map, Shop, Achievements, Quests, Building Island & Victory
(function () {
  const CraftMath = (window.CraftMath = window.CraftMath || {});

  let selectedSkinId = 'steve';
  let selectedTimerSec = 15;
  let selectedPracticeTables = [3, 4];
  let pendingNextBiomeId = null;

  function el(id) {
    return document.getElementById(id);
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

  // Authentic Minecraft Advancement Toast!
  function showAchievementToast(ach) {
    CraftMath.Audio.achievement();
    const slot = el('achievement-toast');
    if (!slot) return;
    slot.innerHTML = `
      <div class="adv-icon">${ach.icon}</div>
      <div class="adv-body">
        <div class="adv-kicker">🏆 إنجاز جديد! (+${ach.rewardXp} XP)</div>
        <div class="adv-title">${ach.title}</div>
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

  function initTitleScreen() {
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
      el('saved-hero-name').textContent = existing.heroName;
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

    renderHeroPreview();

    el('btn-start-adventure').addEventListener('click', () => {
      CraftMath.Audio.victory();
      const nameVal = el('hero-name-input').value.trim() || 'البطل';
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
      if (confirm('هل تريد مسح التقدم السابق والبدء من جديد؟')) {
        CraftMath.Data.clearSave();
        el('btn-continue-adventure').classList.add('hidden');
        el('btn-new-save').classList.add('hidden');
        el('hero-name-input').value = '';
        CraftMath.Audio.click();
      }
    });

    el('btn-title-sound').addEventListener('click', () => {
      const on = CraftMath.Audio.toggle();
      el('btn-title-sound').textContent = on ? 'الصوت: شغّال' : 'الصوت: صامت';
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
    const biome = CraftMath.Engine.getCurrentBiome() || Data.BIOMES[0];

    el('hud-hero-name').textContent = state.heroName;
    el('hud-emeralds').textContent = state.emeralds;
    el('hud-diamonds').textContent = state.diamonds;
    el('hud-sword-label').textContent = Data.getSword(state).name;

    // Classic Minecraft Green XP Bar
    const lvl = state.level || 1;
    const need = Data.xpForNextLevel(lvl);
    const pct = Math.min(100, Math.round(((state.xp || 0) / need) * 100));
    el('hud-xp-level').textContent = lvl;
    el('hud-xp-fill').style.width = `${pct}%`;

    // Hearts
    const maxHp = Data.getMaxHp(state);
    const heartsDiv = el('hud-hearts');
    heartsDiv.innerHTML = '';
    for (let i = 0; i < maxHp; i++) {
      const span = document.createElement('span');
      span.textContent = i < state.hp ? '❤️' : '🖤';
      heartsDiv.appendChild(span);
    }

    // Mini avatar
    const avCanvas = el('hud-avatar');
    const actx = avCanvas.getContext('2d');
    actx.clearRect(0, 0, 32, 32);
    CraftMath.Sprites.drawHero(actx, 2, 2, 28, {
      skin: Data.getSkin(state),
      sword: state.equippedSword,
      armor: state.equippedArmor,
      facing: 'down'
    });

    el('hud-biome-name').textContent = biome.name;
    el('hud-biome-tables').textContent = biome.tablesLabel;
    el('hud-biome-dot').style.background = biome.color;

    const prog = Data.getBiomeProgress(state, biome.id);
    const bossDefeated = state.defeatedBosses.includes(biome.id);
    const mText = el('mission-text');
    const mProg = el('mission-progress');

    if (bossDefeated) {
      mText.textContent = `🏆 أتممت ${biome.name}! يمكنك الانتقال للعالم التالي من الخريطة أو بناء بيتك!`;
      mProg.textContent = '✓ مكتمل';
    } else if (prog.defeatedMobs.length >= biome.requiredMobs) {
      mText.textContent = `🔓 بوابة الزعيم مفتوحة! اتجه شرقاً لمواجهة ${biome.boss.name}!`;
      mProg.textContent = '⚔️ الزعيم';
    } else {
      mText.textContent = `اهزم ${biome.requiredMobs} وحوش في الجزيرة لفتح بوابة ${biome.boss.name}!`;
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
    const grid = el('biomes-grid');
    grid.innerHTML = '';

    CraftMath.Data.BIOMES.forEach(b => {
      const unlocked = state.unlockedBiomes.includes(b.id);
      const defeated = state.defeatedBosses.includes(b.id);
      const isCurrent = state.currentBiomeId === b.id;

      const card = document.createElement('div');
      card.className = 'biome-card' + (isCurrent ? ' current' : '') + (!unlocked ? ' locked' : '');
      card.innerHTML = `
        <div class="biome-card-top">
          <div class="biome-swatch" style="background:${b.color}">${b.icon}</div>
          <span class="biome-tables-tag" dir="ltr">${b.tablesLabel}</span>
        </div>
        <h3>${b.name} ${defeated ? '👑' : ''}</h3>
        <div class="biome-meta">الزعيم: ${b.boss.name}</div>
      `;

      const btn = document.createElement('button');
      btn.className = 'mc-btn ' + (isCurrent ? 'mc-btn-stone' : unlocked ? 'mc-btn-emerald' : 'mc-btn-stone');
      btn.textContent = isCurrent ? 'أنت هنا الآن' : unlocked ? 'انتقل إلى هذا العالم' : '🔒 مقفل (اهزم الزعيم السابق)';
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

    for (let t = 1; t <= 10; t++) {
      const st = state.tableStats[t] || { correct: 0, attempts: 0 };
      const acc = st.attempts > 0 ? Math.round((st.correct / st.attempts) * 100) + '%' : 'جديد';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'table-pick-btn' + (selectedPracticeTables.includes(t) ? ' selected' : '');
      btn.innerHTML = `<span>×${t}</span><span class="table-pick-acc">${acc}</span>`;
      btn.addEventListener('click', () => {
        CraftMath.Audio.click();
        if (selectedPracticeTables.includes(t)) {
          if (selectedPracticeTables.length > 1) {
            selectedPracticeTables = selectedPracticeTables.filter(x => x !== t);
          }
        } else {
          selectedPracticeTables.push(t);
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
    el('shop-emeralds').textContent = state.emeralds;
    el('shop-diamonds').textContent = state.diamonds;

    const sGrid = el('shop-swords-grid');
    sGrid.innerHTML = '';
    CraftMath.Data.SWORDS.forEach(item => {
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
          showToast(`⚔️ اشتريت وجهّزت ${item.name}!`);
        }
        CraftMath.Data.persistSave(state);
        if (CraftMath.Engine.refreshHeroAndPet) CraftMath.Engine.refreshHeroAndPet();
        renderShop();
        updateHUD();
      }));
    });

    const aGrid = el('shop-armor-grid');
    aGrid.innerHTML = '';
    CraftMath.Data.ARMORS.forEach(item => {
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
          showToast(`🛡️ اشتريت ${item.name} وزادت قلوبك!`);
        }
        CraftMath.Data.persistSave(state);
        if (CraftMath.Engine.refreshHeroAndPet) CraftMath.Engine.refreshHeroAndPet();
        renderShop();
        updateHUD();
      }));
    });

    const wGrid = el('shop-wolf-grid');
    wGrid.innerHTML = '';
    CraftMath.Data.WOLF_ITEMS.forEach(item => {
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
          showToast(`🧪 اشتريت جرعة صحة! لديك الآن ${state.potions}`);
        } else if (item.kind === 'wolf_lvl') {
          if (owned || !canBuy) return;
          state.emeralds -= item.costEmerald;
          state.diamonds -= item.costDiamond;
          state.wolfLevel = item.level;
          CraftMath.Audio.wolfBark();
          showToast(`🐺 تم تطوير ذئبك الأليف إلى المستوى ${item.level}!`);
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
            showToast(`🐺 أصبح ذئبك يرتدي ${item.name}!`);
          }
        }
        CraftMath.Data.persistSave(state);
        if (CraftMath.Engine.refreshHeroAndPet) CraftMath.Engine.refreshHeroAndPet();
        const unlocked = CraftMath.Data.checkAchievements(state);
        unlocked.forEach(a => showAchievementToast(a));
        renderShop();
        updateHUD();
      }, item.kind === 'consumable' ? `تملك: ${state.potions}` : null));
    });

    // Spawn Eggs & Pet Companions Tab!
    const pGrid = el('shop-pets-grid');
    if (pGrid) {
      pGrid.innerHTML = '';
      CraftMath.Data.PETS.forEach(pet => {
        const owned = (state.ownedPets || ['wolf']).includes(pet.id);
        const active = (state.activePet || 'wolf') === pet.id;
        const canBuy = state.emeralds >= pet.costEmerald && state.diamonds >= pet.costDiamond;

        const item = {
          name: owned ? pet.name : pet.eggName,
          icon: owned ? pet.icon : '🥚',
          desc: pet.powerText,
          costEmerald: pet.costEmerald,
          costDiamond: pet.costDiamond
        };

        const card = makeShopCard(item, owned, active, canBuy, () => {
          if (owned) {
            state.activePet = pet.id;
            state.hp = Math.min(CraftMath.Data.getMaxHp(state), Math.max(state.hp, CraftMath.Data.getMaxHp(state)));
            CraftMath.Audio.wolfBark();
            showToast(`${pet.icon} أصبح ${pet.name} يمشي بجانبك الآن!`);
          } else if (canBuy) {
            state.emeralds -= pet.costEmerald;
            state.diamonds -= pet.costDiamond;
            if (!state.ownedPets.includes(pet.id)) state.ownedPets.push(pet.id);
            state.activePet = pet.id;
            state.hp = CraftMath.Data.getMaxHp(state);
            CraftMath.Audio.eggHatch();
            CraftMath.Audio.cheer('victory', state.heroName);
            showToast(`🥚💥 فقست البيضة! انضم إليك ${pet.icon} ${pet.name}!`);
          }
          CraftMath.Data.persistSave(state);
          if (CraftMath.Engine.refreshHeroAndPet) CraftMath.Engine.refreshHeroAndPet();
          const unlocked = CraftMath.Data.checkAchievements(state);
          unlocked.forEach(a => showAchievementToast(a));
          renderShop();
          updateHUD();
        });

        // Customize button label for unowned eggs ("فقّس البيضة!")
        const btn = card.querySelector('button');
        if (!owned && btn) btn.textContent = 'فقّس 🥚';
        else if (active && btn) btn.textContent = 'مُرافقك ✓';
        else if (owned && btn) btn.textContent = 'اصطحبه';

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
      if (!priceHtml) priceHtml = '<span class="price-tag">مجاني</span>';
    } else {
      priceHtml = '<span class="price-tag" style="color:#4ade80">مملوك ✓</span>';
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
      btn.textContent = 'شراء';
      btn.disabled = !canBuy;
    } else if (equipped) {
      btn.className = 'mc-btn mc-btn-stone mc-btn-sm';
      btn.textContent = 'مُجهّز ✓';
      btn.disabled = true;
    } else if (owned) {
      btn.className = 'mc-btn mc-btn-diamond mc-btn-sm';
      btn.textContent = 'تجهيز';
    } else {
      btn.className = 'mc-btn mc-btn-emerald mc-btn-sm';
      btn.textContent = 'شراء';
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
    const state = CraftMath.state;

    const acc = state.totalAttempts > 0 ? Math.round((state.totalCorrect / state.totalAttempts) * 100) : 0;
    el('report-summary').innerHTML = `
      <div class="stat-card"><div class="stat-val" dir="ltr">Lv.${state.level || 1}</div><div class="stat-lbl">مستوى البطل</div></div>
      <div class="stat-card"><div class="stat-val" dir="ltr">${state.totalCorrect}</div><div class="stat-lbl">إجابة صحيحة</div></div>
      <div class="stat-card"><div class="stat-val" dir="ltr">${acc}%</div><div class="stat-lbl">نسبة الدقة</div></div>
      <div class="stat-card"><div class="stat-val" dir="ltr">${state.bestStreak} 🔥</div><div class="stat-lbl">أطول سلسلة</div></div>
    `;

    const tGrid = el('report-tables-grid');
    tGrid.innerHTML = '';
    for (let t = 1; t <= 10; t++) {
      const st = state.tableStats[t] || { correct: 0, attempts: 0 };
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
        <div class="rt-num">×${t}</div>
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
      weakBox.innerHTML = '🌟 رائع! لا توجد أخطاء متكررة حتى الآن. استمر بالمغامرة!';
    } else {
      const pills = weakList.map(f => `<span style="display:inline-block;background:#1e293b;border:1px solid #f87171;padding:2px 9px;border-radius:4px;margin:3px" dir="ltr">${f.a} × ${f.b} = ${f.a * f.b}</span>`).join('');
      weakBox.innerHTML = `<div><b>💡 حقائق يُفضّل مراجعتها أكثر:</b></div><div style="margin-top:6px">${pills}</div>`;
    }

    // Achievements Grid
    const achGrid = el('achievements-grid');
    achGrid.innerHTML = '';
    CraftMath.Data.ACHIEVEMENTS.forEach(ach => {
      const done = (state.achievements || []).includes(ach.id);
      const card = document.createElement('div');
      card.className = 'ach-card' + (done ? ' unlocked' : '');
      card.innerHTML = `
        <div class="ach-icon">${ach.icon}</div>
        <div>
          <div class="ach-title">${ach.title} ${done ? '✅' : '🔒'}</div>
          <div class="ach-desc">${ach.desc}</div>
        </div>
      `;
      achGrid.appendChild(card);
    });

    el('report-timer-pills').querySelectorAll('.mc-pill').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.sec) === state.timerSec);
    });
    el('btn-toggle-voice').textContent = CraftMath.Audio.isVoiceEnabled() ? 'التشجيع الصوتي: شغّال 🗣️' : 'التشجيع الصوتي: صامت 🔇';

    el('modal-report').classList.remove('hidden');
  }

  // ==================== GUIDE DIALOG & QUESTS ====================
  function openGuideDialog(biome, questState, onClaim) {
    CraftMath.Engine.setPaused(true);
    el('dialog-npc-name').textContent = biome.guideName;

    let bodyHtml = `<p>${biome.guideGreeting}</p>`;
    if (biome.quest) {
      const q = biome.quest;
      const statusBadge =
        questState === 'done' ? '<span style="color:#4ade80">✅ مكتملة!</span>' :
        questState === 'ready' ? '<span style="color:#fde047">🎁 جاهزة للاستلام!</span>' :
        '<span style="color:#38bdf8">📜 مهمة جارية</span>';
      bodyHtml += `
        <div class="quest-box">
          <div class="quest-head"><b>${q.title}</b> ${statusBadge}</div>
          <div class="quest-desc">${q.desc}</div>
          <div class="quest-reward">المكافأة: +${q.rewardE} زمرد • +${q.rewardD} ألماس • +${q.rewardXp} XP • بلوكات نادرة 🧱</div>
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
      claimBtn.textContent = '🎁 استلم مكافأة المهمة!';
      claimBtn.addEventListener('click', () => {
        closeModal('modal-dialog');
        onClaim();
      });
      actions.appendChild(claimBtn);
    }
    const okBtn = document.createElement('button');
    okBtn.className = 'mc-btn mc-btn-emerald';
    okBtn.textContent = 'حسناً!';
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
    if (rewards.emeralds) rHtml += `<span class="reward-pill"><span class="res-icon res-emerald"></span> <span dir="ltr">+${rewards.emeralds}</span> زمرد</span>`;
    if (rewards.diamonds) rHtml += `<span class="reward-pill"><span class="res-icon res-diamond"></span> <span dir="ltr">+${rewards.diamonds}</span> ألماس</span>`;
    if (rewards.blocks) rHtml += `<span class="reward-pill">🧱 <span dir="ltr">+${rewards.blocks}</span> بلوكات بناء</span>`;
    if (rewards.trophy) rHtml += `<span class="reward-pill">🏆 تمثال نصر لبيتك!</span>`;
    el('victory-rewards').innerHTML = rHtml;

    const btn = el('btn-victory-continue');
    btn.textContent = nextBiomeId ? 'انتقل إلى العالم الجديد! 🚀' : 'رائع! متابعة المغامرة';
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
          tabs.forEach(t => t.classList.remove('active'));
          tab.classList.add('active');
          card.querySelectorAll('.tab-panel').forEach(p => {
            p.classList.toggle('hidden', p.id !== tab.dataset.tab);
            p.classList.toggle('active', p.id === tab.dataset.tab);
          });
        });
      });
    });

    el('btn-open-builder').addEventListener('click', () => CraftMath.Builder.open());
    el('btn-open-map').addEventListener('click', openMapModal);
    el('btn-open-shop').addEventListener('click', openShop);
    el('btn-open-report').addEventListener('click', openReportModal);

    el('btn-toggle-music').addEventListener('click', () => {
      const on = CraftMath.Audio.toggleMusic();
      el('btn-toggle-music').textContent = on ? '🎵' : '🔇🎵';
      showToast(on ? '🎵 تم تشغيل الموسيقى الخلفية' : '🔇 تم إيقاف الموسيقى الخلفية');
    });

    el('btn-toggle-sound').addEventListener('click', () => {
      const on = CraftMath.Audio.toggle();
      el('btn-toggle-sound').textContent = on ? '🔊' : '🔇';
      el('btn-title-sound').textContent = on ? 'الصوت: شغّال' : 'الصوت: صامت';
    });

    el('btn-toggle-voice').addEventListener('click', () => {
      const on = CraftMath.Audio.toggleVoice();
      el('btn-toggle-voice').textContent = on ? 'التشجيع الصوتي: شغّال 🗣️' : 'التشجيع الصوتي: صامت 🔇';
      if (on && CraftMath.state) CraftMath.Audio.speakArabic(`أهلاً يا ${CraftMath.state.heroName}!`);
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
        showToast(`⏱️ تم ضبط المؤقت على ${CraftMath.state.timerSec} ثانية`);
      });
    });

    el('btn-unlock-all-biomes').addEventListener('click', () => {
      CraftMath.state.unlockedBiomes = CraftMath.Data.BIOMES.map(b => b.id);
      CraftMath.Data.persistSave(CraftMath.state);
      CraftMath.Audio.chestOpen();
      showToast('🔓 تم فتح جميع العوالم في الخريطة!');
    });

    el('btn-victory-continue').addEventListener('click', () => {
      CraftMath.Audio.click();
      const nextId = pendingNextBiomeId;
      pendingNextBiomeId = null;
      closeModal('modal-victory');
      if (nextId) CraftMath.Engine.loadBiome(nextId);
    });
  }

  CraftMath.UI = {
    init() {
      initTitleScreen();
      initModalsAndTabs();
    },
    updateHUD,
    openShop,
    openMapModal,
    openReportModal,
    openGuideDialog,
    showVictoryModal,
    showToast,
    showAchievementToast
  };
})();
