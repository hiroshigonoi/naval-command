/* ==========================================================================
   NAVAL COMMAND — Historical Battle Scenarios Data Definition
   後から 1 オブジェクト追加するだけで新しい歴史海戦を増やせる汎用構造です。
   ========================================================================== */

(function (global) {
  'use strict';

  const FREE_TACTICAL_WEAPONS = [
    {
      id: 'normal',
      kind: 'normal',
      name: '主砲単発',
      shortDesc: '通常砲撃',
      icon: '🎯',
      previewType: 'single',
      consumesTurn: true,
      unlimited: true,
      ammo: null,
      cooldown: 0,
      requiresCarrier: false
    },
    {
      id: 'sonar',
      kind: 'sonar',
      name: 'ソナー探査',
      shortDesc: '3×3 敵反応数',
      icon: '📡',
      previewType: 'area3x3',
      consumesTurn: false,
      unlimited: false,
      ammo: 1,
      cooldown: 0,
      requiresCarrier: false
    },
    {
      id: 'salvo',
      kind: 'salvo',
      name: '十字一斉射撃',
      shortDesc: '5マス同時砲撃',
      icon: '💥',
      previewType: 'cross5',
      consumesTurn: true,
      unlimited: false,
      ammo: 1,
      cooldown: 0,
      requiresCarrier: false
    }
  ];

  const SHIP_TYPE_MAP = {
    CV: '空母',
    CVN: '空母',
    BB: '戦艦',
    CA: '重巡',
    CL: '軽巡',
    CG: '巡洋艦',
    SS: '潜水艦',
    SSN: '潜水艦',
    DD: '駆逐艦',
    DDG: 'イージス艦',
    FFM: '護衛艦',
    FFG: 'フリゲート'
  };

  const SHIP_TYPE_CLASS_MAP = {
    CV: 'carrier',
    CVN: 'carrier',
    BB: 'battleship',
    CA: 'cruiser',
    CL: 'cruiser',
    CG: 'cruiser',
    SS: 'submarine',
    SSN: 'submarine',
    DD: 'destroyer',
    DDG: 'battleship',
    FFM: 'cruiser',
    FFG: 'destroyer'
  };

  function resolveShipType(ship) {
    if (!ship) return '';
    if (ship.shipType) return ship.shipType;
    if (ship.isCarrier) return '空母';
    return SHIP_TYPE_MAP[ship.code] || '';
  }

  function resolveShipTypeClass(ship) {
    if (!ship) return 'cruiser';
    if (ship.isCarrier) return 'carrier';
    return SHIP_TYPE_CLASS_MAP[ship.code] || 'cruiser';
  }

  const FREE_CLASSIC_WEAPONS = [
    FREE_TACTICAL_WEAPONS[0]
  ];

  const NAVAL_SCENARIOS = [
    {
      id: 'tsushima_1905',
      order: 1,
      code: 'STAGE 01',
      era: '1905年',
      title: '日本海大海戦',
      subtitle: '艦砲決戦・丁字戦法',
      themeClass: 'theme-tsushima',
      difficulty: 'easy',
      summary: '戦艦中心の重厚な艦砲戦。空母もソナーも存在しない時代、丁字一斉斉射で敵主力艦隊を圧倒せよ。',
      briefing: '1905年5月、対馬海峡。連合艦隊旗艦「三笠」を先頭に、敵バルチック艦隊との決戦に臨みます。航空兵力・レーダーは一切なし。純粋な艦砲の読み合いと、1度限りの「丁字一斉斉射（横5マス同時砲撃）」が勝敗を分けます。',
      tags: ['艦砲戦', '空母なし', '横5マス斉射'],
      playerFleet: [
        { id: 'mikasa', name: '三笠', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
        { id: 'shikishima', name: '敷島', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
        { id: 'izumo', name: '出雲', code: 'CA', shipType: '装甲巡洋艦', size: 3, isCarrier: false },
        { id: 'kasagi', name: '笠置', code: 'CL', shipType: '防護巡洋艦', size: 3, isCarrier: false },
        { id: 'ikazuchi', name: '雷', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
      ],
      enemyFleet: [
        { id: 'suvorov', name: 'スワロフ', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
        { id: 'borodino', name: 'ボロジノ', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
        { id: 'nakhimov', name: 'ナヒーモフ', code: 'CA', shipType: '装甲巡洋艦', size: 3, isCarrier: false },
        { id: 'aurora', name: 'アヴローラ', code: 'CL', shipType: '巡洋艦', size: 3, isCarrier: false },
        { id: 'bedovy', name: 'ベドヴイ', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
      ],
      weapons: [
        {
          id: 'normal',
          kind: 'normal',
          name: '主砲単発',
          shortDesc: '通常砲撃',
          icon: '🎯',
          previewType: 'single',
          consumesTurn: true,
          unlimited: true,
          ammo: null,
          cooldown: 0,
          requiresCarrier: false
        },
        {
          id: 'broadside',
          kind: 'line5',
          name: '丁字一斉斉射',
          shortDesc: '横5マス同時砲撃',
          icon: '🔥',
          previewType: 'line5h',
          consumesTurn: true,
          unlimited: false,
          ammo: 1,
          cooldown: 0,
          requiresCarrier: false
        }
      ],
      enemyAirstrike: { enabled: false }
    },
    {
      id: 'bismarck_1941',
      order: 2,
      code: 'STAGE 02',
      era: '1941年',
      title: 'ビスマルク追撃戦',
      subtitle: '大西洋戦艦決戦・初期レーダー',
      themeClass: 'theme-atlantic',
      difficulty: 'normal',
      summary: '霧の北大西洋で超大型戦艦を追撃！初期レーダー探査と魚雷斉射（横3マス）を駆使して撃沈せよ。',
      briefing: '1941年5月、北大西洋。欧州最大の超大型戦艦「ビスマルク」が霧の中へ逃走中。初期型レーダー探査（3×3反応数）で海域を割り出し、魚雷斉射（横3マス直線攻撃）で仕留めろ。空母艦載機は次の海戦から解禁されます。',
      tags: ['超大型戦艦', '初期レーダー', '魚雷斉射'],
      playerFleet: [
        { id: 'kgv', name: 'キングG5世', code: 'BB', shipType: '戦艦', size: 5, isCarrier: false },
        { id: 'pow', name: 'ウェールズ', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
        { id: 'norfolk', name: 'ノーフォーク', code: 'CA', shipType: '重巡', size: 3, isCarrier: false },
        { id: 'dorsetshire', name: 'ドーセット', code: 'CA', shipType: '重巡', size: 3, isCarrier: false },
        { id: 'cossack', name: 'コサック', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
      ],
      enemyFleet: [
        { id: 'bismarck', name: 'ビスマルク', code: 'BB', shipType: '超大型戦艦', size: 5, isCarrier: false },
        { id: 'eugen', name: 'P・オイゲン', code: 'CA', shipType: '重巡', size: 4, isCarrier: false },
        { id: 'nurnberg', name: 'ニュルンベルク', code: 'CL', shipType: '軽巡', size: 3, isCarrier: false },
        { id: 'z23', name: 'Z23', code: 'DD', shipType: '駆逐艦', size: 3, isCarrier: false },
        { id: 'z24', name: 'Z24', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
      ],
      weapons: [
        {
          id: 'normal',
          kind: 'normal',
          name: '主砲単発',
          shortDesc: '通常砲撃',
          icon: '🎯',
          previewType: 'single',
          consumesTurn: true,
          unlimited: true,
          ammo: null,
          cooldown: 0,
          requiresCarrier: false
        },
        {
          id: 'radar',
          kind: 'sonar',
          name: '初期レーダー',
          shortDesc: '3×3 反応探知',
          icon: '📡',
          previewType: 'area3x3',
          consumesTurn: false,
          unlimited: false,
          ammo: 2,
          cooldown: 0,
          requiresCarrier: false
        },
        {
          id: 'torpedo',
          kind: 'line3',
          name: '魚雷斉射',
          shortDesc: '横3マス直線攻撃',
          icon: '〰',
          previewType: 'line3h',
          consumesTurn: true,
          unlimited: false,
          ammo: 2,
          cooldown: 0,
          requiresCarrier: false
        }
      ],
      enemyAirstrike: { enabled: false }
    },
    {
      id: 'midway_1942',
      order: 3,
      code: 'STAGE 03',
      era: '1942年',
      title: 'ミッドウェイ海戦',
      subtitle: '空母決戦・艦載機＆偵察機',
      themeClass: 'theme-midway',
      difficulty: 'normal',
      summary: '空母3隻同士の航空決戦！艦上偵察機と艦載爆撃機編隊が解禁。ただし空母全滅で発艦不能！',
      briefing: '1942年6月、ミッドウェイ沖。空母が主役の時代が到来しました。「艦上偵察機」は3×3海域を索敵（ターン消費なし）、「艦載爆撃機編隊」は3×3内のランダム2〜3マスを広域爆撃します（3ターンごとに再出撃可）。自軍空母が全滅すると航空機が使えなくなるため、敵空母を先に沈めよ！',
      tags: ['空母3隻決戦', '偵察機＆爆撃機', '空母喪失ルール'],
      playerFleet: [
        { id: 'akagi', name: '赤城', code: 'CV', shipType: '空母', size: 5, isCarrier: true },
        { id: 'kaga', name: '加賀', code: 'CV', shipType: '空母', size: 4, isCarrier: true },
        { id: 'hiryu', name: '飛龍', code: 'CV', shipType: '空母', size: 4, isCarrier: true },
        { id: 'tone', name: '利根', code: 'CA', shipType: '重巡', size: 3, isCarrier: false },
        { id: 'arashi', name: '嵐', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
      ],
      enemyFleet: [
        { id: 'enterprise', name: 'エンタープライズ', code: 'CV', shipType: '空母', size: 5, isCarrier: true },
        { id: 'yorktown', name: 'ヨークタウン', code: 'CV', shipType: '空母', size: 4, isCarrier: true },
        { id: 'hornet', name: 'ホーネット', code: 'CV', shipType: '空母', size: 4, isCarrier: true },
        { id: 'astoria', name: 'アストリア', code: 'CA', shipType: '重巡', size: 3, isCarrier: false },
        { id: 'hammann', name: 'ハムマン', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
      ],
      weapons: [
        {
          id: 'normal',
          kind: 'normal',
          name: '艦砲単発',
          shortDesc: '確実な1点砲撃',
          icon: '🎯',
          previewType: 'single',
          consumesTurn: true,
          unlimited: true,
          ammo: null,
          cooldown: 0,
          requiresCarrier: false
        },
        {
          id: 'recon_plane',
          kind: 'air_recon',
          name: '艦上偵察機',
          shortDesc: '3×3 索敵・CT3',
          icon: '🛩',
          previewType: 'area3x3',
          consumesTurn: false,
          unlimited: true,
          ammo: null,
          cooldown: 3,
          requiresCarrier: true,
          airStyle: 'prop'
        },
        {
          id: 'airstrike',
          kind: 'air_strike',
          name: '艦載爆撃機',
          shortDesc: '3×3内2〜3発・CT3',
          icon: '✈',
          previewType: 'area3x3',
          consumesTurn: true,
          unlimited: true,
          ammo: null,
          cooldown: 3,
          hitsMin: 2,
          hitsMax: 3,
          requiresCarrier: true,
          airStyle: 'prop'
        }
      ],
      enemyAirstrike: {
        enabled: true,
        interval: 4,
        requiresCarrier: true,
        hitsMin: 2,
        hitsMax: 2,
        airStyle: 'prop',
        label: '敵艦載機編隊'
      }
    },
    {
      id: 'aegis_2020s',
      order: 4,
      code: 'STAGE 04',
      era: '2020年代',
      title: '現代イージス艦隊戦',
      subtitle: '総合現代戦・ミサイル＆ステルス機',
      themeClass: 'theme-aegis',
      difficulty: 'hard',
      summary: '衛星ソナー・対艦ミサイル・ステルス艦載機が飛び交う最終決戦。精鋭AI相手に制海権を奪え！',
      briefing: '2020年代、外洋海域。現代バランス艦隊同士の総力戦です。「衛星ソナー（2回）」「対艦ミサイル十字5マス（1回）」に加え、空母生存中は「ステルス艦載機（3×3内2〜3発・CT4）」を何度でも出撃可能。敵空母もステルス機編隊で反撃してきます！',
      tags: ['精鋭AI', 'ミサイル十字5マス', 'ステルス艦載機'],
      playerFleet: [
        { id: 'izumo_cv', name: 'いずも改', code: 'CV', shipType: '空母', size: 5, isCarrier: true },
        { id: 'maya', name: 'まや', code: 'DDG', shipType: 'イージス艦', size: 4, isCarrier: false },
        { id: 'taigei', name: 'たいげい', code: 'SS', shipType: '潜水艦', size: 3, isCarrier: false },
        { id: 'mogami', name: 'もがみ', code: 'FFM', shipType: '護衛艦', size: 3, isCarrier: false },
        { id: 'asahi', name: 'あさひ', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
      ],
      enemyFleet: [
        { id: 'mod_cv', name: '最新鋭空母', code: 'CVN', shipType: '空母', size: 5, isCarrier: true },
        { id: 'mod_ddg', name: 'イージス艦', code: 'DDG', shipType: 'イージス艦', size: 4, isCarrier: false },
        { id: 'mod_ssn', name: '攻撃型原潜', code: 'SSN', shipType: '潜水艦', size: 3, isCarrier: false },
        { id: 'mod_cg', name: 'ステルス巡洋艦', code: 'CG', shipType: '巡洋艦', size: 3, isCarrier: false },
        { id: 'mod_ff', name: 'フリゲート', code: 'FFG', shipType: 'フリゲート', size: 2, isCarrier: false }
      ],
      weapons: [
        {
          id: 'normal',
          kind: 'normal',
          name: '速射砲単発',
          shortDesc: '確実な1点砲撃',
          icon: '🎯',
          previewType: 'single',
          consumesTurn: true,
          unlimited: true,
          ammo: null,
          cooldown: 0,
          requiresCarrier: false
        },
        {
          id: 'sonar',
          kind: 'sonar',
          name: '衛星ソナー',
          shortDesc: '3×3 敵反応数',
          icon: '📡',
          previewType: 'area3x3',
          consumesTurn: false,
          unlimited: false,
          ammo: 2,
          cooldown: 0,
          requiresCarrier: false
        },
        {
          id: 'missile',
          kind: 'salvo',
          name: '対艦ミサイル',
          shortDesc: '十字5マス同時着弾',
          icon: '🚀',
          previewType: 'cross5',
          consumesTurn: true,
          unlimited: false,
          ammo: 1,
          cooldown: 0,
          requiresCarrier: false
        },
        {
          id: 'stealth_strike',
          kind: 'air_strike',
          name: 'ステルス機',
          shortDesc: '3×3内2〜3発・CT4',
          icon: 'Jet',
          previewType: 'area3x3',
          consumesTurn: true,
          unlimited: true,
          ammo: null,
          cooldown: 4,
          hitsMin: 2,
          hitsMax: 3,
          requiresCarrier: true,
          airStyle: 'jet'
        }
      ],
      enemyAirstrike: {
        enabled: true,
        interval: 5,
        requiresCarrier: true,
        hitsMin: 2,
        hitsMax: 2,
        airStyle: 'jet',
        label: '敵ステルス機編隊'
      }
    }
  ];

  // ステルス機のアイコンは統一感のある絵文字に差し替え
  NAVAL_SCENARIOS[3].weapons[3].icon = '🛩';

  const NavalScenarios = {
    list() {
      return NAVAL_SCENARIOS.slice();
    },
    getById(id) {
      return NAVAL_SCENARIOS.find(s => s.id === id) || null;
    },
    getNext(id) {
      const idx = NAVAL_SCENARIOS.findIndex(s => s.id === id);
      if (idx < 0 || idx >= NAVAL_SCENARIOS.length - 1) return null;
      return NAVAL_SCENARIOS[idx + 1];
    },
    getFreeWeapons(mode) {
      const list = mode === 'tactical' ? FREE_TACTICAL_WEAPONS : FREE_CLASSIC_WEAPONS;
      return list.map(w => ({ ...w }));
    },
    getShipType(ship) {
      return resolveShipType(ship);
    },
    getShipTypeClass(ship) {
      return resolveShipTypeClass(ship);
    }
  };

  global.NAVAL_SCENARIOS = NAVAL_SCENARIOS;
  global.NavalScenarios = NavalScenarios;
})(window);
