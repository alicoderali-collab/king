// ============================================================
// ⚔️ BATTLE OF KINGS - js/battle.js (v5 - MASTER FINAL)
// ============================================================

let currentEnemyIndex = 0;
let battleSelectedArmy = { spearman: 0, archer: 0, cavalry: 0, wizard: 0 };
let battleModalTimer = null;
let rematchTimer = null;
window._viewingResult = null;

const _btNum = (v, fb) => { if (typeof v !== 'number') v = Number(v); return isFinite(v) && v >= 0 ? v : (fb || 0); };
const _btInt = (v, fb) => Math.floor(_btNum(v, fb));

function getBattleCooldown(enemyIndex = 0) {
  if (typeof BOSS_COOLDOWNS_MS !== 'undefined' && Array.isArray(BOSS_COOLDOWNS_MS)) {
    const idx = Math.max(0, Math.min(BOSS_COOLDOWNS_MS.length - 1, _btInt(enemyIndex, 0)));
    return _btNum(BOSS_COOLDOWNS_MS[idx], BATTLE_COOLDOWN_MS || 600000);
  }
  return (typeof BATTLE_COOLDOWN_MS === 'number' && isFinite(BATTLE_COOLDOWN_MS)) ? BATTLE_COOLDOWN_MS : 600000;
}
function getBattleDuration() {
  return (typeof BATTLE_DURATION_MS === 'number' && isFinite(BATTLE_DURATION_MS)) ? BATTLE_DURATION_MS : 180000;
}

function clearBattleTimer() {
  if (battleModalTimer) { clearInterval(battleModalTimer); battleModalTimer = null; }
}
function stopRematchTimer() {
  if (rematchTimer) { clearInterval(rematchTimer); rematchTimer = null; }
}

const rewardText = (r) => {
  if (!_isPlainObj(r)) return '';
  return Object.keys(r).map(k => {
    if (_isBadKey(k)) return '';
    const iconRaw = (typeof RES_ICON !== 'undefined' && RES_ICON[k]) || '🎁';
    const icon = (typeof iconHTML === 'function') ? iconHTML(iconRaw, 24, '🎁') : iconRaw;
    return `${icon} ${toFa(_btInt(r[k], 0))}`;
  }).filter(Boolean).join(' ');
};

const cdLeft = (i) => {
  if (!_isPlainObj(state.battle) || !_isPlainObj(state.battle.cd)) return 0;
  const cdValue = _btNum(state.battle.cd[i], 0);
  return Math.max(0, cdValue - Date.now());
};

const LOG_GOOD_UNIT = {
  spearman: 'نیزه‌داران شما خط مقدم دشمن را شکستند.',
  archer:   'باران تیر کمانداران صفوف دشمن را درهم کوبید.',
  cavalry:  'سواره‌نظام شما از جناح دشمن عبور کرد!',
  wizard:   'جادوگر شما شهاب‌سنگی بر سر دشمن فرود آورد! 🔥'
};

function generateBattleLogEvent(b, elapsedMs) {
  if (!_isPlainObj(b) || typeof ENEMIES === 'undefined') return '';
  const enemy = ENEMIES[b.enemyIndex];
  if (!enemy) return '';
  const dur = _btNum(b.endTime, 0) - _btNum(b.startTime, 0);
  const progress = dur > 0 ? Math.min(1, Math.max(0, elapsedMs / dur)) : 0;
  const goodChance = b.win ? 0.4 + 0.5 * progress : 0.6 - 0.5 * progress;
  const units = _isPlainObj(b.units) ? Object.keys(b.units).filter(k => _btNum(b.units[k], 0) > 0 && LOG_GOOD_UNIT[k]) : [];
  const good = units.map(k => LOG_GOOD_UNIT[k]).concat([`${enemy.name || ''} در حال عقب‌نشینی است...`, 'روحیه‌ی سربازان شما بالاست.']);
  const bad = [`${enemy.name || ''} حمله‌ی غافلگیرکننده‌ای کرد!`, `${enemy.name || ''} صفوف شما را عقب راند.`, 'تعدادی از سربازان شما زخمی شدند.'];
  const pool = Math.random() < goodChance ? good : bad;
  const s = Math.floor(elapsedMs / 1000);
  const t = `${toFa(Math.floor(s / 60))}:${toFa(s % 60).padStart(2, '۰')}`;
  return `${t} — ${pool[Math.floor(Math.random() * pool.length)]}`;
}

// ============================================================
// ⚔️ VS Screen
// ============================================================
function resetBattleSelection() {
  battleSelectedArmy = { spearman: 0, archer: 0, cavalry: 0, wizard: 0 };
}

function getSelectedArmyPower() {
  // ✅ FIX ۱ (پرامپت اصلی ۲.۶): fallback مخفی به کل ارتش حذف شد.
  // صفر انتخاب‌شده = واقعاً قدرت صفر؛ هیچ مسیر پنهانی «کل ارتش» را اعزام نمی‌کند.
  let total = 0;
  const b = Math.max(1, (typeof state !== 'undefined' && state.buildings) ? (state.buildings.barracks || 1) : 1);
  for (const k in battleSelectedArmy) {
    const n = battleSelectedArmy[k];
    if (!n || n <= 0) continue;
    if (typeof getUnitPower === 'function') total += n * getUnitPower(k, b);
  }
  if (total <= 0) return 0;
  if (typeof getAcademyBuffs === 'function') total = Math.floor(total * getAcademyBuffs().armyPower);
  return total;
}

function getSelectedArmyCount() {
  // ✅ FIX ۱ (پرامپت اصلی ۲.۶): fallback مخفی به کل ارتش حذف شد.
  let total = 0;
  for (const k in battleSelectedArmy) total += (battleSelectedArmy[k] || 0);
  return total;
}

// ============================================================
// 🛡️ برگهٔ حمله + دیالوگ «انتخاب ارتش اعزامی» (v161 → v162)
// همان تجربهٔ محبوب کاربر، این‌بار داخل خود battle.js:
//   • برگهٔ حملهٔ تمیز: سر دشمن + شانس پیروزی + کارت «انتخاب ارتش» + دکمهٔ حمله
//   • دیالوگ زیبای انتخاب ارتش: − / عدد / + / Max برای هر نیرو + میان‌برها
//   • آذوقهٔ اعزام: هر سرباز ARMY_FOOD_PER_UNIT (۵) واحد
//   • تا وقتی سرباز انتخاب نشده، دکمهٔ حمله قفل است
//   • ✅ v162 (درخواست کاربر): «قدرت ربات» دیگر هیچ‌جا نمایش داده نمی‌شود؛
//     فقط شانس پیروزی (که همان عدد واقعی تصمیم نبرد است) دیده می‌شود.
// ============================================================
function _bsN0(v, fb) { v = Number(v); return isFinite(v) ? v : (fb || 0); }
function _bsIsObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }

// شانس پیروزی — از فرمول لجستیک یکتای calcWinChance (config.js) خوانده می‌شود؛
// همان عددی که در تصمیم برد/باخت واقعی startBattle به کار می‌رود.
function _bsChanceOf(pp, ep) {
  if (typeof calcWinChance === 'function') return Math.round(calcWinChance(pp, ep));
  if (pp <= 0) return 0;
  return Math.round(Math.max(5, Math.min(95, 50 / (1 + Math.pow(Math.max(1, ep) / pp, 1.6)))));
}
function _bsDiffOf(c) {
  if (c >= 80) return { cls: 'g', text: 'آسان 😎' };
  if (c >= 50) return { cls: 'y', text: 'برابر 🙂' };
  if (c >= 25) return { cls: 'o', text: 'سخت 😬' };
  return { cls: 'r', text: 'خیلی سخت 💀' };
}
function _bsPerUnitFood() {
  try { if (typeof ARMY_FOOD_PER_UNIT === 'number' && isFinite(ARMY_FOOD_PER_UNIT) && ARMY_FOOD_PER_UNIT > 0) return ARMY_FOOD_PER_UNIT; } catch (e) {}
  return 5;
}
function _bsFoodNeed(cnt) { return Math.max(0, cnt) * _bsPerUnitFood(); }
function _bsSelectPct(p) {
  if (typeof resetBattleSelection === 'function') resetBattleSelection();
  for (const k in battleSelectedArmy) {
    const av = _bsN0(state.army && state.army[k], 0);
    battleSelectedArmy[k] = Math.max(0, Math.floor(av * p));
  }
}

// ---------------- استایل برگهٔ حمله + دیالوگ انتخاب ارتش ----------------
function _bsCss1() {
  if (document.getElementById('bs-css')) return;
  const s = document.createElement('style');
  s.id = 'bs-css';
  s.textContent = [
    '.bs-sheet{position:fixed;inset:0;z-index:5000;display:none;direction:rtl}',
    '.bs-sheet.show{display:block}',
    '.bs-sh-bg{position:absolute;inset:0;background:rgba(0,0,0,.62)}',
    '.bs-sh-box{position:absolute;left:0;right:0;bottom:0;max-height:92vh;overflow:auto;background:linear-gradient(180deg,#1b2f38,#0b1418);border-top:2px solid #f5c66b;border-radius:20px 20px 0 0;padding:clamp(10px,3.4vw,14px) clamp(10px,3.4vw,14px) calc(clamp(10px,3.4vw,14px) + env(safe-area-inset-bottom,0px));color:#fff4dc;font-family:var(--font-persian,Tahoma,sans-serif);animation:bsUp .25s ease-out}',
    '@keyframes bsUp{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}',
    '.bs-sh-top{display:flex;align-items:center;gap:10px}',
    '.bs-sh-ico{font-size:clamp(28px,9.6vw,36px)}',
    '.bs-sh-name{font-size:clamp(15px,4.8vw,18px);color:#f5c66b}',
    '.bs-sh-lvl{font-size:clamp(10.5px,3.2vw,12px);color:#9fb3bd}',
    '.bs-x{margin-right:auto;background:rgba(255,255,255,.1);border:0;color:#fff;border-radius:50%;width:clamp(28px,9vw,34px);height:clamp(28px,9vw,34px);font-size:15px;cursor:pointer;flex:0 0 auto}',
    '.bs-meter{text-align:center;margin:12px 0 6px}',
    '.bs-pct{font-size:clamp(34px,12.5vw,46px);line-height:1.1;font-weight:bold}',
    '.bs-lab{font-size:clamp(12.5px,3.8vw,15px);margin-bottom:8px}',
    '.bs-split{display:flex;height:14px;border-radius:8px;overflow:hidden;background:#222}',
    '.bs-split i{display:block;height:100%;transition:width .25s}',
    '.bs-me{background:linear-gradient(90deg,#43a047,#7bd88f)}',
    '.bs-foe{background:linear-gradient(90deg,#ef5350,#b71c1c)}',
    '.bs-pw{display:flex;justify-content:center;font-size:clamp(11px,3.4vw,13px);margin-top:6px;color:#e8dcc0}',
    '.bs-g{color:#7bd88f}.bs-y{color:#ffd166}.bs-o{color:#ff9f43}.bs-r{color:#ff6b6b}',
    '.bs-empty{text-align:center;padding:14px 6px;font-size:clamp(12.5px,3.8vw,14px);line-height:1.8}',
    '.bs-empty button{margin-top:8px;background:linear-gradient(180deg,#ffd873,#d9a03a);color:#2b1a00;border:0;border-radius:12px;padding:12px 18px;font-family:inherit;font-size:clamp(13px,4vw,15px);cursor:pointer}',
    '.bs-prog{text-align:center;padding:26px 10px;direction:rtl}',
    '.bs-prog-ico{font-size:clamp(44px,15vw,58px)}',
    '.bs-prog-title{font-size:clamp(15px,4.6vw,18px);color:#f5c66b;margin:8px 0 14px}',
    '.bs-prog-line{font-size:clamp(11.5px,3.4vw,13px);color:#e8dcc0;min-height:20px;margin-top:12px}',
    '.bs-prog-hint{font-size:clamp(10.5px,3.2vw,12px);color:#9fb3bd;margin-top:10px}',
    '.bs-rrow{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:6px 0 10px}',
    '.bs-rchip{background:rgba(0,0,0,.5);border:1px solid var(--gold,#f5c66b);border-radius:14px;padding:clamp(8px,2.8vw,10px) clamp(12px,3.8vw,16px);font-size:clamp(13px,4.2vw,16px);font-weight:bold;display:flex;gap:8px;align-items:center}',
    '.bs-rchip img{width:clamp(20px,6.4vw,24px);height:clamp(20px,6.4vw,24px);object-fit:contain}',
    '.bs-loss{font-size:clamp(11.5px,3.4vw,13px);color:#ffb4a8;margin:4px 0}',
    '.bs-tip{font-size:clamp(11.5px,3.4vw,13px);color:#e8dcc0;margin:8px 0;line-height:1.7}',
    '.bs-link{background:none;border:0;color:#9fb3bd;font-family:inherit;font-size:clamp(11px,3.2vw,12px);text-decoration:underline;cursor:pointer;margin-top:8px}',
    /* ☀️ استایل سفید */
    'body.style-light .bs-sh-box{background:linear-gradient(180deg,#FFFFFF,#F5F1E8);color:#1B2A36;border-top-color:#D9A03A}',
    'body.style-light .bs-sh-name{color:#8A5F1C}',
    'body.style-light .bs-sh-lvl{color:#4A5B68}',
    'body.style-light .bs-x{background:rgba(0,0,0,.06);color:#1B2A36}',
    'body.style-light .bs-pw{color:#3D4D59}',
    'body.style-light .bs-split{background:#E8E4DC}',
    'body.style-light .bs-empty{color:#1B2A36}',
    'body.style-light .bs-empty button{background:linear-gradient(180deg,#F0C05A,#D9A03A)}',
    'body.style-light .bs-prog-title{color:#8A5F1C}',
    'body.style-light .bs-prog-line{color:#1B2A36}',
    'body.style-light .bs-prog-hint{color:#4A5B68}',
    'body.style-light .bs-rchip{background:rgba(255,255,255,.85)}',
    'body.style-light .bs-loss{color:#A8443A}',
    'body.style-light .bs-tip{color:#3D4D59}',
    'body.style-light .bs-link{color:#4A5B68}',
    '@media (prefers-reduced-motion:reduce){.bs-sh-box{animation:none}.bs-split i{transition:none}}'
  ].join('\n');
  document.head.appendChild(s);
}

function _bsCss2() {
  if (document.getElementById('bs2-css')) return;
  const s2 = document.createElement('style');
  s2.id = 'bs2-css';
  s2.textContent = [
    /* کارت انتخاب ارتش در برگهٔ حمله */
    '.bs-army{display:flex;align-items:center;gap:clamp(8px,2.6vw,12px);width:100%;text-align:right;direction:rtl;',
    'background:linear-gradient(180deg,rgba(245,198,107,.18),rgba(245,198,107,.06));border:1.5px dashed rgba(245,198,107,.6);',
    'border-radius:14px;padding:clamp(10px,3.4vw,14px);margin:clamp(8px,2.8vw,12px) 0 6px;cursor:pointer;font-family:inherit;color:inherit}',
    '.bs-army:active{transform:scale(.985)}',
    '.bs-army-ico{font-size:clamp(24px,8vw,30px);flex:0 0 auto}',
    '.bs-army-mid{flex:1;min-width:0}',
    '.bs-army-t{display:block;font-size:clamp(13px,4.2vw,15px);color:#ffd873;font-weight:bold}',
    '.bs-army-s{display:block;font-size:clamp(11px,3.4vw,12.5px);color:#e8dcc0;margin-top:3px;line-height:1.7}',
    '.bs-army-ch{font-size:clamp(16px,5vw,22px);color:#f5c66b;flex:0 0 auto}',
    /* دیالوگ انتخاب ارتش */
    '.bs-pk{position:fixed;inset:0;z-index:5100;display:none;direction:rtl}',
    '.bs-pk.show{display:block}',
    '.bs-pk-bg{position:absolute;inset:0;background:rgba(0,0,0,.68)}',
    '.bs-pk-box{position:absolute;left:0;right:0;bottom:0;max-height:92vh;overflow-y:auto;',
    'background:linear-gradient(180deg,#1b2f38,#0b1418);border-top:2px solid #f5c66b;border-radius:20px 20px 0 0;',
    'padding:clamp(10px,3.4vw,14px) clamp(10px,3.4vw,14px) calc(clamp(10px,3.4vw,14px) + env(safe-area-inset-bottom,0px));',
    'color:#fff4dc;font-family:var(--font-persian,Tahoma,sans-serif);animation:bsUp .25s ease-out}',
    '.bs-pk-chips{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:clamp(8px,2.6vw,12px) 0 6px}',
    '.bs-chip{min-width:0;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);color:#fff;border-radius:10px;padding:clamp(7px,2.4vw,9px) 2px;font-family:inherit;font-size:clamp(10.5px,3.2vw,13px);cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.bs-chip.on{background:#f5c66b;color:#2b1a00;border-color:#f5c66b}',
    '.bs-u2{display:flex;align-items:center;gap:clamp(7px,2.2vw,10px);background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:clamp(8px,2.6vw,10px);margin:7px 0}',
    '.bs-u2 img{width:clamp(38px,12vw,46px);height:clamp(38px,12vw,46px);object-fit:contain;flex:0 0 auto}',
    '.bs-u2-mid{flex:1;min-width:0}',
    '.bs-u2-name{font-size:clamp(13px,4vw,15px);color:#fff4dc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.bs-u2-name small{color:#9fb3bd}',
    '.bs-u2-meta{font-size:clamp(10px,3.1vw,11.5px);color:#9fb3bd;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.bs-u2-ctl{display:flex;align-items:center;gap:5px;flex:0 0 auto}',
    '.bs-u2-ctl button{width:clamp(30px,9.6vw,36px);height:clamp(30px,9.6vw,36px);border-radius:10px;border:1px solid #f5c66b;',
    'background:rgba(245,198,107,.15);color:#f5c66b;font-size:18px;cursor:pointer;line-height:1;font-family:inherit}',
    '.bs-u2-ctl button:disabled{opacity:.35;cursor:not-allowed}',
    '.bs-u2-ctl button.bs-u2-max{font-size:clamp(10px,3vw,11.5px);width:auto;padding:0 8px;height:clamp(26px,8.4vw,32px);border-radius:8px;background:rgba(245,198,107,.25)}',
    '.bs-u2-ctl input{width:clamp(46px,14vw,58px);text-align:center;background:rgba(0,0,0,.4);border:1px solid rgba(245,198,107,.5);',
    'border-radius:9px;color:#fff;font-family:inherit;font-size:clamp(13px,4vw,15px);padding:clamp(6px,2vw,8px) 2px;-moz-appearance:textfield}',
    '.bs-u2-ctl input::-webkit-outer-spin-button,.bs-u2-ctl input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}',
    '.bs-pk-tot{display:flex;flex-wrap:wrap;gap:6px 16px;justify-content:center;background:rgba(0,0,0,.4);border:1px solid rgba(245,198,107,.25);border-radius:14px;padding:10px;margin:10px 0 4px;font-size:clamp(11.5px,3.5vw,13px);text-align:center}',
    '.bs-pk-tot b{color:#ffd873;font-size:clamp(12px,3.8vw,14px)}',
    '.bs-pk-actions{display:flex;gap:10px;margin-top:8px}',
    '.bs-pk-ok{flex:1;padding:clamp(12px,4.4vw,16px);font-size:clamp(15px,5vw,19px);border-radius:14px;border:1px solid #7bd88f;',
    'background:linear-gradient(180deg,#66bb6a,#2e7d32);color:#fff;cursor:pointer;font-family:inherit;font-weight:bold}',
    '.bs-pk-ok:disabled{opacity:.5;filter:grayscale(.4);cursor:not-allowed}',
    '.bs-food{font-size:clamp(10.5px,3.2vw,12px);text-align:center;color:#9fb3bd;margin-top:6px}',
    '.bs-go{width:100%;padding:clamp(12px,4.4vw,16px);font-size:clamp(15px,5.2vw,20px);border-radius:14px;border:1px solid #ff8a80;background:linear-gradient(180deg,#ef5350,#b71c1c);color:#fff;cursor:pointer;font-family:inherit;margin-top:10px}',
    '.bs-go:disabled{opacity:.5;filter:grayscale(.4);cursor:not-allowed}',
    /* 📱 خیلی کوچک */
    '@media (max-width:340px){',
    '  .bs-pk-chips{grid-template-columns:repeat(2,minmax(0,1fr))}',
    '  .bs-u2-meta{font-size:10px}',
    '  .bs-pk-tot{gap:4px 10px}',
    '}',
    /* ☀️ استایل سفید */
    'body.style-light .bs-army{background:linear-gradient(180deg,#FFFFFF,#F5F1E8);border-color:rgba(140,100,40,.5)}',
    'body.style-light .bs-army-t{color:#8A5F1C}',
    'body.style-light .bs-army-s{color:#3D4D59}',
    'body.style-light .bs-army-ch{color:#B8860B}',
    'body.style-light .bs-pk-box{background:linear-gradient(180deg,#FFFFFF,#F5F1E8);color:#1B2A36;border-top-color:#D9A03A}',
    'body.style-light .bs-pk-box .bs-sh-name{color:#8A5F1C}',
    'body.style-light .bs-pk-box .bs-sh-lvl{color:#4A5B68}',
    'body.style-light .bs-chip{background:rgba(140,100,40,.06);border-color:rgba(140,100,40,.35);color:#1B2A36}',
    'body.style-light .bs-chip.on{background:#F0C05A;color:#2B1A00;border-color:#F0C05A}',
    'body.style-light .bs-u2{background:rgba(140,100,40,.05);border-color:rgba(140,100,40,.18)}',
    'body.style-light .bs-u2-name{color:#1B2A36}',
    'body.style-light .bs-u2-meta{color:#4A5B68}',
    'body.style-light .bs-u2-ctl button{background:rgba(217,160,58,.15);border-color:#B8860B;color:#8A5F1C}',
    'body.style-light .bs-u2-ctl input{background:#FFFFFF;color:#1B2A36;border-color:rgba(140,100,40,.5)}',
    'body.style-light .bs-pk-tot{background:rgba(140,100,40,.08);border-color:rgba(140,100,40,.25);color:#1B2A36}',
    'body.style-light .bs-pk-tot b{color:#8A5F1C}',
    'body.style-light .bs-food{color:#4A5B68}',
    'body.style-light .bs-go{background:linear-gradient(180deg,#E53935,#B71C1C)}',
    '@media (prefers-reduced-motion:reduce){.bs-pk-box{animation:none}.bs-army:active{transform:none}}'
  ].join('\n');
  document.head.appendChild(s2);
}
function _bsCss() { _bsCss1(); _bsCss2(); }

// ---------------- ۲) برگهٔ حمله ----------------
function openVsScreen(enemyIndex) {
  if (isProcessing) return;
  if (typeof isPeaceTreatyActive === 'function' && isPeaceTreatyActive()) {
    showToast('🕊️ پیمان صلح فعال است — تا پایان آن نمی‌توانی حمله کنی!', 'error');
    playSFX('error'); return;
  }
  if (!_isPlainObj(state.battle)) state.battle = { cd: {}, inProgress: null, lastResult: null, log: [] };
  if (state.battle.inProgress) { showToast('نبرد دیگری در جریان است! ⚔️', 'error'); playSFX('error'); return; }
  if (cdLeft(enemyIndex) > 0) { showToast('ارتش هنوز در حال استراحت است ⏳', 'error'); playSFX('error'); return; }
  if (typeof ENEMIES === 'undefined' || !ENEMIES[enemyIndex]) { showToast('دشمن نامعتبر است! ❌', 'error'); playSFX('error'); return; }
  const enemy = ENEMIES[enemyIndex];
  if (_btInt(state.player_level, 1) < _btInt(enemy.minLevel, 1)) {
    showToast(`برای جنگ با ${escapeHtml(enemy.name || '')} باید سطح ${toFa(enemy.minLevel)} باشی! 🔒`, 'error');
    playSFX('error'); return;
  }
  _bsCss();
  currentEnemyIndex = enemyIndex;
  // ✅ v161: هیچ پیش‌انتخابی نیست — کاربر خودش باید از «انتخاب ارتش» نیرو بگذارد
  resetBattleSelection();
  closeArmyPicker();
  _bsRenderSheet();
  playSFX('battle');
}

function _bsRenderSheet() {
  const e = ENEMIES[currentEnemyIndex];
  let el = document.getElementById('bsSheet');
  if (!el) { el = document.createElement('div'); el.id = 'bsSheet'; el.className = 'bs-sheet'; document.body.appendChild(el); }
  const total = (typeof getTotalArmyCount === 'function') ? _bsN0(getTotalArmyCount(), 0) : 0;
  let h = '<div class="bs-sh-bg" onclick="closeVsScreen()"></div><div class="bs-sh-box">';
  // ✅ v162: فقط نام و سطح دشمن — قدرت ربات نمایش داده نمی‌شود
  h += '<div class="bs-sh-top"><div class="bs-sh-ico">' + escapeHtml(e.icon || '👾') + '</div><div><div class="bs-sh-name">' + escapeHtml(e.name || '') + '</div><div class="bs-sh-lvl">سطح ' + toFa(e.minLevel) + '</div></div><button type="button" class="bs-x" onclick="closeVsScreen()">✕</button></div>';
  if (total <= 0) {
    h += '<div class="bs-empty">🛡️ سربازی نداری!<br>اول از سربازخانه نیرو بساز، بعد برگرد.<br><button type="button" onclick="bsGoBarracks()">رفتن به سربازخانه</button></div></div>';
    el.innerHTML = h; el.className = 'bs-sheet show';
    return;
  }
  // متر شانس (بر پایهٔ انتخاب فعلی — با صفر انتخاب «—» است)
  h += '<div class="bs-meter"><div class="bs-pct" id="bs-pct">—</div><div class="bs-lab" id="bs-lab"></div>';
  h += '<div class="bs-split"><i class="bs-me" id="bs-me-fill" style="width:50%"></i><i class="bs-foe" id="bs-foe-fill" style="width:50%"></i></div>';
  h += '<div class="bs-pw"><span>⚔️ قدرت اعزامی تو: <b id="bs-me-p">0</b></span></div></div>';
  // ✨ کارت «انتخاب ارتش» — تنها راه گذاشتن نیرو (درخواست کاربر)
  h += '<button type="button" class="bs-army" id="bs-army-card" onclick="openArmyPicker()">';
  h += '<span class="bs-army-ico">🛡️</span><span class="bs-army-mid"><span class="bs-army-t">انتخاب ارتش اعزامی</span><span class="bs-army-s" id="bs-army-s">هنوز نیرویی انتخاب نشده</span></span>';
  h += '<span class="bs-army-ch">❯</span></button>';
  h += '<div class="bs-food" id="bs-food"></div>';
  h += '<button type="button" class="bs-go" id="bs-go" onclick="bsGo()">حمله! ⚔️</button></div>';
  el.innerHTML = h;
  el.className = 'bs-sheet show';
  _bsRefreshSheet();
}

function _bsRefreshSheet() {
  const e = ENEMIES[currentEnemyIndex];
  if (!e || !document.getElementById('bs-pct')) return;
  const pp = _bsN0(getSelectedArmyPower(), 0), cnt = _bsN0(getSelectedArmyCount(), 0);
  const ep = _bsN0(e.power, 1);
  const c = _bsChanceOf(pp, ep), d = _bsDiffOf(c);
  const pct = document.getElementById('bs-pct');
  pct.textContent = cnt > 0 ? toFa(c) + '٪' : '—';
  pct.className = 'bs-pct bs-' + d.cls;
  const lab = document.getElementById('bs-lab');
  lab.textContent = cnt > 0 ? d.text : 'سربازی انتخاب نشده'; lab.className = 'bs-lab bs-' + d.cls;
  const me = Math.max(0, Math.min(100, Math.round(pp / Math.max(1, pp + ep) * 100)));
  document.getElementById('bs-me-fill').style.width = me + '%';
  document.getElementById('bs-foe-fill').style.width = (100 - me) + '%';
  document.getElementById('bs-me-p').textContent = toFa(pp);
  const need = _bsFoodNeed(cnt), have = _bsN0(state.azooghe, 0), short = have < need;
  const fd = document.getElementById('bs-food');
  // ✅ v164 (درخواست کاربر): بدون توضیح ریاضیِ «هر سرباز چند آذوقه» — فقط عدد نهایی
  fd.innerHTML = '🌾 هزینهٔ اعزام: <b style="color:' + (short ? '#ff6b6b' : '#7bd88f') + '">' + toFa(need) + '</b>' +
    ' از ' + toFa(have) + ' آذوقهٔ موجود' + (short ? ' — آذوقه کافی نیست!' : '');
  const sEl = document.getElementById('bs-army-s');
  if (sEl) sEl.innerHTML = (cnt > 0 ? '👥 ' + toFa(cnt) + ' سرباز · ⚔️ ' + toFa(pp) + ' قدرت' : 'هنوز نیرویی انتخاب نشده');
  const go = document.getElementById('bs-go');
  let label = 'حمله! ⚔️', off = false;
  if (cnt <= 0) { label = 'اول ارتش را انتخاب کن 🛡️'; off = true; }
  else if (c <= 0) { label = 'ارتشت برای این دشمن خیلی کوچیکه 💪'; off = true; }
  else if (short) { label = 'آذوقه کم است 🌾'; off = true; }
  go.textContent = label; go.disabled = off;
}

// ---------------- ✨ دیالوگ «انتخاب ارتش» ----------------
function openArmyPicker() {
  _bsCss();
  let el = document.getElementById('bsPicker');
  if (!el) { el = document.createElement('div'); el.id = 'bsPicker'; el.className = 'bs-pk'; document.body.appendChild(el); }
  el.innerHTML = '<div class="bs-pk-bg" onclick="closeArmyPicker()"></div><div class="bs-pk-box" id="bs-pk-box"></div>';
  el.classList.add('show');
  _bsRenderPicker();
  playSFX('click');
}
function closeArmyPicker() {
  const el = document.getElementById('bsPicker'); if (el) el.classList.remove('show');
  _bsRefreshSheet();
}

function _bsRenderPicker() {
  const box = document.getElementById('bs-pk-box'); if (!box) return;
  let h = '<div class="bs-sh-top" style="margin-bottom:4px"><div class="bs-sh-ico">🛡️</div><div><div class="bs-sh-name">انتخاب ارتش اعزامی</div><div class="bs-sh-lvl">از هر نیرو، هر تعداد که می‌خواهی</div></div><button type="button" class="bs-x" onclick="closeArmyPicker()">✕</button></div>';
  // میان‌برهای سریع
  h += '<div class="bs-pk-chips">';
  h += '<button type="button" class="bs-chip" onclick="bsPick(1)">همهٔ ارتش</button>';
  h += '<button type="button" class="bs-chip" onclick="bsPick(0.5)">نصف</button>';
  h += '<button type="button" class="bs-chip" onclick="bsPick(0.25)">یک‌چهارم</button>';
  h += '<button type="button" class="bs-chip" onclick="bsPick(0)">صفر کردن</button></div>';
  // ردیف هر نیرو
  for (const k in UNITS_INFO) {
    const u = UNITS_INFO[k], av = _bsN0(state.army && state.army[k], 0);
    let up = 0;
    try { if (typeof getUnitPower === 'function') up = _bsN0(getUnitPower(k, (state.buildings && state.buildings.barracks) || 1), 0); } catch (er) {}
    if (!up) up = _bsN0(u.power, 0);
    const sel = _bsN0(battleSelectedArmy[k], 0);
    const dis = av <= 0 ? ' style="opacity:.45"' : '';
    h += '<div class="bs-u2"' + dis + ' id="bs-u2-' + escapeHtml(k) + '">';
    h += '<img src="' + escapeHtml(u.img || 'ghost/castle.png') + '" alt="" onerror="this.style.display=\'none\'">';
    h += '<div class="bs-u2-mid"><div class="bs-u2-name">' + escapeHtml(u.name || k) + ' <small>(' + toFa(av) + ')</small></div>';
    h += '<div class="bs-u2-meta">⚔️ ' + toFa(up) + ' قدرت</div></div>'; // ✅ v164: آذوقهٔ هر سرباز حذف شد — جمع کل در پایین دیالوگ نشان داده می‌شود
    h += '<div class="bs-u2-ctl">';
    h += '<button type="button" ' + (av <= 0 ? 'disabled' : '') + ' onclick="pkAdj(\'' + escapeHtml(k) + '\',-1)">−</button>';
    h += '<input type="number" inputmode="numeric" min="0" max="' + av + '" value="' + sel + '" id="bs-in-' + escapeHtml(k) + '" onchange="pkInput(\'' + escapeHtml(k) + '\', this.value)" oninput="if(this.value===\'\')return">';
    h += '<button type="button" ' + (av <= 0 ? 'disabled' : '') + ' onclick="pkAdj(\'' + escapeHtml(k) + '\',1)">+</button>';
    h += '<button type="button" class="bs-u2-max" ' + (av <= 0 ? 'disabled' : '') + ' onclick="pkMax(\'' + escapeHtml(k) + '\')">Max</button>';
    h += '</div></div>';
  }
  h += '<div class="bs-pk-tot" id="bs-pk-tot"></div>';
  h += '<div class="bs-pk-actions"><button type="button" class="bs-pk-ok" id="bs-pk-ok" onclick="pkConfirm()">تأیید ارتش ✓</button></div>';
  box.innerHTML = h;
  _bsRefreshPicker();
}

function _bsRefreshPicker() {
  const box = document.getElementById('bs-pk-box'); if (!box) return;
  const e = ENEMIES[currentEnemyIndex] || { power: 1 };
  const pp = _bsN0(getSelectedArmyPower(), 0), cnt = _bsN0(getSelectedArmyCount(), 0);
  const ep = _bsN0(e.power, 1);
  const c = _bsChanceOf(pp, ep), d = _bsDiffOf(c);
  const need = _bsFoodNeed(cnt), have = _bsN0(state.azooghe, 0), short = have < need;
  for (const k in battleSelectedArmy) {
    const inp = document.getElementById('bs-in-' + k);
    if (inp && document.activeElement !== inp) inp.value = battleSelectedArmy[k];
  }
  const tot = document.getElementById('bs-pk-tot');
  if (tot) {
    tot.innerHTML =
      '<span>👥 تعداد: <b>' + toFa(cnt) + '</b></span>' +
      '<span>⚔️ قدرت اعزامی: <b>' + toFa(pp) + '</b></span>' +
      '<span>🎯 شانس پیروزی: <b class="bs-' + (cnt > 0 ? d.cls : 'r') + '">' + (cnt > 0 ? toFa(c) + '٪ · ' + d.text : '—') + '</b></span>' +
      '<span>🌾 آذوقه: <b style="color:' + (short ? '#ff6b6b' : '#7bd88f') + '">' + toFa(need) + '</b> از ' + toFa(have) + (short ? ' (کم است!)' : '') + '</span>';
  }
  const ok = document.getElementById('bs-pk-ok');
  if (ok) { ok.disabled = cnt <= 0; ok.textContent = cnt > 0 ? 'تأیید ارتش ✓' : 'حداقل یک سرباز انتخاب کن'; }
}

function pkAdj(uk, d) {
  if (!(uk in battleSelectedArmy)) return;
  const av = _bsN0(state.army && state.army[uk], 0);
  battleSelectedArmy[uk] = Math.max(0, Math.min(av, _bsN0(battleSelectedArmy[uk], 0) + d));
  playSFX('click');
  _bsRefreshPicker();
}
function pkMax(uk) {
  if (!(uk in battleSelectedArmy)) return;
  battleSelectedArmy[uk] = _bsN0(state.army && state.army[uk], 0);
  playSFX('click');
  _bsRefreshPicker();
}
function pkInput(uk, v) {
  if (!(uk in battleSelectedArmy)) return;
  const av = _bsN0(state.army && state.army[uk], 0);
  let n = parseInt(v, 10);
  if (isNaN(n) || n < 0) n = 0;
  battleSelectedArmy[uk] = Math.min(av, n);
  _bsRefreshPicker();
}
function pkConfirm() {
  const ok = document.getElementById('bs-pk-ok');
  if (!ok || ok.disabled) return;
  playSFX('success');
  closeArmyPicker();
}
function bsPick(p) { playSFX('click'); _bsSelectPct(p); _bsRefreshPicker(); _bsRefreshSheet(); }
function bsGo() {
  const go = document.getElementById('bs-go');
  if (!go || go.disabled) return;
  startBattle(currentEnemyIndex);
}
function bsGoBarracks() {
  try { closeVsScreen(); } catch (e) {}
  try { closeGameModal(); } catch (e) {}
  setTimeout(function () { try { openBuildingModal('barracks'); } catch (e) {} }, 350);
}
function closeVsScreen() {
  const el = document.getElementById('bsSheet'); if (el) el.classList.remove('show');
  const pk = document.getElementById('bsPicker'); if (pk) pk.classList.remove('show');
  const old = document.getElementById('vsScreen'); if (old) old.classList.remove('show');
}


function startBattle(enemyIndex) {
  if (!acquireLock()) return;
  try {
    if (typeof isPeaceTreatyActive === 'function' && isPeaceTreatyActive()) {
      showToast('🕊️ پیمان صلح فعال است — تا پایان آن نمی‌توانی حمله کنی!', 'error');
      playSFX('error'); return;
    }
    if (!_isPlainObj(state.battle)) state.battle = { cd: {}, inProgress: null, lastResult: null, log: [] };
    if (state.battle.inProgress) { showToast('نبرد دیگری در جریان است! ⚔️', 'error'); playSFX('error'); return; }
    if (cdLeft(enemyIndex) > 0) { showToast('ارتش هنوز در حال استراحت است ⏳', 'error'); playSFX('error'); return; }
    if (typeof ENEMIES === 'undefined' || !ENEMIES[enemyIndex]) { showToast('دشمن نامعتبر است! ❌', 'error'); playSFX('error'); return; }
    const enemy = ENEMIES[enemyIndex];
    if (_btInt(state.player_level, 1) < _btInt(enemy.minLevel, 1)) {
      showToast(`برای جنگ با ${escapeHtml(enemy.name || '')} باید سطح ${toFa(enemy.minLevel)} باشی! 🔒`, 'error');
      playSFX('error'); return;
    }
    const pp = getSelectedArmyPower();
    // ✅ FIX ۱ (پرامپت ۲.۶): انتخاب صفر واقعاً صفر است؛ دوبار گارد صریح
    const _selCount = getSelectedArmyCount();
    if (_selCount <= 0 || pp <= 0) { showToast('حداقل یک سرباز انتخاب کن! ⚔️', 'error'); playSFX('error'); return; }

    // 🧪 BALANCE: کسر آذوقه اعزام — دقیقاً بر اساس تعداد انتخاب واقعی
    const _dispatched = _selCount;
    const _foodPerUnit = (typeof ARMY_FOOD_PER_UNIT === 'number' && isFinite(ARMY_FOOD_PER_UNIT) && ARMY_FOOD_PER_UNIT > 0) ? ARMY_FOOD_PER_UNIT : 5;
    const foodCost = Math.max(0, _dispatched * _foodPerUnit);
    if (_btNum(state.azooghe, 0) < foodCost) {
      showToast(`🌾 آذوقه کافی برای اعزام نداری! لازم: ${toFa(foodCost)} — موجودی: ${toFa(_btNum(state.azooghe, 0))}`, 'error');
      playSFX('error'); return;
    }

    playSoundFile('ghost/Sword.mp3', 0.8);
    // ✅ v161: فرمول لجستیک یکتا (config.js) — شانسی که در صفحهٔ حمله نشان داده
    // می‌شود دقیقاً همان شانسی است که نتیجهٔ واقعی نبرد از آن کشیده می‌شود.
    const _winChance = (typeof calcWinChance === 'function') ? calcWinChance(pp, _btNum(enemy.power, 1)) : 50;
    if (_winChance <= 0) { showToast('ارتشت برای این دشمن خیلی کوچیکه! 💪', 'error'); playSFX('error'); return; }
    const _win = Math.random() * 100 < _winChance;
    const now = Date.now();

    transaction(() => {
      state.battle.inProgress = {
        enemyIndex, startTime: now, endTime: now + getBattleDuration(), resolved: false,
        playerPowerAtStart: pp, enemyPowerAtStart: _btNum(enemy.power, 0),
        // ✅ FIX ۱: فقط انتخاب واقعی ذخیره می‌شود؛ fallback مخفی به کل ارتش حذف شد
        win: _win, units: JSON.parse(JSON.stringify(battleSelectedArmy)), lastLogTime: 0,
        foodCost: foodCost
      };
      state.battle.log = [];
      if (foodCost > 0) state.azooghe = Math.max(0, _btNum(state.azooghe, 0) - foodCost);
    });

    saveGame();
    if (typeof missionAdd === 'function') missionAdd('pveAttack', 1);
    if (typeof updateSpecialOfferProgress === 'function') updateSpecialOfferProgress('attack', enemyIndex);
    closeVsScreen();
    currentBuilding = 'battle';
    const enemyBg = enemy.img || 'ghost/bg_war.png';
    const gm = $('gameModal');
    if (gm) {
      gm.style.backgroundImage = `linear-gradient(rgba(16,28,38,0.55), rgba(12,20,26,0.78)), url('${escapeHtml(enemyBg)}')`;
      gm.style.backgroundSize = 'cover';
      gm.style.backgroundPosition = 'center';
    }
    const mc = $('modal-content'); if (mc) mc.innerHTML = '';
    renderBattleInProgress();
    if (gm) gm.classList.add('show');
    showToast(`نبرد با ${escapeHtml(enemy.name || '')} آغاز شد! ⏳`);
    playSFX('success');
  } catch (e) {
    console.error('startBattle failed:', e);
    showToast('خطا در شروع نبرد! ❌', 'error');
    playSFX('error');
  } finally { releaseLock(); }
}

function renderBattleInProgress() {
  const b = state.battle && state.battle.inProgress;
  if (!b) return;
  const enemy = (typeof ENEMIES !== 'undefined') && ENEMIES[b.enemyIndex];
  if (!enemy) {
    state.battle.inProgress = null; saveGame();
    showToast('دشمن نامعتبر است، نبرد لغو شد.', 'error');
    return;
  }
  _bsCss();
  // ✅ BUGFIX: textContent امن است و نباید escapeHtml روی آن اعمال شود
  const mt = $('modal-title'); if (mt) mt.textContent = '⚔️ نبرد با ' + (enemy.name || '');
  const mi = $('modal-img'); if (mi) mi.style.display = 'none';
  const mIcon = $('modal-icon'); if (mIcon) { mIcon.textContent = '⚔️'; mIcon.style.display = 'block'; }
  // ✅ v161: صفحهٔ نبرد در جریان، ساده و تمیز — یک نوار پیشرفت + یک خط وضعیت
  if (!$('battle-inprogress-content')) {
    const mc = $('modal-content');
    if (mc) mc.innerHTML = '<div id="battle-inprogress-content" class="bs-prog">' +
      '<div class="bs-prog-ico">' + escapeHtml(enemy.icon || '⚔️') + '</div>' +
      '<div class="bs-prog-title">ارتشت داره با ' + escapeHtml(enemy.name || '') + ' می‌جنگه!</div>' +
      '<div class="progress-container"><div class="progress-bar" id="battle-progress-bar"></div><div class="progress-text" id="battle-timer-text"></div></div>' +
      '<div class="bs-prog-line" id="battle-log-live"></div>' +
      '<div class="bs-prog-hint">می‌تونی بیرون بری؛ نتیجه خودکار میاد 🔔</div></div>';
  }
  const total = _btNum(b.endTime, 0) - _btNum(b.startTime, 0);
  const elapsed = Date.now() - _btNum(b.startTime, 0);
  const pct = total > 0 ? Math.min(100, (elapsed / total) * 100) : 0;
  const bar = $('battle-progress-bar'); if (bar) bar.style.width = pct + '%';
  const left = Math.max(0, _btNum(b.endTime, 0) - Date.now());
  const timer = $('battle-timer-text'); if (timer) timer.textContent = formatTime(left) + ' مانده';
  const box = $('battle-log-live');
  if (box) {
    const log = Array.isArray(state.battle.log) ? state.battle.log : [];
    box.textContent = log.length ? String(log[log.length - 1]) : 'نبرد شروع شد…';
  }
}


function tickBattleInProgress() {
  const b = state.battle && state.battle.inProgress;
  if (!b || b.resolved) return;
  const now = Date.now();
  const elapsed = now - _btNum(b.startTime, 0);
  if (!Array.isArray(state.battle.log)) state.battle.log = [];
  if (elapsed - _btNum(b.lastLogTime, 0) >= 20000 && state.battle.log.length < 9 && _btNum(b.endTime, 0) - now > 3000) {
    b.lastLogTime = elapsed;
    const logEntry = generateBattleLogEvent(b, elapsed);
    if (logEntry) state.battle.log.push(logEntry);
    saveGame();
  }
  const navBattleBtn = document.querySelector('.nav button[data-nav="نبرد"]');
  if (navBattleBtn && !navBattleBtn.classList.contains('battle-active')) navBattleBtn.classList.add('battle-active');
  if (now >= _btNum(b.endTime, 0)) {
    if (typeof resolveBattle === 'function') resolveBattle();
    if (navBattleBtn) navBattleBtn.classList.remove('battle-active');
  } else if (currentBuilding === 'battle') {
    renderBattleInProgress();
  }
}

function showBattleResult(customResult) {
  const custom = _isPlainObj(customResult) ? customResult : null;
  const r = custom || (state.battle && state.battle.lastResult);
  if (!r) return;
  _bsCss();
  window._viewingResult = custom;
  const nav = document.querySelector('.nav button[data-nav="نبرد"]'); if (nav) nav.classList.remove('battle-active');
  const gm = $('gameModal');
  if (gm && gm.classList.contains('show') && currentBuilding === 'battle') { try { closeGameModal(); } catch (e) {} }
  const win = !!r.victory;
  const rew = _isPlainObj(r.reward) ? r.reward : {};
  const lost = _btInt(r.totalLost, 0), wounded = _btInt(r.wounded, 0);
  // ✅ v161: صفحهٔ نتیجهٔ ساده — ۲ نشان (XP و غنیمت) + «هدف بعدی»؛
  // قدرت ربات و آمار شلوغ نمایش داده نمی‌شود.
  let h = '<div class="result-scroll">';
  h += '<div class="result-banner">' + (win ? 'پیروزی! 🏆' : 'شکست! 💀') + '</div>';
  h += '<div class="result-sub">نبرد با ' + escapeHtml(r.enemyName || '') + (r.levelUp ? ' — 🎉 به سطح ' + toFa(r.levelUp) + ' رسیدی!' : '') + '</div>';
  h += '<div class="bs-rrow"><div class="bs-rchip" style="color:#c084fc">⭐ +' + toFa(_btInt(r.xpGain, 0)) + ' XP</div>';
  if (win && Object.keys(rew).length) h += '<div class="bs-rchip">' + rewardText(rew) + '</div>';
  h += '</div>';
  if (lost > 0 || wounded > 0) h += '<div class="bs-loss">' + (wounded > 0 ? '🩹 زخمی: ' + toFa(wounded) + '  ' : '') + (lost > 0 ? '💀 از دست رفته: ' + toFa(lost) : '') + '</div>';
  if (!win) h += '<div class="bs-tip">💡 با ارتش بزرگ‌تر دوباره امتحان کن؛ زخمی‌ها رو هم از بیمارستان درمان کن.</div>';
  h += '<button type="button" class="bs-link" onclick="openEpicBattleReport()">📜 جزئیات نبرد</button>';
  h += '</div>';
  h += '<div class="result-actions"><button type="button" class="btn-rematch" onclick="bsAfterResult()">هدف بعدی ▶</button><button type="button" class="btn-result-close" onclick="closeResultScreen()">بستن</button></div>';
  let el = document.getElementById('resultScreen');
  if (!el) { el = document.createElement('div'); el.id = 'resultScreen'; document.body.appendChild(el); }
  el.className = 'result-screen ' + (win ? 'victory' : 'defeat');
  el.innerHTML = h;
  el.classList.add('show');
  if (win) {
    if (typeof confetti === 'function') { try { confetti(); } catch (e) {} }
    if (typeof buzz === 'function') { try { buzz([80, 60, 80]); } catch (e) {} }
    playSFX('victory');
  } else {
    if (typeof buzz === 'function') { try { buzz(250); } catch (e) {} }
    playSFX('defeat');
  }
}

function bsAfterResult() {
  try { closeResultScreen(); } catch (e) {}
  setTimeout(function () { try { openBattleModal(); } catch (e) {} }, 300);
}


function openEpicBattleReport() {
  const r = window._viewingResult || (state.battle && state.battle.lastResult);
  if (!r) return;
  if (typeof generateEpicReportData !== 'function') { showToast('گزارش در دسترس نیست ❌', 'error'); return; }
  let data;
  try { data = generateEpicReportData(r); }
  catch (e) { console.error('epic report failed', e); showToast('خطا در گزارش ❌', 'error'); return; }
  const html = `
    <div class="epic-report-overlay" onclick="closeEpicReport(event)">
      <div class="epic-report-box" onclick="event.stopPropagation()">
        <div class="epic-title">${escapeHtml(data.title || '')}</div>
        <div class="epic-subtitle">نبرد با ${escapeHtml(r.enemyName || '')}</div>
        <div class="epic-text"><p>${escapeHtml(data.intro || '')}</p></div>
        <div class="epic-section"><div class="epic-section-title">🛡️ سرنوشت سپاه تو</div><div class="epic-section-text">${data.playerLossText || ''}</div></div>
        <div class="epic-section"><div class="epic-section-title">⚔️ سرنوشت دشمن</div><div class="epic-section-text">${escapeHtml(data.enemyLossText || '')}</div></div>
        <div class="epic-divider"></div>
        <button class="btn-close-epic" onclick="closeEpicReport()">بستن طومار</button>
      </div>
    </div>`;
  let el = document.getElementById('epicReportOverlay');
  if (!el) { el = document.createElement('div'); el.id = 'epicReportOverlay'; document.body.appendChild(el); }
  el.innerHTML = html;
  if (r.victory) playSFX('success'); else playSFX('error');
  if (typeof buzz === 'function') { try { buzz(50); } catch (e) {} }
}

function closeEpicReport(e) {
  if (e && e.target.id !== 'epicReportOverlay') return;
  const el = document.getElementById('epicReportOverlay');
  if (el) el.remove();
}

function closeResultScreen() {
  stopRematchTimer();
  window._viewingResult = null;
  const el = document.getElementById('resultScreen');
  if (el) el.classList.remove('show');
  const epic = document.getElementById('epicReportOverlay');
  if (epic) epic.remove();
}

function openBattleModal() {
  currentBuilding = 'battle';
  const mi = $('modal-img'); if (mi) mi.style.display = 'none';
  const mIcon = $('modal-icon'); if (mIcon) { mIcon.textContent = '⚔️'; mIcon.style.display = 'block'; }
  const gm = $('gameModal');
  if (gm) {
    gm.style.backgroundImage = "linear-gradient(rgba(16,28,38,0.5), rgba(12,20,26,0.72)), url('ghost/bg_war.png')";
    gm.style.backgroundSize = 'cover';
    gm.style.backgroundPosition = 'center';
  }
  if (state.battle && state.battle.inProgress) {
    const mc = $('modal-content'); if (mc) mc.innerHTML = '';
    renderBattleInProgress();
  } else { openBattleMenu(); }
  if (gm) gm.classList.add('show');
}

function openBattleMenu() {
  currentBuilding = 'battle';
  const mt = $('modal-title'); if (mt) mt.textContent = '⚔️ انتخاب میدان نبرد';
  const mi = $('modal-img'); if (mi) mi.style.display = 'none';
  const mIcon = $('modal-icon'); if (mIcon) { mIcon.textContent = '⚔️'; mIcon.style.display = 'block'; }
  const gm = $('gameModal');
  if (gm) gm.style.backgroundImage = "radial-gradient(circle at 50% 10%, #1a2930, #0a1014 90%)";
  const html = `
    <div style="display:flex; flex-direction:column; gap:20px; width:100%; padding:20px;">
      <div class="unit-card" style="cursor:pointer; border-color:var(--gold);" onclick="openPvEScreen()">
        <div style="font-size:40px; width:60px; text-align:center;">🤖</div>
        <div class="unit-info">
          <div class="unit-name" style="font-size:20px;">جنگ با ربات‌ها (PvE)</div>
          <div class="unit-stats">تمرین و کسب غنائم از دشمنان هوشمند</div>
        </div>
        <div style="font-size:24px; color:var(--gold);">❯</div>
      </div>
      <div class="unit-card" style="opacity:0.5; cursor:not-allowed;">
        <div style="font-size:40px; width:60px; text-align:center;">👑</div>
        <div class="unit-info">
          <div class="unit-name" style="font-size:20px;">جنگ با فرمانروا (PvP)</div>
          <div class="unit-stats">به‌زودی... آماده‌سازی سرورهای نبرد واقعی</div>
        </div>
        <div style="font-size:24px; color:#aaa;">🔒</div>
      </div>
    </div>`;
  const mc = $('modal-content'); if (mc) mc.innerHTML = html;
}

function openPvEScreen() {
  if (typeof ENEMIES === 'undefined' || !ENEMIES.length) { showToast('دشمنی موجود نیست! ❌', 'error'); return; }
  currentEnemyIndex = Math.max(0, Math.min(currentEnemyIndex, ENEMIES.length - 1));
  const enemy = ENEMIES[currentEnemyIndex];
  if (!enemy) return;
  clearBattleTimer();
  renderPvEContent();
  battleModalTimer = setInterval(() => {
    const gm = $('gameModal');
    if (currentBuilding === 'battle' && gm && gm.classList.contains('show')) {
      const cd = cdLeft(currentEnemyIndex);
      const btn = document.querySelector('.btn-fight');
      const playerLvl = _btInt(state.player_level, 1);
      const isLocked = playerLvl < _btInt(enemy.minLevel, 1);
      if (btn && !isLocked) {
        if (cd > 0) { btn.disabled = true; btn.textContent = `استراحت ارتش (${formatTime(cd)})`; }
        else { btn.disabled = false; btn.textContent = 'اعلام جنگ ⚔️'; btn.onclick = () => openVsScreen(currentEnemyIndex); }
      }
    } else { clearBattleTimer(); }
  }, 1000);
}

function renderPvEContent() {
  if (typeof ENEMIES === 'undefined' || !ENEMIES.length) return;
  const enemy = ENEMIES[currentEnemyIndex];
  if (!enemy) return;
  const cd = cdLeft(currentEnemyIndex);
  const enemyImg = enemy.img || 'ghost/bg_war.png';
  const playerLvl = _btInt(state.player_level, 1);
  const isLocked = playerLvl < _btInt(enemy.minLevel, 1);
  const mt = $('modal-title'); if (mt) mt.textContent = '🎯 انتخاب هدف';

  if (!document.getElementById('pve-fit-css')) {
    const st = document.createElement('style');
    st.id = 'pve-fit-css';
    st.textContent = `
      #modal-content .pve-root { width:100%; max-width:100%; display:flex; flex-direction:column; gap:10px; box-sizing:border-box; }
      #modal-content .pve-nav { display:flex; align-items:center; justify-content:space-between; width:100%; flex-shrink:0; }
      #modal-content .pve-img-wrap { width:95%; max-width:380px; height:clamp(140px, 30vh, 220px); border-radius:20px; overflow:hidden; margin:0 auto; background:#0a1014; position:relative; flex-shrink:0; }
      #modal-content .pve-title-row { text-align:center; width:100%; flex-shrink:0; }
      #modal-content .pve-reward { display:flex; justify-content:center; width:100%; background:rgba(0,0,0,0.4); padding:8px; border-radius:10px; flex-shrink:0; }
      #modal-content .pve-dock { position:sticky; bottom:0; width:100%; padding-top:10px; margin-top:auto; z-index:5; background:linear-gradient(to top, rgba(14,24,32,0.95) 55%, rgba(14,24,32,0.82) 80%, rgba(14,24,32,0) 100%); }
    `;
    document.head.appendChild(st);
  }

  const html = `
    <div class="pve-root">
      <div class="pve-nav">
        <button class="btn-action" style="width:45px; padding:5px; font-size:20px; margin:0;" onclick="changeEnemy(1)">❮</button>
        <div style="font-family:'Lalezar'; font-size:16px; color:#aaa;">هدف ${toFa(currentEnemyIndex + 1)} از ${toFa(ENEMIES.length)}</div>
        <button class="btn-action" style="width:45px; padding:5px; font-size:20px; margin:0;" onclick="changeEnemy(-1)">❯</button>
      </div>
      <div class="pve-img-wrap" style="border: 3px solid ${isLocked ? '#8a2a2a' : 'var(--gold)'}; box-shadow: ${isLocked ? '0 0 20px rgba(255,82,82,0.35)' : '0 0 25px rgba(245,198,107,0.5)'};">
        <img src="${escapeHtml(enemyImg)}" style="width:100%; height:100%; object-fit:cover; ${isLocked ? 'filter: brightness(0.85) saturate(0.95);' : ''}" onerror="this.onerror=null;this.src='ghost/bg_war.png'">
        ${isLocked ? `<div style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; background:linear-gradient(to bottom, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.45) 60%, rgba(0,0,0,0.7) 100%);">
          <div style="font-size:58px; margin-bottom:8px; filter:drop-shadow(0 0 14px #000) drop-shadow(0 4px 8px rgba(0,0,0,0.95));">🔒</div>
          <div style="font-family:'Lalezar'; color:#ff5252; font-size:15px; text-shadow:0 2px 6px #000, 0 0 10px #000; background:rgba(0,0,0,0.55); padding:4px 14px; border-radius:20px; border:1px solid rgba(255,82,82,0.6);">قفل شده — نیاز به سطح ${toFa(enemy.minLevel || 1)}</div>
        </div>` : ''}
      </div>
      <div class="pve-title-row">
        <div style="font-family:'Lalezar'; font-size:20px; color:${isLocked ? '#888' : 'var(--gold)'}; margin-bottom:4px;">${escapeHtml(enemy.icon || '')} ${escapeHtml(enemy.name || '')}</div>
        <div style="font-size:12px; color:#ccc; line-height:1.5; padding:0 10px;">${escapeHtml(enemy.lore || '')}</div>
      </div>
      <div class="pve-reward">
        <div style="text-align:center;">
          <div style="font-size:11px; color:#aaa; margin-bottom:3px;">غنائم در صورت پیروزی</div>
          <div style="font-family:'Lalezar'; color:var(--gold); font-size:14px;">${rewardText(enemy.reward)}</div>
        </div>
      </div>
      <div class="pve-dock">
        ${isLocked
          ? `<button class="btn-fight" style="width:100%; padding:14px; font-size:17px; border-radius:15px; background:#333; border-color:#555; color:#aaa; cursor:not-allowed; margin:0;" disabled>نیاز به سطح ${toFa(enemy.minLevel)} 🔒</button>`
          : `<button class="btn-fight" style="width:100%; padding:14px; font-size:17px; border-radius:15px; margin:0;" onclick="openVsScreen(${currentEnemyIndex})" ${cd > 0 ? 'disabled' : ''}>${cd > 0 ? `استراحت ارتش (${formatTime(cd)})` : 'اعلام جنگ ⚔️'}</button>`}
      </div>
    </div>
  `;
  const mc = $('modal-content'); if (mc) mc.innerHTML = html;
}

function changeEnemy(dir) {
  if (typeof ENEMIES === 'undefined' || !ENEMIES.length) return;
  currentEnemyIndex += dir;
  if (currentEnemyIndex < 0) currentEnemyIndex = ENEMIES.length - 1;
  if (currentEnemyIndex >= ENEMIES.length) currentEnemyIndex = 0;
  openPvEScreen();
  playSFX('click');
}

function resolveBattle() {
  const b = state.battle && state.battle.inProgress;
  if (!b || b.resolved) return;
  if (typeof ENEMIES === 'undefined' || !ENEMIES[b.enemyIndex]) {
    state.battle.inProgress = null; saveGame();
    showToast('نبرد لغو شد (دشمن نامعتبر)', 'error');
    return;
  }
  const enemy = ENEMIES[b.enemyIndex];

  // ✅ FIX ۴ (پرامپت ۲.۸): نتیجهٔ XP از داخل تراکنش بیرون کشیده می‌شود؛
  // پیام/صدای لول‌آپ و updateUI فقط «بعد از» موفقیت تراکنش اجرا می‌شوند.
  let _xpRes = { boosted: 0, gained: 0, level: 0 };

  try {
    transaction(() => {
      b.resolved = true;
      const win = (typeof b.win === 'boolean') ? b.win : (_btNum(b.playerPowerAtStart, 0) * (0.85 + Math.random() * 0.3) >= _btNum(b.enemyPowerAtStart, 1) * (0.85 + Math.random() * 0.3));
      const hospitalLvl = Math.max(1, _btInt(state.buildings && state.buildings.hospital, 1));
      const _hr = (typeof HOSPITAL_RESCUE !== 'undefined' && HOSPITAL_RESCUE) ? HOSPITAL_RESCUE : { base: 0.30, perLevel: 0.015, max: 0.70 };
      const healRate = Math.min(_hr.max, _hr.base + (hospitalLvl - 1) * _hr.perLevel);
      if (!_isPlainObj(state.hospital)) state.hospital = { wounded: {} };
      if (!_isPlainObj(state.hospital.wounded)) state.hospital.wounded = {};
      const lostDead = [];

      // ✅ FIX ۳ (پرامپت ۲.۷): شمارش دقیق نیروهای «اعزامی همین نبرد»
      let sentBefore = 0;
      if (_isPlainObj(b.units)) {
        for (const k in b.units) {
          if (_isBadKey(k)) continue;
          sentBefore += Math.max(0, Math.floor(_btNum(b.units[k], 0)));
        }
      }

      let totalLost = 0, totalWounded = 0, deployedCasualties = 0;
      for (const k in state.army) {
        if (_isBadKey(k) || !Object.prototype.hasOwnProperty.call(state.army, k)) continue;
        const n = _btInt(state.army[k], 0);
        if (!n || typeof UNITS_INFO === 'undefined' || !UNITS_INFO[k]) continue;
        let sent = (b.units && typeof b.units[k] === 'number' && isFinite(b.units[k])) ? Math.floor(b.units[k]) : 0;
        sent = Math.max(0, Math.min(n, sent));
        if (sent <= 0) continue;
        const _cr = (typeof BATTLE_CASUALTY_RATES !== 'undefined' && BATTLE_CASUALTY_RATES) ? BATTLE_CASUALTY_RATES : { winBase: 0.05, winSpread: 0.03, loseBase: 0.15, loseSpread: 0.05 };
        const baseRate = win ? _cr.winBase : _cr.loseBase;
        const spread = win ? _cr.winSpread : _cr.loseSpread;
        const exp = sent * (baseRate + Math.random() * spread);
        const totalCasualties = Math.min(sent, Math.floor(exp) + (Math.random() < exp - Math.floor(exp) ? 1 : 0));
        if (totalCasualties > 0) {
          const woundedExp = totalCasualties * healRate;
          const woundedCount = Math.min(totalCasualties, Math.floor(woundedExp) + (Math.random() < woundedExp - Math.floor(woundedExp) ? 1 : 0));
          const deadCount = totalCasualties - woundedCount;
          state.army[k] = n - totalCasualties;
          deployedCasualties += totalCasualties;
          if (woundedCount > 0) {
            state.hospital.wounded[k] = _btInt(state.hospital.wounded[k], 0) + woundedCount;
            totalWounded += woundedCount;
          }
          if (deadCount > 0) {
            totalLost += deadCount;
            lostDead.push({ name: UNITS_INFO[k].name || k, n: deadCount });
          }
        }
      }

      // ✅ FIX ۳: دو مفهوم جدا — بازماندگان اعزامی همین نبرد / کل ارتش باقی‌مانده در قلعه
      let armyAfter = 0;
      for (const k in state.army) {
        if (_isBadKey(k) || !Object.prototype.hasOwnProperty.call(state.army, k)) continue;
        armyAfter += Math.max(0, _btInt(state.army[k], 0));
      }
      const deployedSurvivors = Math.max(0, sentBefore - deployedCasualties);

      const reward = win && _isPlainObj(enemy.reward) ? { ...enemy.reward } : {};
      if (win) {
        if (b.enemyIndex >= 4 && b.enemyIndex <= 6 && Math.random() < 0.35) reward.ironKey = 1;
        if (b.enemyIndex >= 7 && b.enemyIndex <= 9 && Math.random() < 0.25) reward.goldKey = 1;
        if (b.enemyIndex === ENEMIES.length - 1 && Math.random() < 0.10) reward.purpleKey = 1;
      }
      for (const rKey in reward) {
        if (_isBadKey(rKey)) continue;
        const rVal = _btNum(reward[rKey], 0);
        if (rVal <= 0) continue;
        if (state[rKey] !== undefined) { state[rKey] = _btNum(state[rKey], 0) + rVal; }
        else {
          if (!_isPlainObj(state.inventory)) state.inventory = {};
          state.inventory[rKey] = _btNum(state.inventory[rKey], 0) + rVal;
        }
      }
      if (win && typeof econLog === 'function') econLog('battle', 'غنیمت نبرد ' + (enemy.name || ''), reward);
      if (win && typeof missionAdd === 'function') {
        missionAdd('win3', 1); missionAdd('win5', 1);
        if (b.enemyIndex === ENEMIES.length - 1) missionAdd('dragon', 1);
      }
      const _ppS = _btNum(b.playerPowerAtStart, 0), _epS = Math.max(1, _btNum(b.enemyPowerAtStart, 1));
      const xpGain = win ? Math.floor(_btNum(enemy.power, 0) / 5) : ((_ppS / _epS >= 0.5) ? Math.floor(_btNum(enemy.power, 0) / 20) : 0);
      // ✅ FIX ۴: هستهٔ XP بدون اثر جانبی، داخل تراکنش
      try { _xpRes = addXPCore(xpGain); } catch (e) { console.warn('addXPCore failed', e); }

      if (win) state.playerWins = (state.playerWins || 0) + 1; else state.playerLosses = (state.playerLosses || 0) + 1;
      state.battle.lastResult = {
        victory: win, enemyName: enemy.name || '', enemyIndex: b.enemyIndex,
        playerPower: _btNum(b.playerPowerAtStart, 0), enemyPower: _btNum(b.enemyPowerAtStart, 0),
        reward, lost: lostDead, totalLost, wounded: totalWounded,
        sentCount: sentBefore,
        survivors: deployedSurvivors,
        survivorsDeployed: deployedSurvivors,
        armyAfter: armyAfter,
        duration: Math.round((_btNum(b.endTime, 0) - _btNum(b.startTime, 0)) / 1000),
        log: Array.isArray(state.battle.log) ? [...state.battle.log] : [],
        xpGain, levelUp: (_xpRes && _xpRes.gained > 0) ? _xpRes.level : 0
      };
      state.battle.inProgress = null;
      state.battle.cd[b.enemyIndex] = Date.now() + getBattleCooldown(b.enemyIndex);
    });

    if (typeof updateUI === 'function') updateUI();
    saveGame();

    // 🗝️ v167: جایزهٔ ۵ کلید طلایی با رسیدن به سطح ۲ (دیالوگ ویژه)
    try { if (typeof maybeDay1GoldKeys === 'function') maybeDay1GoldKeys(); } catch (e) {}

    // ✅ FIX ۴: اثرهای جانبی XP فقط پس از commit موفق تراکنش
    if (_xpRes && _xpRes.gained > 0) commitXPSideEffects(_xpRes);

    const _result = state.battle.lastResult;
    if (_result && typeof addMessage === 'function') {
      const title = _result.victory ? `🏆 پیروزی بر ${_result.enemyName}` : `💀 شکست از ${_result.enemyName}`;
      const rewardTextPlain = Object.keys(_result.reward || {}).map(k => {
        const name = (typeof resNames !== 'undefined' && resNames[k]) || k;
        return `${toFa(_result.reward[k])} ${name}`;
      }).join('، ');

      const body = _result.victory
        ? `نبرد با ${_result.enemyName} پیروز شد. غنائم: ${rewardTextPlain || 'بدون غنیمت'}`
        : `نبرد با ${_result.enemyName} شکست خورد. تلفات: ${toFa(_result.totalLost)}`;

      addMessage('battle', _result.victory ? '🏆' : '💀', title, body, {
        victory: _result.victory, enemyName: _result.enemyName, enemyIndex: _result.enemyIndex,
        playerPower: _result.playerPower, enemyPower: _result.enemyPower, totalLost: _result.totalLost,
        wounded: _result.wounded, survivors: _result.survivors, duration: _result.duration,
        xpGain: _result.xpGain, levelUp: _result.levelUp, reward: _result.reward,
        lost: _result.lost, log: _result.log
      });
    }
    if (currentBuilding === 'battle') {
      if (typeof showBattleResult === 'function') showBattleResult();
    } else if (_result) {
      showToast(_result.victory ? '🏆 نبرد تمام شد! نتیجه به پیغام‌ها رفت' : '💀 نبرد تمام شد!', _result.victory ? 'success' : 'error');
    }
  } catch (err) {
    console.error('خطا در پایان نبرد (rollback شد):', err);
    // ✅ FIX ۵ (پرامپت ۲.۹) — سیاست مستند خطای داخلی نبرد:
    //   ۱) تراکنش rollback شده است؛ هیچ پاداش/XP/تلفاتی ثبت نشده است.
    //   ۲) آذوقهٔ پرداخت‌شده دقیقاً یک‌بار برگردانده می‌شود (با صفر کردن b.foodCost).
    //   ۳) کول‌داون ثبت نمی‌شود تا بازیکن بدون جریمه بتواند دوباره تلاش کند.
    //   ۴) نبرد پاک می‌شود؛ وضعیت داده‌ای اتمیک و قابل بازیابی می‌ماند.
    try {
      if (b && typeof b.foodCost === 'number' && b.foodCost > 0) {
        state.azooghe = _btNum(state.azooghe, 0) + b.foodCost;
        b.foodCost = 0;
      }
    } catch (e) {}
    try {
      if (!_isPlainObj(state.battle)) state.battle = { cd: {}, inProgress: null, lastResult: null, log: [] };
      state.battle.inProgress = null;
    } catch (e) {}
    saveGame();
    showToast('خطا در پایان نبرد ❌ — آذوقه برگردانده شد؛ می‌توانی دوباره تلاش کنی', 'error');
  }
}

function generateEpicReportData(r) {
  if (!_isPlainObj(r)) return { title: '📜 گزارش نبرد', intro: '', playerLossText: '', enemyLossText: '' };
  const lostList = Array.isArray(r.lost) ? r.lost.filter(x => _isPlainObj(x) && typeof x.name === 'string' && isFinite(x.n) && x.n > 0) : [];
  const woundedN = _btInt(r.wounded, 0);
  let playerLossText = '';
  if (lostList.length === 0 && woundedN === 0) {
    playerLossText = '✨ سپاه تو همچون کوهی استوار بود و هیچ سربازی از دست نرفت. افسانه‌ی شکست‌ناپذیری تو در تاریخ ثبت شد.';
  } else {
    const lostLines = lostList.map(x => `💀 ${escapeHtml(x.name)}: ${toFa(x.n)} سرباز`).join('<br>');
    let text = `این نبرد بهای سنگینی داشت. خون پاک سربازان تو بر خاک ریخت:<br><div style="color:#ff8a80; margin-top:10px;">${lostLines}</div>`;
    if (woundedN > 0) text += `<br><div style="color:#4caf50; margin-top:5px;">🩹 ${toFa(woundedN)} سرباز زخمی به بیمارستان منتقل شدند.</div>`;
    playerLossText = text;
  }
  const enemyPower = _btNum(r.enemyPower, 0);
  const simulatedEnemyLoss = Math.floor((enemyPower / 50) * (r.victory ? 1.5 : 0.8));
  const enemyLossText = r.victory
    ? `دشمن در برابر عظمت سپاه تو زانو زد. حدود ${toFa(simulatedEnemyLoss)} نفر از نیروهایشان به هلاکت رسیدند و مابقی پای به فرار گذاشتند.`
    : `اگرچه ما شکست خوردیم، اما ضربات سنگینی بر پیکره‌ی دشمن وارد کردیم. تخمین زده می‌شود حدود ${toFa(simulatedEnemyLoss)} نفر از دشمنان نیز در این نبرد جان باخته باشند.`;
  return {
    title: r.victory ? '🏆 فتح بزرگ' : '💀 میدان خون',
    intro: r.victory
      ? 'آسمان از دود آتش سرخ شده بود و زمین از ضربه‌ی شمشیرها می‌لرزید. اما در نهایت، پرچم تو بر فراز تپه‌های خونین برافراشته شد...'
      : 'میدان نبرد به گورستانی تاریک تبدیل شد. دشمن با نیرویی شیطانی هجوم آورد و صفوف ما را در هم شکست. اما نام تو با افتخار در تاریخ باقی خواهد ماند...',
    playerLossText,
    enemyLossText
  };
}

// ================================================================
// 🗝️ جایزهٔ ویژهٔ رسیدن به سطح ۲: ۵ کلید طلایی (v167)
// وقتی بازیکن برای اولین بار به سطح ۲ برسد، یک دیالوگ جشنواره‌ای با
// پرتوهای طلایی و ۵ کلید چرخان نشان داده می‌شود.
// (از battle_simple.js به battle.js منتقل شد — v162؛ تغییر تریگر: v167)
// ================================================================
const _D1_FLAG = 'bok_d1_goldkeys_v1';

function _d1Css() {
  if (document.getElementById('bs-d1-css')) return;
  const s = document.createElement('style');
  s.id = 'bs-d1-css';
  s.textContent = [
    '.d1k-ov{position:fixed;inset:0;z-index:100002;display:flex;align-items:center;justify-content:center;direction:rtl;padding:16px;background:rgba(6,8,14,.86);backdrop-filter:blur(4px);animation:d1kFade .3s ease-out}',
    '@keyframes d1kFade{from{opacity:0}to{opacity:1}}',
    '.d1k-card{position:relative;width:min(92vw,380px);max-height:88vh;overflow:auto;border-radius:20px;padding:clamp(16px,5vw,24px) clamp(14px,4.4vw,22px) calc(clamp(16px,5vw,24px) + env(safe-area-inset-bottom,0px));text-align:center;background:radial-gradient(circle at 50% 0%,#2a2410,#12100a 70%);border:2px solid #f0c05a;box-shadow:0 0 40px rgba(240,192,90,.35),0 18px 50px rgba(0,0,0,.7);font-family:var(--font-persian,Tahoma,sans-serif);color:#fff4dc;animation:d1kPop .45s cubic-bezier(.2,1.4,.4,1)}',
    '@keyframes d1kPop{from{transform:scale(.7);opacity:0}to{transform:scale(1);opacity:1}}',
    '.d1k-rays{position:absolute;top:-140px;left:50%;width:520px;height:520px;transform:translateX(-50%);background:conic-gradient(from 0deg,rgba(240,192,90,.22) 0deg 12deg,transparent 12deg 34deg,rgba(240,192,90,.22) 34deg 46deg,transparent 46deg 68deg,rgba(240,192,90,.22) 68deg 80deg,transparent 80deg 102deg,rgba(240,192,90,.22) 102deg 114deg,transparent 114deg 136deg,rgba(240,192,90,.22) 136deg 148deg,transparent 148deg 170deg,rgba(240,192,90,.22) 170deg 182deg,transparent 182deg 204deg,rgba(240,192,90,.22) 204deg 216deg,transparent 216deg 238deg,rgba(240,192,90,.22) 238deg 250deg,transparent 250deg 272deg,rgba(240,192,90,.22) 272deg 284deg,transparent 284deg 306deg,rgba(240,192,90,.22) 306deg 318deg,transparent 318deg 340deg,rgba(240,192,90,.22) 340deg 352deg,transparent 352deg 360deg);border-radius:50%;filter:blur(2px);animation:d1kSpin 14s linear infinite;pointer-events:none;z-index:0}',
    '@keyframes d1kSpin{to{transform:translateX(-50%) rotate(360deg)}}',
    '.d1k-inner{position:relative;z-index:1}',
    '.d1k-title{font-size:clamp(18px,6vw,26px);font-weight:bold;color:#ffd873;text-shadow:0 0 18px rgba(240,192,90,.65),0 2px 4px #000;margin:4px 0 2px}',
    '.d1k-sub{font-size:clamp(13px,4vw,16px);color:#fff4dc;line-height:1.9;margin:8px 0 4px}',
    '.d1k-keys{display:flex;justify-content:center;gap:clamp(4px,1.6vw,10px);margin:14px 0 6px;flex-wrap:wrap}',
    '.d1k-key{width:clamp(40px,13vw,56px);height:clamp(40px,13vw,56px);border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:clamp(22px,7.4vw,32px);background:radial-gradient(circle at 35% 30%,#ffe9a8,#e8b23c 70%);border:2px solid #fff0c0;box-shadow:0 4px 14px rgba(0,0,0,.5),0 0 16px rgba(240,192,90,.55);animation:d1kKey .55s cubic-bezier(.2,1.6,.4,1) backwards}',
    '@keyframes d1kKey{from{transform:translateY(-26px) scale(.2) rotate(-40deg);opacity:0}60%{transform:translateY(4px) scale(1.12) rotate(6deg);opacity:1}to{transform:none;opacity:1}}',
    '.d1k-note{font-size:clamp(10.5px,3.2vw,12.5px);color:#d9c89a;line-height:1.8;margin:10px 0 4px}',
    '.d1k-note b{color:#ffd873}',
    '.d1k-btn{width:100%;margin-top:12px;padding:clamp(12px,4vw,15px);border:0;border-radius:14px;font-family:inherit;font-size:clamp(15px,4.6vw,18px);font-weight:bold;cursor:pointer;color:#2b1a00;background:linear-gradient(180deg,#ffdf8e,#d9a03a);box-shadow:0 4px 14px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.6)}',
    '.d1k-btn:active{transform:scale(.97)}',
    '@media (prefers-reduced-motion:reduce){.d1k-rays{animation:none}.d1k-key{animation:none}.d1k-card{animation:none}}'
  ].join('\n');
  document.head.appendChild(s);
}

function showDay1GoldKeysDialog() {
  _d1Css();
  const old = document.getElementById('d1kOverlay'); if (old && old.parentNode) old.parentNode.removeChild(old);
  const ov = document.createElement('div');
  ov.id = 'd1kOverlay';
  ov.className = 'd1k-ov';
  let keys = '';
  for (let i = 0; i < 5; i++) keys += '<div class="d1k-key" style="animation-delay:' + (i * 0.14 + 0.2) + 's">🗝️</div>';
  ov.innerHTML =
    '<div class="d1k-card"><div class="d1k-rays"></div><div class="d1k-inner">' +
    '<div class="d1k-title">🎁 جایزهٔ ویژهٔ سطح ۲!</div>' +
    '<div class="d1k-sub">به‌خاطر رسیدن به <b style="color:#ffd873">سطح ۲</b>، ۵ کلید طلایی مال تو شد! 🎉</div>' +
    '<div class="d1k-keys">' + keys + '</div>' +
    '<div class="d1k-note">با کلید طلایی می‌تونی <b>صندوق نقرهٔ فروشگاه</b> رو باز کنی و غنیمت بگیری! برای دیدن جوایز هر صندوق، در فروشگاه دکمهٔ «جوایز» کنارش رو بزن 🎁</div>' +
    '<button type="button" class="d1k-btn" id="d1kBtn">دریافت کلیدها ✨</button>' +
    '</div></div>';
  document.body.appendChild(ov);
  playSFX('success');
  if (typeof confetti === 'function') { try { confetti(); } catch (e) {} }
  const btn = document.getElementById('d1kBtn');
  if (btn) btn.onclick = function () {
    playSFX('click');
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    try { if (typeof showToast === 'function') showToast('🗝️ ۵ کلید طلایی به انبارت اضافه شد!'); } catch (e) {}
  };
}

// ✅ v168 (اصلاح P1): جایزهٔ ۵ کلید طلایی با رسیدن به سطح ۲ — فقط یک بار برای هر سیو.
// صدا زده می‌شود از: ۱) commitXPSideEffects (رویداد واقعی لول‌آپ — helpers.js)،
// ۲) انتهای resolveBattle (battle.js)، ۳) یک‌باره هنگام boot (main.js).
// polling هر ثانیه از gameTick حذف شد (ریشهٔ باگ تکرار جایزه وقتی localStorage خطا می‌دهد).
//
// لایه‌های گارد:
//   گارد ۱ (پایدار + حافظه): state.d1KeysGiven — داخل همان JSON سیوِ اصلی ذخیره
//   می‌شود؛ یعنی «۵ کلید» و «ثبت گرفته‌شدن» در یک نوشتنِ واحد (اتمیک) می‌نشینند.
//   حتی اگر ذخیره شکست بخورد، فلگ در حافظهٔ همان session باقی می‌ماند → تکرار نمی‌شود.
//   گارد ۲ (legacy): پرچم قدیمی bok_d1_goldkeys_v1 — بازیکنی که قبلاً جایزه گرفته،
//   حتی با سیوهای قدیمی، دوباره جایزه نمی‌گیرد.
function maybeDay1GoldKeys() {
  try {
    // 🛡️ گارد ۱ — پایدار داخل خود سیو + حافظهٔ session
    if (state.d1KeysGiven === true) {
      // همگام‌سازی پرچم قدیمی اگر جا مانده باشد (برای سازگاری نسخه‌های قبل)
      try {
        if (typeof lsGet === 'function' && !lsGet(_D1_FLAG) && typeof lsSet === 'function') lsSet(_D1_FLAG, '1');
      } catch (e2) {}
      return;
    }
    // 🛡️ گارد ۲ — بازیکن قدیمی که جایزه را در نسخه‌های قبلی گرفته است
    if (typeof lsGet === 'function' && lsGet(_D1_FLAG)) {
      state.d1KeysGiven = true;
      try { if (typeof saveGame === 'function') saveGame(); } catch (e2) {}
      return;
    }
    if (_bsN0(state.player_level, 1) < 2) return;   // فقط وقتی بازیکن به سطح ۲ رسیده باشد
    // 🎁 اعطا + ثبت در همان شیء state (اول هر دو تغییر، بعد ذخیره → اتمیک در یک JSON)
    if (!_bsIsObj(state.inventory)) state.inventory = {};
    state.inventory.goldKey = _bsN0(state.inventory.goldKey, 0) + 5;
    state.d1KeysGiven = true;
    if (typeof saveGame === 'function') {
      const _svOK = saveGame();
      // پرچم قدیمی فقط بعد از ذخیرهٔ موفق سیو اصلی ثبت می‌شود تا حالت
      // «پرچم هست ولی کلیدها ذخیره نشد» (از دست رفتن جایزه) رخ ندهد.
      if (_svOK === true && typeof lsSet === 'function') { try { lsSet(_D1_FLAG, '1'); } catch (e2) {} }
    } else if (typeof lsSet === 'function') { try { lsSet(_D1_FLAG, '1'); } catch (e2) {} }
    if (typeof updateUI === 'function') updateUI();
    setTimeout(function () { showDay1GoldKeysDialog(); }, 1600);
  } catch (e) { console.warn('day1 goldkeys failed', e); }
}
