// Game Data: 10 Unique Biomes (×1 to ×10) + Quests, Shop Items, Skins, XP/Levels, Achievements, Build Blocks, Save State & Adaptive Math
(function () {
  const CraftMath = (window.CraftMath = window.CraftMath || {});

  const SKINS = [
    { id: 'steve',   name: 'ستيف',       hair: '#4a2c16', face: '#eab996', shirt: '#0ea5e9', pants: '#3b4cca', swatch: '#0ea5e9' },
    { id: 'emerald', name: 'المستكشف',   hair: '#27170b', face: '#e2ac84', shirt: '#16a34a', pants: '#334155', swatch: '#16a34a' },
    { id: 'crimson', name: 'الفارس',     hair: '#1e1b4b', face: '#f3c6a5', shirt: '#dc2626', pants: '#1f2937', swatch: '#dc2626' },
    { id: 'gold',    name: 'البطل الذهبي', hair: '#713f12', face: '#e8b48e', shirt: '#eab308', pants: '#475569', swatch: '#eab308' },
    { id: 'purple',  name: 'النينجا',    hair: '#0f172a', face: '#ecc29f', shirt: '#9333ea', pants: '#1e1b4b', swatch: '#9333ea' }
  ];

  const SWORDS = [
    { id: 'wood',      name: 'سيف خشبي',    damage: 1, costEmerald: 0,  costDiamond: 0,  icon: '🪵', desc: 'سيف البداية: يسبب 1 ضرر' },
    { id: 'stone',     name: 'سيف حجري',    damage: 1, costEmerald: 18, costDiamond: 0,  icon: '🪨', desc: 'أقوى + مكافأة زمرد إضافية (+2)' },
    { id: 'iron',      name: 'سيف حديدي',   damage: 2, costEmerald: 35, costDiamond: 3,  icon: '⚔️', desc: 'يسبب 2 ضرر للوحوش والزعماء!' },
    { id: 'gold',      name: 'سيف ذهبي',    damage: 2, costEmerald: 55, costDiamond: 7,  icon: '✨', desc: '2 ضرر + مكافأة سرعة مضاعفة!' },
    { id: 'diamond',   name: 'سيف ألماسي',  damage: 3, costEmerald: 80, costDiamond: 14, icon: '💎', desc: 'سيف أسطوري يسبب 3 ضرر!' },
    { id: 'netherite', name: 'سيف نذرايت',  damage: 4, costEmerald: 120,costDiamond: 24, icon: '🔥', desc: 'أقوى سيف في العالم: 4 ضرر!' }
  ];

  const ARMORS = [
    { id: 'none',    name: 'بدون درع',   bonusHp: 0, costEmerald: 0,  costDiamond: 0,  icon: '👕', desc: '3 قلوب أساسية' },
    { id: 'leather', name: 'درع جلدي',   bonusHp: 1, costEmerald: 15, costDiamond: 0,  icon: '🧥', desc: '+1 قلب إضافي (4 قلوب)' },
    { id: 'iron',    name: 'درع حديدي',  bonusHp: 2, costEmerald: 38, costDiamond: 3,  icon: '🛡️', desc: '+2 قلوب إضافية (5 قلوب)' },
    { id: 'gold',    name: 'درع ذهبي',   bonusHp: 3, costEmerald: 65, costDiamond: 8,  icon: '👑', desc: '+3 قلوب إضافية (6 قلوب)' },
    { id: 'diamond', name: 'درع ألماسي', bonusHp: 4, costEmerald: 100,costDiamond: 16, icon: '💠', desc: '+4 قلوب إضافية (7 قلوب!)' }
  ];

  const WOLF_ITEMS = [
    { id: 'potion',        kind: 'consumable', name: 'جرعة صحة',           costEmerald: 10, costDiamond: 0, icon: '🧪', desc: 'تستعيد 2 قلب أثناء المعركة' },
    { id: 'wolf_lvl_2',    kind: 'wolf_lvl',   level: 2, name: 'تطوير الذئب (مستوى 2)', costEmerald: 28, costDiamond: 2, icon: '🐺', desc: 'مساعدتان من الذئب في كل معركة!' },
    { id: 'wolf_lvl_3',    kind: 'wolf_lvl',   level: 3, name: 'الذئب الملكي (مستوى 3)', costEmerald: 60, costDiamond: 8, icon: '👑', desc: 'مساعدتان + هجمة إضافية ضد الزعماء!' },
    { id: 'collar_blue',   kind: 'collar',     color: '#38bdf8', name: 'طوق ذئب أزرق ألماسي', costEmerald: 12, costDiamond: 0, icon: '🔵', desc: 'غيّر لون طوق ذئبك للأزرق' },
    { id: 'collar_gold',   kind: 'collar',     color: '#facc15', name: 'طوق ذئب ذهبي',       costEmerald: 16, costDiamond: 0, icon: '🟡', desc: 'غيّر لون طوق ذئبك للذهبي' },
    { id: 'collar_purple', kind: 'collar',     color: '#c084fc', name: 'طوق ذئب بنفسجي',     costEmerald: 20, costDiamond: 1, icon: '🟣', desc: 'غيّر لون طوق ذئبك للبنفسجي' }
  ];

  // Hatchable Minecraft Spawn Eggs & Companion Pets!
  const PETS = [
    {
      id: 'wolf',
      name: 'الذئب الوفي',
      eggName: 'بيضة الذئب',
      icon: '🐺',
      eggColor: '#cbd5e1',
      costEmerald: 0,
      costDiamond: 0,
      powerText: 'يحذف خيارين خاطئين في المعركة (+هجمة ضد الزعماء في المستوى 3)'
    },
    {
      id: 'cat',
      name: 'قطة ماينكرافت',
      eggName: 'بيضة القطة 🥚',
      icon: '🐱',
      eggColor: '#fb923c',
      costEmerald: 26,
      costDiamond: 2,
      powerText: 'تُخيف الوحوش والكريبر وتُضعف صحتها (-1 صحة) مع مساعدة إضافية!'
    },
    {
      id: 'parrot',
      name: 'الببغاء الملون',
      eggName: 'بيضة الببغاء 🥚',
      icon: '🦜',
      eggColor: '#ef4444',
      costEmerald: 38,
      costDiamond: 4,
      powerText: 'يطير فوقك ويعطيك +3 ثواني إضافية للمؤقت ومساعدتين بالقتال!'
    },
    {
      id: 'golem',
      name: 'غولم الحديد',
      eggName: 'بيضة غولم الحديد 🥚',
      icon: '🤖',
      eggColor: '#94a3b8',
      costEmerald: 55,
      costDiamond: 7,
      powerText: 'حارس عملاق يمنحك +1 قلب درع إضافي ويصد الهجمات!'
    },
    {
      id: 'baby_dragon',
      name: 'التنين الصغير',
      eggName: 'بيضة التنين الأسطورية 🥚',
      icon: '🐉',
      eggColor: '#a855f7',
      costEmerald: 90,
      costDiamond: 14,
      powerText: 'ينفث ناراً بنفسجية (+1 ضرر كل إجابتين) + مساعدتين بالقتال! (يُفتح مجاناً عند هزيمة تنين الإندر)'
    }
  ];

  // Collectible Minecraft Building Blocks & Furniture for "My Island 3D"
  const BUILD_BLOCKS = [
    { id: 'wood',          name: 'خشب بلوط',     color: '#854d0e', accent: '#a16207', icon: '🪵', rare: false },
    { id: 'planks',        name: 'ألواح خشب',    color: '#c28b4e', accent: '#9a6835', icon: '🟫', rare: false },
    { id: 'stone',         name: 'طوب حجري',     color: '#64748b', accent: '#94a3b8', icon: '🧱', rare: false },
    { id: 'roof',          name: 'سقف قرميدي',   color: '#b91c1c', accent: '#ef4444', icon: '🏠', rare: false },
    { id: 'glass',         name: 'زجاج نافذة',   color: '#7dd3fc', accent: '#e0f2fe', icon: '🪟', rare: false },
    { id: 'door',          name: 'باب بيت',      color: '#78350f', accent: '#facc15', icon: '🚪', rare: false, walkable: true },
    { id: 'bed',           name: 'سرير أحمر',    color: '#dc2626', accent: '#f8fafc', icon: '🛏️', rare: false, walkable: true },
    { id: 'crafting',      name: 'طاولة صناعة',  color: '#a16207', accent: '#fde047', icon: '🛠️', rare: false },
    { id: 'fence',         name: 'سور خشبي',     color: '#9a5b2c', accent: '#78350f', icon: '🚧', rare: false },
    { id: 'torch',         name: 'مشعل مضيء',    color: '#f97316', accent: '#fef08a', icon: '🔥', rare: false, glows: true, walkable: true },
    { id: 'tree_sapling',  name: 'شجرة حديقة',   color: '#16a34a', accent: '#4ade80', icon: '🌲', rare: false },
    { id: 'flowers',       name: 'حديقة زهور',   color: '#22c55e', accent: '#f43f5e', icon: '🌼', rare: false, walkable: true },
    { id: 'gold_block',    name: 'بلوكة ذهب',    color: '#eab308', accent: '#fef08a', icon: '🟨', rare: true },
    { id: 'diamond_block', name: 'بلوكة ألماس',  color: '#0ea5e9', accent: '#bae6fd', icon: '💎', rare: true, glows: true },
    { id: 'trophy',        name: 'تمثال النصر',  color: '#a855f7', accent: '#fde047', icon: '🏆', rare: true, glows: true }
  ];

  // Minecraft Advancements / Achievements
  const ACHIEVEMENTS = [
    {
      id: 'first_blood',
      icon: '⚔️',
      title: 'أول انتصار!',
      desc: 'اهزم أول وحش في عالم المغامرة',
      rewardXp: 30,
      check: s => (s.totalMobsDefeated || 0) >= 1
    },
    {
      id: 'streak_5',
      icon: '🔥',
      title: 'نار مشتعلة!',
      desc: 'حقق سلسلة 5 إجابات صحيحة متتالية',
      rewardXp: 45,
      check: s => (s.bestStreak || 0) >= 5
    },
    {
      id: 'speed_demon',
      icon: '⚡',
      title: 'سريع كالبرق',
      desc: 'وجّه 5 ضربات سريعة (إجابات فائقة السرعة)',
      rewardXp: 50,
      check: s => (s.fastHits || 0) >= 5
    },
    {
      id: 'builder_10',
      icon: '🏠',
      title: 'المهندس المبدع',
      desc: 'ضع 10 بلوكات في جزيرة بيتك الخاص',
      rewardXp: 40,
      check: s => (s.placedBlocksCount || 0) >= 10
    },
    {
      id: 'rich_miner',
      icon: '💎',
      title: 'صائد الألماس',
      desc: 'اجمع 10 ألماسات في رصيدك',
      rewardXp: 45,
      check: s => (s.diamonds || 0) >= 10
    },
    {
      id: 'wolf_friend',
      icon: '🐺',
      title: 'أفضل صديق للذئب',
      desc: 'طوّر ذئبك الأليف أو اشترِ له طوقاً جديداً',
      rewardXp: 35,
      check: s => (s.wolfLevel || 1) >= 2 || (s.ownedCollars && s.ownedCollars.length >= 2)
    },
    {
      id: 'table_master',
      icon: '🧠',
      title: 'عبقري جدول الضرب',
      desc: 'أتقن أي جدول بنسبة 85% على الأقل (6+ إجابات)',
      rewardXp: 60,
      check: s => Object.values(s.tableStats || {}).some(st => st.attempts >= 6 && st.correct / st.attempts >= 0.85)
    },
    {
      id: 'halfway_hero',
      icon: '🌟',
      title: 'نصف الطريق للأسطورة',
      desc: 'اهزم زعماء 5 عوالم مختلفة في رحلة جدول الضرب',
      rewardXp: 90,
      check: s => (s.defeatedBosses || []).length >= 5
    },
    {
      id: 'world_collector',
      icon: '👑',
      title: 'إمبراطور العوالم العشرة',
      desc: 'اهزم جميع زعماء العوالم العشرة (×1 إلى ×10)!',
      rewardXp: 200,
      check: s => (s.defeatedBosses || []).length >= 10
    },
    {
      id: 'dragon_slayer',
      icon: '🐉',
      title: 'قاهر تنين الإندر',
      desc: 'اهزم تنين الإندر وأكمل كل العوالم!',
      rewardXp: 150,
      check: s => (s.defeatedBosses || []).includes('end')
    }
  ];

  // Helper: convert 16 rows of 26-char ASCII art into guaranteed 26x16 map strings
  function makeMap(rows) {
    return rows.map(r => r.padEnd(26, r[r.length - 1]).slice(0, 26));
  }

  // MAP 1: VILLAGE (×1) — Winding river with 2 bridges (North & South), central village pond, cozy clearing & NE fortress
  const MAP_VILLAGE = makeMap([
    'TTTTTTTTTTTTTTT###########',
    'T...P........WT#BBBBBBBB##',
    'T..PPP..T....WT#B......B##',
    'T..P..P...P..RRG.......B##',
    'T..P..PPPPPP.RRG.......B##',
    'T..P....WW.P.WT#B......B##',
    'T..P....WW.P.WT#B......B##',
    'T..PPPPPPP.P.WT###########',
    'T....P.....P.W.....T.....T',
    'T..T.P...T.P.W..PPPPPP...T',
    'T....PPPPPPP.W..P....P.T.T',
    'T........P...RRPP....P...T',
    'T..T.....P...RRP..T..P...T',
    'T........P...W.PPPPPPP...T',
    'T....T.......W...........T',
    'TTTTTTTTTTTTTWTTTTTTTTTTTT'
  ]);

  // MAP 2: CHERRY BLOSSOM VALLEY (×2) — Central Koi Island ringed by turquoise water, Sakura bridges & Eastern Pagoda Sanctuary
  const MAP_CHERRY = makeMap([
    'TTTTTTTTTTTTTTTT##########',
    'T....P...T.....T#BBBBBBBB#',
    'T..PPP.WWWWW...T#B......B#',
    'T..P..WWWWWWW..T#B......B#',
    'T..P.WW.....WW.T#B......B#',
    'T..P.RR.PPP.RR..G.......B#',
    'T..PPP..P.P..PPPG.......B#',
    'T..P.RR.PPP.RR..#B......B#',
    'T..P.WW.....WW.T#B......B#',
    'T..P..WWWRWWW..T#B......B#',
    'T..PPP.WWRWW...T#BBBBBBBB#',
    'T....P...P.....T##########',
    'T..T.PPPPP..PPPP.........T',
    'T........PPPP..T....P....T',
    'T....T..............P....T',
    'TTTTTTTTTTTTTTTTTTTTTTTTTT'
  ]);

  // MAP 3: DESERT (×3) — Western Oasis Lake, Twin-Path Sandstone Temple Ruins Labyrinth, SE Stepped Pyramid Arena
  const MAP_DESERT = makeMap([
    '##########################',
    '#..T.....#.........#.....#',
    '#.WW.....#.PPPPPPP.#..T..#',
    '#.WW.PPP.#.P..T..P.#.....#',
    '#....P.P...P.....P....#..#',
    '#..T.P.PPPPP..#..PPPP.#..#',
    '#....P........#.....P.#..#',
    '####.P.###.####.###.P.####',
    '#....P...#..........P....#',
    '#.T..P...#.####.#####G####',
    '#....PPPPP.#....#BBBBBBBB#',
    '#..T.......#.T..#B......B#',
    '#....#####.#....#B......B#',
    '#....#...PPPPPPPG.......B#',
    '#..T.#..........#BBBBBBBB#',
    '##########################'
  ]);

  // MAP 4: ANCIENT JUNGLE TEMPLE (×4) — Deep Rainforest, Central Mossy Ruins, Emerald River Bridges & NE Ziggurat Arena
  const MAP_JUNGLE = makeMap([
    'TTTTTTTTTTTTTTTT##########',
    'T...P....T....WT#BBBBBBBB#',
    'T..PPP.......WWT#B......B#',
    'T..P..#..#..WW.T#B......B#',
    'T..P..#PP#..RR.PG.......B#',
    'T..PPPP..PPPRR.PG.......B#',
    'T.....#..#..WW.T#B......B#',
    'T.TT....P...WW.T#BBBBBBBB#',
    'T.WWWWWWPWWWW..###########',
    'T.WWWWWWRWWWW............T',
    'T...P...R...P...PPPPPP...T',
    'T..PPP..P..PPP..P....P.T.T',
    'T..P..PPPPP..PPPP..T.P...T',
    'T..P.........P.......P...T',
    'T.....T..........T.......T',
    'TTTTTTTTTTTTTTTTTTTTTTTTTT'
  ]);

  // MAP 5: CORAL ATLANTIS KINGDOM (×5) — Four Sunlit Coral Atolls over Sapphire Ocean linked by Grand Bridges & Atlantis Palace
  const MAP_OCEAN = makeMap([
    'WWWWWWWWWWWWWWWWWWWWWWWWWW',
    'W..TTTT..WWWWWW..TTTTTT..W',
    'W.T....T.WWWWWW.T......T.W',
    'W..PPPP..RRRRRR..PPPPPP..W',
    'W..P..P..RRRRRR..P....P..W',
    'W..P..P..WWWWWW..P.TT.P..W',
    'W..PPPP..WWWWWW..PPPPPP..W',
    'W...RR...WWWWWW....RR....W',
    'WWWWWRWWWWWWWWWWWWWRWWWWWW',
    'W...RR...WWWWWW.###G#####W',
    'W..PPPP..WWWWWW.#BBBBBBB#W',
    'W.TP..PT.WWWWWW.#B.....B#W',
    'W..PPPP..RRRRRRRG......B#W',
    'W.T....T.WWWWWW.#B.....B#W',
    'W..TTTT..WWWWWW.#BBBBBBB#W',
    'WWWWWWWWWWWWWWWWWWWWWWWWWW'
  ]);

  // MAP 6: SNOW (×6) — 4 Separate Frozen Islands over an Icy Sea connected by Cross Ice Bridges!
  const MAP_SNOW = makeMap([
    'WWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WTTTTTTTTTWWWWWTTTTTTTTTTW',
    'WT.......TWWWWWT........TW',
    'WT..PPP..TWWWWWT..PPPP..TW',
    'WT..P.P..RRRRRRR..P..P..TW',
    'WT..P.P..TWWWWWT..P..P..TW',
    'WT...P...TWWWWWT...P....TW',
    'WTTT.R.TTTWWWWWTTT.R.TTTTW',
    'WWWWWRWWWWWWWWWWWWWRWWWWWW',
    'WTTT.R.TTTWWWWW###.G.####W',
    'WT...P...TWWWWW#BBBBBBBB#W',
    'WT..PPP..TWWWWW#B......B#W',
    'WT..P.P..RRRRRRG.......B#W',
    'WT.......TWWWWW#B......B#W',
    'WTTTTTTTTTWWWWW#BBBBBBBB#W',
    'WWWWWWWWWWWWWWWWWWWWWWWWWW'
  ]);

  // MAP 7: AMETHYST CRYSTAL CAVERNS (×7) — Glowing Underground Geode Halls, Crystal Lagoons & NE Amethyst Chamber
  const MAP_CRYSTAL = makeMap([
    '##########################',
    '#..T...#..T...T..#BBBBBBB#',
    '#.PPPP.#.PPPPPPP.#B.....B#',
    '#.P..P.#.P.WWW.P.#B.....B#',
    '#.P..PPPPP.WWW.PPG......B#',
    '#.P....#...RRR...#B.....B#',
    '#.P.WW.#..P...P..#B.....B#',
    '#.P.WW.#..P.T.P..#########',
    '#.PPPP.####...####.......#',
    '#....P............PPPPPP.#',
    '#.T..PPPPPP.WWWWW.P....P.#',
    '#.........P.WWWWW.P.T..P.#',
    '#.#####...P.RRRRR.P....P.#',
    '#.#...PPPPP.......PPPPPP.#',
    '#.#..T.....#..T..........#',
    '##########################'
  ]);

  // MAP 8: NETHER (×8) — Suspended Nether Fortress Bridges & Platforms over a Blazing Sea of Lava!
  const MAP_NETHER = makeMap([
    'WWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWW#####WWWWWWWW#####WWWW',
    'WWWW#...#WWWWWWWW#...#WWWW',
    'WWWW#.P.RRRRRRRRRR.P.#WWWW',
    'WWWW#.P.#WWWWWWWW#.P.#WWWW',
    'WW###.P.###WWWW###.P.###WW',
    'WW#.......#WWWW#.......#WW',
    'WW#.PPPPP.RRRRRR.PPPPP.#WW',
    'WW#.P...P.#WWWW#.P...P.#WW',
    'WW###.P.###WWWW####G####WW',
    'WWWW#.P.#WWWWWWWW#BBBB#WWW',
    'WWWW#.P.RRRRRRRRRG....#WWW',
    'WWWW#...#WWWWWWWW#....#WWW',
    'WWWW#####WWWWWWWW#BBBB#WWW',
    'WWWWWWWWWWWWWWWWW######WWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWW'
  ]);

  // MAP 9: GOLDEN SKY KINGDOM (×9) — Floating Cloud Marble Islands, North & South Sky Shrines & East Golden Citadel
  const MAP_SKY = makeMap([
    'WWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWW..TTTTT..WWWWWWWWWWWW',
    'WWWW..T..P..T..WWWW.######',
    'WWWW....PPP....WWWW.#BBBB#',
    'WWWWWWWWWWWRWWWWWWW.#B..B#',
    'W..TTT...PPP...TTT..#B..B#',
    'W.T...PPPPPPPPP...RRG...B#',
    'W.T...P..T.T..P...RRG...B#',
    'W.T...PPPPPPPPP...WW#B..B#',
    'W..TTT...PPP...TTT..#B..B#',
    'WWWWWWWWWWWRWWWWWWW.#BBBB#',
    'WWWW....PPP....WWWW.######',
    'WWWW..T..P..T..WWWWWWWWWWW',
    'WWWWW..TTTTT..WWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWW'
  ]);

  // MAP 10: THE END (×10) — Floating Endstone Islands in Purple Void linked by Narrow Obsidian Bridges + Boss Island
  const MAP_END = makeMap([
    'WWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWW.....WWWWWWWWWWWWWWW',
    'WWWWW.T...T.WWWWWWWWWWWWWW',
    'WWWWW..PPP..WWWW..#####.WW',
    'WW.....P......WW.#BBBBB#.W',
    'W..T..PPP..T..WW.#B...B#.W',
    'W....PP.PP...RRRRG....B#.W',
    'W....P...P...RRRRG....B#.W',
    'W....PP.PP....WW.#B...B#.W',
    'W..T...P...T..WW.#BBBBB#.W',
    'WW.....P......WW..#####.WW',
    'WWWWWWWRWWWWWWWWWWWWWWWWWW',
    'WWWWW..P..WWWWWWWWWWWWWWWW',
    'WWWWW.T.T.WWWWWWWWWWWWWWWW',
    'WWWWWW...WWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWW'
  ]);

  const BIOMES = [
    // ==================== WORLD 1: TABLE ×1 ====================
    {
      id: 'village',
      index: 0,
      stageNum: 1,
      name: 'القرية الخضراء',
      tables: [1],
      tablesLabel: '×1',
      icon: '🌲',
      color: '#22c55e',
      bgStage: 'linear-gradient(180deg, #38bdf8 0%, #7dd3fc 56%, #4ade80 56%, #15803d 100%)',
      particleColor: '#fef08a',
      liquidType: 'water',
      skyColors: [0x60a5fa, 0x0f172a],
      isDark: false,
      weatherType: 'motes',
      weatherColor: 0xfef08a,
      guideName: 'القروي سالم',
      guideGreeting: 'أهلاً بك في العالم 1 (جدول ×1)! اعبر الجسور في القرية الخضراء، واهزم الوحوش لتفتح قلعة الزومبي العملاق!',
      quest: {
        id: 'q_village',
        title: 'كنز القرية المفقود',
        desc: 'افتح صندوق كنز واحد وعدّن بلوكة جواهر واحدة في القرية الخضراء!',
        check: prog => prog.openedChests.length >= 1 && prog.minedOres.length >= 1,
        rewardE: 15,
        rewardD: 2,
        rewardXp: 45,
        rewardBlocks: { wood: 6, gold_block: 2, torch: 2 }
      },
      requiredMobs: 3,
      heroSpawn: { x: 3.5, z: 7.5 },
      guidePos: { x: 4.5, z: 3.5 },
      shopPos: { x: 4.5, z: 10.5 },
      portalPos: { x: 22.5, z: 4.0 },
      torchCoords: [[3.5, 4.5], [5.5, 10.5], [12.5, 3.5], [12.5, 11.5], [16.5, 4.5]],
      landmarks: [
        { type: 'village_house', x: 2.0, z: 1.8 },
        { type: 'village_house', x: 2.0, z: 12.8 }
      ],
      map: MAP_VILLAGE,
      mobs: [
        { id: 'v_m1', kind: 'slime',  name: 'سلايم البحيرة', x: 7,  y: 3,  hp: 2, rewardE: 8,  rewardD: 0 },
        { id: 'v_m2', kind: 'zombie', name: 'زومبي الجسر',   x: 17, y: 9,  hp: 2, rewardE: 10, rewardD: 1 },
        { id: 'v_m3', kind: 'slime',  name: 'سلايم الغابة',  x: 22, y: 10, hp: 2, rewardE: 10, rewardD: 1 },
        { id: 'v_m4', kind: 'zombie', name: 'حارس القلعة',   x: 11, y: 11, hp: 2, rewardE: 12, rewardD: 1 }
      ],
      boss: {
        id: 'boss_village',
        kind: 'boss_zombie',
        name: 'الزومبي العملاق',
        x: 20, y: 4,
        hp: 4,
        rewardE: 28,
        rewardD: 4,
        victoryMsg: 'مذهل! هزمت الزومبي العملاق وأتقنت جدول الضرب (×1)! ادخل البوابة إلى وادي أزهار الكرز (×2)!'
      },
      chests: [
        { id: 'v_c1', x: 6,  y: 13, rewardE: 12, rewardD: 1 },
        { id: 'v_c2', x: 23, y: 13, rewardE: 15, rewardD: 2 }
      ],
      ores: [
        { id: 'v_o1', x: 2,  y: 6,  oreType: 'emerald', rewardE: 8, rewardD: 0 },
        { id: 'v_o2', x: 16, y: 14, oreType: 'diamond', rewardE: 4, rewardD: 2 }
      ],
      buriedTreasure: { id: 'v_x1', x: 23, y: 8, rewardE: 18, rewardD: 2 }
    },

    // ==================== WORLD 2: TABLE ×2 ====================
    {
      id: 'cherry',
      index: 1,
      stageNum: 2,
      name: 'وادي أزهار الكرز',
      tables: [2],
      tablesLabel: '×2',
      icon: '🌸',
      color: '#f472b6',
      bgStage: 'linear-gradient(180deg, #f472b6 0%, #fbcfe8 56%, #4ade80 56%, #16a34a 100%)',
      particleColor: '#fbcfe8',
      liquidType: 'water_cherry',
      skyColors: [0xf9a8d4, 0x1e1b4b],
      isDark: false,
      weatherType: 'petals',
      weatherColor: 0xf9a8d4,
      guideName: 'الحكيمة ساكورا',
      guideGreeting: 'مرحباً بك في وادي أزهار الكرز (جدول ×2)! اعبر الجسور نحو جزيرة البحيرة وتحدّى السلايم الإمبراطوري الوردي!',
      quest: {
        id: 'q_cherry',
        title: 'أزهار الوادي الوردية',
        desc: 'اهزم وحشين وافتح صندوق كنز في وادي أزهار الكرز!',
        check: prog => prog.defeatedMobs.length >= 2 && prog.openedChests.length >= 1,
        rewardE: 18,
        rewardD: 2,
        rewardXp: 52,
        rewardBlocks: { flowers: 6, planks: 8, glass: 4 }
      },
      requiredMobs: 3,
      heroSpawn: { x: 3.5, z: 6.5 },
      guidePos: { x: 2.5, z: 3.5 },
      shopPos: { x: 2.5, z: 9.5 },
      portalPos: { x: 23.0, z: 5.5 },
      torchCoords: [[4.5, 5.5], [4.5, 7.5], [9.5, 5.5], [14.5, 5.5], [14.5, 7.5]],
      landmarks: [
        { type: 'cherry_pagoda', x: 23.2, z: 13.8 },
        { type: 'cherry_torii', x: 14.5, z: 4.0 }
      ],
      map: MAP_CHERRY,
      mobs: [
        { id: 'ch_m1', kind: 'slime_pink', name: 'سلايم الكرز',    x: 9,  y: 6,  hp: 2, rewardE: 10, rewardD: 1 },
        { id: 'ch_m2', kind: 'skeleton',   name: 'هيكل البستان',   x: 14, y: 12, hp: 2, rewardE: 11, rewardD: 1 },
        { id: 'ch_m3', kind: 'spider',     name: 'عنكبوت الأزهار', x: 20, y: 13, hp: 3, rewardE: 12, rewardD: 1 },
        { id: 'ch_m4', kind: 'slime_pink', name: 'حارس المعبد',    x: 14, y: 6,  hp: 3, rewardE: 13, rewardD: 1 }
      ],
      boss: {
        id: 'boss_cherry',
        kind: 'boss_slime',
        name: 'السلايم الإمبراطوري الوردي',
        x: 20, y: 5,
        hp: 5,
        rewardE: 34,
        rewardD: 5,
        victoryMsg: 'رائع جداً! هزمت السلايم الإمبراطوري وأتقنت جدول الضرب (×2)! الصحراء الذهبية (×3) مفتوحة الآن!'
      },
      chests: [
        { id: 'ch_c1', x: 9,  y: 4,  rewardE: 14, rewardD: 1 },
        { id: 'ch_c2', x: 23, y: 13, rewardE: 16, rewardD: 2 }
      ],
      ores: [
        { id: 'ch_o1', x: 2,  y: 13, oreType: 'emerald', rewardE: 9, rewardD: 1 },
        { id: 'ch_o2', x: 18, y: 12, oreType: 'diamond', rewardE: 5, rewardD: 2 }
      ],
      buriedTreasure: { id: 'ch_x1', x: 23, y: 12, rewardE: 20, rewardD: 3 }
    },

    // ==================== WORLD 3: TABLE ×3 ====================
    {
      id: 'desert',
      index: 2,
      stageNum: 3,
      name: 'الصحراء الذهبية',
      tables: [3],
      tablesLabel: '×3',
      icon: '🏜️',
      color: '#eab308',
      bgStage: 'linear-gradient(180deg, #f59e0b 0%, #fde68a 56%, #d97706 56%, #92400e 100%)',
      particleColor: '#fde68a',
      liquidType: 'water',
      skyColors: [0xf59e0b, 0x1c1917],
      isDark: false,
      weatherType: 'sand',
      weatherColor: 0xfde68a,
      guideName: 'الحكيم رمّال',
      guideGreeting: 'مرحباً بك في الصحراء الذهبية (جدول ×3)! اعبر ممرات المعبد الفرعوني للوصول إلى الهرم الكبير ومواجهة الهيكل الملكي!',
      quest: {
        id: 'q_desert',
        title: 'أسرار الهرم الذهبي',
        desc: 'اهزم وحشين وافتح صندوقي الكنز في الصحراء الذهبية!',
        check: prog => prog.defeatedMobs.length >= 2 && prog.openedChests.length >= 2,
        rewardE: 22,
        rewardD: 3,
        rewardXp: 60,
        rewardBlocks: { gold_block: 5, glass: 6, stone: 6 }
      },
      requiredMobs: 3,
      heroSpawn: { x: 5.5, z: 5.5 },
      guidePos: { x: 4.5, z: 3.5 },
      shopPos: { x: 4.5, z: 8.5 },
      portalPos: { x: 23.0, z: 12.5 },
      torchCoords: [[4.5, 4.5], [12.5, 4.5], [19.5, 5.5], [16.5, 13.5], [21.5, 9.5]],
      landmarks: [
        { type: 'desert_pyramid', x: 22.5, z: 3.5 },
        { type: 'palm_tree', x: 3.5, z: 1.5 }
      ],
      map: MAP_DESERT,
      mobs: [
        { id: 'd_m1', kind: 'spider',   name: 'عنكبوت الواحة', x: 7,  y: 10, hp: 2, rewardE: 12, rewardD: 1 },
        { id: 'd_m2', kind: 'skeleton', name: 'هيكل المعبد',   x: 13, y: 4,  hp: 3, rewardE: 14, rewardD: 1 },
        { id: 'd_m3', kind: 'spider',   name: 'حارس الممر',    x: 19, y: 6,  hp: 3, rewardE: 14, rewardD: 1 },
        { id: 'd_m4', kind: 'skeleton', name: 'حارس الهرم',    x: 13, y: 12, hp: 3, rewardE: 16, rewardD: 2 }
      ],
      boss: {
        id: 'boss_desert',
        kind: 'boss_skeleton',
        name: 'الهيكل الملكي',
        x: 20, y: 12,
        hp: 5,
        rewardE: 38,
        rewardD: 6,
        victoryMsg: 'بطل الصحراء! هزمت الهيكل الملكي وأتقنت جدول الضرب (×3)! أدغال المعبد القديم (×4) بانتظارك!'
      },
      chests: [
        { id: 'd_c1', x: 2,  y: 13, rewardE: 16, rewardD: 2 },
        { id: 'd_c2', x: 17, y: 2,  rewardE: 18, rewardD: 2 }
      ],
      ores: [
        { id: 'd_o1', x: 7,  y: 2,  oreType: 'emerald', rewardE: 10, rewardD: 1 },
        { id: 'd_o2', x: 14, y: 8,  oreType: 'diamond', rewardE: 6,  rewardD: 3 }
      ],
      buriedTreasure: { id: 'd_x1', x: 23, y: 8, rewardE: 22, rewardD: 3 }
    },

    // ==================== WORLD 4: TABLE ×4 ====================
    {
      id: 'jungle',
      index: 3,
      stageNum: 4,
      name: 'أدغال المعبد القديم',
      tables: [4],
      tablesLabel: '×4',
      icon: '🌴',
      color: '#10b981',
      bgStage: 'linear-gradient(180deg, #059669 0%, #34d399 56%, #065f46 56%, #064e3b 100%)',
      particleColor: '#a7f3d0',
      liquidType: 'water',
      skyColors: [0x34d399, 0x064e3b],
      isDark: false,
      weatherType: 'fireflies',
      weatherColor: 0xbef264,
      guideName: 'المستكشف غابات',
      guideGreeting: 'أنت في أعماق أدغال المعبد القديم (جدول ×4)! استكشف الآثار القديمة واعبر النهر لتحدّي عنكبوت الأدغال العملاق!',
      quest: {
        id: 'q_jungle',
        title: 'آثار المعبد الأخضر',
        desc: 'اهزم 3 وحوش وعدّن بلوكة جواهر في أدغال المعبد القديم!',
        check: prog => prog.defeatedMobs.length >= 3 && prog.minedOres.length >= 1,
        rewardE: 25,
        rewardD: 3,
        rewardXp: 68,
        rewardBlocks: { wood: 8, tree_sapling: 4, gold_block: 4 }
      },
      requiredMobs: 3,
      heroSpawn: { x: 3.5, z: 5.5 },
      guidePos: { x: 3.5, z: 2.5 },
      shopPos: { x: 6.5, z: 1.5 },
      portalPos: { x: 23.0, z: 4.5 },
      torchCoords: [[4.5, 4.5], [10.5, 4.5], [8.5, 10.5], [14.5, 4.5], [18.5, 11.5]],
      landmarks: [
        { type: 'jungle_temple', x: 23.2, z: 13.5 },
        { type: 'jungle_totem', x: 10.5, z: 2.2 }
      ],
      map: MAP_JUNGLE,
      mobs: [
        { id: 'j_m1', kind: 'spider',   name: 'عنكبوت الآثار',  x: 8,  y: 5,  hp: 3, rewardE: 14, rewardD: 1 },
        { id: 'j_m2', kind: 'zombie',   name: 'زومبي الطحالب',  x: 5,  y: 11, hp: 3, rewardE: 15, rewardD: 1 },
        { id: 'j_m3', kind: 'creeper',  name: 'كريبر الكروم',   x: 18, y: 10, hp: 3, rewardE: 16, rewardD: 2 },
        { id: 'j_m4', kind: 'skeleton', name: 'حارس المعبد',    x: 21, y: 13, hp: 3, rewardE: 17, rewardD: 2 }
      ],
      boss: {
        id: 'boss_jungle',
        kind: 'boss_spider',
        name: 'عنكبوت الأدغال العملاق',
        x: 20, y: 4,
        hp: 6,
        rewardE: 44,
        rewardD: 7,
        victoryMsg: 'شجاعة مذهلة! هزمت عنكبوت الأدغال العملاق وأتقنت جدول الضرب (×4)! مملكة أطلانتس المرجانية (×5) تفتح أبوابها!'
      },
      chests: [
        { id: 'j_c1', x: 2,  y: 13, rewardE: 18, rewardD: 2 },
        { id: 'j_c2', x: 23, y: 13, rewardE: 20, rewardD: 2 }
      ],
      ores: [
        { id: 'j_o1', x: 11, y: 1,  oreType: 'emerald', rewardE: 11, rewardD: 1 },
        { id: 'j_o2', x: 16, y: 14, oreType: 'diamond', rewardE: 7,  rewardD: 3 }
      ],
      buriedTreasure: { id: 'j_x1', x: 23, y: 9, rewardE: 24, rewardD: 3 }
    },

    // ==================== WORLD 5: TABLE ×5 ====================
    {
      id: 'ocean',
      index: 4,
      stageNum: 5,
      name: 'مملكة أطلانتس المرجانية',
      tables: [5],
      tablesLabel: '×5',
      icon: '🐠',
      color: '#06b6d4',
      bgStage: 'linear-gradient(180deg, #0284c7 0%, #22d3ee 56%, #0f766e 56%, #134e4a 100%)',
      particleColor: '#67e8f9',
      liquidType: 'water_ocean',
      skyColors: [0x06b6d4, 0x082f49],
      isDark: false,
      weatherType: 'bubbles',
      weatherColor: 0x67e8f9,
      guideName: 'البحّار مرجان',
      guideGreeting: 'أهلاً بك في مملكة أطلانتس المرجانية (جدول ×5)! اعبر الجسور فوق المحيط بين جزر المرجان لتحدّي الحارس الإمبراطوري للمحيط!',
      quest: {
        id: 'q_ocean',
        title: 'لؤلؤة أطلانتس المضيئة',
        desc: 'افتح صندوقي الكنز وعدّن بلوكة ألماس في جزر أطلانتس!',
        check: prog => prog.openedChests.length >= 2 && prog.minedOres.length >= 1,
        rewardE: 28,
        rewardD: 4,
        rewardXp: 72,
        rewardBlocks: { diamond_block: 3, glass: 8, torch: 4 }
      },
      requiredMobs: 3,
      heroSpawn: { x: 4.5, z: 4.5 },
      guidePos: { x: 3.5, z: 2.5 },
      shopPos: { x: 6.5, z: 6.5 },
      portalPos: { x: 22.5, z: 12.5 },
      torchCoords: [[4.5, 3.5], [12.5, 3.5], [18.5, 3.5], [5.5, 10.5], [15.5, 12.5]],
      landmarks: [
        { type: 'ocean_lighthouse', x: 2.2, z: 1.5 },
        { type: 'ocean_monument', x: 23.0, z: 2.2 }
      ],
      map: MAP_OCEAN,
      mobs: [
        { id: 'o_m1', kind: 'guardian', name: 'حارس المرجان',   x: 18, y: 3,  hp: 3, rewardE: 15, rewardD: 1 },
        { id: 'o_m2', kind: 'drowned',  name: 'غريق أطلانتس',   x: 22, y: 4,  hp: 3, rewardE: 16, rewardD: 2 },
        { id: 'o_m3', kind: 'slime',    name: 'سلايم البحر',    x: 5,  y: 11, hp: 3, rewardE: 16, rewardD: 2 },
        { id: 'o_m4', kind: 'guardian', name: 'حارس الجسر',     x: 7,  y: 12, hp: 3, rewardE: 18, rewardD: 2 }
      ],
      boss: {
        id: 'boss_ocean',
        kind: 'boss_guardian',
        name: 'الحارس الإمبراطوري للمحيط',
        x: 20, y: 12,
        hp: 6,
        rewardE: 48,
        rewardD: 7,
        victoryMsg: 'أنت سيّد البحار! هزمت الحارس الإمبراطوري وأتقنت جدول الضرب (×5)! أرخبيل الجليد والثلج (×6) ينتظرك!'
      },
      chests: [
        { id: 'o_c1', x: 23, y: 6,  rewardE: 20, rewardD: 2 },
        { id: 'o_c2', x: 3,  y: 13, rewardE: 22, rewardD: 3 }
      ],
      ores: [
        { id: 'o_o1', x: 2,  y: 5,  oreType: 'emerald', rewardE: 12, rewardD: 1 },
        { id: 'o_o2', x: 16, y: 6,  oreType: 'diamond', rewardE: 8,  rewardD: 3 }
      ],
      buriedTreasure: { id: 'o_x1', x: 6, y: 13, rewardE: 25, rewardD: 4 }
    },

    // ==================== WORLD 6: TABLE ×6 ====================
    {
      id: 'snow',
      index: 5,
      stageNum: 6,
      name: 'أرخبيل الجليد والثلج',
      tables: [6],
      tablesLabel: '×6',
      icon: '❄️',
      color: '#38bdf8',
      bgStage: 'linear-gradient(180deg, #1d4ed8 0%, #93c5fd 56%, #e2e8f0 56%, #94a3b8 100%)',
      particleColor: '#ffffff',
      liquidType: 'water_ice',
      skyColors: [0x93c5fd, 0x0f172a],
      isDark: false,
      weatherType: 'snow',
      weatherColor: 0xffffff,
      guideName: 'المستكشف ثلجي',
      guideGreeting: 'أنت فوق أرخبيل الجزر المتجمدة (جدول ×6)! اعبر الجسور الجليدية بين الجزر الأربع واهزم الكريبر قبل دخول قلعة الجليد!',
      quest: {
        id: 'q_snow',
        title: 'حماية الجزر الثلجية',
        desc: 'اهزم 3 وحوش وعدّن بلوكتي الجواهر في الجزر الثلجية!',
        check: prog => prog.defeatedMobs.length >= 3 && prog.minedOres.length >= 2,
        rewardE: 30,
        rewardD: 4,
        rewardXp: 78,
        rewardBlocks: { diamond_block: 4, glass: 6, torch: 4 }
      },
      requiredMobs: 3,
      heroSpawn: { x: 5.5, z: 4.5 },
      guidePos: { x: 3.5, z: 3.5 },
      shopPos: { x: 7.5, z: 5.5 },
      portalPos: { x: 22.5, z: 12.5 },
      torchCoords: [[4.5, 4.5], [10.5, 4.5], [18.5, 4.5], [5.5, 10.5], [18.5, 9.5]],
      landmarks: [
        { type: 'snow_igloo', x: 3.0, z: 12.5 },
        { type: 'ice_spire', x: 22.5, z: 2.8 }
      ],
      map: MAP_SNOW,
      mobs: [
        { id: 's_m1', kind: 'creeper',  name: 'كريبر الجليد',   x: 18, y: 3,  hp: 3, rewardE: 16, rewardD: 2 },
        { id: 's_m2', kind: 'skeleton', name: 'رامي الثلج',     x: 21, y: 5,  hp: 3, rewardE: 17, rewardD: 2 },
        { id: 's_m3', kind: 'creeper',  name: 'كريبر الجزيرة',  x: 6,  y: 12, hp: 3, rewardE: 18, rewardD: 2 },
        { id: 's_m4', kind: 'creeper',  name: 'كريبر الجسر',    x: 8,  y: 11, hp: 4, rewardE: 20, rewardD: 2 }
      ],
      boss: {
        id: 'boss_snow',
        kind: 'boss_creeper',
        name: 'الكريبر العملاق المشحون',
        x: 20, y: 12,
        hp: 7,
        rewardE: 52,
        rewardD: 8,
        victoryMsg: 'يا لها من شجاعة! أوقفت الكريبر العملاق وأتقنت جدول الضرب (×6)! كهوف الأميثيست السحرية (×7) تلمع أمامك!'
      },
      chests: [
        { id: 's_c1', x: 23, y: 5,  rewardE: 20, rewardD: 2 },
        { id: 's_c2', x: 3,  y: 10, rewardE: 24, rewardD: 3 }
      ],
      ores: [
        { id: 's_o1', x: 3,  y: 6,  oreType: 'emerald', rewardE: 12, rewardD: 1 },
        { id: 's_o2', x: 16, y: 6,  oreType: 'diamond', rewardE: 8,  rewardD: 3 }
      ],
      buriedTreasure: { id: 's_x1', x: 7, y: 13, rewardE: 26, rewardD: 4 }
    },

    // ==================== WORLD 7: TABLE ×7 ====================
    {
      id: 'crystal',
      index: 6,
      stageNum: 7,
      name: 'كهوف الأميثيست السحرية',
      tables: [7],
      tablesLabel: '×7',
      icon: '💎',
      color: '#c084fc',
      bgStage: 'linear-gradient(180deg, #1e1b4b 0%, #581c87 56%, #312e81 56%, #0f172a 100%)',
      particleColor: '#e879f9',
      liquidType: 'water_crystal',
      skyColors: [0x1e1b4b, 0x1e1b4b],
      isDark: true,
      weatherType: 'sparkles',
      weatherColor: 0xe879f9,
      guideName: 'ساحر البلّور',
      guideGreeting: 'مرحباً بك في كهوف الأميثيست السحرية (جدول ×7)! اعبر البحيرات المضيئة واهزم حراس الكريستال لمواجهة عملاق الكريستال المتوهج!',
      quest: {
        id: 'q_crystal',
        title: 'سرّ البلّورة البنفسجية',
        desc: 'عدّن بلوكتي الجواهر واهزم 3 وحوش في كهوف الأميثيست!',
        check: prog => prog.minedOres.length >= 2 && prog.defeatedMobs.length >= 3,
        rewardE: 34,
        rewardD: 5,
        rewardXp: 85,
        rewardBlocks: { diamond_block: 5, gold_block: 4, torch: 4 }
      },
      requiredMobs: 3,
      heroSpawn: { x: 3.5, z: 4.5 },
      guidePos: { x: 2.5, z: 2.5 },
      shopPos: { x: 2.5, z: 8.5 },
      portalPos: { x: 23.5, z: 4.5 },
      torchCoords: [[4.5, 4.5], [10.5, 4.5], [15.5, 4.5], [10.5, 10.5], [19.5, 10.5]],
      landmarks: [
        { type: 'crystal_geode', x: 12.5, z: 3.5 },
        { type: 'crystal_arch', x: 16.0, z: 9.0 }
      ],
      map: MAP_CRYSTAL,
      mobs: [
        { id: 'cr_m1', kind: 'golem_mob', name: 'غولم الأميثيست', x: 12, y: 2,  hp: 4, rewardE: 18, rewardD: 2 },
        { id: 'cr_m2', kind: 'spider',    name: 'عنكبوت الكهف',   x: 10, y: 10, hp: 3, rewardE: 18, rewardD: 2 },
        { id: 'cr_m3', kind: 'enderman',  name: 'شبح البلّور',    x: 19, y: 9,  hp: 4, rewardE: 20, rewardD: 3 },
        { id: 'cr_m4', kind: 'blaze',     name: 'شعلة الجيود',    x: 22, y: 13, hp: 4, rewardE: 22, rewardD: 3 }
      ],
      boss: {
        id: 'boss_crystal',
        kind: 'boss_golem',
        name: 'عملاق الكريستال المتوهج',
        x: 21, y: 3,
        hp: 7,
        rewardE: 58,
        rewardD: 9,
        victoryMsg: 'عبقرية لامعة كالألماس! هزمت عملاق الكريستال وأتقنت جدول الضرب (×7)! استعد لقلعة الحمم (×8)!'
      },
      chests: [
        { id: 'cr_c1', x: 15, y: 6,  rewardE: 24, rewardD: 3 },
        { id: 'cr_c2', x: 4,  y: 13, rewardE: 26, rewardD: 3 }
      ],
      ores: [
        { id: 'cr_o1', x: 6,  y: 1,  oreType: 'emerald', rewardE: 14, rewardD: 2 },
        { id: 'cr_o2', x: 24, y: 14, oreType: 'diamond', rewardE: 10, rewardD: 4 }
      ],
      buriedTreasure: { id: 'cr_x1', x: 23, y: 8, rewardE: 28, rewardD: 4 }
    },

    // ==================== WORLD 8: TABLE ×8 ====================
    {
      id: 'nether',
      index: 7,
      stageNum: 8,
      name: 'قلعة الحمم (النيذر)',
      tables: [8],
      tablesLabel: '×8',
      icon: '🔥',
      color: '#f97316',
      bgStage: 'linear-gradient(180deg, #450a0a 0%, #991b1b 56%, #7c2d12 56%, #431407 100%)',
      particleColor: '#fb923c',
      liquidType: 'lava',
      skyColors: [0x450a0a, 0x450a0a],
      isDark: true,
      weatherType: 'embers',
      weatherColor: 0xf97316,
      guideName: 'الحارس الناري',
      guideGreeting: 'أنت فوق جسور قلعة النيذر المعلّقة فوق الحمم (جدول ×8)! تنقّل بحذر بين الجسور الحجرية وتحدّى ملك اللهب في البرج الجنوبي!',
      quest: {
        id: 'q_nether',
        title: 'جامع ألماس النيذر',
        desc: 'عدّن بلوكتي الألماس وافتح صندوقي الكنز في قلعة النيذر!',
        check: prog => prog.minedOres.length >= 2 && prog.openedChests.length >= 2,
        rewardE: 38,
        rewardD: 6,
        rewardXp: 95,
        rewardBlocks: { diamond_block: 5, gold_block: 5, torch: 4 }
      },
      requiredMobs: 3,
      heroSpawn: { x: 6.5, z: 7.5 },
      guidePos: { x: 4.5, z: 6.5 },
      shopPos: { x: 4.5, z: 8.5 },
      portalPos: { x: 20.5, z: 11.5 },
      torchCoords: [[6.5, 6.5], [12.5, 3.5], [12.5, 7.5], [19.5, 7.5], [12.5, 11.5]],
      landmarks: [
        { type: 'nether_tower', x: 12.5, z: 1.5 },
        { type: 'nether_tower', x: 12.5, z: 14.0 }
      ],
      map: MAP_NETHER,
      mobs: [
        { id: 'n_m1', kind: 'blaze',   name: 'بليز الجسر',   x: 6,  y: 3,  hp: 4, rewardE: 20, rewardD: 2 },
        { id: 'n_m2', kind: 'creeper', name: 'كريبر الحمم',  x: 19, y: 3,  hp: 4, rewardE: 22, rewardD: 2 },
        { id: 'n_m3', kind: 'blaze',   name: 'حارس القلعة',  x: 19, y: 7,  hp: 4, rewardE: 24, rewardD: 3 },
        { id: 'n_m4', kind: 'blaze',   name: 'شعلة الجنوب',  x: 6,  y: 11, hp: 4, rewardE: 25, rewardD: 3 }
      ],
      boss: {
        id: 'boss_nether',
        kind: 'boss_blaze',
        name: 'ملك اللهب (بليز لورد)',
        x: 18, y: 11,
        hp: 8,
        rewardE: 68,
        rewardD: 11,
        victoryMsg: 'أنت أسطورة النار! هزمت ملك اللهب وسيطرت على جدول الضرب (×8)! حلّق الآن نحو مملكة السحاب الذهبية (×9)!'
      },
      chests: [
        { id: 'n_c1', x: 5,  y: 2,  rewardE: 26, rewardD: 3 },
        { id: 'n_c2', x: 21, y: 6,  rewardE: 28, rewardD: 4 }
      ],
      ores: [
        { id: 'n_o1', x: 20, y: 2,  oreType: 'diamond', rewardE: 12, rewardD: 3 },
        { id: 'n_o2', x: 5,  y: 12, oreType: 'diamond', rewardE: 12, rewardD: 4 }
      ],
      buriedTreasure: { id: 'n_x1', x: 9, y: 8, rewardE: 32, rewardD: 5 }
    },

    // ==================== WORLD 9: TABLE ×9 ====================
    {
      id: 'sky',
      index: 8,
      stageNum: 9,
      name: 'مملكة السحاب الذهبية',
      tables: [9],
      tablesLabel: '×9',
      icon: '☁️',
      color: '#fbbf24',
      bgStage: 'linear-gradient(180deg, #0ea5e9 0%, #bae6fd 56%, #fef08a 56%, #d97706 100%)',
      particleColor: '#fef08a',
      liquidType: 'water_sky',
      skyColors: [0x38bdf8, 0x1e3a8a],
      isDark: false,
      weatherType: 'stars',
      weatherColor: 0xfde047,
      guideName: 'حارس الغيوم',
      guideGreeting: 'حلّقت فوق الغيوم إلى مملكة السحاب الذهبية (جدول ×9)! اعبر الجسور الذهبية بين الجزر الطائرة وتحدّى فارس السحاب الذهبي!',
      quest: {
        id: 'q_sky',
        title: 'نجوم المملكة السماوية',
        desc: 'افتح صندوقي الكنز واهزم 3 وحوش فوق جزر السحاب الذهبية!',
        check: prog => prog.openedChests.length >= 2 && prog.defeatedMobs.length >= 3,
        rewardE: 44,
        rewardD: 7,
        rewardXp: 110,
        rewardBlocks: { gold_block: 8, diamond_block: 5, trophy: 1 }
      },
      requiredMobs: 3,
      heroSpawn: { x: 5.5, z: 7.5 },
      guidePos: { x: 4.5, z: 6.5 },
      shopPos: { x: 4.5, z: 8.5 },
      portalPos: { x: 23.5, z: 7.5 },
      torchCoords: [[6.5, 6.5], [10.5, 4.5], [10.5, 10.5], [17.5, 6.5], [17.5, 7.5]],
      landmarks: [
        { type: 'sky_temple', x: 9.5, z: 1.5 },
        { type: 'sky_obelisk', x: 9.5, z: 13.5 }
      ],
      map: MAP_SKY,
      mobs: [
        { id: 'sk_m1', kind: 'guardian', name: 'حارس الغيم',     x: 9,  y: 2,  hp: 4, rewardE: 22, rewardD: 3 },
        { id: 'sk_m2', kind: 'skeleton', name: 'فارس الشمس',     x: 14, y: 6,  hp: 4, rewardE: 24, rewardD: 3 },
        { id: 'sk_m3', kind: 'blaze',    name: 'شهاب السماء',    x: 14, y: 8,  hp: 4, rewardE: 25, rewardD: 3 },
        { id: 'sk_m4', kind: 'enderman', name: 'حارس النجوم',    x: 9,  y: 12, hp: 5, rewardE: 27, rewardD: 4 }
      ],
      boss: {
        id: 'boss_sky',
        kind: 'boss_knight',
        name: 'فارس السحاب الذهبي',
        x: 22, y: 6,
        hp: 9,
        rewardE: 80,
        rewardD: 14,
        victoryMsg: 'انتصار سماوي مذهل! هزمت فارس السحاب الذهبي وأتقنت جدول الضرب (×9)! البوابة الأخيرة إلى جزيرة التنين (×10) مفتوحة الآن!'
      },
      chests: [
        { id: 'sk_c1', x: 7,  y: 3,  rewardE: 28, rewardD: 4 },
        { id: 'sk_c2', x: 7,  y: 11, rewardE: 32, rewardD: 4 }
      ],
      ores: [
        { id: 'sk_o1', x: 13, y: 3,  oreType: 'diamond', rewardE: 14, rewardD: 4 },
        { id: 'sk_o2', x: 13, y: 11, oreType: 'diamond', rewardE: 14, rewardD: 5 }
      ],
      buriedTreasure: { id: 'sk_x1', x: 16, y: 8, rewardE: 34, rewardD: 5 }
    },

    // ==================== WORLD 10: TABLE ×10 ====================
    {
      id: 'end',
      index: 9,
      stageNum: 10,
      name: 'جزيرة التنين (النهاية)',
      tables: [10],
      tablesLabel: '×10',
      icon: '🐉',
      color: '#a855f7',
      bgStage: 'linear-gradient(180deg, #090714 0%, #3b0764 56%, #4c1d95 56%, #1e1b4b 100%)',
      particleColor: '#e879f9',
      liquidType: 'void',
      skyColors: [0x090714, 0x090714],
      isDark: true,
      weatherType: 'void_sparks',
      weatherColor: 0xc084fc,
      guideName: 'حكيم النهاية',
      guideGreeting: 'وصلت إلى العالم العاشر والأخير: جزيرة التنين (جدول ×10)! اعبر الجسر الأرجواني في فضاء النهاية لمواجهة تنين الإندر العظيم!',
      quest: {
        id: 'q_end',
        title: 'حارس النهاية',
        desc: 'اهزم كل الوحوش الأربعة في جزر النهاية الطائرة!',
        check: prog => prog.defeatedMobs.length >= 4,
        rewardE: 55,
        rewardD: 10,
        rewardXp: 140,
        rewardBlocks: { diamond_block: 8, trophy: 2, gold_block: 6 }
      },
      requiredMobs: 3,
      heroSpawn: { x: 6.5, z: 7.5 },
      guidePos: { x: 4.5, z: 6.5 },
      shopPos: { x: 4.5, z: 8.5 },
      portalPos: { x: 22.5, z: 7.0 },
      torchCoords: [[6.5, 6.5], [7.5, 3.5], [13.5, 6.5], [13.5, 7.5], [7.5, 12.5]],
      landmarks: [
        { type: 'end_spire', x: 18.0, z: 2.0 },
        { type: 'end_spire', x: 24.0, z: 2.0 },
        { type: 'end_spire', x: 18.0, z: 12.0 },
        { type: 'end_spire', x: 24.0, z: 12.0 }
      ],
      map: MAP_END,
      mobs: [
        { id: 'e_m1', kind: 'enderman', name: 'إندرمان الشمال', x: 8,  y: 2,  hp: 4, rewardE: 24, rewardD: 3 },
        { id: 'e_m2', kind: 'enderman', name: 'حارس الجسر',     x: 11, y: 6,  hp: 4, rewardE: 26, rewardD: 3 },
        { id: 'e_m3', kind: 'blaze',    name: 'نجم الفضاء',     x: 10, y: 8,  hp: 5, rewardE: 28, rewardD: 4 },
        { id: 'e_m4', kind: 'enderman', name: 'إندرمان الجنوب', x: 7,  y: 13, hp: 5, rewardE: 30, rewardD: 4 }
      ],
      boss: {
        id: 'boss_end',
        kind: 'boss_dragon',
        name: 'تنين الإندر العظيم',
        x: 20, y: 7,
        hp: 10,
        rewardE: 120,
        rewardD: 25,
        victoryMsg: '🏆 مبروك يا بطل الأبطال! هزمت تنين الإندر العظيم وأتممت كل العوالم العشرة (×1 إلى ×10) وربحت التنين الصغير كمرافق لك!'
      },
      chests: [
        { id: 'e_c1', x: 7,  y: 1,  rewardE: 32, rewardD: 4 },
        { id: 'e_c2', x: 7,  y: 14, rewardE: 36, rewardD: 5 }
      ],
      ores: [
        { id: 'e_o1', x: 2,  y: 7,  oreType: 'diamond', rewardE: 15, rewardD: 4 },
        { id: 'e_o2', x: 11, y: 4,  oreType: 'diamond', rewardE: 16, rewardD: 5 }
      ],
      buriedTreasure: { id: 'e_x1', x: 11, y: 10, rewardE: 40, rewardD: 6 }
    }
  ];

  const SAVE_KEY = 'craftmath_save_v1';

  function createStarterBlocks() {
    return {
      wood: 14,
      planks: 16,
      stone: 10,
      roof: 12,
      glass: 6,
      door: 2,
      bed: 2,
      crafting: 2,
      fence: 8,
      torch: 4,
      tree_sapling: 3,
      flowers: 4,
      gold_block: 2,
      diamond_block: 1,
      trophy: 0
    };
  }

  function createDefaultSave(heroName = 'زيد', skinId = 'steve', timerSec = 15) {
    const tableStats = {};
    for (let t = 1; t <= 10; t++) {
      tableStats[t] = { correct: 0, attempts: 0 };
    }
    return {
      heroName: heroName.trim() || 'البطل',
      skinId,
      timerSec,
      currentBiomeId: 'village',
      unlockedBiomes: ['village'],
      defeatedBosses: [],
      biomeProgress: {},
      completedQuests: [],
      emeralds: 12,
      diamonds: 1,
      potions: 1,
      xp: 0,
      level: 1,
      blocks: createStarterBlocks(),
      islandGrid: {}, // { "x,y": blockId }
      placedBlocksCount: 0,
      blueprintStagesClaimed: [],
      achievements: [],
      fastHits: 0,
      totalMobsDefeated: 0,
      ownedSwords: ['wood'],
      equippedSword: 'wood',
      ownedArmors: ['none'],
      equippedArmor: 'none',
      wolfLevel: 1,
      wolfCollar: '#ef4444',
      ownedCollars: ['#ef4444'],
      ownedPets: ['wolf'],
      activePet: 'wolf',
      dugTreasures: [],
      houseDefensesWon: 0,
      hp: 3,
      bestStreak: 0,
      totalCorrect: 0,
      totalAttempts: 0,
      tableStats,
      factStats: {}
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.heroName) return null;
      const def = createDefaultSave(parsed.heroName, parsed.skinId, parsed.timerSec);
      const merged = Object.assign(def, parsed);
      merged.blocks = Object.assign(createStarterBlocks(), parsed.blocks || {});
      merged.islandGrid = parsed.islandGrid || {};
      merged.islandGrid3D = parsed.islandGrid3D || null;
      merged.achievements = Array.isArray(parsed.achievements) ? parsed.achievements : [];
      merged.completedQuests = Array.isArray(parsed.completedQuests) ? parsed.completedQuests : [];
      merged.ownedPets = Array.isArray(parsed.ownedPets) && parsed.ownedPets.length ? parsed.ownedPets : ['wolf'];
      merged.activePet = parsed.activePet || 'wolf';
      merged.dugTreasures = Array.isArray(parsed.dugTreasures) ? parsed.dugTreasures : [];
      merged.blueprintStagesClaimed = Array.isArray(parsed.blueprintStagesClaimed) ? parsed.blueprintStagesClaimed : [];
      // Migrate older 5-world saves cleanly so intermediate new worlds up to highest unlocked are accessible
      if (!Array.isArray(merged.unlockedBiomes) || merged.unlockedBiomes.length === 0) {
        merged.unlockedBiomes = ['village'];
      }
      let maxUnlockedIdx = 0;
      merged.unlockedBiomes.forEach(bid => {
        const idx = BIOMES.findIndex(b => b.id === bid);
        if (idx > maxUnlockedIdx) maxUnlockedIdx = idx;
      });
      for (let i = 0; i <= maxUnlockedIdx; i++) {
        if (!merged.unlockedBiomes.includes(BIOMES[i].id)) {
          merged.unlockedBiomes.push(BIOMES[i].id);
        }
      }
      if (!BIOMES.some(b => b.id === merged.currentBiomeId)) {
        merged.currentBiomeId = 'village';
      }
      return merged;
    } catch {
      return null;
    }
  }

  function persistSave(state) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {}
  }

  function clearSave() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {}
  }

  function getMaxHp(state) {
    const armor = ARMORS.find(a => a.id === state.equippedArmor) || ARMORS[0];
    const golemBonus = state.activePet === 'golem' ? 1 : 0;
    return 3 + armor.bonusHp + golemBonus;
  }

  function getActivePet(state) {
    return PETS.find(p => p.id === (state.activePet || 'wolf')) || PETS[0];
  }

  function getSword(state) {
    return SWORDS.find(s => s.id === state.equippedSword) || SWORDS[0];
  }

  function getSkin(state) {
    return SKINS.find(s => s.id === state.skinId) || SKINS[0];
  }

  function getBiomeProgress(state, biomeId) {
    if (!state.biomeProgress[biomeId]) {
      state.biomeProgress[biomeId] = { defeatedMobs: [], openedChests: [], minedOres: [] };
    }
    return state.biomeProgress[biomeId];
  }

  function xpForNextLevel(level) {
    return 50 + (level - 1) * 35;
  }

  function addXp(state, amount) {
    state.xp = (state.xp || 0) + amount;
    state.level = state.level || 1;
    let leveledUp = false;
    while (state.xp >= xpForNextLevel(state.level)) {
      state.xp -= xpForNextLevel(state.level);
      state.level++;
      state.emeralds += 10;
      grantBuildBlocks(state, 3, true);
      leveledUp = true;
    }
    persistSave(state);
    return { leveledUp, level: state.level };
  }

  function grantBuildBlocks(state, count = 2, includeRare = false) {
    if (!state.blocks) state.blocks = createStarterBlocks();
    const pool = BUILD_BLOCKS.filter(b => b.id !== 'trophy' && (includeRare || !b.rare));
    const granted = [];
    for (let i = 0; i < count; i++) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      state.blocks[pick.id] = (state.blocks[pick.id] || 0) + 1;
      granted.push(pick);
    }
    return granted;
  }

  function checkAchievements(state) {
    const newlyUnlocked = [];
    if (!state.achievements) state.achievements = [];
    ACHIEVEMENTS.forEach(ach => {
      if (!state.achievements.includes(ach.id) && ach.check(state)) {
        state.achievements.push(ach.id);
        addXp(state, ach.rewardXp);
        newlyUnlocked.push(ach);
      }
    });
    if (newlyUnlocked.length > 0) persistSave(state);
    return newlyUnlocked;
  }

  let lastGeneratedKey = '';
  function generateQuestion(tables, state, forceWeakOnly = false) {
    let a, b;

    const weakPool = [];
    Object.values(state.factStats || {}).forEach(fs => {
      if (fs.wrong > 0 && fs.wrong >= fs.correct) {
        if (forceWeakOnly || tables.includes(fs.a) || tables.includes(fs.b)) {
          weakPool.push(fs);
        }
      }
    });

    for (let attempt = 0; attempt < 6; attempt++) {
      if (weakPool.length > 0 && (forceWeakOnly || Math.random() < 0.3)) {
        const pick = weakPool[Math.floor(Math.random() * weakPool.length)];
        a = pick.a;
        b = pick.b;
      } else {
        const t = tables[Math.floor(Math.random() * tables.length)];
        const other = 1 + Math.floor(Math.random() * 10);
        if (Math.random() < 0.5) {
          a = t;
          b = other;
        } else {
          a = other;
          b = t;
        }
      }
      const key = `${a}x${b}`;
      if (key !== lastGeneratedKey) {
        lastGeneratedKey = key;
        break;
      }
    }

    const answer = a * b;
    const candidates = new Set();

    const potential = [
      (a + 1) * b,
      (a - 1) * b,
      a * (b + 1),
      a * (b - 1),
      answer + 2,
      answer - 2,
      answer + 1,
      answer - 1,
      answer + 10,
      answer - 10,
      a + b
    ];

    for (let i = potential.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [potential[i], potential[j]] = [potential[j], potential[i]];
    }

    for (const val of potential) {
      if (val > 0 && val !== answer && candidates.size < 3) {
        candidates.add(val);
      }
    }

    let offset = 1;
    while (candidates.size < 3) {
      if (answer + offset !== answer && answer + offset > 0) candidates.add(answer + offset);
      offset++;
    }

    const choices = [answer, ...Array.from(candidates)];
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }

    return { a, b, answer, choices };
  }

  function recordAnswer(state, a, b, isCorrect) {
    state.totalAttempts = (state.totalAttempts || 0) + 1;
    if (isCorrect) state.totalCorrect = (state.totalCorrect || 0) + 1;

    const tablesToUpdate = a === b ? [a] : [a, b];
    tablesToUpdate.forEach(t => {
      if (t >= 1 && t <= 10) {
        if (!state.tableStats[t]) state.tableStats[t] = { correct: 0, attempts: 0 };
        state.tableStats[t].attempts++;
        if (isCorrect) state.tableStats[t].correct++;
      }
    });

    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const key = `${lo}x${hi}`;
    if (!state.factStats[key]) {
      state.factStats[key] = { a: lo, b: hi, correct: 0, wrong: 0 };
    }
    if (isCorrect) state.factStats[key].correct++;
    else state.factStats[key].wrong++;

    persistSave(state);
  }

  CraftMath.Data = {
    SKINS,
    SWORDS,
    ARMORS,
    WOLF_ITEMS,
    PETS,
    BUILD_BLOCKS,
    ACHIEVEMENTS,
    BIOMES,
    createDefaultSave,
    loadSave,
    persistSave,
    clearSave,
    getMaxHp,
    getActivePet,
    getSword,
    getSkin,
    getBiomeProgress,
    xpForNextLevel,
    addXp,
    grantBuildBlocks,
    checkAchievements,
    generateQuestion,
    recordAnswer
  };
})();
