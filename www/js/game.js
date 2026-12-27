/* ==========================================================================
   NAVAL COMMAND — Core Game Engine
   ========================================================================== */

(function (global) {
  'use strict';

  const BOARD_SIZE = 10;
  const COL_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

  const FLEET_TEMPLATE = [
    { id: 'carrier', name: '空母', code: 'CVN', size: 5 },
    { id: 'battleship', name: '戦艦', code: 'BB', size: 4 },
    { id: 'cruiser', name: '巡洋艦', code: 'CG', size: 3 },
    { id: 'submarine', name: '潜水艦', code: 'SSN', size: 3 },
    { id: 'destroyer', name: '駆逐艦', code: 'DD', size: 2 }
  ];

  function createEmptyBoard() {
    return Array.from({ length: BOARD_SIZE }, () =>
      Array.from({ length: BOARD_SIZE }, () => ({
        shipId: null,
        hit: false,
        miss: false
      }))
    );
  }

  function createFleet() {
    return FLEET_TEMPLATE.map(tpl => ({
      id: tpl.id,
      name: tpl.name,
      code: tpl.code,
      size: tpl.size,
      placed: false,
      horizontal: true,
      cells: [],
      hits: 0,
      sunk: false
    }));
  }

  function coordLabel(r, c) {
    return `${COL_LABELS[c]}${r + 1}`;
  }

  class NavalGame {
    constructor() {
      this.size = BOARD_SIZE;
      this.ai = new global.NavalAI(BOARD_SIZE);
      this.difficulty = 'normal'; // 'easy' | 'normal' | 'hard'
      this.mode = 'tactical'; // 'tactical' | 'classic'
      this.reset();
    }

    reset() {
      this.phase = 'deploy'; // 'deploy' | 'battle' | 'gameover'
      this.turn = 'player'; // 'player' | 'enemy'
      this.winner = null;
      this.turnCount = 1;
      this.playerShots = 0;
      this.playerHits = 0;

      this.playerBoard = createEmptyBoard();
      this.enemyBoard = createEmptyBoard();
      this.playerShips = createFleet();
      this.enemyShips = createFleet();

      this.sonarAmmo = this.mode === 'tactical' ? 1 : 0;
      this.salvoAmmo = this.mode === 'tactical' ? 1 : 0;
      this.selectedWeapon = 'normal'; // 'normal' | 'sonar' | 'salvo'
      this.sonarMarks = []; // { r, c, count }
      this.lastEnemyShot = null;
    }

    setConfig({ difficulty, mode }) {
      if (difficulty) this.difficulty = difficulty;
      if (mode) this.mode = mode;
      this.reset();
    }

    getShip(fleet, shipId) {
      return fleet.find(s => s.id === shipId) || null;
    }

    getShipCells(size, r, c, horizontal) {
      const cells = [];
      for (let i = 0; i < size; i++) {
        cells.push({
          r: horizontal ? r : r + i,
          c: horizontal ? c + i : c
        });
      }
      return cells;
    }

    canPlaceShip(board, size, r, c, horizontal, ignoreShipId = null) {
      const cells = this.getShipCells(size, r, c, horizontal);
      for (const pos of cells) {
        if (pos.r < 0 || pos.r >= this.size || pos.c < 0 || pos.c >= this.size) {
          return false;
        }
        const existing = board[pos.r][pos.c].shipId;
        if (existing && existing !== ignoreShipId) {
          return false;
        }
      }
      return true;
    }

    _removeShipFromBoard(board, ship) {
      for (const pos of ship.cells) {
        if (board[pos.r][pos.c].shipId === ship.id) {
          board[pos.r][pos.c].shipId = null;
        }
      }
      ship.cells = [];
      ship.placed = false;
    }

    placePlayerShip(shipId, r, c, horizontal) {
      if (this.phase !== 'deploy') return false;
      const ship = this.getShip(this.playerShips, shipId);
      if (!ship) return false;

      if (!this.canPlaceShip(this.playerBoard, ship.size, r, c, horizontal, ship.id)) {
        return false;
      }

      this._removeShipFromBoard(this.playerBoard, ship);
      const cells = this.getShipCells(ship.size, r, c, horizontal);
      for (const pos of cells) {
        this.playerBoard[pos.r][pos.c].shipId = ship.id;
      }
      ship.cells = cells;
      ship.horizontal = horizontal;
      ship.placed = true;
      return true;
    }

    clearPlayerShips() {
      if (this.phase !== 'deploy') return;
      for (const ship of this.playerShips) {
        this._removeShipFromBoard(this.playerBoard, ship);
      }
    }

    _autoPlaceFleet(board, ships) {
      for (const ship of ships) {
        this._removeShipFromBoard(board, ship);
      }

      for (const ship of ships) {
        let placed = false;
        let attempts = 0;
        while (!placed && attempts < 500) {
          attempts++;
          const horizontal = Math.random() < 0.5;
          const r = Math.floor(Math.random() * this.size);
          const c = Math.floor(Math.random() * this.size);
          if (this.canPlaceShip(board, ship.size, r, c, horizontal)) {
            const cells = this.getShipCells(ship.size, r, c, horizontal);
            for (const pos of cells) {
              board[pos.r][pos.c].shipId = ship.id;
            }
            ship.cells = cells;
            ship.horizontal = horizontal;
            ship.placed = true;
            placed = true;
          }
        }
      }
    }

    autoPlacePlayerShips() {
      if (this.phase !== 'deploy') return;
      this._autoPlaceFleet(this.playerBoard, this.playerShips);
    }

    allPlayerShipsPlaced() {
      return this.playerShips.every(s => s.placed);
    }

    startBattle() {
      if (!this.allPlayerShipsPlaced()) return false;
      this._autoPlaceFleet(this.enemyBoard, this.enemyShips);
      this.phase = 'battle';
      this.turn = 'player';
      this.turnCount = 1;
      this.selectedWeapon = 'normal';
      return true;
    }

    _applyShot(board, ships, r, c) {
      if (r < 0 || r >= this.size || c < 0 || c >= this.size) {
        return { valid: false };
      }
      const cell = board[r][c];
      if (cell.hit || cell.miss) {
        return { valid: false };
      }

      if (cell.shipId) {
        cell.hit = true;
        const ship = this.getShip(ships, cell.shipId);
        ship.hits += 1;
        let sunk = false;
        if (ship.hits >= ship.size) {
          ship.sunk = true;
          sunk = true;
        }
        return { valid: true, hit: true, sunk, ship, r, c, coord: coordLabel(r, c) };
      }

      cell.miss = true;
      return { valid: true, hit: false, sunk: false, ship: null, r, c, coord: coordLabel(r, c) };
    }

    _checkAllSunk(ships) {
      return ships.every(s => s.sunk);
    }

    playerFireNormal(r, c) {
      if (this.phase !== 'battle' || this.turn !== 'player') {
        return { ok: false };
      }
      const res = this._applyShot(this.enemyBoard, this.enemyShips, r, c);
      if (!res.valid) return { ok: false };

      this.playerShots += 1;
      if (res.hit) this.playerHits += 1;

      if (this._checkAllSunk(this.enemyShips)) {
        this.phase = 'gameover';
        this.winner = 'player';
      } else {
        this.turn = 'enemy';
      }

      return { ok: true, weapon: 'normal', results: [res] };
    }

    /**
     * ソナー探査（3×3範囲内の敵艦マス数を検知・ターン消費なし）
     */
    playerUseSonar(r, c) {
      if (this.phase !== 'battle' || this.turn !== 'player') return { ok: false };
      if (this.sonarAmmo <= 0) return { ok: false };

      let count = 0;
      const scannedCells = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < this.size && nc >= 0 && nc < this.size) {
            scannedCells.push({ r: nr, c: nc });
            if (this.enemyBoard[nr][nc].shipId) {
              count += 1;
            }
          }
        }
      }

      this.sonarAmmo -= 1;
      this.sonarMarks.push({ r, c, count });
      this.selectedWeapon = 'normal';

      return {
        ok: true,
        weapon: 'sonar',
        r,
        c,
        coord: coordLabel(r, c),
        count,
        scannedCells
      };
    }

    /**
     * 十字一斉射撃（中心＋上下左右の最大5マス同時砲撃）
     */
    playerUseSalvo(r, c) {
      if (this.phase !== 'battle' || this.turn !== 'player') return { ok: false };
      if (this.salvoAmmo <= 0) return { ok: false };

      const targets = [
        [r, c],
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1]
      ];

      const results = [];
      for (const [tr, tc] of targets) {
        const res = this._applyShot(this.enemyBoard, this.enemyShips, tr, tc);
        if (res.valid) {
          this.playerShots += 1;
          if (res.hit) this.playerHits += 1;
          results.push(res);
        }
      }

      if (results.length === 0) return { ok: false };

      this.salvoAmmo -= 1;
      this.selectedWeapon = 'normal';

      if (this._checkAllSunk(this.enemyShips)) {
        this.phase = 'gameover';
        this.winner = 'player';
      } else {
        this.turn = 'enemy';
      }

      return { ok: true, weapon: 'salvo', coord: coordLabel(r, c), results };
    }

    enemyFire() {
      if (this.phase !== 'battle' || this.turn !== 'enemy') {
        return { ok: false };
      }

      const target = this.ai.chooseTarget(this.playerBoard, this.playerShips, this.difficulty);
      if (!target) return { ok: false };

      const res = this._applyShot(this.playerBoard, this.playerShips, target.r, target.c);
      this.lastEnemyShot = { r: target.r, c: target.c };

      if (this._checkAllSunk(this.playerShips)) {
        this.phase = 'gameover';
        this.winner = 'enemy';
      } else {
        this.turn = 'player';
        this.turnCount += 1;
      }

      return { ok: true, result: res };
    }

    getAccuracy() {
      if (this.playerShots === 0) return 0;
      return Math.round((this.playerHits / this.playerShots) * 100);
    }

    getAliveCount(ships) {
      return ships.filter(s => !s.sunk).length;
    }
  }

  global.NavalGame = NavalGame;
  global.NAVAL_COL_LABELS = COL_LABELS;
})(window);
