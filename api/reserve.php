<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Метод не поддерживается'], JSON_UNESCAPED_UNICODE);
    exit;
}

$dataDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'data';
$giftsPath = $dataDir . DIRECTORY_SEPARATOR . 'gifts.json';
$reservationsPath = $dataDir . DIRECTORY_SEPARATOR . 'reservations.json';

function read_json_file(string $path, $fallback)
{
    if (!is_file($path)) {
        return $fallback;
    }

    $raw = file_get_contents($path);
    if ($raw === false || $raw === '') {
        return $fallback;
    }

    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : $fallback;
}

function respond_error(int $status, string $message): void
{
    http_response_code($status);
    echo json_encode(['error' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

$rawBody = file_get_contents('php://input');
$body = json_decode($rawBody ?: '', true);

if (!is_array($body)) {
    respond_error(400, 'Некорректный запрос');
}

$giftId = isset($body['giftId']) ? trim((string) $body['giftId']) : '';
$name = isset($body['name']) ? trim((string) $body['name']) : '';

if ($giftId === '' || $name === '') {
    respond_error(400, 'Укажите подарок и имя');
}

if (mb_strlen($name) < 2) {
    respond_error(400, 'Введите имя (минимум 2 символа)');
}

if (mb_strlen($name) > 40) {
    respond_error(400, 'Имя слишком длинное');
}

$gifts = read_json_file($giftsPath, []);
$giftExists = false;

foreach ($gifts as $gift) {
    if (is_array($gift) && isset($gift['id']) && (string) $gift['id'] === $giftId) {
        $giftExists = true;
        break;
    }
}

if (!$giftExists) {
    respond_error(404, 'Подарок не найден');
}

$lock = fopen($reservationsPath, 'c+');
if ($lock === false) {
    respond_error(500, 'Не удалось открыть файл броней');
}

if (!flock($lock, LOCK_EX)) {
    fclose($lock);
    respond_error(500, 'Не удалось заблокировать файл броней');
}

$currentRaw = stream_get_contents($lock);
$reservations = [];

if (is_string($currentRaw) && $currentRaw !== '') {
    $decoded = json_decode($currentRaw, true);
    if (is_array($decoded)) {
        $reservations = $decoded;
    }
}

if (isset($reservations[$giftId])) {
    flock($lock, LOCK_UN);
    fclose($lock);
    respond_error(409, 'Этот подарок уже забронирован');
}

$reservation = [
    'name' => $name,
    'reservedAt' => gmdate('c'),
];

$reservations[$giftId] = $reservation;
$payload = json_encode($reservations, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . PHP_EOL;

ftruncate($lock, 0);
rewind($lock);
fwrite($lock, $payload);
fflush($lock);
flock($lock, LOCK_UN);
fclose($lock);

echo json_encode(
    [
        'ok' => true,
        'reservation' => $reservation,
    ],
    JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
);
