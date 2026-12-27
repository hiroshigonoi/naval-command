<?php
/**
 * NAVAL COMMAND — Online Multiplayer Room API
 * Host: https://battleship.aizu-webplan.com/api/room.php
 *
 * 4桁ルームコードによる1対1リアルタイム海戦API（排他ロック・秘匿情報マスク・退出通知対応）。
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Cache-Control: no-store, no-cache, must-revalidate');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

const BOARD_SIZE = 10;
const ROOM_TTL_SECONDS = 21600; // 6時間で古い部屋を自動削除
const DATA_DIR = __DIR__ . '/data';
const COL_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

const FLEET_TEMPLATE = [
    ['id' => 'carrier',    'name' => '空母',   'code' => 'CVN', 'size' => 5],
    ['id' => 'battleship', 'name' => '戦艦',   'code' => 'BB',  'size' => 4],
    ['id' => 'cruiser',    'name' => '巡洋艦', 'code' => 'CG',  'size' => 3],
    ['id' => 'submarine',  'name' => '潜水艦', 'code' => 'SSN', 'size' => 3],
    ['id' => 'destroyer',  'name' => '駆逐艦', 'code' => 'DD',  'size' => 2],
];

function respond(array $payload, int $status = 200): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readInput(): array {
    $raw = file_get_contents('php://input');
    if (is_string($raw) && trim($raw) !== '') {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) {
            return $decoded;
        }
    }
    return array_merge($_GET, $_POST);
}

function ensureDataDir(): void {
    if (!is_dir(DATA_DIR)) {
        @mkdir(DATA_DIR, 0755, true);
    }
    $htaccess = DATA_DIR . '/.htaccess';
    if (!file_exists($htaccess)) {
        @file_put_contents($htaccess, "Require all denied\nDeny from all\n");
    }
}

function cleanupOldRooms(): void {
    if (!is_dir(DATA_DIR)) return;
    $now = time();
    $files = @glob(DATA_DIR . '/room_*.json');
    if (!is_array($files)) return;
    foreach ($files as $file) {
        $mtime = @filemtime($file);
        if ($mtime !== false && ($now - $mtime) > ROOM_TTL_SECONDS) {
            @unlink($file);
        }
    }
}

function sanitizeCode(string $code): string {
    $digits = preg_replace('/[^0-9]/', '', $code);
    return (is_string($digits) && strlen($digits) === 4) ? $digits : '';
}

function roomFilePath(string $code): string {
    return DATA_DIR . '/room_' . $code . '.json';
}

function createEmptyBoard(): array {
    $board = [];
    for ($r = 0; $r < BOARD_SIZE; $r++) {
        $row = [];
        for ($c = 0; $c < BOARD_SIZE; $c++) {
            $row[] = ['shipId' => null, 'hit' => false, 'miss' => false];
        }
        $board[] = $row;
    }
    return $board;
}

function createPlayerState(string $mode, string $token): array {
    return [
        'token' => $token,
        'ready' => false,
        'board' => createEmptyBoard(),
        'ships' => [],
        'shots' => 0,
        'hits' => 0,
        'sonarAmmo' => ($mode === 'tactical') ? 1 : 0,
        'salvoAmmo' => ($mode === 'tactical') ? 1 : 0,
        'sonarMarks' => [],
        'lastIncomingShot' => null,
    ];
}

function coordLabel(int $r, int $c): string {
    return COL_LABELS[$c] . ($r + 1);
}

function validateAndBuildFleet(array $shipsInput): ?array {
    $expected = [];
    foreach (FLEET_TEMPLATE as $tpl) {
        $expected[$tpl['id']] = $tpl;
    }

    if (count($shipsInput) !== count($expected)) {
        return null;
    }

    $board = createEmptyBoard();
    $ships = [];
    $seenIds = [];

    foreach ($shipsInput as $s) {
        if (!is_array($s) || !isset($s['id']) || !is_string($s['id']) || !isset($expected[$s['id']])) {
            return null;
        }
        $id = $s['id'];
        if (isset($seenIds[$id])) {
            return null;
        }
        $seenIds[$id] = true;
        $tpl = $expected[$id];
        $cells = $s['cells'] ?? null;
        if (!is_array($cells) || count($cells) !== $tpl['size']) {
            return null;
        }

        $normCells = [];
        foreach ($cells as $pos) {
            if (!is_array($pos) || !isset($pos['r'], $pos['c']) || !is_numeric($pos['r']) || !is_numeric($pos['c'])) {
                return null;
            }
            $r = (int)$pos['r'];
            $c = (int)$pos['c'];
            if ($r < 0 || $r >= BOARD_SIZE || $c < 0 || $c >= BOARD_SIZE) {
                return null;
            }
            if ($board[$r][$c]['shipId'] !== null) {
                return null;
            }
            $board[$r][$c]['shipId'] = $id;
            $normCells[] = ['r' => $r, 'c' => $c];
        }

        $rows = array_column($normCells, 'r');
        $cols = array_column($normCells, 'c');
        $sameRow = count(array_unique($rows)) === 1;
        $sameCol = count(array_unique($cols)) === 1;
        if (!$sameRow && !$sameCol) {
            return null;
        }
        $line = $sameRow ? $cols : $rows;
        sort($line);
        for ($i = 1; $i < count($line); $i++) {
            if ($line[$i] !== $line[$i - 1] + 1) {
                return null;
            }
        }

        $ships[] = [
            'id' => $id,
            'name' => $tpl['name'],
            'code' => $tpl['code'],
            'size' => $tpl['size'],
            'placed' => true,
            'horizontal' => $sameRow,
            'cells' => $normCells,
            'hits' => 0,
            'sunk' => false,
        ];
    }

    return ['board' => $board, 'ships' => $ships];
}

function identifyRole(array $room, string $token): ?string {
    if ($token === '') return null;
    if (!empty($room['players']['p1']['token']) && hash_equals($room['players']['p1']['token'], $token)) {
        return 'p1';
    }
    if (!empty($room['players']['p2']['token']) && hash_equals($room['players']['p2']['token'], $token)) {
        return 'p2';
    }
    return null;
}

function buildMaskedOpponentBoard(array $oppBoard, array $oppShips, bool $revealAll): array {
    $sunkIds = [];
    foreach ($oppShips as $s) {
        if (!empty($s['sunk'])) {
            $sunkIds[$s['id']] = true;
        }
    }

    $masked = [];
    for ($r = 0; $r < BOARD_SIZE; $r++) {
        $row = [];
        for ($c = 0; $c < BOARD_SIZE; $c++) {
            $cell = $oppBoard[$r][$c];
            $shipId = $cell['shipId'];
            $visibleShipId = null;
            if ($shipId !== null && ($revealAll || isset($sunkIds[$shipId]))) {
                $visibleShipId = $shipId;
            }
            $row[] = [
                'shipId' => $visibleShipId,
                'hit' => (bool)$cell['hit'],
                'miss' => (bool)$cell['miss'],
            ];
        }
        $masked[] = $row;
    }
    return $masked;
}

function buildMaskedOpponentShips(array $oppShips): array {
    if (empty($oppShips)) {
        $default = [];
        foreach (FLEET_TEMPLATE as $tpl) {
            $default[] = [
                'id' => $tpl['id'],
                'name' => $tpl['name'],
                'code' => $tpl['code'],
                'size' => $tpl['size'],
                'sunk' => false,
            ];
        }
        return $default;
    }

    $out = [];
    foreach ($oppShips as $s) {
        $out[] = [
            'id' => $s['id'],
            'name' => $s['name'],
            'code' => $s['code'],
            'size' => $s['size'],
            'sunk' => (bool)$s['sunk'],
        ];
    }
    return $out;
}

function buildClientView(array $room, string $role): array {
    $oppRole = ($role === 'p1') ? 'p2' : 'p1';
    $me = $room['players'][$role];
    $opp = $room['players'][$oppRole] ?? null;
    $revealAll = ($room['phase'] === 'gameover');

    $oppBoard = $opp ? buildMaskedOpponentBoard($opp['board'], $opp['ships'], $revealAll) : createEmptyBoard();
    $oppShips = $opp ? buildMaskedOpponentShips($opp['ships']) : buildMaskedOpponentShips([]);

    // 相手のソナー探査座標・反応数は相手に秘匿する
    $lastEvent = $room['lastEvent'] ?? null;
    if (is_array($lastEvent) && ($lastEvent['type'] ?? '') === 'sonar' && ($lastEvent['actor'] ?? '') !== $role) {
        $lastEvent = [
            'seq' => $lastEvent['seq'] ?? $room['seq'],
            'actor' => $lastEvent['actor'],
            'type' => 'sonar',
            'message' => '対戦相手がソナー探査を実行しました！',
        ];
    }

    return [
        'ok' => true,
        'code' => $room['code'],
        'role' => $role,
        'mode' => $room['mode'],
        'phase' => $room['phase'], // waiting | deploy | battle | gameover | abandoned
        'turn' => $room['turn'],   // p1 | p2
        'isMyTurn' => ($room['phase'] === 'battle' && $room['turn'] === $role),
        'winner' => $room['winner'],
        'turnCount' => $room['turnCount'],
        'seq' => $room['seq'],
        'opponentJoined' => ($opp !== null),
        'myReady' => (bool)$me['ready'],
        'opponentReady' => $opp ? (bool)$opp['ready'] : false,
        'myBoard' => $me['board'],
        'myShips' => $me['ships'],
        'opponentBoard' => $oppBoard,
        'opponentShips' => $oppShips,
        'myShots' => $me['shots'],
        'myHits' => $me['hits'],
        'sonarAmmo' => $me['sonarAmmo'],
        'salvoAmmo' => $me['salvoAmmo'],
        'sonarMarks' => $me['sonarMarks'],
        'lastIncomingShot' => $me['lastIncomingShot'],
        'lastEvent' => $lastEvent,
    ];
}

/**
 * 単一排他ロック内で読み取り・更新・保存・応答ビュー生成まで完結させる。
 */
function withRoomLock(string $code, callable $fn): void {
    $path = roomFilePath($code);
    if (!file_exists($path)) {
        respond(['ok' => false, 'code_error' => 'not_found', 'error' => '指定されたルーム番号が見つかりません。'], 404);
    }
    $fp = @fopen($path, 'c+');
    if (!$fp) {
        respond(['ok' => false, 'error' => 'ルームデータを開けませんでした。'], 500);
    }
    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        respond(['ok' => false, 'error' => 'ルームロックに失敗しました。'], 500);
    }

    rewind($fp);
    $raw = stream_get_contents($fp);
    $room = is_string($raw) ? json_decode($raw, true) : null;
    if (!is_array($room)) {
        flock($fp, LOCK_UN);
        fclose($fp);
        respond(['ok' => false, 'error' => 'ルームデータが破損しています。'], 500);
    }

    $result = $fn($room);
    $deleteFile = !empty($result['delete']);

    if (!$deleteFile && !empty($result['save'])) {
        $room['updatedAt'] = time();
        $room['seq'] = ($room['seq'] ?? 0) + 1;
        if (isset($room['lastEvent']) && is_array($room['lastEvent'])) {
            $room['lastEvent']['seq'] = $room['seq'];
        }
        rewind($fp);
        ftruncate($fp, 0);
        fwrite($fp, json_encode($room, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
        fflush($fp);
    }

    $status = $result['status'] ?? 200;
    if (isset($result['response'])) {
        $payload = $result['response'];
    } elseif (isset($result['role'])) {
        $payload = buildClientView($room, $result['role']);
        if (isset($result['extra']) && is_array($result['extra'])) {
            $payload = array_merge($payload, $result['extra']);
        }
    } else {
        $payload = ['ok' => true];
    }

    flock($fp, LOCK_UN);
    fclose($fp);

    if ($deleteFile) {
        @unlink($path);
    }

    respond($payload, $status);
}

function applyShotToOpponent(array &$opp, int $r, int $c): array {
    if ($r < 0 || $r >= BOARD_SIZE || $c < 0 || $c >= BOARD_SIZE) {
        return ['valid' => false];
    }
    $cell = &$opp['board'][$r][$c];
    if ($cell['hit'] || $cell['miss']) {
        return ['valid' => false];
    }

    if ($cell['shipId'] !== null) {
        $cell['hit'] = true;
        $shipName = '';
        $sunk = false;
        foreach ($opp['ships'] as &$ship) {
            if ($ship['id'] === $cell['shipId']) {
                $ship['hits'] += 1;
                $shipName = $ship['name'];
                if ($ship['hits'] >= $ship['size']) {
                    $ship['sunk'] = true;
                    $sunk = true;
                }
                break;
            }
        }
        unset($ship);
        return ['valid' => true, 'hit' => true, 'sunk' => $sunk, 'shipName' => $shipName, 'r' => $r, 'c' => $c, 'coord' => coordLabel($r, $c)];
    }

    $cell['miss'] = true;
    return ['valid' => true, 'hit' => false, 'sunk' => false, 'shipName' => '', 'r' => $r, 'c' => $c, 'coord' => coordLabel($r, $c)];
}

function allShipsSunk(array $ships): bool {
    if (empty($ships)) return false;
    foreach ($ships as $s) {
        if (empty($s['sunk'])) return false;
    }
    return true;
}

ensureDataDir();
if (mt_rand(1, 20) === 1) {
    cleanupOldRooms();
}

$input = readInput();
$action = is_string($input['action'] ?? null) ? $input['action'] : (is_string($_GET['action'] ?? null) ? $_GET['action'] : '');

if ($action === 'ping') {
    respond(['ok' => true, 'service' => 'naval-command-online', 'time' => time()]);
}

if ($action === 'create') {
    $mode = (($input['mode'] ?? 'tactical') === 'classic') ? 'classic' : 'tactical';
    $token = bin2hex(random_bytes(16));
    $fp = null;
    $code = '';

    // fopen(..., 'x') による排他的新規作成で TOCTOU 衝突・既存ルーム上書きを完全防止
    for ($attempt = 0; $attempt < 60; $attempt++) {
        if ($attempt === 30) {
            cleanupOldRooms();
        }
        $candidate = (string)random_int(1000, 9999);
        $handle = @fopen(roomFilePath($candidate), 'x');
        if ($handle !== false) {
            $fp = $handle;
            $code = $candidate;
            break;
        }
    }

    if ($fp === null) {
        respond(['ok' => false, 'error' => '空きルームの作成に失敗しました。少し待って再試行してください。'], 503);
    }

    $room = [
        'code' => $code,
        'mode' => $mode,
        'phase' => 'waiting',
        'turn' => 'p1',
        'winner' => null,
        'turnCount' => 1,
        'seq' => 1,
        'createdAt' => time(),
        'updatedAt' => time(),
        'players' => [
            'p1' => createPlayerState($mode, $token),
            'p2' => null,
        ],
        'lastEvent' => [
            'seq' => 1,
            'actor' => 'system',
            'type' => 'created',
            'message' => "ルーム {$code} を作成しました。相手の参加を待っています。",
        ],
    ];

    flock($fp, LOCK_EX);
    fwrite($fp, json_encode($room, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);

    $view = buildClientView($room, 'p1');
    $view['token'] = $token;
    respond($view);
}

$code = sanitizeCode(is_string($input['code'] ?? null) ? $input['code'] : '');
if ($code === '') {
    respond(['ok' => false, 'error' => '4桁のルーム番号を指定してください。'], 400);
}

if ($action === 'join') {
    withRoomLock($code, function (array &$room) {
        if ($room['phase'] === 'abandoned') {
            return ['save' => false, 'response' => ['ok' => false, 'error' => 'このルームはすでに終了しています。'], 'status' => 410];
        }
        if ($room['players']['p2'] !== null) {
            return ['save' => false, 'response' => ['ok' => false, 'error' => 'このルームはすでに満員です。'], 'status' => 409];
        }
        $token = bin2hex(random_bytes(16));
        $room['players']['p2'] = createPlayerState($room['mode'], $token);
        $room['phase'] = 'deploy';
        $room['lastEvent'] = [
            'actor' => 'p2',
            'type' => 'joined',
            'message' => '対戦相手が参加しました！艦隊を配置して「準備完了」を押してください。',
        ];
        return ['save' => true, 'role' => 'p2', 'extra' => ['token' => $token]];
    });
}

$token = is_string($input['token'] ?? null) ? $input['token'] : '';

if ($action === 'state') {
    withRoomLock($code, function (array &$room) use ($token) {
        $role = identifyRole($room, $token);
        if ($role === null) {
            return ['save' => false, 'response' => ['ok' => false, 'code_error' => 'auth', 'error' => '認証エラーです。'], 'status' => 403];
        }
        return ['save' => false, 'role' => $role];
    });
}

if ($action === 'leave') {
    withRoomLock($code, function (array &$room) use ($token) {
        $role = identifyRole($room, $token);
        if ($role === null) {
            return ['save' => false, 'response' => ['ok' => false, 'error' => '認証エラーです。'], 'status' => 403];
        }
        // まだ相手が参加していない待機中ならルーム自体を削除
        if ($room['phase'] === 'waiting' && $room['players']['p2'] === null) {
            return ['save' => false, 'delete' => true, 'response' => ['ok' => true, 'left' => true]];
        }
        $room['phase'] = 'abandoned';
        $room['lastEvent'] = [
            'actor' => $role,
            'type' => 'left',
            'message' => '対戦相手がルームから退出しました。',
        ];
        return ['save' => true, 'response' => ['ok' => true, 'left' => true]];
    });
}

if ($action === 'ready') {
    $shipsInput = $input['ships'] ?? null;
    if (!is_array($shipsInput)) {
        respond(['ok' => false, 'error' => '艦隊配置データが不正です。'], 400);
    }
    $built = validateAndBuildFleet($shipsInput);
    if ($built === null) {
        respond(['ok' => false, 'error' => '艦隊の配置ルールに違反しています。'], 400);
    }

    withRoomLock($code, function (array &$room) use ($token, $built) {
        $role = identifyRole($room, $token);
        if ($role === null) {
            return ['save' => false, 'response' => ['ok' => false, 'error' => '認証エラーです。'], 'status' => 403];
        }
        if ($room['phase'] !== 'deploy' && $room['phase'] !== 'waiting') {
            return ['save' => false, 'response' => ['ok' => false, 'error' => '現在は配置フェーズではありません。'], 'status' => 400];
        }

        $room['players'][$role]['board'] = $built['board'];
        $room['players'][$role]['ships'] = $built['ships'];
        $room['players'][$role]['ready'] = true;

        $p1Ready = !empty($room['players']['p1']['ready']);
        $p2Ready = !empty($room['players']['p2']['ready']);

        if ($p1Ready && $p2Ready) {
            $room['phase'] = 'battle';
            $room['turn'] = 'p1';
            $room['turnCount'] = 1;
            $room['lastEvent'] = [
                'actor' => 'system',
                'type' => 'battle_start',
                'message' => '両軍準備完了！作戦開始！先攻（ホスト）から砲撃してください。',
            ];
        } else {
            $room['lastEvent'] = [
                'actor' => $role,
                'type' => 'ready',
                'message' => '艦隊配置を完了しました。相手の準備完了を待っています…',
            ];
        }

        return ['save' => true, 'role' => $role];
    });
}

if ($action === 'fire') {
    $weapon = is_string($input['weapon'] ?? null) ? $input['weapon'] : 'normal';
    $r = (isset($input['r']) && is_numeric($input['r'])) ? (int)$input['r'] : -1;
    $c = (isset($input['c']) && is_numeric($input['c'])) ? (int)$input['c'] : -1;
    if ($r < 0 || $r >= BOARD_SIZE || $c < 0 || $c >= BOARD_SIZE) {
        respond(['ok' => false, 'error' => '座標が範囲外です。'], 400);
    }

    withRoomLock($code, function (array &$room) use ($token, $weapon, $r, $c) {
        $role = identifyRole($room, $token);
        if ($role === null) {
            return ['save' => false, 'response' => ['ok' => false, 'error' => '認証エラーです。'], 'status' => 403];
        }
        if ($room['phase'] !== 'battle' || $room['turn'] !== $role) {
            return ['save' => false, 'response' => ['ok' => false, 'error' => '現在はあなたのターンではありません。'], 'status' => 409];
        }

        $oppRole = ($role === 'p1') ? 'p2' : 'p1';
        $me = &$room['players'][$role];
        $opp = &$room['players'][$oppRole];

        if ($weapon === 'sonar') {
            if ($room['mode'] !== 'tactical' || $me['sonarAmmo'] <= 0) {
                return ['save' => false, 'response' => ['ok' => false, 'error' => 'ソナー探査は使用できません。'], 'status' => 400];
            }
            $count = 0;
            for ($dr = -1; $dr <= 1; $dr++) {
                for ($dc = -1; $dc <= 1; $dc++) {
                    $nr = $r + $dr;
                    $nc = $c + $dc;
                    if ($nr >= 0 && $nr < BOARD_SIZE && $nc >= 0 && $nc < BOARD_SIZE) {
                        if ($opp['board'][$nr][$nc]['shipId'] !== null) {
                            $count++;
                        }
                    }
                }
            }
            $me['sonarAmmo'] -= 1;
            $me['sonarMarks'][] = ['r' => $r, 'c' => $c, 'count' => $count];
            $coord = coordLabel($r, $c);
            $room['lastEvent'] = [
                'actor' => $role,
                'type' => 'sonar',
                'coord' => $coord,
                'count' => $count,
                'message' => "ソナー探査 [{$coord}周辺3×3] 実施（反応 {$count} マス）",
            ];
            return ['save' => true, 'role' => $role];
        }

        if ($weapon === 'salvo') {
            if ($room['mode'] !== 'tactical' || $me['salvoAmmo'] <= 0) {
                return ['save' => false, 'response' => ['ok' => false, 'error' => '十字一斉射撃は使用できません。'], 'status' => 400];
            }
            $targets = [[$r, $c], [$r - 1, $c], [$r + 1, $c], [$r, $c - 1], [$r, $c + 1]];
            $results = [];
            foreach ($targets as [$tr, $tc]) {
                $shot = applyShotToOpponent($opp, $tr, $tc);
                if ($shot['valid']) {
                    $me['shots'] += 1;
                    if ($shot['hit']) $me['hits'] += 1;
                    $results[] = $shot;
                }
            }
            if (empty($results)) {
                return ['save' => false, 'response' => ['ok' => false, 'error' => '有効な未攻撃マスがありません。'], 'status' => 400];
            }
            $me['salvoAmmo'] -= 1;
            $opp['lastIncomingShot'] = ['r' => $r, 'c' => $c];
        } else {
            $shot = applyShotToOpponent($opp, $r, $c);
            if (!$shot['valid']) {
                return ['save' => false, 'response' => ['ok' => false, 'error' => 'そのマスはすでに砲撃済みです。'], 'status' => 400];
            }
            $me['shots'] += 1;
            if ($shot['hit']) $me['hits'] += 1;
            $results = [$shot];
            $opp['lastIncomingShot'] = ['r' => $r, 'c' => $c];
        }

        $hits = array_values(array_filter($results, fn($x) => $x['hit']));
        $sunkNames = array_values(array_map(fn($x) => $x['shipName'], array_filter($results, fn($x) => $x['sunk'])));
        $coord = coordLabel($r, $c);

        if (allShipsSunk($opp['ships'])) {
            $room['phase'] = 'gameover';
            $room['winner'] = $role;
        } else {
            $room['turn'] = $oppRole;
            if ($oppRole === 'p1') {
                $room['turnCount'] += 1;
            }
        }

        $room['lastEvent'] = [
            'actor' => $role,
            'type' => !empty($sunkNames) ? 'sunk' : (!empty($hits) ? 'hit' : 'miss'),
            'weapon' => $weapon,
            'coord' => $coord,
            'hitCount' => count($hits),
            'shotCount' => count($results),
            'sunkNames' => $sunkNames,
        ];

        return ['save' => true, 'role' => $role];
    });
}

if ($action === 'rematch') {
    withRoomLock($code, function (array &$room) use ($token) {
        $role = identifyRole($room, $token);
        if ($role === null) {
            return ['save' => false, 'response' => ['ok' => false, 'error' => '認証エラーです。'], 'status' => 403];
        }
        // 終局時のみ再戦を許可（対戦中リセット・同時押し二重リセットを防止）
        if ($room['phase'] !== 'gameover') {
            return ['save' => false, 'role' => $role];
        }
        $p1Token = $room['players']['p1']['token'];
        $p2Token = $room['players']['p2']['token'] ?? null;
        $room['players']['p1'] = createPlayerState($room['mode'], $p1Token);
        $room['players']['p2'] = $p2Token ? createPlayerState($room['mode'], $p2Token) : null;
        $room['phase'] = $p2Token ? 'deploy' : 'waiting';
        $room['turn'] = 'p1';
        $room['winner'] = null;
        $room['turnCount'] = 1;
        $room['lastEvent'] = [
            'actor' => $role,
            'type' => 'rematch',
            'message' => '再戦を開始しました！艦隊を再配置して「準備完了」を押してください。',
        ];
        return ['save' => true, 'role' => $role];
    });
}

respond(['ok' => false, 'error' => '不明なアクションです。'], 400);
