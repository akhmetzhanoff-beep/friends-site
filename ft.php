<?php
// Счётчик Friends: принимает события с сайта и дописывает строку в файл. Личные данные не хранит.
require __DIR__.'/fr_inc.php';
header('Cache-Control: no-store');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { http_response_code(204); exit; }
$raw = file_get_contents('php://input', false, null, 0, 4096);
$d = json_decode($raw, true);
if (!is_array($d)) { http_response_code(204); exit; }
$ua = substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 300);
if ($ua === '' || preg_match('/bot|crawl|spider|headless|lighthouse|preview|monitor|curl|python|wget|scrapy/i', $ua)) { http_response_code(204); exit; }
$ev = ['pv','sc','sec','wa','tel','pay','app','out','faq','nav','tm','lead'];
if (!isset($d['e'], $d['sid']) || !in_array($d['e'], $ev, true)) { http_response_code(204); exit; }
$o = ['t' => time()];
foreach (['e','sid','vid','p','ref','src','med','camp','term','mt','gclid','w','h','lang','nw','v','sec','lbl'] as $k) {
  if (isset($d[$k]) && is_scalar($d[$k]) && $d[$k] !== '') $o[$k] = mb_substr((string)$d[$k], 0, 200);
}
if ($o['e'] === 'pv') {
  $o['dev'] = preg_match('/iPad|Tablet/i', $ua) ? 'Планшет' : (preg_match('/Mobi|Android|iPhone/i', $ua) ? 'Телефон' : 'Компьютер');
  $o['os'] = preg_match('/iPhone|iPad|iOS/i', $ua) ? 'iOS' : (preg_match('/Android/i', $ua) ? 'Android' : (preg_match('/Windows/i', $ua) ? 'Windows' : (preg_match('/Mac OS/i', $ua) ? 'macOS' : 'Другое')));
  $o['br'] = preg_match('/YaBrowser/i', $ua) ? 'Яндекс' : (preg_match('/Instagram/i', $ua) ? 'Instagram' : (preg_match('/Edg\//i', $ua) ? 'Edge' : (preg_match('/CriOS|Chrome/i', $ua) ? 'Chrome' : (preg_match('/Safari/i', $ua) ? 'Safari' : 'Другой'))));
  // сеть посетителя храним только как обезличенный отпечаток на сутки, сам адрес не пишем
  $o['ih'] = substr(hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '').date('Ymd').'fr9q'), 0, 10);
}
$dir = fr_dir();
if ($dir) @file_put_contents($dir.'/fr-events.jsonl', json_encode($o, JSON_UNESCAPED_UNICODE)."\n", FILE_APPEND | LOCK_EX);
http_response_code(204);
