/* ==========================================================================
   NAVAL COMMAND — 3-Tier Tactical AI (Easy / Normal / Hard)
   ========================================================================== */

(function (global) {
  'use strict';

  const DIRS = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ];

  class NavalAI {
    constructor(boardSize) {
      this.size = boardSize || 10;
    }

    chooseTarget(playerBoard, playerShips, difficulty) {
      const available = [];
      for (let r = 0; r < this.size; r++) {
        for (let c = 0; c < this.size; c++) {
          const cell = playerBoard[r][c];
          if (!cell.hit && !cell.miss) {
            available.push({ r, c });
          }
        }
      }
      if (available.length === 0) return null;

      if (difficulty === 'easy') {
        return this._pickRandom(available);
      }

      if (difficulty === 'normal') {
        return this._chooseNormal(playerBoard, playerShips, available);
      }

      return this._chooseHard(playerBoard, playerShips, available);
    }

    _pickRandom(list) {
      return list[Math.floor(Math.random() * list.length)];
    }

    _getActiveHits(board, ships) {
      const sunkIds = new Set(ships.filter(s => s.sunk).map(s => s.id));
      const activeHits = [];
      for (let r = 0; r < this.size; r++) {
        for (let c = 0; c < this.size; c++) {
          const cell = board[r][c];
          if (cell.hit && !cell.preDamaged && cell.shipId && !sunkIds.has(cell.shipId)) {
            activeHits.push({ r, c });
          }
        }
      }
      return activeHits;
    }

    _inBounds(r, c) {
      return r >= 0 && r < this.size && c >= 0 && c < this.size;
    }

    _isUntouched(board, r, c) {
      return this._inBounds(r, c) && !board[r][c].hit && !board[r][c].miss;
    }

    /**
     * 標準AI（ハント＆ターゲット）
     * 未撃沈の命中マスがあれば、直線上（2マス以上連続している場合）または隣接4方向を優先攻撃。
     */
    _chooseNormal(board, ships, available) {
      const activeHits = this._getActiveHits(board, ships);
      if (activeHits.length > 0) {
        const hitSet = new Set(activeHits.map(h => `${h.r},${h.c}`));
        const lineCandidates = [];
        const adjCandidates = [];

        for (const h of activeHits) {
          // 縦または横に連続している命中があればその延長線上を最優先
          const horizNeighbor = hitSet.has(`${h.r},${h.c - 1}`) || hitSet.has(`${h.r},${h.c + 1}`);
          const vertNeighbor = hitSet.has(`${h.r - 1},${h.c}`) || hitSet.has(`${h.r + 1},${h.c}`);

          if (horizNeighbor) {
            if (this._isUntouched(board, h.r, h.c - 1)) lineCandidates.push({ r: h.r, c: h.c - 1 });
            if (this._isUntouched(board, h.r, h.c + 1)) lineCandidates.push({ r: h.r, c: h.c + 1 });
          }
          if (vertNeighbor) {
            if (this._isUntouched(board, h.r - 1, h.c)) lineCandidates.push({ r: h.r - 1, c: h.c });
            if (this._isUntouched(board, h.r + 1, h.c)) lineCandidates.push({ r: h.r + 1, c: h.c });
          }

          for (const [dr, dc] of DIRS) {
            const nr = h.r + dr;
            const nc = h.c + dc;
            if (this._isUntouched(board, nr, nc)) {
              adjCandidates.push({ r: nr, c: nc });
            }
          }
        }

        if (lineCandidates.length > 0) return this._pickRandom(lineCandidates);
        if (adjCandidates.length > 0) return this._pickRandom(adjCandidates);
      }

      // 探索フェーズは市松模様（チェッカーボード）を優先して効率化
      const parity = available.filter(pos => (pos.r + pos.c) % 2 === 0);
      return parity.length > 0 ? this._pickRandom(parity) : this._pickRandom(available);
    }

    /**
     * 精鋭AI（確率密度ヒートマップ）
     * 残存艦のすべての配置可能パターンを集計し、未撃沈の命中マスを含む配置に高い重みを付与。
     */
    _chooseHard(board, ships, available) {
      const size = this.size;
      const heat = Array.from({ length: size }, () => Array(size).fill(0));
      const sunkIds = new Set(ships.filter(s => s.sunk).map(s => s.id));
      const remainingShips = ships.filter(s => !s.sunk);
      const activeHits = this._getActiveHits(board, ships);
      const activeHitSet = new Set(activeHits.map(h => `${h.r},${h.c}`));

      const isBlocked = (r, c) => {
        const cell = board[r][c];
        if (cell.miss) return true;
        if (cell.hit && cell.shipId && sunkIds.has(cell.shipId)) return true;
        return false;
      };

      for (const ship of remainingShips) {
        const len = ship.size;

        // 横置きスキャン
        for (let r = 0; r < size; r++) {
          for (let c = 0; c <= size - len; c++) {
            let valid = true;
            let hitOverlap = 0;
            for (let k = 0; k < len; k++) {
              if (isBlocked(r, c + k)) {
                valid = false;
                break;
              }
              if (activeHitSet.has(`${r},${c + k}`)) hitOverlap++;
            }
            if (!valid) continue;
            const weight = hitOverlap > 0 ? 1 + hitOverlap * 28 : 1;
            for (let k = 0; k < len; k++) {
              if (!board[r][c + k].hit && !board[r][c + k].miss) {
                heat[r][c + k] += weight;
              }
            }
          }
        }

        // 縦置きスキャン
        for (let r = 0; r <= size - len; r++) {
          for (let c = 0; c < size; c++) {
            let valid = true;
            let hitOverlap = 0;
            for (let k = 0; k < len; k++) {
              if (isBlocked(r + k, c)) {
                valid = false;
                break;
              }
              if (activeHitSet.has(`${r + k},${c}`)) hitOverlap++;
            }
            if (!valid) continue;
            const weight = hitOverlap > 0 ? 1 + hitOverlap * 28 : 1;
            for (let k = 0; k < len; k++) {
              if (!board[r + k][c].hit && !board[r + k][c].miss) {
                heat[r + k][c] += weight;
              }
            }
          }
        }
      }

      // 探索フェーズでターゲットがない場合、市松パリティにわずかなボーナス
      if (activeHits.length === 0) {
        for (const pos of available) {
          if ((pos.r + pos.c) % 2 === 0) {
            heat[pos.r][pos.c] *= 1.15;
          }
        }
      }

      let maxScore = -1;
      let best = [];
      for (const pos of available) {
        const score = heat[pos.r][pos.c];
        if (score > maxScore) {
          maxScore = score;
          best = [pos];
        } else if (score === maxScore) {
          best.push(pos);
        }
      }

      return best.length > 0 ? this._pickRandom(best) : this._pickRandom(available);
    }
  }

  global.NavalAI = NavalAI;
})(window);
