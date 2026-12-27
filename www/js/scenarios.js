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
    BC: '巡洋戦艦',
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
    BC: 'battleship',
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
      subtitle: '3フェーズ艦砲決戦・丁字戦法',
      themeClass: 'theme-tsushima',
      difficulty: 'easy',
      summary: '戦艦中心の全3フェーズ艦砲戦！損傷を引き継ぎつつ増援艦隊を合流させ、バルチック艦隊を掃討せよ。',
      briefing: '1905年5月、対馬海峡（全3フェーズ）。連合艦隊旗艦「三笠」を先頭に、敵バルチック艦隊との決戦に臨みます。航空兵力・レーダーは一切なし。被弾した艦は次フェーズへ応急修理で損傷半減（最低1残存）して引き継がれ、「戦略退却」で主力戦艦を温存する判断も重要です。',
      tags: ['全3フェーズ', '艦砲戦・横5マス斉射', '戦略退却＆損傷引継'],
      playerFleet: [
        { id: 'mikasa', name: '三笠', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
        { id: 'shikishima', name: '敷島', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
        { id: 'izumo', name: '出雲', code: 'CA', shipType: '装甲巡洋艦', size: 3, isCarrier: false },
        { id: 'ikazuchi', name: '雷', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
      ],
      enemyFleet: [
        { id: 'suvorov', name: 'スワロフ', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
        { id: 'oslyabya', name: 'オスリャービャ', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
        { id: 'aurora', name: 'アヴローラ', code: 'CL', shipType: '巡洋艦', size: 3, isCarrier: false },
        { id: 'bedovy', name: 'ベドヴイ', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
      ],
      phases: [
        {
          number: 1,
          name: '対馬海峡・昼戦開始',
          briefing: '敵前衛部隊との初戦。丁字一斉斉射の使い所を見極め、4ターン経過または敵1隻撃沈で戦略退却も選択できます。',
          retreat: { allowed: true, minTurn: 4, minEnemySunk: 1 },
          playerReinforcements: [],
          enemyReinforcements: [],
          emergencyReinforce: null
        },
        {
          number: 2,
          name: '主力艦隊砲撃戦',
          briefing: '戦艦「富士」と防護巡洋艦「笠置」が増援合流！敵も主力「ボロジノ」「ナヒーモフ」を投入しました。残存2隻以下で緊急増援を要請可能です。',
          retreat: { allowed: true, minTurn: 4, minEnemySunk: 2 },
          playerReinforcements: [
            { id: 'fuji', name: '富士', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
            { id: 'kasagi', name: '笠置', code: 'CL', shipType: '防護巡洋艦', size: 3, isCarrier: false }
          ],
          enemyReinforcements: [
            { id: 'borodino', name: 'ボロジノ', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
            { id: 'nakhimov', name: 'ナヒーモフ', code: 'CA', shipType: '装甲巡洋艦', size: 3, isCarrier: false }
          ],
          emergencyReinforce: {
            triggerAliveMax: 2,
            ship: { id: 'shinonome', name: '東雲', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
          }
        },
        {
          number: 3,
          name: '日本海掃討戦・最終決戦',
          briefing: '最終フェーズ（退却不可）！装甲巡洋艦「浅間」と駆逐艦「電」が駆けつけました。バルチック艦隊を完全掃討せよ！',
          retreat: { allowed: false },
          playerReinforcements: [
            { id: 'asama', name: '浅間', code: 'CA', shipType: '装甲巡洋艦', size: 3, isCarrier: false },
            { id: 'inazuma', name: '電', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
          ],
          enemyReinforcements: [
            { id: 'nikolai', name: 'ニコライ1世', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
            { id: 'buiny', name: 'ブイヌイ', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
          ],
          emergencyReinforce: {
            triggerAliveMax: 2,
            ship: { id: 'oboro', name: '朧', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
          }
        }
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
      subtitle: '3フェーズ大西洋決戦・初期レーダー',
      themeClass: 'theme-atlantic',
      difficulty: 'normal',
      summary: 'デンマーク海峡から包囲殲滅戦まで全3フェーズ！フッドを温存するか、増援キングG5世＆ロドニーと決戦せよ。',
      briefing: '1941年5月、北大西洋（全3フェーズ）。第1戦は巡洋戦艦「フッド」と「プリンス・オブ・ウェールズ」で超大型戦艦「ビスマルク」と対峙！傷を負っても戦略退却で温存すれば、第2・第3戦の「キングG5世」「ロドニー」合流戦で優位に戦えます。',
      tags: ['全3フェーズ', '初期レーダー＆魚雷', '戦略退却＆損傷引継'],
      playerFleet: [
        { id: 'hood', name: 'フッド', code: 'BC', shipType: '巡洋戦艦', size: 5, isCarrier: false },
        { id: 'pow', name: 'ウェールズ', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
        { id: 'norfolk', name: 'ノーフォーク', code: 'CA', shipType: '重巡', size: 3, isCarrier: false },
        { id: 'cossack', name: 'コサック', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
      ],
      enemyFleet: [
        { id: 'bismarck', name: 'ビスマルク', code: 'BB', shipType: '超大型戦艦', size: 5, isCarrier: false },
        { id: 'eugen', name: 'P・オイゲン', code: 'CA', shipType: '重巡', size: 4, isCarrier: false },
        { id: 'z23', name: 'Z23', code: 'DD', shipType: '駆逐艦', size: 3, isCarrier: false },
        { id: 'z24', name: 'Z24', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
      ],
      phases: [
        {
          number: 1,
          name: 'デンマーク海峡海戦',
          briefing: '「フッド」を失うな！ビスマルクとP・オイゲンの猛攻をしのぎつつ、4ターン経過または敵1隻撃沈で戦略退却が可能です。',
          retreat: { allowed: true, minTurn: 4, minEnemySunk: 1 },
          playerReinforcements: [],
          enemyReinforcements: [],
          emergencyReinforce: null
        },
        {
          number: 2,
          name: '北大西洋レーダー追跡戦',
          briefing: '戦艦「キングG5世」と重巡「ドーセット」が合流！初期レーダーで霧の中の敵を探知せよ。残存2隻以下で緊急増援「ピオルン」を呼べます。',
          retreat: { allowed: true, minTurn: 4, minEnemySunk: 2 },
          playerReinforcements: [
            { id: 'kgv', name: 'キングG5世', code: 'BB', shipType: '戦艦', size: 5, isCarrier: false },
            { id: 'dorsetshire', name: 'ドーセット', code: 'CA', shipType: '重巡', size: 3, isCarrier: false }
          ],
          enemyReinforcements: [
            { id: 'nurnberg', name: 'ニュルンベルク', code: 'CL', shipType: '軽巡', size: 3, isCarrier: false },
            { id: 'z25', name: 'Z25', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
          ],
          emergencyReinforce: {
            triggerAliveMax: 2,
            ship: { id: 'piorun', name: 'ピオルン', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
          }
        },
        {
          number: 3,
          name: 'ビスマルク包囲殲滅戦',
          briefing: '最終フェーズ（退却不可）！戦艦「ロドニー」と駆逐艦「ズールー」が参戦。超大型戦艦ビスマルクを確実に仕留めよ！',
          retreat: { allowed: false },
          playerReinforcements: [
            { id: 'rodney', name: 'ロドニー', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
            { id: 'zulu', name: 'ズールー', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
          ],
          enemyReinforcements: [
            { id: 'hipper', name: 'ヒッパー', code: 'CA', shipType: '重巡', size: 4, isCarrier: false },
            { id: 'z26', name: 'Z26', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
          ],
          emergencyReinforce: {
            triggerAliveMax: 2,
            ship: { id: 'maori', name: 'マオリ', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
          }
        }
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
      subtitle: '3フェーズ作戦・退却＆増援＆損傷引継',
      themeClass: 'theme-midway',
      difficulty: 'normal',
      summary: '全3フェーズの空母決戦！空母が沈む前に戦略退却で温存し、損傷を引き継ぎつつ増援艦隊と決戦せよ！',
      briefing: '1942年6月、ミッドウェイ沖（全3フェーズ）。生き残った艦は被弾ダメージが応急修理で半減（最低1残る）して次フェーズへ引き継がれ、沈んだ艦は戻りません。「戦略退却」で空母を温存するか、完全勝利ボーナスで修理強化を狙うかは提督の決断次第！第2・第3フェーズでは新艦隊の増援と緊急増援も参戦します。',
      tags: ['全3フェーズ', '戦略退却＆増援', '損傷引き継ぎ'],
      playerFleet: [
        { id: 'akagi', name: '赤城', code: 'CV', shipType: '空母', size: 5, isCarrier: true },
        { id: 'kaga', name: '加賀', code: 'CV', shipType: '空母', size: 4, isCarrier: true },
        { id: 'tone', name: '利根', code: 'CA', shipType: '重巡', size: 3, isCarrier: false },
        { id: 'arashi', name: '嵐', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
      ],
      enemyFleet: [
        { id: 'hornet', name: 'ホーネット', code: 'CV', shipType: '空母', size: 4, isCarrier: true },
        { id: 'astoria', name: 'アストリア', code: 'CA', shipType: '重巡', size: 3, isCarrier: false },
        { id: 'hammann', name: 'ハムマン', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false },
        { id: 'phelps', name: 'フェルプス', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
      ],
      phases: [
        {
          number: 1,
          name: '前哨戦・先制空襲',
          briefing: '敵前衛部隊との接触戦。一定条件（4ターン経過 or 敵1隻撃沈）で「戦略退却」が解禁され、残存空母を温存して次フェーズへ進めます。',
          retreat: { allowed: true, minTurn: 4, minEnemySunk: 1 },
          playerReinforcements: [],
          enemyReinforcements: [],
          emergencyReinforce: null
        },
        {
          number: 2,
          name: '主力決戦・運命の5分間',
          briefing: '空母「飛龍」と軽巡「長良」が増援合流！敵も「エンタープライズ」「ヨークタウン」を投入してきました。残存2隻以下で緊急増援を要請可能です。',
          retreat: { allowed: true, minTurn: 4, minEnemySunk: 2 },
          playerReinforcements: [
            { id: 'hiryu', name: '飛龍', code: 'CV', shipType: '空母', size: 4, isCarrier: true },
            { id: 'nagara', name: '長良', code: 'CL', shipType: '軽巡', size: 3, isCarrier: false }
          ],
          enemyReinforcements: [
            { id: 'enterprise', name: 'エンタープライズ', code: 'CV', shipType: '空母', size: 5, isCarrier: true },
            { id: 'yorktown', name: 'ヨークタウン', code: 'CV', shipType: '空母', size: 4, isCarrier: true },
            { id: 'pensacola', name: 'ペンサコーラ', code: 'CA', shipType: '重巡', size: 3, isCarrier: false }
          ],
          emergencyReinforce: {
            triggerAliveMax: 2,
            ship: { id: 'maikaze', name: '舞風', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
          }
        },
        {
          number: 3,
          name: '最終決戦・飛龍の反撃',
          briefing: '最終フェーズ（退却不可）！戦艦「霧島」と駆逐艦「巻雲」が増援合流しました。残る敵艦隊をすべて撃沈してミッドウェイを制圧せよ！',
          retreat: { allowed: false },
          playerReinforcements: [
            { id: 'kirishima', name: '霧島', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
            { id: 'makigumo', name: '巻雲', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
          ],
          enemyReinforcements: [
            { id: 'portland', name: 'ポートランド', code: 'CA', shipType: '重巡', size: 3, isCarrier: false },
            { id: 'monaghan', name: 'モナハン', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
          ],
          emergencyReinforce: {
            triggerAliveMax: 2,
            ship: { id: 'kazagumo', name: '風雲', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
          }
        }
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
      subtitle: '3フェーズ総合現代戦・ミサイル＆ステルス機',
      themeClass: 'theme-aegis',
      difficulty: 'hard',
      summary: '衛星ソナー・対艦ミサイル・ステルス機が飛び交う全3フェーズ総力戦！精鋭AI相手に制海権を奪え！',
      briefing: '2020年代、外洋海域（全3フェーズ）。衛星ソナー・対艦ミサイル十字5マス・ステルス艦載機を駆使する最終決戦です。第2フェーズでは「かが改」「もがみ」、第3フェーズでは「はぐろ」「じんげい」が増援合流！空母温存と緊急増援の判断が勝敗を分けます。',
      tags: ['全3フェーズ', '精鋭AI', 'ミサイル＆ステルス機'],
      playerFleet: [
        { id: 'izumo_cv', name: 'いずも改', code: 'CV', shipType: '空母', size: 5, isCarrier: true },
        { id: 'maya', name: 'まや', code: 'DDG', shipType: 'イージス艦', size: 4, isCarrier: false },
        { id: 'taigei', name: 'たいげい', code: 'SS', shipType: '潜水艦', size: 3, isCarrier: false },
        { id: 'asahi', name: 'あさひ', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
      ],
      enemyFleet: [
        { id: 'mod_ddg', name: 'イージス駆逐艦', code: 'DDG', shipType: 'イージス艦', size: 4, isCarrier: false },
        { id: 'mod_ssn', name: '攻撃型原潜', code: 'SSN', shipType: '潜水艦', size: 3, isCarrier: false },
        { id: 'mod_cg', name: 'ステルス巡洋艦', code: 'CG', shipType: '巡洋艦', size: 3, isCarrier: false },
        { id: 'mod_ff', name: 'フリゲート', code: 'FFG', shipType: 'フリゲート', size: 2, isCarrier: false }
      ],
      phases: [
        {
          number: 1,
          name: '外洋先制監視・前衛接触戦',
          briefing: '敵前衛部隊との接触戦。衛星ソナーと対艦ミサイルを有効活用し、4ターン経過または敵1隻撃沈で戦略退却が可能です。',
          retreat: { allowed: true, minTurn: 4, minEnemySunk: 1 },
          playerReinforcements: [],
          enemyReinforcements: [],
          emergencyReinforce: null
        },
        {
          number: 2,
          name: '機動艦隊総力戦・空母対決',
          briefing: '空母「かが改」とステルス護衛艦「もがみ」が増援合流！敵も最新鋭空母を投入してきました。残存2隻以下で緊急増援「くまの」を呼べます。',
          retreat: { allowed: true, minTurn: 4, minEnemySunk: 2 },
          playerReinforcements: [
            { id: 'kaga_cv', name: 'かが改', code: 'CV', shipType: '空母', size: 5, isCarrier: true },
            { id: 'mogami', name: 'もがみ', code: 'FFM', shipType: '護衛艦', size: 3, isCarrier: false }
          ],
          enemyReinforcements: [
            { id: 'mod_cv', name: '最新鋭空母', code: 'CVN', shipType: '空母', size: 5, isCarrier: true },
            { id: 'mod_cg2', name: 'イージス巡洋艦', code: 'CG', shipType: '巡洋艦', size: 4, isCarrier: false }
          ],
          emergencyReinforce: {
            triggerAliveMax: 2,
            ship: { id: 'kumano', name: 'くまの', code: 'FFM', shipType: '護衛艦', size: 2, isCarrier: false }
          }
        },
        {
          number: 3,
          name: '制海権最終決戦',
          briefing: '最終フェーズ（退却不可）！イージス艦「はぐろ」と最新鋭潜水艦「じんげい」が駆けつけました。現代海の覇者となれ！',
          retreat: { allowed: false },
          playerReinforcements: [
            { id: 'haguro', name: 'はぐろ', code: 'DDG', shipType: 'イージス艦', size: 4, isCarrier: false },
            { id: 'jingei', name: 'じんげい', code: 'SS', shipType: '潜水艦', size: 3, isCarrier: false }
          ],
          enemyReinforcements: [
            { id: 'mod_ddg2', name: 'ステルス駆逐艦', code: 'DDG', shipType: 'イージス艦', size: 3, isCarrier: false },
            { id: 'mod_ff2', name: 'ミサイルフリゲート', code: 'FFG', shipType: 'フリゲート', size: 2, isCarrier: false }
          ],
          emergencyReinforce: {
            triggerAliveMax: 2,
            ship: { id: 'shiranui', name: 'しらぬい', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
          }
        }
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
    },
    isMultiPhase(sc) {
      return Boolean(sc && Array.isArray(sc.phases) && sc.phases.length > 1);
    },
    getPhase(sc, idx) {
      if (!sc || !Array.isArray(sc.phases) || sc.phases.length === 0) return null;
      return sc.phases[Math.max(0, Math.min(sc.phases.length - 1, idx))] || null;
    }
  };

  global.NAVAL_SCENARIOS = NAVAL_SCENARIOS;
  global.NavalScenarios = NavalScenarios;
})(window);
