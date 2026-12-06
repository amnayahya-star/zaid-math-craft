// Crisp procedural Minecraft-inspired Pixel Art sprites & biome tiles
(function () {
  const CraftMath = (window.CraftMath = window.CraftMath || {});

  const SWORD_COLORS = {
    wood:    { blade: '#b47b44', edge: '#8a5a2b', hilt: '#5c3a1e' },
    stone:   { blade: '#94a3b8', edge: '#64748b', hilt: '#5c3a1e' },
    iron:    { blade: '#e2e8f0', edge: '#94a3b8', hilt: '#475569' },
    gold:    { blade: '#fde047', edge: '#eab308', hilt: '#854d0e' },
    diamond: { blade: '#38bdf8', edge: '#0284c7', hilt: '#1e3a8a' },
    netherite:{ blade: '#a855f7', edge: '#581c87', hilt: '#1f2937' }
  };

  const ARMOR_COLORS = {
    none:    null,
    leather: { body: '#9a5b2c', trim: '#703d19' },
    iron:    { body: '#cbd5e1', trim: '#64748b' },
    gold:    { body: '#facc15', trim: '#b45309' },
    diamond: { body: '#38bdf8', trim: '#0369a1' }
  };

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Draw a Minecraft-styled Hero (Steve/Alex/Knight/Ninja skins + equipped sword & armor)
  function drawHero(ctx, x, y, size, opts = {}) {
    const skin = opts.skin || { hair: '#4a2c16', face: '#eab996', shirt: '#0ea5e9', pants: '#3b4cca' };
    const swordId = opts.sword || 'wood';
    const armorId = opts.armor || 'none';
    const walkPhase = opts.walkPhase || 0;
    const facing = opts.facing || 'down';
    const u = size / 16;

    ctx.save();
    ctx.translate(x, y);

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(2 * u, 13.8 * u, 12 * u, 2.2 * u);

    const legSwing = Math.sin(walkPhase) * 1.4 * u;
    const bob = Math.abs(Math.sin(walkPhase)) * 0.7 * u;

    // Legs
    px(ctx, 4.5 * u, 10.5 * u - bob + legSwing * 0.4, 3 * u, 4.2 * u, skin.pants);
    px(ctx, 8.5 * u, 10.5 * u - bob - legSwing * 0.4, 3 * u, 4.2 * u, skin.pants);
    // Boots
    const bootColor = armorId !== 'none' ? ARMOR_COLORS[armorId].trim : '#334155';
    px(ctx, 4.5 * u, 13.4 * u - bob + legSwing * 0.4, 3 * u, 1.4 * u, bootColor);
    px(ctx, 8.5 * u, 13.4 * u - bob - legSwing * 0.4, 3 * u, 1.4 * u, bootColor);

    // Torso
    const armor = ARMOR_COLORS[armorId];
    px(ctx, 4 * u, 6.2 * u - bob, 8 * u, 4.8 * u, armor ? armor.body : skin.shirt);
    if (armor) {
      px(ctx, 4 * u, 6.2 * u - bob, 8 * u, 1 * u, armor.trim);
      px(ctx, 6.5 * u, 7.2 * u - bob, 3 * u, 2.5 * u, armor.trim);
    }

    // Left Arm
    px(ctx, 2 * u, 6.4 * u - bob - legSwing * 0.3, 2 * u, 4.2 * u, armor ? armor.body : skin.shirt);
    px(ctx, 2 * u, 9.4 * u - bob - legSwing * 0.3, 2 * u, 1.4 * u, skin.face);

    // Right Arm + Sword
    px(ctx, 12 * u, 6.4 * u - bob + legSwing * 0.3, 2 * u, 4.2 * u, armor ? armor.body : skin.shirt);
    px(ctx, 12 * u, 9.4 * u - bob + legSwing * 0.3, 2 * u, 1.4 * u, skin.face);

    // Equipped Pixel Sword held diagonally
    const sc = SWORD_COLORS[swordId] || SWORD_COLORS.wood;
    const sx = 13.2 * u;
    const sy = 9.2 * u - bob + legSwing * 0.3;
    px(ctx, sx, sy, 1.4 * u, 1.4 * u, sc.hilt);
    px(ctx, sx + 0.6 * u, sy - 1.2 * u, 2.2 * u, 1 * u, sc.edge);
    px(ctx, sx + 1.2 * u, sy - 2.4 * u, 1.4 * u, 1.4 * u, sc.blade);
    px(ctx, sx + 2.0 * u, sy - 3.6 * u, 1.4 * u, 1.4 * u, sc.blade);
    px(ctx, sx + 2.8 * u, sy - 4.8 * u, 1.4 * u, 1.4 * u, sc.blade);
    px(ctx, sx + 3.4 * u, sy - 5.6 * u, 1.2 * u, 1.2 * u, '#ffffff');

    // Head (classic chunky Minecraft cube)
    px(ctx, 3.8 * u, 1 * u - bob, 8.4 * u, 5.6 * u, skin.face);
    // Hair or Helmet
    if (armor && (armorId === 'gold' || armorId === 'diamond' || armorId === 'iron')) {
      px(ctx, 3.5 * u, 0.5 * u - bob, 9 * u, 2.2 * u, armor.body);
      px(ctx, 3.5 * u, 0.5 * u - bob, 1.2 * u, 4.2 * u, armor.trim);
      px(ctx, 11.3 * u, 0.5 * u - bob, 1.2 * u, 4.2 * u, armor.trim);
      px(ctx, 7.2 * u, 2.2 * u - bob, 1.6 * u, 1.2 * u, armor.trim);
    } else {
      px(ctx, 3.8 * u, 0.8 * u - bob, 8.4 * u, 2 * u, skin.hair);
      px(ctx, 3.8 * u, 1.8 * u - bob, 1.2 * u, 1.6 * u, skin.hair);
      px(ctx, 11 * u, 1.8 * u - bob, 1.2 * u, 1.6 * u, skin.hair);
    }

    // Face features (hidden if facing up)
    if (facing !== 'up') {
      const eyeOffsetX = facing === 'left' ? -0.8 * u : facing === 'right' ? 0.8 * u : 0;
      px(ctx, 5.2 * u + eyeOffsetX, 3.4 * u - bob, 1.6 * u, 1.2 * u, '#ffffff');
      px(ctx, 5.9 * u + eyeOffsetX, 3.4 * u - bob, 0.9 * u, 1.2 * u, '#1e3a8a');
      px(ctx, 9.2 * u + eyeOffsetX, 3.4 * u - bob, 1.6 * u, 1.2 * u, '#ffffff');
      px(ctx, 9.2 * u + eyeOffsetX, 3.4 * u - bob, 0.9 * u, 1.2 * u, '#1e3a8a');
      // Smile
      px(ctx, 6.8 * u + eyeOffsetX, 5.1 * u - bob, 2.4 * u, 0.7 * u, '#8c5a3c');
    }

    // Crisp outline around head
    ctx.strokeStyle = '#111318';
    ctx.lineWidth = Math.max(1, 0.45 * u);
    ctx.strokeRect(3.8 * u, 1 * u - bob, 8.4 * u, 5.6 * u);

    ctx.restore();
  }

  // Draw Minecraft Pet Wolf Companion!
  function drawWolf(ctx, x, y, size, opts = {}) {
    const collar = opts.collar || '#ef4444';
    const walkPhase = opts.walkPhase || 0;
    const level = opts.level || 1;
    const u = size / 16;

    ctx.save();
    ctx.translate(x, y);

    const bob = Math.abs(Math.sin(walkPhase)) * 0.9 * u;
    const wag = Math.sin(Date.now() * 0.012) * 1.1 * u;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(2 * u, 13 * u, 12 * u, 2 * u);

    // Wagging tail
    px(ctx, 1.2 * u, 7 * u - bob + wag * 0.5, 2.6 * u, 1.8 * u, '#cbd5e1');

    // Legs
    px(ctx, 3.5 * u, 10.5 * u - bob, 1.8 * u, 3.6 * u, '#94a3b8');
    px(ctx, 10.2 * u, 10.5 * u - bob, 1.8 * u, 3.6 * u, '#94a3b8');

    // Body
    px(ctx, 3 * u, 6.8 * u - bob, 9.5 * u, 4.4 * u, level >= 3 ? '#f8fafc' : '#e2e8f0');
    px(ctx, 3 * u, 6.8 * u - bob, 9.5 * u, 1.4 * u, '#cbd5e1');

    // Collar
    px(ctx, 8.8 * u, 6.6 * u - bob, 1.6 * u, 4.6 * u, collar);

    // Head
    px(ctx, 9.2 * u, 4.2 * u - bob, 5.2 * u, 4.8 * u, '#f1f5f9');
    // Ears
    px(ctx, 9.4 * u, 2.6 * u - bob, 1.5 * u, 1.8 * u, '#cbd5e1');
    px(ctx, 12.6 * u, 2.6 * u - bob, 1.5 * u, 1.8 * u, '#cbd5e1');
    // Snout
    px(ctx, 13.4 * u, 6.4 * u - bob, 2 * u, 2.2 * u, '#cbd5e1');
    px(ctx, 14.4 * u, 6.4 * u - bob, 1 * u, 1 * u, '#0f172a');
    // Eyes
    px(ctx, 10.6 * u, 5.4 * u - bob, 1.1 * u, 1.1 * u, '#0f172a');
    px(ctx, 12.6 * u, 5.4 * u - bob, 1.1 * u, 1.1 * u, '#0f172a');

    // Golden crown aura if wolf max level
    if (level >= 3) {
      px(ctx, 10.2 * u, 1.8 * u - bob, 3.2 * u, 1 * u, '#facc15');
    }

    ctx.restore();
  }

  // Draw any equipped Pet Companion (wolf, cat, parrot, golem, baby_dragon)
  function drawPet(ctx, x, y, size, petId, opts = {}) {
    if (!petId || petId === 'wolf') {
      drawWolf(ctx, x, y, size, opts);
      return;
    }
    const u = size / 16;
    const walkPhase = opts.walkPhase || 0;
    const bob = Math.abs(Math.sin(walkPhase)) * 0.9 * u;
    const t = Date.now();
    ctx.save();
    ctx.translate(x, y);

    if (petId === 'cat') {
      // Cute Orange/Ginger Minecraft Cat!
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(3 * u, 13 * u, 10 * u, 2 * u);
      const tailWag = Math.sin(t * 0.01) * 1.4 * u;
      px(ctx, 1.5 * u, 6.2 * u - bob + tailWag * 0.4, 2.2 * u, 1.6 * u, '#f97316');
      px(ctx, 3.8 * u, 10.6 * u - bob, 1.6 * u, 3.2 * u, '#fed7aa');
      px(ctx, 9.8 * u, 10.6 * u - bob, 1.6 * u, 3.2 * u, '#fed7aa');
      px(ctx, 3.5 * u, 7.2 * u - bob, 8.2 * u, 3.8 * u, '#fb923c');
      px(ctx, 5.2 * u, 7.2 * u - bob, 1.5 * u, 3.8 * u, '#ea580c');
      px(ctx, 8.2 * u, 7.2 * u - bob, 1.5 * u, 3.8 * u, '#ea580c');
      // Head & pointy ears
      px(ctx, 9.2 * u, 4.6 * u - bob, 4.8 * u, 4.2 * u, '#fb923c');
      px(ctx, 9.4 * u, 3.0 * u - bob, 1.3 * u, 1.8 * u, '#ea580c');
      px(ctx, 12.4 * u, 3.0 * u - bob, 1.3 * u, 1.8 * u, '#ea580c');
      px(ctx, 10.4 * u, 5.8 * u - bob, 1.1 * u, 1.2 * u, '#22c55e');
      px(ctx, 12.4 * u, 5.8 * u - bob, 1.1 * u, 1.2 * u, '#22c55e');
      px(ctx, 11.4 * u, 7.2 * u - bob, 1.2 * u, 0.9 * u, '#f472b6');
    } else if (petId === 'parrot') {
      // Flying Colorful Minecraft Parrot!
      const hover = Math.sin(t * 0.01) * 2.2 * u;
      const flap = Math.sin(t * 0.022) * 2.0 * u;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(4.5 * u, 13.8 * u, 7 * u, 1.5 * u);
      // Wings
      px(ctx, 2.2 * u, 5.5 * u + hover + flap * 0.5, 3.4 * u, 3 * u, '#2563eb');
      px(ctx, 10.4 * u, 5.5 * u + hover + flap * 0.5, 3.4 * u, 3 * u, '#2563eb');
      // Body & crest
      px(ctx, 5.4 * u, 5.2 * u + hover, 5.2 * u, 6.2 * u, '#ef4444');
      px(ctx, 6.2 * u, 7.5 * u + hover, 3.6 * u, 2.4 * u, '#facc15');
      px(ctx, 6.5 * u, 2.4 * u + hover, 2.2 * u, 3 * u, '#ef4444');
      // Face & beak
      px(ctx, 6 * u, 4.2 * u + hover, 4 * u, 2.2 * u, '#ffffff');
      px(ctx, 6.5 * u, 4.6 * u + hover, 1 * u, 1 * u, '#0f172a');
      px(ctx, 8.6 * u, 4.6 * u + hover, 1 * u, 1 * u, '#0f172a');
      px(ctx, 7.2 * u, 5.5 * u + hover, 1.6 * u, 1.6 * u, '#334155');
    } else if (petId === 'golem') {
      // Mini Minecraft Iron Golem!
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(2 * u, 13.8 * u, 12 * u, 2 * u);
      px(ctx, 4.2 * u, 10.4 * u - bob, 2.8 * u, 4 * u, '#cbd5e1');
      px(ctx, 9 * u, 10.4 * u - bob, 2.8 * u, 4 * u, '#cbd5e1');
      // Broad shoulders & arms
      px(ctx, 2.2 * u, 5.4 * u - bob, 11.6 * u, 5.4 * u, '#e2e8f0');
      px(ctx, 0.8 * u, 5.6 * u - bob, 2.2 * u, 6.8 * u, '#cbd5e1');
      px(ctx, 13 * u, 5.6 * u - bob, 2.2 * u, 6.8 * u, '#cbd5e1');
      // Green vines
      px(ctx, 3 * u, 6 * u - bob, 2 * u, 4 * u, '#22c55e');
      px(ctx, 10.5 * u, 7 * u - bob, 2.2 * u, 2.5 * u, '#16a34a');
      // Head + glowing eyes + nose
      px(ctx, 5 * u, 1.2 * u - bob, 6 * u, 4.4 * u, '#f1f5f9');
      px(ctx, 5.8 * u, 2.8 * u - bob, 1.4 * u, 1 * u, '#ef4444');
      px(ctx, 8.8 * u, 2.8 * u - bob, 1.4 * u, 1 * u, '#ef4444');
      px(ctx, 7.2 * u, 3.2 * u - bob, 1.6 * u, 2.2 * u, '#94a3b8');
    } else if (petId === 'baby_dragon') {
      // Adorable Flapping Baby Ender Dragon!
      const hover = Math.sin(t * 0.009) * 2.2 * u;
      const flap = Math.sin(t * 0.018) * 2.4 * u;
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(4 * u, 13.8 * u, 8 * u, 1.6 * u);
      px(ctx, 0.6 * u, 4.8 * u + hover + flap * 0.6, 4.6 * u, 3.6 * u, '#3b0764');
      px(ctx, 10.8 * u, 4.8 * u + hover + flap * 0.6, 4.6 * u, 3.6 * u, '#3b0764');
      px(ctx, 4.8 * u, 5.8 * u + hover, 6.4 * u, 5.2 * u, '#111827');
      px(ctx, 4.5 * u, 2.2 * u + hover, 7 * u, 4.4 * u, '#1f2937');
      px(ctx, 5 * u, 1.0 * u + hover, 1.3 * u, 1.5 * u, '#94a3b8');
      px(ctx, 9.7 * u, 1.0 * u + hover, 1.3 * u, 1.5 * u, '#94a3b8');
      px(ctx, 5.5 * u, 3.8 * u + hover, 1.8 * u, 1.1 * u, '#e879f9');
      px(ctx, 8.7 * u, 3.8 * u + hover, 1.8 * u, 1.1 * u, '#e879f9');
    }
    ctx.restore();
  }

  // Draw Animated Purple Minecraft Dimension Portal!
  function drawPortal(ctx, x, y, size, time) {
    const u = size / 16;
    ctx.save();
    ctx.translate(x, y);
    // Obsidian frame
    px(ctx, 2 * u, 1 * u, 12 * u, 14 * u, '#1e1b4b');
    px(ctx, 2 * u, 1 * u, 12 * u, 2 * u, '#312e81');
    // Swirling purple portal core
    const pulse = 0.5 + 0.5 * Math.sin(time * 0.008);
    px(ctx, 4 * u, 3 * u, 8 * u, 10 * u, '#7e22ce');
    px(ctx, 5 * u, 4 * u, 6 * u, 8 * u, pulse > 0.5 ? '#a855f7' : '#9333ea');
    const swirlY = 4.5 + ((time * 0.005) % 6);
    px(ctx, 5.5 * u, swirlY * u, 5 * u, 1.8 * u, '#f0abfc');
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = Math.max(1.5, 0.5 * u);
    ctx.strokeRect(4 * u, 3 * u, 8 * u, 10 * u);
    ctx.restore();
  }

  // Draw Secret Buried Treasure X Mark!
  function drawBuriedX(ctx, x, y, size, dug, time) {
    const u = size / 16;
    ctx.save();
    ctx.translate(x, y);
    if (dug) {
      px(ctx, 3 * u, 5 * u, 10 * u, 7 * u, '#451a03');
      px(ctx, 4.5 * u, 6.5 * u, 7 * u, 4 * u, '#291002');
      ctx.restore();
      return;
    }
    const pulse = 0.7 + 0.3 * Math.sin(time * 0.007);
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = Math.max(3, 2.2 * u);
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(3 * u, 3 * u);
    ctx.lineTo(13 * u, 13 * u);
    ctx.moveTo(13 * u, 3 * u);
    ctx.lineTo(3 * u, 13 * u);
    ctx.stroke();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = Math.max(1.5, 0.8 * u);
    ctx.stroke();
    ctx.restore();
  }

  // Draw Surprise Parachute Airdrop Crate!
  function drawAirdrop(ctx, x, y, size, time) {
    const u = size / 16;
    const bob = Math.sin(time * 0.009) * 2.2 * u;
    ctx.save();
    ctx.translate(x, y + bob);
    // Glow ring
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.arc(8 * u, 10 * u, 8 * u, 0, Math.PI * 2);
    ctx.fill();
    // Parachute canopy
    px(ctx, 2 * u, 0.5 * u, 12 * u, 4 * u, '#f8fafc');
    px(ctx, 5 * u, 0.5 * u, 6 * u, 4 * u, '#ef4444');
    // Strings
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(3 * u, 4.5 * u); ctx.lineTo(5 * u, 8 * u);
    ctx.moveTo(13 * u, 4.5 * u); ctx.lineTo(11 * u, 8 * u);
    ctx.stroke();
    // Golden supply crate
    px(ctx, 4 * u, 7.5 * u, 8 * u, 7.5 * u, '#eab308');
    px(ctx, 4 * u, 7.5 * u, 8 * u, 2 * u, '#fef08a');
    px(ctx, 6.8 * u, 9.8 * u, 2.4 * u, 2.8 * u, '#38bdf8');
    ctx.strokeStyle = '#111318';
    ctx.lineWidth = 2;
    ctx.strokeRect(4 * u, 7.5 * u, 8 * u, 7.5 * u);
    ctx.restore();
  }

  // Draw Minecraft Villager / Blacksmith NPC
  function drawVillager(ctx, x, y, size, type = 'guide') {
    const u = size / 16;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(3 * u, 13.8 * u, 10 * u, 2 * u);

    const robe = type === 'shop' ? '#475569' : '#854d0e';
    const apron = type === 'shop' ? '#1e293b' : '#a16207';
    // Robe body
    px(ctx, 4 * u, 6.5 * u, 8 * u, 8 * u, robe);
    px(ctx, 5.5 * u, 8.5 * u, 5 * u, 6 * u, apron);
    // Folded arms
    px(ctx, 3.5 * u, 8 * u, 9 * u, 2.2 * u, robe);
    // Head
    px(ctx, 4.4 * u, 1.2 * u, 7.2 * u, 5.5 * u, '#d6a47c');
    // Unibrow
    px(ctx, 5 * u, 3 * u, 6 * u, 0.9 * u, '#4a2c16');
    // Green eyes
    px(ctx, 5.5 * u, 3.9 * u, 1.2 * u, 1 * u, '#16a34a');
    px(ctx, 9.3 * u, 3.9 * u, 1.2 * u, 1 * u, '#16a34a');
    // Classic Villager big nose
    px(ctx, 7.2 * u, 4.4 * u, 1.7 * u, 2.6 * u, '#c08b65');
    // Hat
    if (type === 'guide') {
      px(ctx, 3.2 * u, 1 * u, 9.6 * u, 1.1 * u, '#eab308');
      px(ctx, 4.4 * u, 0 * u, 7.2 * u, 1.2 * u, '#ca8a04');
    } else {
      px(ctx, 4.4 * u, 1 * u, 7.2 * u, 1.2 * u, '#334155');
    }
    ctx.restore();
  }

  // Draw Treasure Chest (closed or opened)
  function drawChest(ctx, x, y, size, opened = false) {
    const u = size / 16;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(2 * u, 13 * u, 12 * u, 2.4 * u);

    if (!opened) {
      px(ctx, 2 * u, 4 * u, 12 * u, 10 * u, '#a16207');
      px(ctx, 2 * u, 4 * u, 12 * u, 3.6 * u, '#ca8a04');
      // Dark wood bands
      px(ctx, 2 * u, 7.2 * u, 12 * u, 1 * u, '#422006');
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = Math.max(1.5, 0.6 * u);
      ctx.strokeRect(2 * u, 4 * u, 12 * u, 10 * u);
      // Golden latch
      px(ctx, 7 * u, 6.4 * u, 2 * u, 2.8 * u, '#fde047');
      // Sparkle hint
      const pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.006);
      ctx.fillStyle = `rgba(253, 224, 71, ${0.4 + pulse * 0.5})`;
      px(ctx, 12 * u, 2 * u, 1.6 * u, 1.6 * u, ctx.fillStyle);
    } else {
      px(ctx, 2 * u, 7 * u, 12 * u, 7 * u, '#78350f');
      px(ctx, 2 * u, 3 * u, 12 * u, 4 * u, '#451a03');
      px(ctx, 3.2 * u, 7.5 * u, 9.6 * u, 2.4 * u, '#1c1917');
    }
    ctx.restore();
  }

  // Draw Glowing Ore Block (Emerald or Diamond)
  function drawOre(ctx, x, y, size, oreType = 'emerald', mined = false) {
    const u = size / 16;
    ctx.save();
    ctx.translate(x, y);
    if (mined) {
      px(ctx, 3 * u, 9 * u, 10 * u, 5 * u, '#475569');
      px(ctx, 5 * u, 10.5 * u, 6 * u, 2.5 * u, '#334155');
      ctx.restore();
      return;
    }
    px(ctx, 1.5 * u, 2.5 * u, 13 * u, 12 * u, '#64748b');
    px(ctx, 1.5 * u, 2.5 * u, 13 * u, 2.4 * u, '#94a3b8');
    px(ctx, 1.5 * u, 12 * u, 13 * u, 2.5 * u, '#475569');
    const gem = oreType === 'diamond' ? '#38bdf8' : '#22c55e';
    const hi = oreType === 'diamond' ? '#bae6fd' : '#bbf7d0';
    const spots = [[3.5, 5], [9.5, 4.5], [6.5, 8.5], [10.5, 10], [3.5, 10]];
    spots.forEach(([sx, sy]) => {
      px(ctx, sx * u, sy * u, 2.4 * u, 2.2 * u, gem);
      px(ctx, sx * u, sy * u, 1 * u, 1 * u, hi);
    });
    ctx.strokeStyle = '#111318';
    ctx.lineWidth = Math.max(1.5, 0.55 * u);
    ctx.strokeRect(1.5 * u, 2.5 * u, 13 * u, 12 * u);
    ctx.restore();
  }

  // Draw Minecraft Mobs & Bosses!
  function drawMob(ctx, x, y, size, kind, animTime = 0, isBoss = false) {
    const u = size / 16;
    const bounce = Math.sin(animTime * 0.005) * 0.9 * u;
    ctx.save();
    ctx.translate(x, y + bounce);

    // Boss golden aura
    if (isBoss) {
      const pulse = 0.25 + 0.15 * Math.sin(animTime * 0.006);
      ctx.fillStyle = `rgba(250, 204, 21, ${pulse})`;
      ctx.beginPath();
      ctx.arc(8 * u, 8.5 * u, 8.5 * u, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(2.5 * u, 13.8 * u - bounce, 11 * u, 2 * u);

    if (kind === 'slime' || kind === 'slime_pink' || kind === 'boss_slime') {
      const isPink = kind === 'slime_pink' || kind === 'boss_slime';
      px(ctx, 2.5 * u, 5 * u, 11 * u, 9 * u, isPink ? '#f472b6' : '#4ade80');
      px(ctx, 3.8 * u, 6.2 * u, 8.4 * u, 6.6 * u, isPink ? '#db2777' : '#22c55e');
      px(ctx, 4.5 * u, 8 * u, 2 * u, 2 * u, isPink ? '#500724' : '#14532d');
      px(ctx, 9.5 * u, 8 * u, 2 * u, 2 * u, isPink ? '#500724' : '#14532d');
      px(ctx, 7 * u, 10.5 * u, 2 * u, 1.3 * u, isPink ? '#500724' : '#14532d');
      if (isBoss) {
        px(ctx, 4 * u, 3 * u, 8 * u, 2 * u, '#facc15');
        px(ctx, 4.5 * u, 1.6 * u, 1.6 * u, 1.6 * u, '#facc15');
        px(ctx, 7.2 * u, 1.2 * u, 1.6 * u, 2 * u, '#f43f5e');
        px(ctx, 9.9 * u, 1.6 * u, 1.6 * u, 1.6 * u, '#facc15');
      }
    } else if (kind === 'drowned') {
      px(ctx, 4.5 * u, 10.5 * u, 3 * u, 4 * u, '#0f766e');
      px(ctx, 8.5 * u, 10.5 * u, 3 * u, 4 * u, '#0f766e');
      px(ctx, 4 * u, 6.2 * u, 8 * u, 4.6 * u, '#115e59');
      px(ctx, 1.8 * u, 6.6 * u, 2.4 * u, 3.6 * u, '#2dd4bf');
      px(ctx, 11.8 * u, 6.6 * u, 2.4 * u, 3.6 * u, '#2dd4bf');
      px(ctx, 3.8 * u, 1.2 * u, 8.4 * u, 5.4 * u, '#14b8a6');
      px(ctx, 5.2 * u, 3.3 * u, 1.8 * u, 1.2 * u, '#67e8f9');
      px(ctx, 9 * u, 3.3 * u, 1.8 * u, 1.2 * u, '#67e8f9');
      px(ctx, 6.4 * u, 5 * u, 3.2 * u, 0.9 * u, '#134e4a');
    } else if (kind === 'guardian' || kind === 'boss_guardian') {
      const bodyCol = isBoss ? '#e2e8f0' : '#0d9488';
      const darkCol = isBoss ? '#94a3b8' : '#0f766e';
      const spikeCol = isBoss ? '#38bdf8' : '#f97316';
      // Spikes around body
      px(ctx, 1.4 * u, 3.4 * u, 2.4 * u, 2.4 * u, spikeCol);
      px(ctx, 12.2 * u, 3.4 * u, 2.4 * u, 2.4 * u, spikeCol);
      px(ctx, 1.4 * u, 10.2 * u, 2.4 * u, 2.4 * u, spikeCol);
      px(ctx, 12.2 * u, 10.2 * u, 2.4 * u, 2.4 * u, spikeCol);
      px(ctx, 6.8 * u, 1.2 * u, 2.4 * u, 2.2 * u, spikeCol);
      // Cubic guardian body
      px(ctx, 3.2 * u, 3.2 * u, 9.6 * u, 9.6 * u, bodyCol);
      px(ctx, 3.2 * u, 10.6 * u, 9.6 * u, 2.2 * u, darkCol);
      // Giant cyclops eye
      px(ctx, 5.2 * u, 6 * u, 5.6 * u, 3.6 * u, '#f8fafc');
      px(ctx, 6.8 * u, 6.6 * u, 2.4 * u, 2.4 * u, isBoss ? '#06b6d4' : '#ef4444');
      px(ctx, 7.5 * u, 7.2 * u, 1 * u, 1.2 * u, '#0f172a');
      if (isBoss) {
        px(ctx, 4.5 * u, 1.5 * u, 7 * u, 1.8 * u, '#facc15');
      }
    } else if (kind === 'golem_mob' || kind === 'boss_golem') {
      px(ctx, 4.2 * u, 10.4 * u, 2.8 * u, 4 * u, '#312e81');
      px(ctx, 9 * u, 10.4 * u, 2.8 * u, 4 * u, '#312e81');
      px(ctx, 2.2 * u, 5.4 * u, 11.6 * u, 5.4 * u, '#1e1b4b');
      px(ctx, 0.8 * u, 5.6 * u, 2.2 * u, 6.8 * u, '#312e81');
      px(ctx, 13 * u, 5.6 * u, 2.2 * u, 6.8 * u, '#312e81');
      // Glowing amethyst core & shoulder shards
      px(ctx, 6.2 * u, 6.6 * u, 3.6 * u, 3.2 * u, '#e879f9');
      px(ctx, 1.2 * u, 3.4 * u, 2 * u, 2.6 * u, '#c084fc');
      px(ctx, 12.8 * u, 3.4 * u, 2 * u, 2.6 * u, '#c084fc');
      // Head
      px(ctx, 5 * u, 1.2 * u, 6 * u, 4.4 * u, '#1e1b4b');
      px(ctx, 5.8 * u, 2.8 * u, 1.4 * u, 1 * u, '#38bdf8');
      px(ctx, 8.8 * u, 2.8 * u, 1.4 * u, 1 * u, '#38bdf8');
      if (isBoss) {
        px(ctx, 6.4 * u, -0.8 * u, 3.2 * u, 2.4 * u, '#f0abfc');
      }
    } else if (kind === 'boss_knight') {
      const flap = Math.sin(animTime * 0.009) * 1.6 * u;
      // Celestial Golden Wings!
      px(ctx, 0.2 * u, 4.2 * u + flap, 4.2 * u, 5 * u, '#fef9c3');
      px(ctx, 11.6 * u, 4.2 * u + flap, 4.2 * u, 5 * u, '#fef9c3');
      // Cape + Legs + Golden Armor
      px(ctx, 4.5 * u, 10.5 * u, 3 * u, 4 * u, '#e2e8f0');
      px(ctx, 8.5 * u, 10.5 * u, 3 * u, 4 * u, '#e2e8f0');
      px(ctx, 4 * u, 6.0 * u, 8 * u, 4.8 * u, '#facc15');
      px(ctx, 5.4 * u, 7.2 * u, 5.2 * u, 2.6 * u, '#dc2626');
      // Helmet & Glowing Cyan Visor + Crest
      px(ctx, 4 * u, 1.2 * u, 8 * u, 5 * u, '#f8fafc');
      px(ctx, 5 * u, 3.2 * u, 6 * u, 1.2 * u, '#38bdf8');
      px(ctx, 6.8 * u, -0.6 * u, 2.4 * u, 2.2 * u, '#facc15');
    } else if (kind === 'zombie' || kind === 'boss_zombie') {
      px(ctx, 4.5 * u, 10.5 * u, 3 * u, 4 * u, '#3b4cca');
      px(ctx, 8.5 * u, 10.5 * u, 3 * u, 4 * u, '#3b4cca');
      px(ctx, 4 * u, 6.2 * u, 8 * u, 4.6 * u, '#0d9488');
      px(ctx, 1.8 * u, 6.6 * u, 2.4 * u, 3.6 * u, '#4d7c0f');
      px(ctx, 11.8 * u, 6.6 * u, 2.4 * u, 3.6 * u, '#4d7c0f');
      px(ctx, 3.8 * u, 1.2 * u, 8.4 * u, 5.4 * u, '#65a30d');
      px(ctx, 5.2 * u, 3.3 * u, 1.8 * u, 1.2 * u, '#14532d');
      px(ctx, 9 * u, 3.3 * u, 1.8 * u, 1.2 * u, '#14532d');
      px(ctx, 6.4 * u, 5 * u, 3.2 * u, 0.9 * u, '#365314');
      if (isBoss) {
        px(ctx, 3.8 * u, 0 * u, 8.4 * u, 1.5 * u, '#facc15');
        px(ctx, 4.2 * u, -0.8 * u, 1.4 * u, 1.2 * u, '#facc15');
        px(ctx, 7.3 * u, -1 * u, 1.4 * u, 1.4 * u, '#ef4444');
        px(ctx, 10.4 * u, -0.8 * u, 1.4 * u, 1.2 * u, '#facc15');
      }
    } else if (kind === 'skeleton' || kind === 'boss_skeleton') {
      px(ctx, 5 * u, 10.5 * u, 1.8 * u, 4 * u, '#e2e8f0');
      px(ctx, 9.2 * u, 10.5 * u, 1.8 * u, 4 * u, '#e2e8f0');
      px(ctx, 4.5 * u, 6.2 * u, 7 * u, 4.6 * u, '#cbd5e1');
      px(ctx, 5.5 * u, 7.2 * u, 5 * u, 0.8 * u, '#475569');
      px(ctx, 5.5 * u, 8.8 * u, 5 * u, 0.8 * u, '#475569');
      px(ctx, 4 * u, 1.2 * u, 8 * u, 5.2 * u, '#f1f5f9');
      px(ctx, 5.2 * u, 3.2 * u, 1.8 * u, 1.4 * u, '#0f172a');
      px(ctx, 9 * u, 3.2 * u, 1.8 * u, 1.4 * u, '#0f172a');
      px(ctx, 5.8 * u, 5.1 * u, 4.4 * u, 0.8 * u, '#334155');
      if (isBoss) {
        px(ctx, 4 * u, 0 * u, 8 * u, 1.5 * u, '#fde047');
        px(ctx, 7.2 * u, 0.2 * u, 1.6 * u, 1.2 * u, '#38bdf8');
      }
    } else if (kind === 'spider' || kind === 'boss_spider') {
      // Legs
      for (let i = 0; i < 3; i++) {
        px(ctx, 1 * u, (6.5 + i * 2) * u, 3.5 * u, 1.2 * u, '#1e293b');
        px(ctx, 11.5 * u, (6.5 + i * 2) * u, 3.5 * u, 1.2 * u, '#1e293b');
      }
      px(ctx, 3.8 * u, 5.5 * u, 8.4 * u, 7 * u, isBoss ? '#14532d' : '#334155');
      px(ctx, 5 * u, 7.5 * u, 1.6 * u, 1.4 * u, '#ef4444');
      px(ctx, 9.4 * u, 7.5 * u, 1.6 * u, 1.4 * u, '#ef4444');
      px(ctx, 6.8 * u, 7.9 * u, 1 * u, 1 * u, '#ef4444');
      px(ctx, 8.2 * u, 7.9 * u, 1 * u, 1 * u, '#ef4444');
      if (isBoss) {
        px(ctx, 4.8 * u, 3.6 * u, 6.4 * u, 2 * u, '#facc15');
      }
    } else if (kind === 'creeper' || kind === 'boss_creeper') {
      const green = isBoss ? '#16a34a' : '#22c55e';
      const dark = '#14532d';
      px(ctx, 4 * u, 11 * u, 3.5 * u, 3.5 * u, dark);
      px(ctx, 8.5 * u, 11 * u, 3.5 * u, 3.5 * u, dark);
      px(ctx, 4.8 * u, 6.4 * u, 6.4 * u, 5 * u, green);
      px(ctx, 3.8 * u, 1 * u, 8.4 * u, 5.8 * u, '#4ade80');
      // Classic Creeper face
      px(ctx, 5 * u, 2.4 * u, 2 * u, 1.8 * u, '#052e16');
      px(ctx, 9 * u, 2.4 * u, 2 * u, 1.8 * u, '#052e16');
      px(ctx, 7 * u, 4 * u, 2 * u, 1.8 * u, '#052e16');
      px(ctx, 5.8 * u, 4.8 * u, 1.3 * u, 1.8 * u, '#052e16');
      px(ctx, 8.9 * u, 4.8 * u, 1.3 * u, 1.8 * u, '#052e16');
      if (isBoss) {
        // Charged Creeper electric aura!
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = Math.max(1.5, 0.7 * u);
        ctx.strokeRect(3.2 * u, 0.6 * u, 9.6 * u, 14 * u);
      }
    } else if (kind === 'blaze' || kind === 'boss_blaze') {
      // Floating fire rods
      const spin = animTime * 0.006;
      for (let i = 0; i < 4; i++) {
        const rx = 8 * u + Math.cos(spin + i * 1.57) * 5.2 * u;
        const ry = 8.5 * u + Math.sin(spin + i * 1.57) * 2.2 * u;
        px(ctx, rx - 0.8 * u, ry - 2.2 * u, 1.6 * u, 4.5 * u, '#f59e0b');
        px(ctx, rx - 0.5 * u, ry - 1.8 * u, 1 * u, 2.2 * u, '#fef08a');
      }
      px(ctx, 4.5 * u, 2 * u, 7 * u, 6 * u, '#ea580c');
      px(ctx, 5.2 * u, 2.8 * u, 5.6 * u, 4.4 * u, '#facc15');
      px(ctx, 5.5 * u, 4.2 * u, 1.8 * u, 1.2 * u, '#1c1917');
      px(ctx, 8.7 * u, 4.2 * u, 1.8 * u, 1.2 * u, '#1c1917');
      if (isBoss) {
        px(ctx, 4 * u, 0.5 * u, 8 * u, 1.6 * u, '#ef4444');
      }
    } else if (kind === 'enderman') {
      px(ctx, 5.4 * u, 9.5 * u, 1.4 * u, 5.2 * u, '#111827');
      px(ctx, 9.2 * u, 9.5 * u, 1.4 * u, 5.2 * u, '#111827');
      px(ctx, 5 * u, 5 * u, 6 * u, 4.8 * u, '#1f2937');
      px(ctx, 3.4 * u, 5.4 * u, 1.4 * u, 6.2 * u, '#111827');
      px(ctx, 11.2 * u, 5.4 * u, 1.4 * u, 6.2 * u, '#111827');
      px(ctx, 4.5 * u, 0.8 * u, 7 * u, 4.6 * u, '#111827');
      px(ctx, 5.2 * u, 2.8 * u, 2.2 * u, 1 * u, '#e879f9');
      px(ctx, 8.6 * u, 2.8 * u, 2.2 * u, 1 * u, '#e879f9');
    } else if (kind === 'boss_dragon') {
      // Epic Ender Dragon!
      const flap = Math.sin(animTime * 0.009) * 2.2 * u;
      // Wings
      px(ctx, 0 * u, 3.5 * u + flap, 5 * u, 4.5 * u, '#1e1b4b');
      px(ctx, 0.6 * u, 4.2 * u + flap, 3.8 * u, 3 * u, '#4c1d95');
      px(ctx, 11 * u, 3.5 * u + flap, 5 * u, 4.5 * u, '#1e1b4b');
      px(ctx, 11.6 * u, 4.2 * u + flap, 3.8 * u, 3 * u, '#4c1d95');
      // Body & Neck
      px(ctx, 4.5 * u, 5 * u, 7 * u, 7.5 * u, '#0f172a');
      px(ctx, 6.2 * u, 6 * u, 3.6 * u, 5.5 * u, '#312e81');
      // Dragon Head & Horns
      px(ctx, 4.2 * u, 1 * u, 7.6 * u, 5 * u, '#111827');
      px(ctx, 4.5 * u, -0.6 * u, 1.6 * u, 2 * u, '#94a3b8');
      px(ctx, 9.9 * u, -0.6 * u, 1.6 * u, 2 * u, '#94a3b8');
      // Glowing purple eyes
      px(ctx, 5.2 * u, 3 * u, 2 * u, 1.2 * u, '#f0abfc');
      px(ctx, 8.8 * u, 3 * u, 2 * u, 1.2 * u, '#f0abfc');
      // Snout
      px(ctx, 5.8 * u, 4.5 * u, 4.4 * u, 2 * u, '#1f2937');
    }

    ctx.restore();
  }

  // Draw a crisp Minecraft biome tile (48x48)
  function drawTile(ctx, tx, ty, tileSize, tileCode, biomeId, time) {
    const x = tx * tileSize;
    const y = ty * tileSize;
    const s = tileSize;
    const hash = ((tx * 73856093) ^ (ty * 19349663)) & 255;

    // Ground palettes per biome
    const groundPalettes = {
      village: ['#4f9a3d', '#488f37', '#58a845'],
      desert:  ['#e5c97b', '#dcc070', '#edd48a'],
      snow:    ['#dbeafe', '#cbd5e1', '#eff6ff'],
      nether:  ['#7f1d1d', '#6e1919', '#8f2424'],
      end:     ['#d8d29c', '#cbc58d', '#e2dca8']
    };
    const pal = groundPalettes[biomeId] || groundPalettes.village;

    if (tileCode === '.' || tileCode === 'S' || tileCode === 'B') {
      // Grass / Sand / Snow / Netherrack / Endstone ground
      ctx.fillStyle = pal[hash % 3];
      ctx.fillRect(x, y, s, s);
      // Subtle pixel speckles
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(x + (hash % 5) * 8, y + ((hash >> 3) % 5) * 8, 6, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(x + ((hash >> 2) % 4) * 10 + 4, y + ((hash >> 4) % 4) * 10 + 4, 5, 5);
      // Occasional tiny flower in village
      if (biomeId === 'village' && hash % 19 === 0) {
        ctx.fillStyle = hash % 2 === 0 ? '#fde047' : '#f43f5e';
        ctx.fillRect(x + 18, y + 18, 6, 6);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(x + 20, y + 24, 3, 6);
      }
      if (tileCode === 'B') {
        // Boss arena glowing rune floor
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 4, y + 4, s - 8, s - 8);
      }
    } else if (tileCode === 'P') {
      // Path (dirt / sandstone / cobblestone / blackstone)
      const pathColors = {
        village: ['#b68a5a', '#a67b4d'],
        desert:  ['#c99c52', '#b98b44'],
        snow:    ['#94a3b8', '#7d8fa8'],
        nether:  ['#3f3f46', '#27272a'],
        end:     ['#581c87', '#4c1d95']
      };
      const pc = pathColors[biomeId] || pathColors.village;
      ctx.fillStyle = pc[hash % 2];
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = 'rgba(0,0,0,0.1)';
      ctx.fillRect(x + 6, y + 8, 8, 6);
      ctx.fillRect(x + 26, y + 28, 10, 6);
    } else if (tileCode === 'R') {
      // Wooden bridge planks over water/lava
      ctx.fillStyle = biomeId === 'nether' ? '#52525b' : '#9a5b2c';
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = biomeId === 'nether' ? '#3f3f46' : '#783f18';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(x, y + i * 12, s, 2);
      }
      ctx.fillStyle = '#422006';
      ctx.fillRect(x, y, 4, s);
      ctx.fillRect(x + s - 4, y, 4, s);
    } else if (tileCode === 'W') {
      // Animated Water or Lava or Void!
      const wave = Math.sin(time * 0.003 + tx * 0.8 + ty * 0.6);
      if (biomeId === 'nether') {
        ctx.fillStyle = wave > 0 ? '#ea580c' : '#dc2626';
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x + 8 + wave * 4, y + 12, 14, 6);
        ctx.fillRect(x + 24 - wave * 3, y + 32, 12, 5);
      } else if (biomeId === 'end') {
        ctx.fillStyle = '#090714';
        ctx.fillRect(x, y, s, s);
        if (hash % 5 === 0) {
          ctx.fillStyle = wave > 0 ? '#c084fc' : '#6b21a8';
          ctx.fillRect(x + (hash % 30) + 6, y + ((hash >> 2) % 30) + 6, 4, 4);
        }
      } else {
        ctx.fillStyle = wave > 0 ? '#2563eb' : '#1d4ed8';
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = 'rgba(147, 197, 253, 0.45)';
        ctx.fillRect(x + 6 + wave * 3, y + 14, 16, 4);
        ctx.fillRect(x + 22 - wave * 3, y + 32, 14, 4);
      }
    } else if (tileCode === 'T') {
      // Tree / Cactus / Snow Pine / Obsidian Pillar / Chorus Crystal
      ctx.fillStyle = pal[0];
      ctx.fillRect(x, y, s, s);
      if (biomeId === 'desert') {
        // Minecraft Cactus!
        ctx.fillStyle = '#15803d';
        ctx.fillRect(x + 12, y + 6, 24, 36);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(x + 15, y + 8, 6, 32);
        ctx.fillStyle = '#14532d';
        ctx.fillRect(x + 10, y + 14, 4, 4);
        ctx.fillRect(x + 34, y + 22, 4, 4);
      } else if (biomeId === 'nether') {
        // Glowing Basalt / Magma Pillar
        ctx.fillStyle = '#27272a';
        ctx.fillRect(x + 6, y + 4, 36, 40);
        ctx.fillStyle = '#3f3f46';
        ctx.fillRect(x + 10, y + 8, 28, 12);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(x + 18, y + 24, 12, 8);
      } else if (biomeId === 'end') {
        // Obsidian End Pillar with purple crystal top
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(x + 6, y + 4, 36, 40);
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(x + 14, y + 10, 20, 12);
        ctx.fillStyle = '#f0abfc';
        ctx.fillRect(x + 19, y + 13, 10, 6);
      } else if (biomeId === 'snow') {
        // Snowy Spruce Tree
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x + 19, y + 32, 10, 12);
        ctx.fillStyle = '#166534';
        ctx.fillRect(x + 6, y + 8, 36, 26);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x + 8, y + 6, 32, 10);
        ctx.fillRect(x + 14, y + 16, 12, 6);
      } else {
        // Classic Minecraft Oak Tree
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x + 18, y + 32, 12, 12);
        ctx.fillStyle = '#166534';
        ctx.fillRect(x + 5, y + 4, 38, 30);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(x + 9, y + 8, 30, 18);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(x + 12, y + 10, 10, 8);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 5, y + 4, 38, 30);
    } else if (tileCode === '#') {
      // Stone Wall / Castle Brick / Sandstone Brick
      const wallTop = biomeId === 'desert' ? '#d4a359' : biomeId === 'nether' ? '#450a0a' : biomeId === 'end' ? '#3b0764' : '#64748b';
      const wallHi  = biomeId === 'desert' ? '#ecc37b' : biomeId === 'nether' ? '#7f1d1d' : biomeId === 'end' ? '#581c87' : '#94a3b8';
      ctx.fillStyle = wallTop;
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = wallHi;
      ctx.fillRect(x + 2, y + 2, s - 4, 8);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
      ctx.beginPath();
      ctx.moveTo(x, y + s / 2);
      ctx.lineTo(x + s, y + s / 2);
      ctx.moveTo(x + s / 2, y);
      ctx.lineTo(x + s / 2, y + s / 2);
      ctx.stroke();
    } else if (tileCode === 'G') {
      // Locked Boss Gate (or open floor once unlocked)
      ctx.fillStyle = '#334155';
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = '#facc15';
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(x + 8 + i * 13, y + 4, 6, s - 8);
      }
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 16, y + 16, 16, 16);
    }
  }

  CraftMath.Sprites = {
    drawHero,
    drawWolf,
    drawPet,
    drawPortal,
    drawBuriedX,
    drawAirdrop,
    drawVillager,
    drawChest,
    drawOre,
    drawMob,
    drawTile
  };
})();
