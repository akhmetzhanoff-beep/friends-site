<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'money.php' || !isset($MONEY_NAME)) { http_response_code(404); exit; }
// Блок «Заявки и продажи»: сотрудники вносят заявки и оплаты прямо на странице статистики,
// а цена заявки, цена клиента и окупаемость рекламы пересчитываются сразу.
// Перед подключением задать: $MONEY_DIR (папка вне сайта), $MONEY_NAME (короткое имя проекта),
// $MONEY_ST (статусы воронки, последний перед «Отказ» считается оплатой).
if (!isset($MONEY_ST)) $MONEY_ST = ['new'=>'Заявка','work'=>'В работе','paid'=>'Купил','lost'=>'Отказ'];
$MONEY_SRC = ['Реклама Google','Сайт (не реклама)','Instagram','2ГИС','Рассылка','Знакомые / рекомендация','Другое'];
$MONEY_F = $MONEY_DIR ? $MONEY_DIR.'/money.json' : null;
$MONEY_K = substr(md5(__FILE__.'|mk7|'.$MONEY_NAME),0,12);

function money_load(){ global $MONEY_F,$MONEY_SEED; $d = ($MONEY_F && is_readable($MONEY_F)) ? json_decode(file_get_contents($MONEY_F),true) : null;
  if(!is_array($d)) $d = $MONEY_SEED ?? []; $d += ['spend'=>0,'spend_at'=>'','deals'=>[]]; return $d; }
function money_save($d){ global $MONEY_F; if(!$MONEY_F) return false;
  $tmp=$MONEY_F.'.tmp'; if(file_put_contents($tmp,json_encode($d,JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT),LOCK_EX)===false) return false; return rename($tmp,$MONEY_F); }
function money_num($s){ $s=str_replace([' ',"\xC2\xA0",'₸','$'],'',(string)$s); $s=str_replace(',','.',$s); return is_numeric($s)? (float)$s : 0; }
function money_clean($s,$n=80){ $s=trim(preg_replace('/\s+/u',' ',strip_tags((string)$s))); return mb_substr($s,0,$n); }

// Курс доллара: официальный курс Нацбанка РК, раз в сутки, с запасным значением.
function money_rate(){ global $MONEY_DIR; $c = $MONEY_DIR ? $MONEY_DIR.'/usd_rate.json' : null;
  $o = ($c && is_readable($c)) ? json_decode(file_get_contents($c),true) : null;
  if ($o && !empty($o['r']) && time()-($o['t']??0) < 86400) return $o;
  $x = @file_get_contents('https://nationalbank.kz/rss/rates_all.xml', false, stream_context_create(['http'=>['timeout'=>4],'ssl'=>['verify_peer'=>true]]));
  if ($x && preg_match('~<title>USD</title>\s*<pubDate>([^<]*)</pubDate>\s*<description>([\d.]+)</description>~', $x, $m)) {
    $o = ['r'=>(float)$m[2],'d'=>$m[1],'t'=>time()]; if($c) @file_put_contents($c,json_encode($o)); return $o; }
  return $o && !empty($o['r']) ? $o : ['r'=>0,'d'=>'','t'=>0];
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && isset($_POST['mk'])) {
  if (!hash_equals($MONEY_K, (string)$_POST['mk'])) { http_response_code(403); exit('Нет доступа'); }
  $d = money_load(); $a = $_POST['ma'] ?? '';
  if ($a==='add' && money_clean($_POST['name']??'')!=='') {
    $st = $_POST['st'] ?? 'new'; if(!isset($MONEY_ST[$st])) $st='new';
    $src = in_array($_POST['src']??'', $MONEY_SRC, true) ? $_POST['src'] : 'Другое';
    $dt = preg_match('~^\d{4}-\d{2}-\d{2}$~', $_POST['dt']??'') ? $_POST['dt'] : date('Y-m-d');
    $d['deals'][] = ['id'=>bin2hex(random_bytes(5)),'dt'=>$dt,'name'=>money_clean($_POST['name']),'src'=>$src,'st'=>$st,
      'sum'=>money_num($_POST['sum']??0),'note'=>money_clean($_POST['note']??'',160),'at'=>time()];
  } elseif ($a==='upd') {
    foreach ($d['deals'] as &$x) if ($x['id']===($_POST['id']??'')) {
      if(isset($MONEY_ST[$_POST['st']??''])) $x['st']=$_POST['st'];
      if(isset($_POST['sum'])) $x['sum']=money_num($_POST['sum']); $x['at']=time(); }
    unset($x);
  } elseif ($a==='del') {
    $d['deals'] = array_values(array_filter($d['deals'], function($x){ return $x['id']!==($_POST['id']??''); }));
  } elseif ($a==='spend') {
    $d['spend'] = money_num($_POST['spend']??0); $d['spend_at'] = date('d.m.Y');
  }
  money_save($d);
  $back = (string)($_POST['back'] ?? '');
  if (preg_match('~^https://q-ala\.kz/[a-z0-9-]+/[^\s"<>]*$~', $back)) { header('Location: '.$back, true, 303); exit; }
  header('Location: '.strtok($_SERVER['REQUEST_URI'],'#').'#money', true, 303); exit;
}

function money_summary(){ global $MONEY_ST,$MONEY_K;
  $d = money_load(); $rate = money_rate(); $r = (float)$rate['r'];
  $paidKey = array_keys($MONEY_ST)[count($MONEY_ST)-2];
  $isPaid = function($x) use($paidKey){ return $x['st']===$paidKey; };
  $g = array_values(array_filter($d['deals'], function($x){ return $x['src']==='Реклама Google'; }));
  $gp = array_filter($g,$isPaid); $ap = array_filter($d['deals'],$isPaid);
  $sp=(float)$d['spend'];
  return ['spend'=>$sp,'spend_at'=>$d['spend_at'],'rate'=>$r,'rate_d'=>$rate['d'],'spend_kzt'=>$sp*$r,
    'g_leads'=>count($g),'g_clients'=>count($gp),'g_rev'=>array_sum(array_column($gp,'sum')),
    'all_leads'=>count($d['deals']),'all_clients'=>count($ap),'all_rev'=>array_sum(array_column($ap,'sum')),
    'deals'=>$d['deals'],'st'=>$MONEY_ST,'paid'=>$paidKey,'mk'=>$MONEY_K];
}
function money_fmt($v,$cur='₸'){ return $v ? number_format($v,0,',',' ').' '.$cur : '—'; }
function money_block(){ global $MONEY_ST,$MONEY_SRC,$MONEY_K,$MONEY_F;
  $d = money_load(); $rate = money_rate(); $r = $rate['r'];
  $paidKey = array_keys($MONEY_ST)[count($MONEY_ST)-2];
  $g = array_filter($d['deals'], function($x){ return $x['src']==='Реклама Google'; });
  $gLeads = count($g); $gPaid = array_filter($g, function($x) use($paidKey){ return $x['st']===$paidKey; });
  $gCl = count($gPaid); $gRev = array_sum(array_column($gPaid,'sum'));
  $all = $d['deals']; $aPaid = array_filter($all, function($x) use($paidKey){ return $x['st']===$paidKey; });
  $sp = (float)$d['spend']; $spT = $sp*$r;
  $h = function($s){ return htmlspecialchars((string)$s,ENT_QUOTES,'UTF-8'); };
  echo '<div class="c" id="money" style="margin-top:10px"><h2>Заявки и продажи</h2>';
  if(!$MONEY_F) echo '<p class="note">Не удалось найти папку для записи, данные не сохранятся.</p>';
  echo '<div class="kp">';
  echo '<div class="k"><small>Потрачено на рекламу Google</small><b>'.($sp? number_format($sp,2,',',' ').' $':'—').'</b><i>'.($r&&$sp? '≈ '.money_fmt($spT).' по курсу '.number_format($r,2,',',' ') : 'курс Нацбанка не загрузился').($d['spend_at']?' · на '.$h($d['spend_at']):'').'</i></div>';
  echo '<div class="k"><small>Заявки с рекламы</small><b>'.$gLeads.'</b><i>цена заявки: '.($gLeads&&$sp? number_format($sp/$gLeads,2,',',' ').' $ ≈ '.money_fmt($spT/$gLeads) : '—').'</i></div>';
  echo '<div class="k hi"><small>Клиенты с рекламы (купили)</small><b>'.$gCl.'</b><i>цена клиента: '.($gCl&&$sp? number_format($sp/$gCl,2,',',' ').' $ ≈ '.money_fmt($spT/$gCl) : '—').'</i></div>';
  echo '<div class="k"><small>Выручка с рекламы</small><b>'.money_fmt($gRev).'</b><i>'.($spT>0&&$gRev>0? 'на 1 ₸ рекламы: '.number_format($gRev/$spT,1,',',' ').' ₸ выручки' : '—').'</i></div>';
  echo '</div>';
  echo '<p class="mu">Из рекламы в заявки: '.($gLeads? round($gCl*100/$gLeads).' % купили' : '—').'. Все источники вместе: заявок '.count($all).', купили '.count($aPaid).', выручка '.money_fmt(array_sum(array_column($aPaid,'sum'))).'. Цена заявки и клиента считается только по строкам с источником «Реклама Google».</p>';

  // Добавить заявку
  echo '<form method="post" class="mf"><input type="hidden" name="mk" value="'.$MONEY_K.'"><input type="hidden" name="ma" value="add">';
  echo '<label>Дата<input type="date" name="dt" value="'.date('Y-m-d').'"></label>';
  echo '<label class="wd">Имя или компания<input name="name" required maxlength="80" placeholder="Например: Айнура, Скиф Трейд"></label>';
  echo '<label>Откуда<select name="src">'; foreach($MONEY_SRC as $s) echo '<option>'.$h($s).'</option>'; echo '</select></label>';
  echo '<label>Статус<select name="st">'; foreach($MONEY_ST as $k=>$v) echo '<option value="'.$k.'">'.$h($v).'</option>'; echo '</select></label>';
  echo '<label>Сумма покупки, ₸<input name="sum" inputmode="numeric" placeholder="0"></label>';
  echo '<label class="wd">Комментарий<input name="note" maxlength="160" placeholder="Что хочет, на чём остановились"></label>';
  echo '<button>Добавить заявку</button></form>';
  echo '<p class="mu">Телефоны сюда не пишем: страница не защищена паролем, держится только на секретной ссылке.</p>';

  // Список
  $L = $d['deals']; usort($L, function($a,$b){ return strcmp($b['dt'],$a['dt']) ?: ($b['at']<=>$a['at']); });
  echo '<div style="margin-top:10px"><table class="mt"><tr><th style="width:52px">Дата</th><th>Кто, откуда, статус и сумма</th></tr>';
  if(!$L) echo '<tr><td colspan="2" class="mu">Пока пусто. Добавьте первую заявку в форме выше.</td></tr>';
  foreach($L as $x){
    echo '<tr><td>'.date('d.m',strtotime($x['dt'])).'</td><td><b>'.$h($x['name']).'</b> <span class="tg">'.$h($x['src']).'</span>'.($x['note']?'<br><span class="mu">'.$h($x['note']).'</span>':'').'<div class="mr">';
    echo '<form method="post" class="mi"><input type="hidden" name="mk" value="'.$MONEY_K.'"><input type="hidden" name="ma" value="upd"><input type="hidden" name="id" value="'.$h($x['id']).'">';
    echo '<select name="st" onchange="this.form.submit()">'; foreach($MONEY_ST as $k=>$v) echo '<option value="'.$k.'"'.($x['st']===$k?' selected':'').'>'.$h($v).'</option>'; echo '</select>';
    echo '<input name="sum" inputmode="numeric" value="'.($x['sum']?(int)$x['sum']:'').'" placeholder="сумма ₸" onchange="this.form.submit()"></form>';
    echo '<form method="post" onsubmit="return confirm(\'Удалить строку «'.$h(addslashes($x['name'])).'»?\')"><input type="hidden" name="mk" value="'.$MONEY_K.'"><input type="hidden" name="ma" value="del"><input type="hidden" name="id" value="'.$h($x['id']).'"><button class="x" title="Удалить">✕</button></form></div></td></tr>';
  }
  echo '</table></div>';

  // Расход
  echo '<form method="post" class="mf" style="margin-top:12px"><input type="hidden" name="mk" value="'.$MONEY_K.'"><input type="hidden" name="ma" value="spend">';
  echo '<label class="wd">Всего потрачено на эту рекламу в Google, $ (с начала)<input name="spend" inputmode="decimal" value="'.($sp?str_replace('.',',',$sp):'').'"></label><button>Сохранить расход</button></form>';
  echo '<p class="mu">Расход берётся из кабинета Google Ads и обновляется при каждой проверке. Курс доллара — официальный курс Нацбанка'.($rate['d']?' на '.$h($rate['d']):'').'.</p>';
  echo '</div>';
}
function money_css(){ return '.mf{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin-top:12px}.mf label{display:flex;flex-direction:column;font-size:12px;color:var(--mu);flex:1 1 130px}.mf label.wd{flex:2 1 220px}
.mf input,.mf select,.mi input,.mi select{font:inherit;font-size:15px;color:var(--ink);padding:9px 10px;border:1px solid var(--line);border-radius:10px;background:#fff;margin-top:3px;width:100%}
.mf button{font:600 15px Onest,sans-serif;background:var(--ac);color:#fff;border:0;border-radius:12px;padding:11px 16px;cursor:pointer;flex:0 0 auto}
.mt{table-layout:fixed}.mt td{overflow-wrap:anywhere}.mi select{min-width:0;flex:1}.mi input{width:42%!important}.mr{display:flex;gap:6px;align-items:center;margin-top:6px}.mi{display:flex;gap:6px;flex:1}.mi select{margin:0;width:auto}.mi input{margin:0;width:110px}
button.x{background:none;border:0;color:var(--mu);font-size:16px;cursor:pointer;padding:6px}'; }
