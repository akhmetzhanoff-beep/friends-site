<?php
// Общая часть счётчика Friends: папка для событий лежит вне сайта (private), как у заявок.
date_default_timezone_set('Asia/Almaty');
function fr_dir() {
  $a = dirname(__DIR__).'/private';
  if (is_dir($a) || @mkdir($a, 0750, true)) { if (is_writable($a)) return $a; }
  $b = __DIR__.'/.fr';
  if (!is_dir($b)) { @mkdir($b, 0750); }
  if (is_dir($b)) { if (!file_exists($b.'/.htaccess')) @file_put_contents($b.'/.htaccess', "Require all denied\nDeny from all\n"); return $b; }
  return null;
}
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'fr_inc.php') { http_response_code(404); exit; }
