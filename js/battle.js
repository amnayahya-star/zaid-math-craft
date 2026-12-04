// Battle, Chest, Ore & Practice Challenge System with Timer, Ultimate Lightning Attack, Screen Shake, Wolf Hint & Visual Block Helper
(function () {
  const CraftMath = (window.CraftMath = window.CraftMath || {});

  let session = null;
  let timerRaf = null;
  let timerStart = 0;
  let timerDuration = 15000;
  let timerRunning = false;
  let stageAnimRaf = null;

  const BLOCK_ROW_COLORS = ['#22c55e', '#38bdf8', '#facc15', '#f97316', '#c084fc', '#ec4899', '#14b8a6', '#a3e635', '#60a5fa', '#fb7185'];

  function el(id) {
    return document.getElementById(id);
  }
  function t(key, vars) {
    return CraftMath.I18n.t(key, vars);
  }

  function stopTimers() {
    timerRunning = false;
    if (timerRaf) cancelAnimationFrame(timerRaf);
    timerRaf = null;
  }

  function stopStageAnim() {
    if (stageAnimRaf) cancelAnimationFrame(stageAnimRaf);
    stageAnimRaf = null;
  }

  function triggerBattleShake() {
    const card = document.querySelector('.battle-card');
    if (!card) return;
    card.classList.remove('screen-shake');
    void card.offsetWidth;
    card.classList.add('screen-shake');
    setTimeout(() => card.classList.remove('screen-shake'), 380);
  }

  function triggerLightningFlash() {
    const bolt = el('battle-lightning');
    if (!bolt) return;
    bolt.classList.remove('hidden');
    bolt.classList.remove('flash');
    void bolt.offsetWidth;
    bolt.classList.add('flash');
    setTimeout(() => bolt.classList.add('hidden'), 460);
  }

  const SWORD_SLASH_COLORS = {
    wood: '#d97706',
    stone: '#cbd5e1',
    iron: '#f8fafc',
    gold: '#fde047',
    diamond: '#38bdf8',
    netherite: '#c084fc'
  };

  function triggerSwordSlashFx() {
    const slash = el('battle-slash');
    if (!slash) return;
    const swordId = (CraftMath.state && CraftMath.state.equippedSword) || 'wood';
    slash.style.setProperty('--slash-color', SWORD_SLASH_COLORS[swordId] || '#38bdf8');
    slash.classList.remove('hidden');
    // Re-trigger CSS animation cleanly
    const clone = slash.cloneNode(true);
    slash.parentNode.replaceChild(clone, slash);
    setTimeout(() => clone.classList.add('hidden'), 680);
  }

  function startStageAnim() {
    stopStageAnim();
    const heroCanvas = el('battle-hero-canvas');
    const enemyCanvas = el('battle-enemy-canvas');
    const hCtx = heroCanvas.getContext('2d');
    const eCtx = enemyCanvas.getContext('2d');

    function drawFrame(ts) {
      if (!session) return;
      const state = CraftMath.state;
      const Sprites = CraftMath.Sprites;

      hCtx.clearRect(0, 0, heroCanvas.width, heroCanvas.height);
      Sprites.drawPet(hCtx, 4, 42, 42, state.activePet || 'wolf', {
        collar: state.wolfCollar,
        walkPhase: ts * 0.006,
        level: state.wolfLevel
      });
      Sprites.drawHero(hCtx, 32, 14, 62, {
        skin: CraftMath.Data.getSkin(state),
        sword: state.equippedSword,
        armor: state.equippedArmor,
        walkPhase: ts * 0.004,
        facing: 'left'
      });

      eCtx.clearRect(0, 0, enemyCanvas.width, enemyCanvas.height);
      if (session.mode === 'chest') {
        Sprites.drawChest(eCtx, 18, 20, 72, false);
      } else if (session.mode === 'ore') {
        Sprites.drawOre(eCtx, 18, 20, 72, session.target.oreType, false);
      } else if (session.mode === 'buried') {
        Sprites.drawBuriedX(eCtx, 18, 20, 72, false, ts);
      } else if (session.mode === 'airdrop') {
        Sprites.drawAirdrop(eCtx, 16, 14, 76, ts);
      } else {
        Sprites.drawMob(eCtx, 12, 12, 84, session.enemyKind, ts, session.isBoss);
      }

      stageAnimRaf = requestAnimationFrame(drawFrame);
    }
    stageAnimRaf = requestAnimationFrame(drawFrame);
  }

  function spawnFxText(text, color = '#fde047') {
    const layer = el('battle-fx-layer');
    const div = document.createElement('div');
    div.className = 'fx-float';
    div.style.color = color;
    div.textContent = text;
    layer.appendChild(div);
    setTimeout(() => div.remove(), 950);
  }

  function updateBattleBars() {
    const state = CraftMath.state;
    const maxHp = CraftMath.Data.getMaxHp(state);
    const heroPct = Math.max(0, Math.min(100, (state.hp / maxHp) * 100));
    el('battle-hero-hp-fill').style.width = `${heroPct}%`;
    el('battle-hero-label').textContent = `${state.heroName} (${state.hp}/${maxHp} ❤️)`;

    const enemyPct = Math.max(0, Math.min(100, (session.enemyHp / session.enemyMaxHp) * 100));
    el('battle-enemy-hp-fill').style.width = `${enemyPct}%`;
    el('battle-enemy-hp-text').textContent = `${session.enemyHp} / ${session.enemyMaxHp}`;

    el('battle-streak').innerHTML = `${t('battle_streak')} <span dir="ltr">${session.streak}</span>`;
    el('battle-potion-count').textContent = state.potions;
    el('btn-use-potion').disabled = state.potions <= 0 || state.hp >= maxHp;

    const pet = CraftMath.Data.getActivePet(state);
    const petLoc = CraftMath.I18n.petInfo(pet.id);
    const wolfBtn = el('btn-wolf-hint');
    wolfBtn.disabled = session.wolfHintsLeft <= 0 || session.hintUsedThisQuestion || session.inHelper;
    wolfBtn.textContent = t('battle_pet_hint', { icon: pet.icon, pet: petLoc.name, left: session.wolfHintsLeft });

    const ultWrap = el('battle-ult-wrap');
    const ultBtn = el('btn-ultimate');
    const ultFill = el('battle-ult-fill');
    if (session.mode === 'mob' || session.mode === 'practice') {
      ultWrap.classList.remove('hidden');
      const pct = Math.min(100, (session.ultCharge / 3) * 100);
      ultFill.style.width = `${pct}%`;
      const ready = session.ultCharge >= 3 && !session.inHelper && !session.locked;
      ultBtn.disabled = !ready;
      ultBtn.classList.toggle('ready', ready);
      ultBtn.textContent = ready
        ? t('battle_ult_ready')
        : t('battle_ult_charge', { cur: session.ultCharge });
    } else {
      ultWrap.classList.add('hidden');
    }
  }

  function startQuestionTimer() {
    stopTimers();
    const parrotBonus = CraftMath.state.activePet === 'parrot' ? 3 : 0;
    timerDuration = ((CraftMath.state.timerSec || 15) + parrotBonus) * 1000;
    timerStart = performance.now();
    timerRunning = true;

    const fill = el('battle-timer-fill');
    const txt = el('battle-timer-text');

    function tick(now) {
      if (!timerRunning || !session) return;
      const elapsed = now - timerStart;
      const rem = Math.max(0, timerDuration - elapsed);
      const frac = rem / timerDuration;
      fill.style.width = `${frac * 100}%`;
      fill.classList.remove('warn', 'danger');
      if (frac < 0.28) fill.classList.add('danger');
      else if (frac < 0.55) fill.classList.add('warn');
      txt.textContent = `${Math.ceil(rem / 1000)}s`;

      if (rem <= 0) {
        timerRunning = false;
        handleTimeout();
        return;
      }
      timerRaf = requestAnimationFrame(tick);
    }
    timerRaf = requestAnimationFrame(tick);
  }

  function renderQuestion(reuseCurrent = false) {
    if (!session) return;
    session.inHelper = false;
    session.hintUsedThisQuestion = false;
    el('visual-helper').classList.add('hidden');
    el('battle-choices').classList.remove('hidden');

    if (!reuseCurrent) {
      session.currentQ = CraftMath.Data.generateQuestion(
        session.tables,
        CraftMath.state,
        session.forceWeakOnly
      );
    }

    const q = session.currentQ;
    el('battle-equation').textContent = `${q.a} × ${q.b} = ?`;

    const grid = el('battle-choices');
    grid.innerHTML = '';
    q.choices.forEach(val => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-block-btn';
      btn.setAttribute('dir', 'ltr');
      btn.dataset.val = val;
      btn.textContent = val;
      btn.addEventListener('click', () => onChoiceClick(btn, val));
      grid.appendChild(btn);
    });

    updateBattleBars();
    startQuestionTimer();
  }

  function onChoiceClick(btn, chosenVal) {
    if (!session || session.locked || session.inHelper) return;
    session.locked = true;
    stopTimers();

    const q = session.currentQ;
    const elapsedFrac = (performance.now() - timerStart) / timerDuration;
    const isCorrect = chosenVal === q.answer;

    if (!session.isRetryAfterHelper) {
      CraftMath.Data.recordAnswer(CraftMath.state, q.a, q.b, isCorrect);
    }

    const buttons = el('battle-choices').querySelectorAll('button');
    buttons.forEach(b => (b.disabled = true));

    if (isCorrect) {
      btn.classList.add('correct');
      const isFast = elapsedFrac <= 0.42 && !session.isRetryAfterHelper;
      session.isRetryAfterHelper = false;
      session.streak++;
      session.ultCharge = Math.min(3, session.ultCharge + 1);

      if (session.streak > CraftMath.state.bestStreak) {
        CraftMath.state.bestStreak = session.streak;
      }

      // Award small XP per correct answer
      const lvlRes = CraftMath.Data.addXp(CraftMath.state, isFast ? 10 : 6);
      if (lvlRes.leveledUp) {
        CraftMath.Engine.triggerLevelUpFx(lvlRes.level);
      }

      const sword = CraftMath.Data.getSword(CraftMath.state);
      let dmg = session.mode === 'mob' ? sword.damage : 1;
      if (isFast && session.mode === 'mob') {
        dmg += 1;
        session.bonusDiamonds++;
        CraftMath.state.fastHits = (CraftMath.state.fastHits || 0) + 1;
        CraftMath.Audio.critHit();
        triggerBattleShake();
        spawnFxText(t('battle_fx_fast', { dmg }), '#38bdf8');
        if (session.streak >= 2) CraftMath.Audio.cheer('crit', CraftMath.state.heroName);
      } else {
        CraftMath.Audio.swordHit();
        spawnFxText(session.mode === 'mob' ? t('battle_fx_hit', { dmg }) : t('battle_fx_great'), '#4ade80');
      }

      if (session.mode === 'mob' && CraftMath.state.activePet === 'baby_dragon' && session.streak % 2 === 0) {
        dmg += 1;
        CraftMath.Audio.ultimateBlast();
        setTimeout(() => spawnFxText(t('battle_fx_dragon'), '#e879f9'), 220);
      } else if (session.isBoss && CraftMath.state.wolfLevel >= 3 && session.streak % 2 === 0) {
        dmg += 1;
        CraftMath.Audio.wolfBark();
        setTimeout(() => spawnFxText(t('battle_fx_wolf'), '#facc15'), 220);
      }

      el('fighter-hero').classList.add('attack-hero');
      el('fighter-enemy').classList.add('hit-shake');
      triggerSwordSlashFx();
      setTimeout(() => {
        el('fighter-hero').classList.remove('attack-hero');
        el('fighter-enemy').classList.remove('hit-shake');
      }, 560);

      session.enemyHp = Math.max(0, session.enemyHp - dmg);
      CraftMath.Data.persistSave(CraftMath.state);

      const unlocked = CraftMath.Data.checkAchievements(CraftMath.state);
      unlocked.forEach(a => CraftMath.UI.showAchievementToast(a));

      updateBattleBars();
      CraftMath.UI.updateHUD();

      if (session.enemyHp <= 0) {
        spawnFxText(t('battle_fx_finisher'), '#fde047');
        triggerBattleShake();
        setTimeout(() => {
          triggerSwordSlashFx();
          CraftMath.Audio.critHit();
          triggerBattleShake();
        }, 280);
        el('fighter-enemy').classList.add('enemy-defeated');
        setTimeout(() => {
          el('fighter-enemy').classList.remove('enemy-defeated');
          session.locked = false;
          finishVictory();
        }, 1150);
      } else {
        setTimeout(() => {
          session.locked = false;
          renderQuestion(false);
        }, 780);
      }
    } else {
      btn.classList.add('wrong');
      handleMistake(t('battle_wrong_title'));
    }
  }

  function fireUltimateAttack() {
    if (!session || session.ultCharge < 3 || session.locked || session.inHelper) return;
    session.locked = true;
    session.ultCharge = 0;
    stopTimers();

    const sword = CraftMath.Data.getSword(CraftMath.state);
    const dmg = session.mode === 'mob' ? sword.damage * 2 + 1 : 2;

    CraftMath.Audio.ultimateBlast();
    CraftMath.Audio.cheer('ultimate', CraftMath.state.heroName);
    triggerLightningFlash();
    triggerBattleShake();

    el('fighter-hero').classList.add('attack-hero');
    el('fighter-enemy').classList.add('hit-shake');
    triggerSwordSlashFx();
    spawnFxText(t('battle_fx_ult', { dmg }), '#fde047');

    setTimeout(() => {
      el('fighter-hero').classList.remove('attack-hero');
      el('fighter-enemy').classList.remove('hit-shake');
    }, 440);

    session.enemyHp = Math.max(0, session.enemyHp - dmg);
    updateBattleBars();

    if (session.enemyHp <= 0) {
      el('fighter-enemy').classList.add('enemy-defeated');
      setTimeout(() => {
        el('fighter-enemy').classList.remove('enemy-defeated');
        session.locked = false;
        finishVictory();
      }, 1150);
    } else {
      setTimeout(() => {
        session.locked = false;
        renderQuestion(false);
      }, 820);
    }
  }

  function handleTimeout() {
    if (!session || session.locked || session.inHelper) return;
    session.locked = true;
    const q = session.currentQ;
    if (!session.isRetryAfterHelper) {
      CraftMath.Data.recordAnswer(CraftMath.state, q.a, q.b, false);
    }
    handleMistake(t('battle_timeout_title'));
  }

  function handleMistake(reasonText) {
    CraftMath.Audio.wrong();
    session.streak = 0;

    if (session.mode === 'mob') {
      CraftMath.state.hp = Math.max(0, CraftMath.state.hp - 1);
      CraftMath.Data.persistSave(CraftMath.state);
      triggerBattleShake();
      el('fighter-enemy').classList.add('attack-enemy');
      el('fighter-hero').classList.add('hit-shake');
      spawnFxText(t('battle_fx_hurt'), '#f87171');
      setTimeout(() => {
        el('fighter-enemy').classList.remove('attack-enemy');
        el('fighter-hero').classList.remove('hit-shake');
      }, 380);
    }

    updateBattleBars();
    CraftMath.UI.updateHUD();

    setTimeout(() => {
      session.locked = false;
      if (session.mode === 'mob' && CraftMath.state.hp <= 0) {
        showVisualHelper(reasonText, true);
      } else {
        showVisualHelper(reasonText, false);
      }
    }, 520);
  }

  function showVisualHelper(titleText, isDefeatAfter) {
    if (!session) return;
    session.inHelper = true;
    session.isRetryAfterHelper = true;
    session.defeatAfterHelper = isDefeatAfter;

    const q = session.currentQ;
    const rows = Math.min(q.a, q.b);
    const cols = Math.max(q.a, q.b);

    el('battle-choices').classList.add('hidden');
    const helper = el('visual-helper');
    helper.classList.remove('hidden');
    el('visual-helper-title').textContent = titleText;
    el('visual-helper-explain').innerHTML = t('visual_explain', {
      eq: `<span dir="ltr" style="color:#fde047;font-size:1.15rem">${q.a} × ${q.b}</span>`,
      rows,
      cols,
      ans: `<b style="color:#4ade80;font-size:1.2rem" dir="ltr">${q.answer}</b>`
    });

    const grid = el('visual-blocks-grid');
    grid.innerHTML = '';

    for (let r = 0; r < rows; r++) {
      const rowDiv = document.createElement('div');
      rowDiv.className = 'visual-row';
      rowDiv.style.animationDelay = `${r * 0.14}s`;
      const color = BLOCK_ROW_COLORS[r % BLOCK_ROW_COLORS.length];
      for (let c = 0; c < cols; c++) {
        const blk = document.createElement('span');
        blk.className = 'v-block';
        blk.style.background = color;
        rowDiv.appendChild(blk);
      }
      const runningSum = document.createElement('span');
      runningSum.className = 'v-row-total';
      runningSum.textContent = `= ${(r + 1) * cols}`;
      rowDiv.appendChild(runningSum);
      grid.appendChild(rowDiv);

      setTimeout(() => {
        if (session && session.inHelper) CraftMath.Audio.blockCount(r);
      }, r * 140);
    }

    const retryBtn = el('btn-helper-retry');
    retryBtn.textContent = isDefeatAfter ? t('btn_helper_respawn') : t('btn_helper_retry');
    updateBattleBars();
  }

  function finishVictory() {
    stopTimers();
    stopStageAnim();

    const state = CraftMath.state;
    const sword = CraftMath.Data.getSword(state);
    let rewardE = session.rewardE || 0;
    let rewardD = (session.rewardD || 0) + (session.bonusDiamonds || 0);

    if (sword.id === 'stone' || sword.id === 'gold') rewardE += 2;
    if (sword.id === 'gold' && session.bonusDiamonds > 0) rewardD += 1;

    state.emeralds += rewardE;
    state.diamonds += rewardD;
    CraftMath.Data.persistSave(state);

    if (session.mode === 'chest') CraftMath.Audio.chestOpen();
    else if (session.mode === 'ore') CraftMath.Audio.mineOre();
    else CraftMath.Audio.victory();

    const cb = session.onVictory;
    const mode = session.mode;
    const isBoss = session.isBoss;
    const bonusD = session.bonusDiamonds;

    closeBattleModal();

    if (mode === 'practice') {
      CraftMath.Data.grantBuildBlocks(state, 3, true);
      const lvlRes = CraftMath.Data.addXp(state, 35);
      if (lvlRes.leveledUp) CraftMath.Engine.triggerLevelUpFx(lvlRes.level);
      CraftMath.Data.persistSave(state);
      CraftMath.UI.updateHUD();
      CraftMath.Audio.cheer('victory', state.heroName);
      CraftMath.UI.showVictoryModal(
        t('victory_practice_title'),
        t('victory_practice_msg'),
        { emeralds: rewardE, diamonds: rewardD, blocks: 3 },
        null
      );
    } else if (!isBoss) {
      let msg = t('toast_win_battle', { e: rewardE });
      if (rewardD > 0) msg += t('toast_win_diamonds', { d: rewardD });
      if (bonusD > 0) msg += t('toast_win_speed');
      CraftMath.UI.showToast(msg);
    }

    if (cb) cb();
  }

  function closeBattleModal() {
    stopTimers();
    stopStageAnim();
    const wasBoss = session && session.isBoss;
    session = null;
    el('modal-battle').classList.add('hidden');
    if (wasBoss) CraftMath.Audio.startMusic('explore');
    CraftMath.Engine.setPaused(false);
    CraftMath.UI.updateHUD();
  }

  function openBattle(config) {
    CraftMath.Engine.setPaused(true);
    const state = CraftMath.state;
    // Active Pet powers on battle start!
    let startHp = config.hp;
    if (config.mode === 'mob' && state.activePet === 'cat' && startHp >= 3) {
      startHp -= 1;
    }
    let startHints = state.wolfLevel >= 2 ? 2 : 1;
    if (state.activePet === 'parrot' || state.activePet === 'baby_dragon' || state.activePet === 'cat') {
      startHints = Math.max(startHints, 2);
    }

    session = {
      mode: config.mode,
      target: config.target || null,
      enemyKind: config.enemyKind || 'zombie',
      enemyName: config.enemyName,
      isBoss: !!config.isBoss,
      enemyHp: startHp,
      enemyMaxHp: startHp,
      tables: config.tables,
      forceWeakOnly: !!config.forceWeakOnly,
      rewardE: config.rewardE || 0,
      rewardD: config.rewardD || 0,
      bonusDiamonds: 0,
      streak: 0,
      ultCharge: 0,
      wolfHintsLeft: startHints,
      hintUsedThisQuestion: false,
      inHelper: false,
      isRetryAfterHelper: false,
      defeatAfterHelper: false,
      locked: false,
      currentQ: null,
      onVictory: config.onVictory || null
    };

    el('battle-stage').style.background = config.stageBg || 'linear-gradient(180deg, #1e3a5f 0%, #2b547e 58%, #2e6b3e 58%, #1e4628 100%)';
    el('battle-badge').textContent = config.badge || 'معركة!';
    el('battle-enemy-name').textContent = config.enemyName;
    el('battle-question-prompt').textContent = config.prompt || 'اختر ناتج الضرب الصحيح لتوجيه ضربة قوية!';

    el('modal-battle').classList.remove('hidden');
    startStageAnim();
    renderQuestion(false);
  }

  function init() {
    el('btn-helper-retry').addEventListener('click', () => {
      if (!session) return;
      CraftMath.Audio.click();
      if (session.defeatAfterHelper) {
        closeBattleModal();
        CraftMath.Engine.respawnHeroSafe();
      } else {
        renderQuestion(true);
      }
    });

    el('btn-ultimate').addEventListener('click', fireUltimateAttack);

    el('btn-wolf-hint').addEventListener('click', () => {
      if (!session || session.wolfHintsLeft <= 0 || session.hintUsedThisQuestion || session.inHelper) return;
      session.wolfHintsLeft--;
      session.hintUsedThisQuestion = true;
      CraftMath.Audio.wolfBark();
      el('fighter-hero').classList.add('attack-hero');
      setTimeout(() => el('fighter-hero').classList.remove('attack-hero'), 280);
      const pet = CraftMath.Data.getActivePet(CraftMath.state);
      spawnFxText(t('battle_fx_pet_hint', { icon: pet.icon }), '#facc15');

      const ans = session.currentQ.answer;
      const wrongBtns = Array.from(el('battle-choices').querySelectorAll('button'))
        .filter(b => Number(b.dataset.val) !== ans);
      wrongBtns.slice(0, 2).forEach(b => b.classList.add('eliminated'));
      updateBattleBars();
    });

    el('btn-use-potion').addEventListener('click', () => {
      const state = CraftMath.state;
      const maxHp = CraftMath.Data.getMaxHp(state);
      if (!session || state.potions <= 0 || state.hp >= maxHp) return;
      state.potions--;
      state.hp = Math.min(maxHp, state.hp + 2);
      CraftMath.Data.persistSave(state);
      CraftMath.Audio.chestOpen();
      spawnFxText(t('battle_fx_potion'), '#4ade80');
      updateBattleBars();
      CraftMath.UI.updateHUD();
    });

    el('btn-flee-battle').addEventListener('click', () => {
      CraftMath.Audio.click();
      closeBattleModal();
    });
  }

  CraftMath.Battle = {
    init,
    startMobBattle(mob, biome, isBoss, onVictory) {
      const I18n = CraftMath.I18n;
      const eName = isBoss
        ? I18n.biomeBossName(biome.id)
        : (mob.id === 'ambush_creeper' ? t('ambush_enemy_name') : I18n.mobName(mob));
      openBattle({
        mode: 'mob',
        target: mob,
        enemyKind: mob.kind,
        enemyName: eName,
        isBoss,
        hp: mob.hp,
        tables: biome.tables,
        rewardE: mob.rewardE,
        rewardD: mob.rewardD,
        stageBg: biome.bgStage,
        badge: isBoss ? t('battle_boss_badge') : t('battle_badge'),
        prompt: isBoss ? t('battle_prompt_boss') : t('battle_prompt_mob'),
        onVictory
      });
    },
    startChestChallenge(chest, biome, onVictory) {
      openBattle({
        mode: 'chest',
        target: chest,
        enemyName: t('battle_chest_name'),
        hp: 2,
        tables: biome.tables,
        rewardE: chest.rewardE,
        rewardD: chest.rewardD,
        stageBg: biome.bgStage,
        badge: t('battle_chest_badge'),
        prompt: t('battle_prompt_chest'),
        onVictory
      });
    },
    startOreChallenge(ore, biome, onVictory) {
      openBattle({
        mode: 'ore',
        target: ore,
        enemyName: ore.oreType === 'diamond' ? t('battle_ore_diamond') : t('battle_ore_emerald'),
        hp: 1,
        tables: biome.tables,
        rewardE: ore.rewardE,
        rewardD: ore.rewardD,
        stageBg: biome.bgStage,
        badge: t('battle_ore_badge'),
        prompt: t('battle_prompt_ore'),
        onVictory
      });
    },
    startBuriedTreasureChallenge(treasure, biome, onVictory) {
      openBattle({
        mode: 'buried',
        target: treasure,
        enemyName: t('battle_buried_name'),
        hp: 1,
        tables: biome.tables,
        rewardE: treasure.rewardE,
        rewardD: treasure.rewardD,
        stageBg: biome.bgStage,
        badge: t('battle_buried_badge'),
        prompt: t('battle_prompt_buried'),
        onVictory
      });
    },
    startAirdropChallenge(biome, onVictory) {
      openBattle({
        mode: 'airdrop',
        enemyName: t('battle_airdrop_name'),
        hp: 2,
        tables: biome.tables,
        rewardE: 24,
        rewardD: 4,
        stageBg: biome.bgStage,
        badge: t('battle_airdrop_badge'),
        prompt: t('battle_prompt_airdrop'),
        onVictory
      });
    },
    startPracticeRound(tables, forceWeakOnly = false) {
      const label = forceWeakOnly
        ? t('battle_practice_weak')
        : tables.map(num => `×${num}`).join(', ');
      openBattle({
        mode: 'practice',
        enemyKind: 'creeper',
        enemyName: t('battle_practice_name', { label }),
        hp: 5,
        tables,
        forceWeakOnly,
        rewardE: 15,
        rewardD: 2,
        stageBg: 'linear-gradient(180deg, #1e3a8a 0%, #3b82f6 56%, #15803d 56%, #14532d 100%)',
        badge: t('battle_practice_badge'),
        prompt: t('battle_prompt_practice')
      });
    }
  };
})();
