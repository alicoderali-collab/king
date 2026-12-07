// ============================================================
// ⚔️ BATTLE OF KINGS - js/helpers.js (v9 - MASTER FINAL)
// ============================================================

const _isPlainObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const _isBadKey = (k) => k === '__proto__' || k === 'constructor' || k === 'prototype';

let isProcessing = false;
let lastActionTime = 0;
const ACTION_COOLDOWN_MS = 50;
let currentBuilding = null;
let isLoadingScreenActive = false;
let currentCraftItem = null;
let currentCraftQty = 1;
let currentCraftType = null;
let cancelArm = { smith: 0, lumber: 0 };
let profileConfirmArm = 0;
let profileConfirmId = null;
let lastNotifKey = '';
let toastTimer = null;
let audioCtxSFX = null;
let currentShopTab = 'resources';
let currentSpeedupTarget = null;
let _txDepth = 0;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function safeNum(n, fallback = 0) {
  if (typeof n !== 'number') n = Number(n);
  if (!isFinite(n) || isNaN(n) || n < 0) return fallback;
  return n;
}
function safeInt(n, fallback = 0) { return Math.floor(safeNum(n, fallback)); }
function safeString(s, fallback = '') { return (s == null) ? fallback : String(s); }

function acquireLock() {
  const now = Date.now();
  if (isProcessing || (now - lastActionTime) < ACTION_COOLDOWN_MS) return false;
  isProcessing = true; lastActionTime = now; return true;
}
function releaseLock() { isProcessing = false; }

function takeSnapshot() {
  if (typeof state === 'undefined' || !state || typeof state !== 'object') return null;
  try { return JSON.parse(JSON.stringify(state)); } catch (e) { return null; }
}
function restoreSnapshot(snap) {
  if (typeof state === 'undefined' || !state || !snap) return;
  const snapKeys = Object.keys(snap);
  for (const key of Object.keys(state)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    if (!snapKeys.includes(key)) {
      try { delete state[key]; } catch (e) {}
    }
  }
  for (const key in snap) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    try { state[key] = snap[key]; } catch (e) {}
  }
}
function transaction(fn, onRollback) {
  if (typeof fn !== 'function') return undefined;
  if (_txDepth > 0) { _txDepth++; try { return fn(); } finally { _txDepth--; } }
  const snapshot = takeSnapshot();
  _txDepth = 1;
  try {
    const result = fn();
    _txDepth = 0;
    return result;
  } catch (e) {
    if (!(e && /^(insufficient|insufficient funds|no gold|no_res|no_wounded|invalid time|gold spent failed)$/.test(String(e.message)))) {
      console.error('❌ تراکنش شکست خورد، بازگشت:', e);
    }
    try { restoreSnapshot(snapshot); } catch (re) { console.error('Rollback failed:', re); }
    _txDepth = 0;
    if (typeof onRollback === 'function') { try { onRollback(e); } catch (cbErr) {} }
    throw e;
  }
}
function transactionSafe(fn, onRollback) {
  try { return { ok: true, value: transaction(fn, onRollback) }; }
  catch (e) { return { ok: false, error: e }; }
}

window.addEventListener('error', (e) => {
  console.error('خطای پیش‌بینی نشده:', e.error || e.message);
  releaseLock();
});
window.addEventListener('unhandledrejection', (e) => {
  console.error('Promise Rejected:', e.reason);
  releaseLock();
});

const toFa = (n) => { n = safeInt(n, 0); return n.toLocaleString('fa-IR'); };

function escapeHtml(s) {
  if (s == null) return '';
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

const faDigits = (n) => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const pad2 = (n) => faDigits(n).padStart(2, '۰');

const formatTime = (ms) => {
  let total = Math.max(0, Math.ceil(safeNum(ms, 0) / 1000));
  const d = Math.floor(total / 86400); total %= 86400;
  const h = Math.floor(total / 3600); total %= 3600;
  const m = Math.floor(total / 60); const s = total % 60;
  const parts = [];
  if (d) parts.push(`${toFa(d)} روز`);
  if (h || d) parts.push(`${toFa(h)} ساعت`);
  if (m || h || d) parts.push(`${toFa(m)} دقیقه`);
  parts.push(`${toFa(s)} ثانیه`);
  return parts.join('، ');
};

const fmtDur = (ms) => formatTime(ms);

function showToast(msg, type = 'success') {
  const toast = $('toast'); if (!toast) return;
  toast.textContent = safeString(msg);
  toast.classList.toggle('error', type === 'error');
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

// 🎚️ تنظیمات صدا (کلیدهای مستقل از سیو بازی)
function _sfxIsOn() {
  try { return !(typeof lsGet === 'function' && lsGet('bok_sfx') === 'off'); } catch (e) { return true; }
}
function _sfxVolume() {
  let v = 0.6;
  try {
    const raw = (typeof lsGet === 'function') ? lsGet('bok_sfx_vol') : null;
    if (raw !== null && raw !== '' && isFinite(Number(raw))) v = Number(raw);
  } catch (e) {}
  return Math.max(0, Math.min(1, v));
}

// نواختن یک توالی کوتاه نت برای جلوه‌های صوتی
function _sfxNotes(notes, type, step, dur, peak) {
  const now = audioCtxSFX.currentTime;
  const vol = _sfxVolume();
  notes.forEach((freq, i) => {
    const osc = audioCtxSFX.createOscillator();
    const gain = audioCtxSFX.createGain();
    osc.connect(gain); gain.connect(audioCtxSFX.destination);
    const at = now + i * step;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(peak * vol, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
    osc.start(at); osc.stop(at + dur + 0.02);
  });
}

function playSFX(type = 'click') {
  try {
    if (!_sfxIsOn() || _sfxVolume() <= 0) return;
    if (!audioCtxSFX) audioCtxSFX = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtxSFX.state === 'suspended') audioCtxSFX.resume();
    const vol = _sfxVolume();
    const osc = audioCtxSFX.createOscillator();
    const gain = audioCtxSFX.createGain();
    osc.connect(gain); gain.connect(audioCtxSFX.destination);
    const now = audioCtxSFX.currentTime;
    if (type === 'click') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
      gain.gain.setValueAtTime(0.3 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      osc.start(now); osc.stop(now + 0.1);
    } else if (type === 'success') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.setValueAtTime(600, now + 0.1);
      osc.frequency.setValueAtTime(800, now + 0.2);
      gain.gain.setValueAtTime(0.2 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.start(now); osc.stop(now + 0.3);
    } else if (type === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.setValueAtTime(150, now + 0.15);
      gain.gain.setValueAtTime(0.2 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
      osc.start(now); osc.stop(now + 0.2);
    } else if (type === 'reward') {
      _sfxNotes([523, 659, 784, 1046], 'triangle', 0.09, 0.22, 0.18);
    } else if (type === 'upgrade') {
      _sfxNotes([392, 523, 659], 'square', 0.1, 0.18, 0.11);
    } else if (type === 'chest') {
      _sfxNotes([440, 554, 659, 880], 'triangle', 0.08, 0.2, 0.16);
    } else if (type === 'battle') {
      _sfxNotes([196, 165, 147], 'sawtooth', 0.12, 0.16, 0.10);
    } else if (type === 'victory') {
      _sfxNotes([523, 659, 784, 1046, 1318], 'triangle', 0.11, 0.26, 0.18);
    } else if (type === 'defeat') {
      _sfxNotes([392, 330, 262], 'sine', 0.16, 0.3, 0.14);
    }
  } catch (e) {}
}

function playSoundFile(filePath, volume = 0.6) {
  try {
    if (typeof filePath !== 'string' || !filePath) return;
    if (!_sfxIsOn() || _sfxVolume() <= 0) return;
    const audio = new Audio(filePath);
    const base = Math.max(0, Math.min(1, Number(volume) || 0.6));
    audio.volume = Math.max(0, Math.min(1, base * _sfxVolume() * 1.6));
    audio.play().catch(() => {});
  } catch (e) {}
}

function deductResources(costs) {
  if (!costs || typeof costs !== 'object' || Array.isArray(costs)) return false;
  for (const r in costs) {
    if (!Object.prototype.hasOwnProperty.call(costs, r)) continue;
    if (FORBIDDEN_KEYS.has(r)) return false;
    const need = costs[r];
    if (typeof need !== 'number' || !isFinite(need) || need < 0) return false;
    if (need === 0) continue;
    const have = (state[r] !== undefined ? state[r] : ((state.inventory && state.inventory[r]) || 0));
    if (typeof have !== 'number' || !isFinite(have) || have < need) return false;
  }
  for (const r in costs) {
    if (!Object.prototype.hasOwnProperty.call(costs, r)) continue;
    const need = costs[r];
    if (need === 0) continue;
    if (state[r] !== undefined) {
      if (r === 'gold') {
        state.gold -= need;
        if (typeof missionAdd === 'function') missionAdd('spendGold', need);
      } else { state[r] -= need; }
    } else {
      if (!state.inventory) state.inventory = {};
      state.inventory[r] = (state.inventory[r] || 0) - need;
    }
  }
  return true;
}

function spendGold(amount) {
  if (typeof amount !== 'number' || !isFinite(amount) || amount <= 0) return false;
  if (safeNum(state.gold, 0) < amount) return false;
  state.gold -= amount;
  if (typeof missionAdd === 'function') missionAdd('spendGold', amount);
  return true;
}

function xpForLevel(level) {
  level = Math.max(1, Math.min(999, safeInt(level, 1)));
  if (level === 1) return 0;
  return Math.floor(100 * Math.pow(level - 1, 2.5));
}

function getLevelFromXP(xp) {
  xp = Math.max(0, Math.floor(Number(xp) || 0));
  if (!isFinite(xp) || xp <= 0) return 1;
  let level = Math.min(999, Math.floor(Math.pow(xp / 100, 0.4) + 1e-9) + 1);
  while (level > 1 && xpForLevel(level) > xp) level--;
  while (level < 999 && xpForLevel(level + 1) <= xp) level++;
  return Math.max(1, Math.min(999, level));
}

// ============================================================
// ✅ FIX ۴ (پرامپت اصلی ۲.۸) — هستهٔ XP بدون اثر جانبی
// addXPCore فقط «داده» را تغییر می‌دهد (xp، سطح، صندوق‌های لول‌آپ) و
// هیچ saveGame/updateUI/toast/صدایی اجرا نمی‌کند؛ پس فراخوانی آن داخل
// transaction امن است و در صورت rollback هیچ اثری باقی نمی‌ماند.
// commitXPSideEffects اثرهای نمایشی را فقط بعد از commit موفق اجرا می‌کند.
// ============================================================
function addXPCore(amount) {
  const _fail = { boosted: 0, gained: 0, level: (typeof state !== 'undefined') ? safeInt(state.player_level, 1) : 1 };
  if (typeof amount !== 'number' || !isFinite(amount) || amount <= 0) return _fail;
  const buffs = (typeof getAcademyBuffs === 'function') ? getAcademyBuffs() : { xp: 1 };
  const totalMult = safeNum(buffs.xp, 1);
  const boosted = Math.floor(amount * totalMult);
  if (!isFinite(boosted) || boosted <= 0) return _fail;
  const before = safeInt(state.player_level, 1);
  state.xp = safeNum(state.xp, 0) + boosted;
  state.player_level = getLevelFromXP(state.xp);
  const gained = state.player_level - before;
  if (gained > 0) {
    state.unopenedLevelChests = Math.min(9999, safeInt(state.unopenedLevelChests, 0) + gained);
  }
  return { boosted: boosted, gained: gained, level: state.player_level };
}

function commitXPSideEffects(res) {
  if (!res || !(res.gained > 0)) return;
  try { if (typeof updateUI === 'function') updateUI(); } catch (e) {}
  try { if (typeof showToast === 'function') showToast(`🎉 به سطح ${toFa(res.level)} رسیدی! ${toFa(res.gained)} صندوق جایزه گرفتی!`); } catch (e) {}
  try { if (typeof playSoundFile === 'function') playSoundFile('ghost/levelup.mp3', 0.8); } catch (e) {}
  // 🗝️ v168: رویداد واقعی «رسیدن به سطح ۲» — اعطای یک‌بارهٔ ۵ کلید طلایی.
  // تابع خودش با state.d1KeysGiven گارد می‌شود؛ فراخوان اضافی بی‌اثر است.
  try { if (typeof maybeDay1GoldKeys === 'function') maybeDay1GoldKeys(); } catch (e) {}
}

function addXP(amount, isBattle = false) {
  const res = addXPCore(amount);
  if (typeof saveGame === 'function') saveGame();
  if (res.gained > 0) commitXPSideEffects(res);
  return res.gained > 0 ? res.level : 0;
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

// ✅ مورد ۱۰: مأموریت‌های ویژه هفتگی هستند (ریست هر شنبه ۰۰:۰۰) و مأموریت‌های
// مبتدی/حرفه‌ای روزانه‌اند. در سیوهای قدیمی، پیشرفت «ویژه» داخل progress روزانه بود؛
// این تابع آن را قبل از ریست روزانه به انبار هفته منتقل می‌کند تا با گذر روز از دست نرود.
function checkMissionDay() {
  if (!_isPlainObj(state.missions)) state.missions = { day: '', progress: {}, claimed: {}, week: '', weekProgress: {}, weekClaimed: {} };
  const m = state.missions;
  if (!_isPlainObj(m.progress)) m.progress = {};
  if (!_isPlainObj(m.claimed)) m.claimed = {};
  if (!_isPlainObj(m.weekProgress)) m.weekProgress = {};
  if (!_isPlainObj(m.weekClaimed)) m.weekClaimed = {};
  if (typeof m.week !== 'string') m.week = '';

  const key = todayKey();
  // شروع هفته: شنبه (getDay: یکشنبه=۰ … شنبه=۶)
  const wd = new Date();
  wd.setHours(0, 0, 0, 0);
  wd.setDate(wd.getDate() - ((wd.getDay() + 1) % 7));
  const wKey = `${wd.getFullYear()}-${wd.getMonth() + 1}-${wd.getDate()}`;

  let changed = false;

  // ۱) مهاجرت سیو قدیمی: پیشرفت ویژهٔ داخل انبار روزانه → انبار هفته (قبل از ریست روزانه)
  const specialIds = (typeof MISSIONS !== 'undefined' && Array.isArray(MISSIONS))
    ? MISSIONS.filter(x => x && x.tier === 'special').map(x => x.id)
    : [];
  specialIds.forEach(id => {
    if (typeof m.progress[id] === 'number' && m.progress[id] > 0) {
      m.weekProgress[id] = Math.max(safeNum(m.weekProgress[id], 0), m.progress[id]);
      delete m.progress[id];
      changed = true;
    }
  });
  if (m.claimed.special === true) {
    // جایزهٔ ویژه در سیو قدیمی داخل انبار روزانه بود؛ به انبار هفته منتقل می‌شود
    // (جهت ایمن: مانع دریافت دوبارهٔ جایزه در همین هفته می‌شود)
    m.weekClaimed.special = true;
    delete m.claimed.special;
    changed = true;
  }

  // ۲) ریست روزانه مأموریت‌های مبتدی/حرفه‌ای
  if (m.day !== key) {
    m.day = key;
    m.progress = {};
    m.claimed = {};
    // پیشنهاد ویژه (اختصاصی) نیز روزانه است: با گذر روز، پیشنهاد قبلی بسته و
    // پیشرفت/جایزهٔ آن پاک می‌شود تا پیشنهاد جدید در همین روز ساخته شود.
    if (_isPlainObj(state.specialOffer)) {
      state.specialOffer = { active: false, nextOfferTime: 0 };
    }
    changed = true;
  }

  // ۳) ریست هفتگی مأموریت‌های ویژه
  // نکته: اگر week خالی باشد یعنی انبار هفته تازه برای همین هفتهٔ جاری مقداردهی
  // می‌شود (نه تعویض هفته)، پس نباید پاک شود — وگرنه پیشرفت ویژه‌ای که همین حالا
  // از سیو قدیمی مهاجرت داده شد، در همان اولین اجرا از بین می‌رود.
  if (m.week !== wKey) {
    const _hadWeek = (typeof m.week === 'string' && m.week !== '');
    m.week = wKey;
    if (_hadWeek) {
      m.weekProgress = {};
      m.weekClaimed = {};
    }
    changed = true;
  }

  if (changed) {
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateMissionBadge === 'function') updateMissionBadge();
    const modal = $('missionsModal');
    if (modal && modal.classList.contains('show') && typeof renderMissions === 'function') renderMissions();
  }
}

function missionAdd(id, n = 1) {
  if (typeof checkMissionDay === 'function') checkMissionDay();
  if (typeof id !== 'string' || !id || _isBadKey(id)) return;
  if (typeof n !== 'number' || !isFinite(n) || n <= 0) return;

  const aliases = {
    recruit: ['recruit5'], recruit10: ['recruit5'], upgrade: ['upgrade1','upgrade10'],
    attack: ['pveAttack'], attack3: ['pveAttack'], collectGold: ['collectTax2'],
    smithCraft: ['craft10'], lumberCraft: ['craft10'], spendGold: ['spend2000']
  };
  const targets = aliases[id] || [id];

  if (typeof MISSIONS === 'undefined' || !Array.isArray(MISSIONS)) return;
  if (!_isPlainObj(state.missions)) {
    state.missions = { day: todayKey(), progress: {}, claimed: {}, week: '', weekProgress: {}, weekClaimed: {} };
  }
  const ms = state.missions;
  if (!_isPlainObj(ms.progress)) ms.progress = {};
  if (!_isPlainObj(ms.weekProgress)) ms.weekProgress = {};

  targets.forEach(targetId => {
    const m = MISSIONS.find(x => x.id === targetId);
    if (!m) return;
    // ✅ مورد ۱۰: پیشرفت مأموریت‌های ویژه در انبار هفته ذخیره می‌شود نه روزانه
    const store = (m.tier === 'special') ? ms.weekProgress : ms.progress;
    const before = safeNum(store[targetId], 0);
    store[targetId] = Math.min(m.target, before + n);
    if (before < m.target && store[targetId] >= m.target) {
      setTimeout(() => {
        if (typeof showToast === 'function') showToast(`✅ ماموریت کامل شد: ${m.title}`);
      }, 500);
    }
  });

  if (typeof saveGame === 'function') saveGame();
  if (typeof updateMissionBadge === 'function') updateMissionBadge();
  const modal = $('missionsModal');
  if (modal && modal.classList.contains('show') && typeof renderMissions === 'function') renderMissions();
}

function getMaxArmy(barracksLvl) { barracksLvl = Math.max(1, safeInt(barracksLvl, 1)); return 50 + ((barracksLvl - 1) * 100); }

function getTotalArmyCount() {
  if (!_isPlainObj(state.army)) return 0;
  let count = 0;
  for (const k in state.army) {
    if (!Object.prototype.hasOwnProperty.call(state.army, k)) continue;
    const v = state.army[k];
    if (typeof v === 'number' && isFinite(v) && v > 0) count += v;
  }
  return count;
}

function getUnitPower(unitKey, barracksLvl) {
  if (typeof UNITS_INFO === 'undefined' || !UNITS_INFO) return 0;
  const u = UNITS_INFO[unitKey];
  if (!u || typeof u.power !== 'number') return 0;
  barracksLvl = Math.max(1, safeInt(barracksLvl, 1));
  return Math.floor(u.power * (1 + (barracksLvl - 1) * 0.1));
}

function getAcademyBuffs() {
  if (!_isPlainObj(state.academyResearch)) state.academyResearch = { power: 0, gold: 0, defense: 0 };
  const p = safeInt(state.academyResearch.power, 0);
  const g = safeInt(state.academyResearch.gold, 0);
  const d = safeInt(state.academyResearch.defense, 0);
  return {
    armyPower: 1 + (p * 0.02),
    goldProd:  1 + (g * 0.02),
    defense:   1 + (d * 0.02),
    xp: 1 + (p * 0.01)
  };
}

function getDefensePower() {
  const b = _isPlainObj(state.buildings) ? state.buildings : {};
  const castle = Math.max(1, safeInt(b.castle, 1));
  // ✅ FIX R4/U8: state.buildings.wall وجود ندارد؛ دیوارها آیتم انبار هستند و در watchtowerEquipment.wall نصب می‌شوند.
  const eq = _isPlainObj(state.watchtowerEquipment) ? state.watchtowerEquipment : { wall: 0, catapult: 0 };
  const eqWall = safeInt(eq.wall, 0);
  const _def = (typeof EQUIPMENT_DEFENSE !== 'undefined' && EQUIPMENT_DEFENSE) ? EQUIPMENT_DEFENSE : { wall: 2, catapult: 10 };
  const wallContribution = eqWall * (typeof _def.wall === 'number' ? _def.wall : 2);
  const tower = Math.max(1, safeInt(b.watchtower, 1));
  const buff = getAcademyBuffs().defense;
  let base = (castle * 150 + wallContribution + tower * 80) * buff;
  return Math.floor(base);
}

function getTotalPower() {
  if (typeof UNITS_INFO === 'undefined' || !UNITS_INFO) return 0;
  const b = Math.max(1, safeInt((state.buildings && state.buildings.barracks), 1));
  let t = 0;
  if (_isPlainObj(state.army)) {
    for (const k in state.army) {
      if (!Object.prototype.hasOwnProperty.call(state.army, k)) continue;
      if (!UNITS_INFO[k]) continue;
      const v = state.army[k];
      if (typeof v !== 'number' || !isFinite(v) || v <= 0) continue;
      t += v * getUnitPower(k, b);
    }
  }
  return Math.floor(t * getAcademyBuffs().armyPower);
}

function getUnitAttackPower(unitKey) {
  if (typeof UNITS_INFO === 'undefined' || !UNITS_INFO || !UNITS_INFO[unitKey]) return 0;
  const u = UNITS_INFO[unitKey];
  const base = (typeof u.atk === 'number') ? u.atk : (typeof u.power === 'number' ? u.power : 0);
  const b = Math.max(1, safeInt((state.buildings && state.buildings.barracks), 1));
  return Math.floor(base * (1 + (b - 1) * 0.1));
}

function getUnitDefensePower(unitKey) {
  if (typeof UNITS_INFO === 'undefined' || !UNITS_INFO || !UNITS_INFO[unitKey]) return 0;
  const u = UNITS_INFO[unitKey];
  const base = (typeof u.def === 'number') ? u.def : (typeof u.power === 'number' ? u.power : 0);
  const b = Math.max(1, safeInt((state.buildings && state.buildings.barracks), 1));
  return Math.floor(base * (1 + (b - 1) * 0.1));
}

function getArmyAttackPower() {
  if (typeof UNITS_INFO === 'undefined' || !UNITS_INFO) return 0;
  const b = Math.max(1, safeInt((state.buildings && state.buildings.barracks), 1));
  let t = 0;
  if (_isPlainObj(state.army)) {
    for (const k in state.army) {
      if (!Object.prototype.hasOwnProperty.call(state.army, k)) continue;
      if (!UNITS_INFO[k]) continue;
      const v = state.army[k];
      if (typeof v !== 'number' || !isFinite(v) || v <= 0) continue;
      const base = (typeof UNITS_INFO[k].atk === 'number') ? UNITS_INFO[k].atk : (typeof UNITS_INFO[k].power === 'number' ? UNITS_INFO[k].power : 0);
      t += v * Math.floor(base * (1 + (b - 1) * 0.1));
    }
  }
  return Math.floor(t * getAcademyBuffs().armyPower);
}

function getArmyDefensePower() {
  if (typeof UNITS_INFO === 'undefined' || !UNITS_INFO) return 0;
  const b = Math.max(1, safeInt((state.buildings && state.buildings.barracks), 1));
  let t = 0;
  if (_isPlainObj(state.army)) {
    for (const k in state.army) {
      if (!Object.prototype.hasOwnProperty.call(state.army, k)) continue;
      if (!UNITS_INFO[k]) continue;
      const v = state.army[k];
      if (typeof v !== 'number' || !isFinite(v) || v <= 0) continue;
      const base = (typeof UNITS_INFO[k].def === 'number') ? UNITS_INFO[k].def : (typeof UNITS_INFO[k].power === 'number' ? UNITS_INFO[k].power : 0);
      t += v * Math.floor(base * (1 + (b - 1) * 0.1));
    }
  }
  return Math.floor(t * getAcademyBuffs().defense);
}

const getUpgradeTime = (lvl) => {
  lvl = Math.max(1, safeInt(lvl, 1));
  const freeLevels = (typeof UPGRADE_TIME_FREE_LEVELS === 'number' && UPGRADE_TIME_FREE_LEVELS > 0) ? UPGRADE_TIME_FREE_LEVELS : 5;
  const stepMin = (typeof UPGRADE_TIME_STEP_MIN === 'number' && UPGRADE_TIME_STEP_MIN > 0) ? UPGRADE_TIME_STEP_MIN : 20;
  if (lvl <= freeLevels) return lvl * stepMin * 60000;
  const baseMin = (typeof UPGRADE_TIME_BASE_MIN === 'number' && UPGRADE_TIME_BASE_MIN > 0) ? UPGRADE_TIME_BASE_MIN : 100;
  const growth = (typeof UPGRADE_TIME_GROWTH === 'number' && UPGRADE_TIME_GROWTH > 1) ? UPGRADE_TIME_GROWTH : 1.17;
  const maxMs = (typeof UPGRADE_TIME_MAX_MS === 'number' && UPGRADE_TIME_MAX_MS > 0) ? UPGRADE_TIME_MAX_MS : 3 * 24 * 60 * 60 * 1000;
  return Math.min(maxMs, Math.floor(baseMin * 60000 * Math.pow(growth, lvl - freeLevels)));
};

function getUpgradeCost(type, level) {
  if (typeof BUILDINGS_INFO === 'undefined' || !BUILDINGS_INFO[type]) return { gold: 0, wood: 0, stone: 0, iron: 0 };
  const info = BUILDINGS_INFO[type];
  const base = info.baseCost || {};
  level = Math.max(1, safeInt(level, 1));
  const growth = (typeof UPGRADE_COST_GROWTH === 'number' && isFinite(UPGRADE_COST_GROWTH) && UPGRADE_COST_GROWTH > 1) ? UPGRADE_COST_GROWTH : 1.14;
  const mul = Math.pow(growth, level) * 2;
  return {
    gold:  Math.floor((base.gold  || 0) * mul),
    wood:  Math.floor((base.wood  || 0) * mul),
    stone: Math.floor((base.stone || 0) * mul),
    iron:  Math.floor((base.iron  || 0) * mul)
  };
}

// ✅ BUGFIX (مورد ۵): قبلاً هزینهٔ تسریع همیشه نرخ کامل یک دقیقه (۱۲۰ طلا) بود حتی اگر
// فقط ۱۰ ثانیه مانده باشد. اکنون هزینه نسبی است: فقط به اندازهٔ زمان باقی‌مانده
// (حداکثر ۱ دقیقه در هر کلیک) محاسبه می‌شود.
function getSpeedupCost(endTime) {
  if (typeof endTime !== 'number' || !isFinite(endTime)) return 0;
  const left = endTime - Date.now();
  if (!isFinite(left) || left <= 0) return 0;
  const rate = (typeof SPEEDUP_GOLD_PER_MIN === 'number' && isFinite(SPEEDUP_GOLD_PER_MIN)) ? SPEEDUP_GOLD_PER_MIN : 110;
  const chunk = Math.min(60000, left);
  return Math.max(1, Math.ceil(chunk / 60000 * rate));
}

function getTrainTime(unitKey, barracksLvl) {
  if (typeof UNITS_INFO === 'undefined' || !UNITS_INFO[unitKey]) return 10000;
  const u = UNITS_INFO[unitKey];
  const baseTime = (typeof u.trainTime === 'number' && u.trainTime > 0) ? u.trainTime : 10000;
  barracksLvl = Math.max(1, safeInt(barracksLvl, 1));
  const reduction = Math.min(0.6, 0.05 * (barracksLvl - 1));
  return Math.max(1000, Math.floor(baseTime * (1 - reduction)));
}

// ✅ BUGFIX (مورد ۵): همان تسریع نسبی برای آموزش سرباز.
function getTrainSpeedupCost(endTime) {
  if (typeof endTime !== 'number' || !isFinite(endTime)) return 0;
  const left = endTime - Date.now();
  if (!isFinite(left) || left <= 0) return 0;
  const rate = (typeof SPEEDUP_GOLD_PER_MIN === 'number' && isFinite(SPEEDUP_GOLD_PER_MIN)) ? SPEEDUP_GOLD_PER_MIN : 110;
  const chunk = Math.min(60000, left);
  return Math.max(1, Math.ceil(chunk / 60000 * rate));
}

function iconHTML(path, size, fallback) {
  const s = Math.max(10, Math.min(64, Number(size) || 16));
  const fb = (fallback == null) ? '' : String(fallback);
  if (typeof path === 'string' && /\.(png|jpe?g|webp|svg|gif)$/i.test(path)) {
    const fbJs = fb.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const onerr = "this.onerror=null;var sp=document.createElement('span');sp.textContent='" + fbJs + "';sp.style.cssText='display:inline-block;width:" + s + "px;height:" + s + "px;line-height:" + s + "px;text-align:center;font-size:" + Math.floor(s * 0.85) + "px;vertical-align:middle;';this.replaceWith(sp);";
    return '<img src="' + escapeHtml(path) + '" alt="" style="width:' + s + 'px;height:' + s + 'px;object-fit:contain;vertical-align:middle;display:inline-block;" onerror="' + escapeHtml(onerr) + '">';
  }
  return escapeHtml(path || fb);
}

function timerIconHTML(size) {
  return (typeof _ICON !== 'undefined' && _ICON.timer) ? iconHTML(_ICON.timer, size, '⏱️') : iconHTML('', size, '⏱️');
}
function messageIconHTML(size) {
  return (typeof _ICON !== 'undefined' && _ICON.message) ? iconHTML(_ICON.message, size, '📨') : iconHTML('', size, '📨');
}
function chestDayIconHTML(size) {
  return (typeof _ICON !== 'undefined' && _ICON.chestDay) ? iconHTML(_ICON.chestDay, size, '🎁') : iconHTML('', size, '🎁');
}

// ============================================================
// 📒 تاریخچه سبک تراکنش‌های اقتصادی (LocalStorage، حداکثر ۴۰ رکورد)
// فقط برای نمایش در «اقتصاد سلطنتی»؛ هیچ محاسبه اقتصادی به آن وابسته نیست.
// ============================================================
const ECON_HISTORY_MAX = 40;
function econLog(type, label, delta) {
  try {
    if (typeof state === 'undefined' || !_isPlainObj(state)) return;
    if (!Array.isArray(state.economyHistory)) state.economyHistory = [];
    const entry = {
      id: 'eco_' + Date.now() + '_' + Math.floor(Math.random() * 1e4),
      ts: Date.now(),
      type: typeof type === 'string' ? type.slice(0, 20) : 'other',
      label: typeof label === 'string' ? label.slice(0, 80) : '',
      delta: _isPlainObj(delta) ? delta : null
    };
    state.economyHistory.push(entry);
    if (state.economyHistory.length > ECON_HISTORY_MAX) {
      state.economyHistory = state.economyHistory.slice(-ECON_HISTORY_MAX);
    }
  } catch (e) {}
}

function addMessage(type, icon, title, body, data) {
  if (typeof title !== 'string' || !title) return false;
  const validTypes = ['battle', 'system', 'reward', 'upgrade', 'training'];
  if (!validTypes.includes(type)) type = 'system';
  if (!_isPlainObj(state)) return false;
  if (!Array.isArray(state.messages)) state.messages = [];
  state.messages.push({
    id: 'msg_' + Date.now() + '_' + Math.floor(Math.random() * 1e6),
    type: type,
    icon: typeof icon === 'string' ? icon.slice(0, 8) : '📜',
    title: title.slice(0, 120),
    body: typeof body === 'string' ? body.slice(0, 500) : '',
    ts: Date.now(),
    read: false,
    data: _isPlainObj(data) ? data : null
  });
  if (state.messages.length > 50) state.messages = state.messages.slice(-50);
  state.msgUnread = state.messages.filter(x => !x.read).length;
  if (typeof saveGame === 'function') saveGame();
  if (typeof updateCastleMessagesUI === 'function') updateCastleMessagesUI();
  return true;
}
