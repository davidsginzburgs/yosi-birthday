<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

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

$gifts = read_json_file($giftsPath, []);
$reservations = read_json_file($reservationsPath, []);

$result = [];

foreach ($gifts as $gift) {
    if (!is_array($gift) || !isset($gift['id'])) {
        continue;
    }

    $id = (string) $gift['id'];
    $reservation = $reservations[$id] ?? null;

    $result[] = [
        'id' => $id,
        'title' => (string) ($gift['title'] ?? ''),
        'price' => isset($gift['price']) ? (float) $gift['price'] : null,
        'currency' => (string) ($gift['currency'] ?? 'RUB'),
        'url' => (string) ($gift['url'] ?? '#'),
        'images' => array_values(array_filter((array) ($gift['images'] ?? []), 'is_string')),
        'need' => isset($gift['need']) ? (float) $gift['need'] : 0,
        'want' => isset($gift['want']) ? (float) $gift['want'] : 0,
        'reserved' => is_array($reservation),
        'reservedBy' => is_array($reservation) ? (string) ($reservation['name'] ?? '') : null,
    ];
}

echo json_encode(['gifts' => $result], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
