<?php
// Aggregated counts of free-test opens/completions by test and broadcast code. No personal data.
header('Content-Type: application/json; charset=utf-8');
$f = dirname(__DIR__, 2) . '/private/friends-tests.csv';
if (!is_file($f)) { $f = dirname(__DIR__) . '/.leads/friends-tests.csv'; }
$out = [];
if (is_file($f) && ($fh = fopen($f, 'r'))) {
  while (($r = fgetcsv($fh, 0, ';')) !== false) {
    if (count($r) < 4) continue;
    $k = basename($r[2], '.html') . ' | ' . ($r[3] !== '' ? $r[3] : '-');
    if (!isset($out[$k])) $out[$k] = ['open' => 0, 'done' => 0];
    $out[$k][$r[1] === 'test_done' ? 'done' : 'open']++;
  }
  fclose($fh);
}
ksort($out);
echo json_encode($out, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
