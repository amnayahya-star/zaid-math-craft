// Procedural Web Audio API SFX, Calm/Boss Minecraft-Inspired Music, and Arabic Voice Encouragement
(function () {
  const CraftMath = (window.CraftMath = window.CraftMath || {});

  let ctx = null;
  let sfxEnabled = true;
  let musicEnabled = true;
  let voiceEnabled = true;

  let musicTimer = null;
  let musicMode = 'none'; // 'none' | 'explore' | 'boss'
  let musicStep = 0;

  // Calm pentatonic C-major / A-minor Minecraft-like exploration notes
  const EXPLORE_MELODY = [
    261.63, 329.63, 392.0, 523.25, 0, 392.0, 329.63, 0,
    220.0, 261.63, 329.63, 440.0, 0, 329.63, 293.66, 0,
    174.61, 220.0, 261.63, 349.23, 0, 261.63, 220.0, 0,
    196.0, 246.94, 293.66, 392.0, 0, 329.63, 293.66, 0
  ];

  // Energetic heroic Boss battle loop
  const BOSS_MELODY = [
    220.0, 220.0, 261.63, 293.66, 329.63, 293.66, 261.63, 246.94,
    220.0, 329.63, 392.0, 329.63, 293.66, 261.63, 246.94, 196.0
  ];

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'square', gainVal = 0.08, delay = 0, slideTo = null, bypassSfxCheck = false) {
    if (!bypassSfxCheck && !sfxEnabled) return;
    const c = ensureCtx();
    if (!c || freq <= 0) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    }
    gain.gain.setValueAtTime(0.0008, t0);
    gain.gain.linearRampToValueAtTime(gainVal, t0 + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }

  function scheduleMusicTick() {
    if (!musicEnabled || musicMode === 'none') return;
    if (musicMode === 'explore') {
      const freq = EXPLORE_MELODY[musicStep % EXPLORE_MELODY.length];
      if (freq > 0) {
        playTone(freq, 0.55, 'sine', 0.028, 0, null, true);
        if (musicStep % 4 === 0) {
          playTone(freq * 0.5, 0.85, 'triangle', 0.02, 0, null, true);
        }
      }
      musicStep++;
    } else if (musicMode === 'boss') {
      const freq = BOSS_MELODY[musicStep % BOSS_MELODY.length];
      playTone(freq, 0.18, 'square', 0.032, 0, null, true);
      if (musicStep % 2 === 0) {
        playTone(freq * 0.5, 0.2, 'sawtooth', 0.024, 0, null, true);
      }
      musicStep++;
    }
  }

  function startMusic(mode) {
    if (musicMode === mode && musicTimer) return;
    stopMusic();
    musicMode = mode;
    musicStep = 0;
    if (!musicEnabled || mode === 'none') return;
    const interval = mode === 'boss' ? 230 : 460;
    musicTimer = setInterval(scheduleMusicTick, interval);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
    musicMode = 'none';
  }

  // Gentle Multilingual Voice Encouragement using Web Speech API (AR / FA / EN / FR)
  let lastSpeakAt = 0;
  function speakCheerText(text, langCode = null) {
    if (!voiceEnabled || !sfxEnabled) return;
    if (typeof window.speechSynthesis === 'undefined') return;
    const now = Date.now();
    if (now - lastSpeakAt < 1400) return;
    lastSpeakAt = now;
    try {
      const meta = CraftMath.I18n ? CraftMath.I18n.getMeta() : { speechLang: 'ar-SA', code: 'ar' };
      const targetLang = langCode || meta.speechLang;
      const prefix = targetLang.slice(0, 2).toLowerCase();
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = targetLang;
      utter.rate = 1.05;
      utter.pitch = 1.1;
      utter.volume = 0.9;
      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const matchVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith(prefix));
      if (matchVoice) utter.voice = matchVoice;
      window.speechSynthesis.speak(utter);
    } catch {}
  }

  CraftMath.Audio = {
    isEnabled() {
      return sfxEnabled;
    },
    isMusicEnabled() {
      return musicEnabled;
    },
    isVoiceEnabled() {
      return voiceEnabled;
    },
    toggle() {
      sfxEnabled = !sfxEnabled;
      if (!sfxEnabled) {
        stopMusic();
      } else {
        this.click();
        if (musicEnabled) startMusic('explore');
      }
      return sfxEnabled;
    },
    toggleMusic() {
      musicEnabled = !musicEnabled;
      if (!musicEnabled) {
        stopMusic();
      } else if (sfxEnabled) {
        startMusic('explore');
      }
      return musicEnabled;
    },
    toggleVoice() {
      voiceEnabled = !voiceEnabled;
      return voiceEnabled;
    },
    startMusic,
    stopMusic,
    speakArabic: speakCheerText,
    cheer(kind, heroName) {
      const lang = CraftMath.I18n ? CraftMath.I18n.getLang() : 'ar';
      const name = heroName || (CraftMath.I18n ? CraftMath.I18n.t('default_hero') : 'بطل');
      const byLang = {
        ar: {
          crit: [`ضربة خارقة يا ${name}!`, `سريع كالبرق يا ${name}!`, `ممتاز جداً يا ${name}!`],
          ultimate: [`ضربة البرق الأسطورية يا ${name}!`, `قوة خارقة يا ${name}!`],
          levelup: [`مبروك يا ${name}! ارتفع مستواك!`, `بطل حقيقي يا ${name}! مستوى جديد!`],
          victory: [`انتصار رائع يا ${name}!`, `أبدعت يا ${name}!`]
        },
        fa: {
          crit: [`آفرین ${name}! ضربه فوق‌العاده!`, `عالی بود ${name} قهرمان!`],
          ultimate: [`ضربه صاعقه افسانه‌ای ${name}!`, `قدرت بی‌نظیر ${name}!`],
          levelup: [`تبریک ${name}! سطحت بالا رفت!`, `آفرین ${name}، سطح جدید!`],
          victory: [`پیروزی فوق‌العاده ${name}!`, `محشر بودی ${name}!`]
        },
        en: {
          crit: [`Awesome strike, ${name}!`, `Lightning fast, ${name}!`, `Great job, ${name}!`],
          ultimate: [`Legendary lightning strike, ${name}!`, `Super power, ${name}!`],
          levelup: [`Level up, ${name}! Way to go!`, `Awesome, ${name}! New level!`],
          victory: [`Amazing victory, ${name}!`, `You are a math hero, ${name}!`]
        },
        fr: {
          crit: [`Super coup, ${name} !`, `Rapide comme l'éclair, ${name} !`, `Bravo ${name} !`],
          ultimate: [`Éclair légendaire, ${name} !`, `Super puissance, ${name} !`],
          levelup: [`Niveau supérieur, ${name} ! Bravo !`, `Génial ${name}, nouveau niveau !`],
          victory: [`Superbe victoire, ${name} !`, `Tu es un vrai champion, ${name} !`]
        }
      };
      const pools = byLang[lang] || byLang.ar;
      const arr = pools[kind] || pools.victory;
      speakCheerText(arr[Math.floor(Math.random() * arr.length)]);
    },
    click() {
      playTone(520, 0.06, 'square', 0.05, 0, 680);
    },
    step() {
      playTone(130 + Math.random() * 40, 0.04, 'triangle', 0.03, 0, 90);
    },
    jump() {
      playTone(210, 0.11, 'triangle', 0.075, 0, 460);
    },
    land() {
      playTone(120, 0.06, 'sine', 0.05, 0, 70);
    },
    pickupPop() {
      playTone(540 + Math.random() * 180, 0.06, 'sine', 0.075, 0, 980);
    },
    placeBlock() {
      playTone(170, 0.07, 'square', 0.07, 0, 115);
      playTone(260, 0.05, 'triangle', 0.05, 0.02, 200);
    },
    breakBlock() {
      playTone(210, 0.08, 'sawtooth', 0.06, 0, 95);
    },
    swordHit() {
      playTone(440, 0.09, 'sawtooth', 0.09, 0, 180);
      playTone(660, 0.12, 'square', 0.08, 0.06, 880);
    },
    critHit() {
      playTone(523, 0.08, 'square', 0.1, 0);
      playTone(659, 0.08, 'square', 0.1, 0.07);
      playTone(1046, 0.16, 'square', 0.11, 0.14);
    },
    ultimateBlast() {
      playTone(880, 0.14, 'sawtooth', 0.12, 0, 220);
      playTone(660, 0.18, 'square', 0.11, 0.08, 1320);
      playTone(1174, 0.28, 'triangle', 0.12, 0.18, 587);
    },
    levelUp() {
      const notes = [523, 659, 784, 1046, 1318];
      notes.forEach((n, i) => playTone(n, 0.14, 'triangle', 0.1, i * 0.08));
    },
    achievement() {
      playTone(587, 0.1, 'triangle', 0.09, 0);
      playTone(880, 0.12, 'triangle', 0.09, 0.09);
      playTone(1174, 0.24, 'sine', 0.1, 0.18);
    },
    wrong() {
      playTone(220, 0.16, 'sawtooth', 0.07, 0, 165);
      playTone(165, 0.22, 'triangle', 0.08, 0.14, 130);
    },
    chestOpen() {
      playTone(392, 0.09, 'triangle', 0.09, 0);
      playTone(523, 0.09, 'triangle', 0.09, 0.09);
      playTone(659, 0.1, 'triangle', 0.09, 0.18);
      playTone(784, 0.2, 'square', 0.08, 0.27);
    },
    mineOre() {
      playTone(720, 0.07, 'square', 0.07, 0, 960);
      playTone(980, 0.12, 'triangle', 0.07, 0.07, 1240);
    },
    wolfBark() {
      playTone(320, 0.07, 'sawtooth', 0.07, 0, 560);
      playTone(420, 0.09, 'sawtooth', 0.07, 0.09, 250);
    },
    buy() {
      playTone(587, 0.08, 'square', 0.08, 0);
      playTone(880, 0.16, 'square', 0.09, 0.08);
    },
    bossRoar() {
      playTone(150, 0.28, 'sawtooth', 0.1, 0, 75);
      playTone(110, 0.35, 'square', 0.09, 0.12, 60);
    },
    victory() {
      const notes = [523, 659, 784, 1046, 784, 1046];
      const durs = [0.1, 0.1, 0.1, 0.18, 0.1, 0.32];
      let t = 0;
      notes.forEach((n, i) => {
        playTone(n, durs[i], 'square', 0.09, t);
        t += durs[i] * 0.9;
      });
    },
    blockCount(stepIndex) {
      playTone(340 + stepIndex * 45, 0.08, 'triangle', 0.06, 0);
    },
    eggHatch() {
      playTone(300, 0.06, 'square', 0.08, 0, 220);
      playTone(380, 0.06, 'square', 0.08, 0.12, 280);
      playTone(523, 0.1, 'triangle', 0.1, 0.25);
      playTone(784, 0.12, 'triangle', 0.1, 0.35);
      playTone(1046, 0.22, 'sine', 0.11, 0.47);
    },
    portalWarp() {
      playTone(220, 0.25, 'sine', 0.09, 0, 660);
      playTone(330, 0.3, 'triangle', 0.08, 0.08, 880);
    },
    arrowShoot() {
      playTone(780, 0.09, 'triangle', 0.08, 0, 320);
    },
    airdropChime() {
      playTone(659, 0.1, 'sine', 0.09, 0);
      playTone(880, 0.12, 'sine', 0.09, 0.1);
      playTone(1318, 0.22, 'sine', 0.1, 0.22);
    },
    creeperHiss() {
      const c = ensureCtx();
      if (!c || !sfxEnabled) return;
      const dur = 0.55;
      const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length * 0.3);
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1800;
      const g = c.createGain();
      g.gain.setValueAtTime(0.08, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(c.destination);
      src.start();
    },
    explosion() {
      playTone(110, 0.35, 'sawtooth', 0.14, 0, 35);
      playTone(80, 0.42, 'square', 0.12, 0.04, 28);
      this.creeperHiss();
    },
    fallSplash() {
      playTone(420, 0.25, 'sine', 0.09, 0, 110);
      playTone(190, 0.2, 'triangle', 0.08, 0.12, 70);
    },
    hurt() {
      playTone(240, 0.12, 'sawtooth', 0.1, 0, 110);
      playTone(150, 0.16, 'square', 0.09, 0.08, 90);
    }
  };
})();
