<?php
require dirname(__DIR__).'/fr_inc.php';
header('Cache-Control: no-store'); header('X-Robots-Tag: noindex, nofollow');
$MONEY_DIR=fr_dir(); $MONEY_NAME='friends'; $MONEY_ST=['new'=>'Заявка','work'=>'Общаемся','paid'=>'Оплатил','lost'=>'Отказ'];
$MONEY_SEED=['spend'=>12.49,'spend_at'=>'09.12.2026','deals'=>[]];
require __DIR__.'/money.php';
function h($s){return htmlspecialchars((string)$s,ENT_QUOTES,'UTF-8');}
$days = isset($_GET['d']) ? max(0,min(365,(int)$_GET['d'])) : 1;
$page = $_GET['p'] ?? 'all';
$now = time(); $today0 = strtotime('today');
$from = $days===0 ? 0 : ($days===1 ? $today0 : $today0 - ($days-1)*86400);
$dir = fr_dir(); $f = $dir ? $dir.'/fr-events.jsonl' : null;
$S = []; $total = 0;
if ($f && is_readable($f)) {
  $fh = fopen($f,'r');
  while (($ln = fgets($fh)) !== false) {
    $o = json_decode($ln,true); if(!$o || empty($o['sid']) || strpos($o['sid'],'selftest')===0) continue; $total++;
    if ($o['t'] < $from) continue;
    $id = $o['sid'];
    if (!isset($S[$id])) $S[$id] = ['t0'=>$o['t'],'t1'=>$o['t'],'ev'=>[],'pv'=>0,'sc'=>0,'tm'=>0,'wa'=>0,'tel'=>0,'zamer'=>0,'pay'=>0,'app'=>0,'sec'=>[],'pages'=>[]];
    $s =& $S[$id]; $s['t1'] = max($s['t1'],$o['t']);
    switch ($o['e']) {
      case 'pv': $s['pv']++; $s['pages'][$o['p']??'/']=1;
        if (!isset($s['a'])) $s['a'] = $o; break;
      case 'sc': $s['sc'] = max($s['sc'],(int)($o['v']??0)); break;
      case 'tm': $s['tm'] = max($s['tm'],(int)($o['v']??0)); break;
      case 'sec': $s['sec'][$o['lbl']??'']=1; break;
      case 'wa': $s['wa']++; break;
      case 'tel': $s['tel']++; break;
      case 'lead': $s['lead']=($s['lead']??0)+1; break;
      case 'pay': $s['pay']=($s['pay']??0)+1; break;
      case 'app': $s['app']=($s['app']??0)+1; break;
    }
    if ($o['e']!=='pv' && $o['e']!=='tm' && $o['e']!=='sc' && $o['e']!=='sec') $s['ev'][] = $o;
    unset($s);
  }
  fclose($fh);
}
function src($a){
  if(!$a) return 'Не определён';
  $ref=$a['ref']??''; $src=mb_strtolower($a['src']??''); $med=mb_strtolower($a['med']??'');
  if(!empty($a['gclid']) || ($src==='google' && in_array($med,['cpc','ppc','paid']))) return 'Реклама Google';
  if($src!=='') return 'Метка: '.$src.($med?' / '.$med:'');
  if($ref==='') return 'Прямой заход';
  if(strpos($ref,'google.')!==false) return 'Поиск Google';
  if(strpos($ref,'yandex.')!==false || strpos($ref,'ya.ru')!==false) return 'Поиск Яндекс';
  if(strpos($ref,'instagram')!==false) return 'Instagram';
  if(strpos($ref,'whatsapp')!==false || strpos($ref,'wa.me')!==false) return 'WhatsApp';
  if(strpos($ref,'2gis')!==false) return '2ГИС';
  if(strpos($ref,'t.me')!==false || strpos($ref,'telegram')!==false) return 'Telegram';
  return $ref;
}
if ($page!=='all') $S = array_filter($S, function($s) use($page){ return isset($s['pages'][$page]); });
// Робот-проверки (Google проверяет страницу объявления, превью ссылок): страница открылась,
// но ни одной секунды активного просмотра и ни одного действия. Живой человек всегда даёт tm при уходе.
$tech = 0;
$S = array_filter($S, function($s) use(&$tech){ if($s['tm']<=0 && !$s['ev'] && $s['wa']+$s['tel']+$s['pay']+$s['app']===0){ $tech++; return false; } return true; });
$n = count($S);
$agg = ['src'=>[],'dev'=>[],'os'=>[],'br'=>[],'term'=>[],'hour'=>array_fill(0,24,0),'day'=>[],'btn'=>[],'btnsec'=>[],'tab'=>[],'swipe'=>[],'quiz'=>[],'faq'=>[],'sec'=>[],'msg'=>[],'page'=>[],'scr'=>[]];
$appS=0; $vis=[]; $new=0; $conv=0; $waS=0; $telS=0; $zamS=0; $sc=[25=>0,50=>0,75=>0,100=>0]; $tms=[]; $bounce=0; $srcConv=[]; $devConv=[];
function inc(&$a,$k,$v=1){ if($k===''||$k===null) return; $a[$k]=($a[$k]??0)+$v; }
foreach ($S as $id=>$s) {
  $a = $s['a'] ?? null; $sr = src($a);
  inc($agg['src'],$sr); 
  if($a){ inc($agg['dev'],$a['dev']??'—'); inc($agg['os'],$a['os']??'—'); inc($agg['br'],$a['br']??'—'); inc($agg['term'],$a['term']??''); $vis[$a['vid']??$id]=1; if(!empty($a['nw'])) $new++;
    if(!empty($a['w'])) inc($agg['scr'], ((int)$a['w']<480?'до 480':((int)$a['w']<900?'480–900':'шире 900'))); }
  foreach($s['pages'] as $pg=>$_) inc($agg['page'],$pg);
  $agg['hour'][(int)date('G',$s['t0'])]++; $dk=date('Y-m-d',$s['t0']);
  if(!isset($agg['day'][$dk])) $agg['day'][$dk]=['s'=>0,'c'=>0,'wa'=>0,'tel'=>0];
  $agg['day'][$dk]['s']++;
  $c = ($s['wa']+$s['tel']+$s['pay']+($s['lead']??0))>0; if($c){$conv++; $agg['day'][$dk]['c']++; inc($srcConv,$sr); if($a) inc($devConv,$a['dev']??'—');}
  if($s['wa']){$waS++; $agg['day'][$dk]['wa']++;} if($s['tel']){$telS++; $agg['day'][$dk]['tel']++;} if($s['pay'])$zamS++; if($s['app'])$appS=($appS??0)+1;
  foreach($sc as $m=>$_) if($s['sc']>=$m) $sc[$m]++;
  if($s['tm']>0) $tms[]=$s['tm'];
  if($s['sc']<25 && !$c && $s['tm']<10) $bounce++;
  foreach($s['sec'] as $k=>$_) inc($agg['sec'],$k);
  foreach($s['ev'] as $e){ $l=$e['lbl']??'';
    if($e['e']==='wa'||$e['e']==='tel'){ inc($agg['btn'],($e['e']==='tel'?'Звонок: ':'WhatsApp: ').$l); inc($agg['btnsec'],$e['sec']??'—'); if($e['e']==='wa'&&!empty($e['v'])) inc($agg['msg'],$e['v']); }
    elseif($e['e']==='pay'||$e['e']==='app'){ inc($agg['btn'],($e['e']==='pay'?'Оплата: ':'Приложение: ').$l); inc($agg['btnsec'],$e['sec']??'—'); }
    elseif($e['e']==='out') inc($agg['tab'],$l);
    elseif($e['e']==='quiz') inc($agg['quiz'],$l); elseif($e['e']==='faq') inc($agg['faq'],$l);
  }
}
sort($tms); $med = $tms ? $tms[(int)floor(count($tms)/2)] : 0; $avg = $tms ? array_sum($tms)/count($tms) : 0;
function dur($s){$s=(int)round($s); return $s<60 ? $s.' сек' : floor($s/60).' мин '.($s%60).' сек';}
function pct($a,$b){return $b? round($a*100/$b,1).' %':'—';}
function bars($arr,$tot=null,$lim=12,$conv=null){ if(!$arr){echo '<p class="mu">Пока нет данных</p>';return;} arsort($arr); $mx=max($arr); $tot=$tot?:array_sum($arr); $i=0;
  foreach($arr as $k=>$v){ if($i++>=$lim)break; $w=$mx?max(2,round($v*100/$mx)):0;
    echo '<div class="row"><div class="rl">'.h($k).'</div><div class="rv"><b>'.$v.'</b> <span>'.pct($v,$tot).'</span>'.($conv!==null?' <em>обращений: '.($conv[$k]??0).'</em>':'').'</div><div class="bar"><i style="width:'.$w.'%"></i></div></div>'; } }
$names=[1=>'Сегодня',7=>'7 дней',30=>'30 дней',0=>'Всё время'];
if (hash_equals('290f36a685f35c7b', (string)($_GET['hub'] ?? ''))) {
  header('Content-Type: application/json; charset=utf-8');
  $top=function($a,$n=8){ arsort($a); return array_slice($a,0,$n,true); }; krsort($agg['day']);
  echo json_encode(['n'=>$n,'uniq'=>count($vis),'conv'=>$conv,'wa'=>$waS,'tel'=>$telS,'pay'=>$zamS,'med'=>$med,'bounce'=>$bounce,'tech'=>$tech,
    'src'=>$top($agg['src']),'srcConv'=>$srcConv,'term'=>$top($agg['term'],10),'btn'=>$top($agg['btn'],6),'dev'=>$top($agg['dev'],4),
    'day'=>array_slice($agg['day'],0,14,true),'url'=>'https://'.$_SERVER['HTTP_HOST'].strtok($_SERVER['REQUEST_URI'],'?'),'money'=>money_summary()], JSON_UNESCAPED_UNICODE);
  exit;
}
$self = strtok($_SERVER['REQUEST_URI'],'?');
?><!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Friends · статистика</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&family=Playfair+Display:wght@500&display=swap" rel="stylesheet">
<style>
:root{--bg:#F6F3EF;--card:#fff;--ink:#2B2730;--mu:#7A747E;--line:#E7DFD8;--ac:#A4475A;--ok:#3E7C59;--sage:#8A9A8B}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 Onest,system-ui,sans-serif;-webkit-text-size-adjust:100%}
.w{max-width:1060px;margin:0 auto;padding:18px 14px 60px}h1{font:500 28px 'Playfair Display',serif;margin:6px 0 2px}h2{font:600 16px Onest;margin:0 0 12px}
.mu{color:var(--mu);font-size:13px;margin:0}.top{display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px;margin-bottom:14px}
.tabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.tabs a{padding:8px 14px;border-radius:99px;background:#fff;border:1px solid var(--line);color:var(--ink);text-decoration:none;font-weight:500;font-size:14px}.tabs a.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.kp{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:12px 0}@media(min-width:720px){.kp{grid-template-columns:repeat(4,1fr)}}
.k{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px}.k small{display:block;color:var(--mu);font-size:12px}.k b{font:600 26px Onest;display:block;margin-top:2px}.k i{font-style:normal;font-size:12px;color:var(--mu)}.k.hi{background:var(--ac);color:#fff;border-color:var(--ac)}.k.hi small,.k.hi i{color:rgba(255,255,255,.85)}
.g{display:grid;gap:10px}@media(min-width:720px){.g{grid-template-columns:1fr 1fr}}
.c{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px}
.row{display:grid;grid-template-columns:1fr auto;gap:2px 10px;margin-bottom:9px;font-size:14px}.rl{overflow-wrap:anywhere}.rv{white-space:nowrap;text-align:right}.rv span{color:var(--mu);font-size:12px}.rv em{font-style:normal;color:var(--ok);font-size:12px;margin-left:4px}
.bar{grid-column:1/-1;height:6px;background:#F1EBE5;border-radius:9px;overflow:hidden}.bar i{display:block;height:100%;background:var(--ac);border-radius:9px}
.fn .bar i{background:var(--sage)}
.hrs{display:flex;align-items:flex-end;gap:2px;height:80px}.hrs div{flex:1;background:var(--sage);border-radius:3px 3px 0 0;min-height:2px}.hx{display:flex;justify-content:space-between;color:var(--mu);font-size:11px;margin-top:4px}
table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;padding:7px 6px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--mu);font-weight:500;font-size:12px}
.ok{color:var(--ok);font-weight:600}.tg{display:inline-block;background:#F1EBE5;border-radius:99px;padding:2px 8px;margin:1px 2px 1px 0;font-size:12px}.tg.c{background:#E3F0E8;color:var(--ok);border:0;padding:2px 8px}
.sc{overflow-x:auto}.note{background:#FFF7E8;border:1px solid #F0DDB5;border-radius:14px;padding:12px 14px;font-size:13px;margin-top:12px}
a.lk{color:var(--ac)}
<?=money_css()?>
</style></head><body><div class="w">
<div class="top"><div><p class="mu">Friends · бизнес-сообщество · сайт friendscommunity.kz</p><h1>Статистика сайта</h1><p class="mu">Обновлено <?=date('d.m.Y H:i')?> · время Астаны · страница обновляется при открытии<?php if($tech): ?> · не считаем технические проверки Google и превью ссылок: <?=$tech?><?php endif; ?></p></div></div>
<div class="tabs"><?php foreach($names as $k=>$v) echo '<a class="'.($days===$k?'on':'').'" href="'.h($self).'?d='.$k.'&p='.h(urlencode($page)).'">'.$v.'</a>'; ?></div>
<div class="tabs"><?php foreach(['all'=>'Все страницы','/lp/club/'=>'Реклама /lp/club/','/'=>'Главная','/download/'=>'Скачать'] as $k=>$v) echo '<a class="'.($page===$k?'on':'').'" href="'.h($self).'?d='.$days.'&p='.h(urlencode($k)).'">'.$v.'</a>'; ?></div>

<div class="kp">
<div class="k"><small>Визиты</small><b><?=$n?></b><i>уникальных людей: <?=count($vis)?> · новых: <?=$new?></i></div>
<div class="k hi"><small>Заявки (WhatsApp, звонок, оплата)</small><b><?=$conv?></b><i>конверсия <?=pct($conv,$n)?></i></div>
<div class="k"><small>Нажали WhatsApp</small><b><?=$waS?></b><i>нажали «Оплатить»: <?=$zamS?> · приложение: <?=$appS??0?></i></div>
<div class="k"><small>Нажали «Позвонить»</small><b><?=$telS?></b><i><?=pct($telS,$n)?> визитов</i></div>
<div class="k"><small>Время на сайте</small><b><?=dur($med)?></b><i>обычно; в среднем <?=dur($avg)?></i></div>
<div class="k"><small>Ушли сразу</small><b><?=pct($bounce,$n)?></b><i>меньше 10 сек и без прокрутки</i></div>
<div class="k"><small>Долистали до конца</small><b><?=pct($sc[100],$n)?></b><i>до середины: <?=pct($sc[50],$n)?></i></div>
<div class="k"><small>Всего событий в базе</small><b><?=$total?></b><i>за всё время</i></div>
</div>

<div class="g">
<div class="c"><h2>Откуда пришли</h2><?php bars($agg['src'],$n,12,$srcConv); ?></div>
<div class="c"><h2>По каким запросам из рекламы</h2><?php bars($agg['term'],null,15); ?><p class="mu">Запрос виден, когда человек пришёл по объявлению Google.</p></div>
<div class="c"><h2>Какие кнопки нажимают</h2><?php bars($agg['btn'],null,15); ?></div>
<div class="c"><h2>В каком месте сайта нажали</h2><?php bars($agg['btnsec']); ?></div>
<div class="c fn"><h2>Докуда листают</h2><?php $fa=['Открыли сайт'=>$n,'25 % страницы'=>$sc[25],'50 %'=>$sc[50],'75 %'=>$sc[75],'До конца'=>$sc[100]]; $mx=max(1,$n); foreach($fa as $k=>$v) echo '<div class="row"><div class="rl">'.$k.'</div><div class="rv"><b>'.$v.'</b> <span>'.pct($v,$n).'</span></div><div class="bar"><i style="width:'.max(2,round($v*100/$mx)).'%"></i></div></div>'; ?></div>
<div class="c fn"><h2>Какие блоки увидели</h2><?php bars($agg['sec'],$n,12); ?></div>
<div class="c"><h2>Куда ушли с сайта по ссылкам</h2><?php bars($agg['tab']); ?></div>

<div class="c"><h2>Какие вопросы открывают</h2><?php bars($agg['faq']); ?></div>
<div class="c"><h2>Что пишут в WhatsApp</h2><?php bars($agg['msg'],null,12); ?><p class="mu">Это готовый текст, с которым открылся чат. Что человек дописал сам, видно только в WhatsApp. Сообщения с сайта начинаются с «(с сайта)».</p></div>
<div class="c"><h2>Устройства</h2><?php bars($agg['dev'],$n,6,$devConv); ?><p class="mu" style="margin:10px 0 8px">Система</p><?php bars($agg['os'],$n); ?><p class="mu" style="margin:10px 0 8px">Браузер</p><?php bars($agg['br'],$n); ?></div>
<div class="c"><h2>В какое время заходят</h2><?php $mh=max(1,max($agg['hour'])); echo '<div class="hrs">'; foreach($agg['hour'] as $v) echo '<div title="'.$v.'" style="height:'.round($v*100/$mh).'%"></div>'; echo '</div><div class="hx"><span>0</span><span>6</span><span>12</span><span>18</span><span>23</span></div>'; ?><p class="mu" style="margin:10px 0 8px">Страницы</p><?php bars($agg['page'],$n); ?></div>
</div>

<div class="c" style="margin-top:10px"><h2>По дням</h2><div class="sc"><table><tr><th>День</th><th>Визиты</th><th>Обращения</th><th>WhatsApp</th><th>Звонок</th><th>Конверсия</th></tr>
<?php krsort($agg['day']); if(!$agg['day']) echo '<tr><td colspan="6" class="mu">Пока нет данных</td></tr>'; foreach($agg['day'] as $d=>$v) echo '<tr><td>'.date('d.m',strtotime($d)).'</td><td>'.$v['s'].'</td><td class="ok">'.$v['c'].'</td><td>'.$v['wa'].'</td><td>'.$v['tel'].'</td><td>'.pct($v['c'],$v['s']).'</td></tr>'; ?></table></div></div>

<div class="c" style="margin-top:10px"><h2>Последние визиты</h2><div class="sc"><table><tr><th>Когда</th><th>Откуда</th><th>Устройство</th><th>Время</th><th>Листал</th><th>Что делал</th></tr>
<?php uasort($S,function($a,$b){return $b['t0']<=>$a['t0'];}); $i=0; if(!$S) echo '<tr><td colspan="6" class="mu">Пока нет данных</td></tr>';
foreach($S as $s){ if($i++>=60)break; $a=$s['a']??[]; $act='';
  foreach($s['ev'] as $e){ $c=($e['e']==='wa'||$e['e']==='tel'||$e['e']==='pay'||$e['e']==='lead'); $pre=['wa'=>'WhatsApp','lead'=>'Заявка','tel'=>'Звонок','pay'=>'Оплата','app'=>'Приложение','out'=>'Ушёл по ссылке','faq'=>'Вопрос','nav'=>'Переход'][$e['e']]??$e['e']; $act.='<span class="tg'.($c?' c':'').'">'.h($pre.': '.($e['lbl']??'')).'</span>'; }
  echo '<tr><td>'.date('d.m H:i',$s['t0']).'</td><td>'.h(src($a)).(!empty($a['term'])?'<br><span class="mu">'.h($a['term']).'</span>':'').'</td><td>'.h(($a['dev']??'—').' · '.($a['os']??'')).'</td><td>'.($s['tm']?dur($s['tm']):'—').'</td><td>'.$s['sc'].' %</td><td>'.($act?:'<span class="mu">только смотрел</span>').'</td></tr>'; } ?>
</table></div></div>

<?php money_block(); ?>

<div class="note"><b>Чего здесь нет.</b> Показы и цена клика лежат в кабинете Google Ads. Видеозаписи визитов и карта кликов лежат в Clarity. Номера телефонов сайт не видит: номер появляется в WhatsApp, когда человек написал. Возраст, пол и города людей, кликнувших по рекламе, есть в Google Ads (отчёты «Демография» и «Местоположения»), сайт их не видит. Мои проверки, боты и технические проверки (страница открылась, но никто её не смотрел) в цифры не попадают.</div>
</div></body></html>
