// ============================================================
// ⚔️ BATTLE OF KINGS - js/ui.js (v11 - MASTER FINAL)
// ============================================================

const _uiNum = (v, fb) => { if (typeof v !== 'number') v = Number(v); return isFinite(v) && v >= 0 ? v : (fb || 0); };
const _uiInt = (v, fb) => Math.floor(_uiNum(v, fb));
const _uiIsPlainObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const _uiIsBadKey = (k) => k === '__proto__' || k === 'constructor' || k === 'prototype';
const _uiSafeString = (s, fb) => (s == null) ? (fb || '') : String(s);

function updateXPBar() {
  const xp = _uiNum(state.xp, 0);
  const level = Math.max(1, Math.min(999, (typeof getLevelFromXP === 'function') ? getLevelFromXP(xp) : 1));
  const cur = (typeof xpForLevel === 'function') ? xpForLevel(level) : 0;
  const next = level >= 999 ? cur : ((typeof xpForLevel === 'function') ? xpForLevel(level + 1) : 100);
  const range = next - cur;
  const progress = Math.max(0, xp - cur);
  const percent = range > 0 ? Math.min(100, (progress / range * 100)) : 0;
  const bar = $('xp-bar-fill'), text = $('xp-bar-text');
  if (bar) bar.style.width = (isFinite(percent) ? percent : 0) + '%';
  if (text) text.textContent = `⭐ سطح ${toFa(level)} — ${toFa(progress)} / ${toFa(range)} XP`;
}

function confetti(hostId = 'resultScreen') {
  const host = document.getElementById(hostId); if (!host) return;
  const colors = ['#ffd700', '#ff5252', '#4caf50', '#40c4ff', '#e040fb', '#ffffff'];
  for (let i = 0; i < 45; i++) {
    try {
      const p = document.createElement('i'); p.className = 'confetti';
      p.style.cssText = `left:${Math.random()*100}%;background:${colors[i%6]};width:${6+Math.random()*6}px;height:${10+Math.random()*8}px;animation-duration:${2.2+Math.random()*2.2}s;animation-delay:${Math.random()*.8}s`;
      host.appendChild(p);
      setTimeout(() => { if (p.parentNode) p.parentNode.removeChild(p); }, 5500);
    } catch (e) {}
  }
}

function updateUI() {
  if (typeof refreshDaylight === 'function') refreshDaylight();
  if ($('ui-gold')) $('ui-gold').textContent = toFa(_uiNum(state.gold, 0));
  if ($('ui-wood')) $('ui-wood').textContent = toFa(_uiNum(state.wood, 0));
  if ($('ui-azooghe')) $('ui-azooghe').textContent = toFa(_uiNum(state.azooghe, 0));
  if ($('ui-stone')) $('ui-stone').textContent = toFa(_uiNum(state.stone, 0));
  if ($('ui-iron')) $('ui-iron').textContent = toFa(_uiNum(state.iron, 0));
  if ($('ui-coal')) $('ui-coal').textContent = toFa(_uiNum(state.coal, 0));
  if ($('ui-diamond')) $('ui-diamond').textContent = toFa(_uiNum(state.diamond, 0));
  if ($('ui-crystal')) $('ui-crystal').textContent = toFa(_uiNum(state.crystal, 0));
  if ($('player-level')) $('player-level').textContent = toFa(_uiInt(state.player_level, 1));
  // ✅ v162 (درخواست کاربر): در صفحهٔ اصلی دیگر «سطح قلعه»، «قدرت ارتش» و برچسب
  // «تازه‌کار/قلمرو تازه‌تأسیس» نمایش داده نمی‌شود — کنار نوار بازیکن فقط «سطح» است.
  const chestBtn = $('level-chest-btn');
  if (chestBtn) {
    const count = _uiInt(state.unopenedLevelChests, 0);
    chestBtn.style.display = count > 0 ? 'flex' : 'none';
    const badge = chestBtn.querySelector('.badge'); if (badge) badge.textContent = toFa(count);
    let img = chestBtn.querySelector('img.chest-icon');
    const targetSrc = (typeof _ICON !== 'undefined' && _ICON.chestDay) ? _ICON.chestDay : 'ghost/chest_for_upg_player.png';
    if (!img) { img = document.createElement('img'); img.className='chest-icon'; img.src=targetSrc; img.alt=''; img.style.cssText='width:28px;height:28px;object-fit:contain;'; chestBtn.insertBefore(img,chestBtn.firstChild); }
    img.onerror = function(){ this.onerror=null; this.src='ghost/chest1.png'; };
  }
  // ✅ v162: به‌روزرسانی «قدرت ارتش» حذف شد (نمایش قدرت در صفحهٔ اصلی حذف شد)
  if (typeof profilesData !== 'undefined' && Array.isArray(profilesData)) {
    const ap = profilesData.find(p => p.id === state.active_profile) || profilesData[0];
    if (ap && $('main-profile-avatar')) { $('main-profile-avatar').src=ap.img; $('main-profile-avatar').onerror=function(){this.onerror=null;this.src='ghost/castle.png';}; }
  }
  // ✅ v164 (بازگردانی طبق درخواست کاربر): خط «نام فرمانده» دوباره در هدرِ بالای صفحه نمایش داده می‌شود.
  // (برچسبِ «قلمرو تازه‌تأسیس» طبق تصمیم قبلیِ کاربر حذف می‌ماند.)
  const commander = document.querySelector('.commander-name');
  if (commander) {
    const nm = _uiSafeString(state.commanderName, 'آرش');
    if (commander.firstChild) commander.firstChild.textContent = 'نام فرمانده: ' + nm;
    else commander.textContent = 'نام فرمانده: ' + nm;
  }
  updateXPBar();
  if (typeof updateMissionBadge === 'function') updateMissionBadge();
  if (typeof updateNotifications === 'function') updateNotifications();
  if (typeof refreshRoyalEconomy === 'function') refreshRoyalEconomy();
}

function updateNotifications() {
  const map = $('gameMap'); if (!map) return;
  const b = (state.buildings && _uiIsPlainObj(state.buildings)) ? state.buildings : {};
  const need = {};
  if (state.farm && state.farm.isProducing && (_uiNum(state.farm.accumulatedAzooghe, 0) + _uiNum(state.farm.accumulatedWood, 0)) >= ((typeof getProdCapacity === 'function' ? getProdCapacity('farm') : (200 + (_uiInt(b.farm, 1) - 1) * 400)) - 0.5)) need.farm = '🔔';
  if (state.mine && state.mine.isProducing && (_uiNum(state.mine.accumulatedStone, 0) + _uiNum(state.mine.accumulatedCoal, 0) + _uiNum(state.mine.accumulatedDiamond, 0)) >= ((typeof getProdCapacity === 'function' ? getProdCapacity('mine') : (300 + (_uiInt(b.mine, 1) - 1) * 500)) - 0.5)) need.mine = '🔔';
  if (state.lumberProd && state.lumberProd.isProducing && _uiNum(state.lumberProd.accumulatedWood, 0) >= ((typeof getProdCapacity === 'function' ? getProdCapacity('lumberProd') : (200 + (_uiInt(b.lumber, 1) - 1) * 400)) - 0.5)) need.lumber = '🔔';
  if (state.lumber && state.lumber.isReady) need.lumber = '✅';
  if (state.smith && state.smith.isReady) need.smith = '✅';
  if (state.upgrade && !need[state.upgrade.type]) need[state.upgrade.type] = '🔨';
  if (state.academyResearch && state.academyResearch.activeResearch && state.academyResearch.activeResearch.branch) {
    if (!need.academy) need.academy = '🔬';
  }

  const key = JSON.stringify(need);
  if (key === lastNotifKey) return;
  lastNotifKey = key;
  map.querySelectorAll('.notif-icon').forEach(el => el.remove());
  Object.keys(need).forEach(cls => {
    const img = map.querySelector('.building.' + cls);
    if (!img) return;
    const n = document.createElement('div');
    n.className = 'notif-icon'; n.dataset.cls = cls; n.textContent = need[cls];
    n.style.background = need[cls] === '✅' ? '#4caf50' : need[cls] === '🔨' ? '#ff9800' : need[cls] === '🔬' ? '#a855f7' : '#f44336';
    const _notifText = need[cls] === '✅' ? 'آماده دریافت' : need[cls] === '🔨' ? 'در حال ارتقا' : need[cls] === '🔬' ? 'تحقیق در حال انجام' : 'ظرفیت پر شده — برداشت کنید';
    n.title = _notifText; n.setAttribute('aria-label', _notifText);
    const cw = map.clientWidth || 1;
    const ch = map.clientHeight || 1;
    n.style.left = ((img.offsetLeft + img.offsetWidth * 0.5) / cw * 100) + '%';
    n.style.top = ((img.offsetTop + img.offsetHeight * 0.2) / ch * 100) + '%';
    map.appendChild(n);
  });
}

function repositionNotifIcons() {
  const map = $('gameMap'); if (!map) return;
  const cw = map.clientWidth || 1;
  const ch = map.clientHeight || 1;
  map.querySelectorAll('.notif-icon').forEach(el => {
    const cls = el.dataset.cls;
    const img = map.querySelector('.building.' + cls); if (!img) return;
    el.style.left = ((img.offsetLeft + img.offsetWidth * 0.5) / cw * 100) + '%';
    el.style.top = ((img.offsetTop + img.offsetHeight * 0.2) / ch * 100) + '%';
  });
}

function openInventory() {
  const grid = $('inv-grid'); if (!grid) return;
  let html = '';
  const allItems = ['gold','wood','azooghe','stone','iron','coal','diamond','crystal','steel','spear','helmet','shield','armor','horseArmor','bow','arrow','staff','wall','catapult', 'speedup_1m', 'speedup_10m', 'speedup_1h', 'speedup_1d', 'magicBook', 'ironKey', 'goldKey', 'purpleKey'];
  allItems.forEach(k => {
    if (_uiIsBadKey(k)) return;
    const val = state[k] !== undefined ? state[k] : ((state.inventory && state.inventory[k]) || 0);
    const name = (typeof resNames !== 'undefined' && resNames[k]) || k;
    const iconRaw = (typeof RES_ICON !== 'undefined' && RES_ICON[k]) || '';
    const iconHtml = (typeof iconHTML === 'function') ? iconHTML(iconRaw, 24, '') : iconRaw;
    html += `<div class="inv-item">${iconHtml} ${escapeHtml(name)}<b>${toFa(_uiNum(val, 0))}</b></div>`;
  });
  grid.innerHTML = html;
  const modal = $('inventoryModal'); if (modal) modal.classList.add('show');
}

function closeInventory() { const m = $('inventoryModal'); if (m) m.classList.remove('show'); }

function openProfileShop() {
  renderProfiles();
  const m = $('profileShopModal'); if (m) m.classList.add('show');
}
function closeProfileShop() {
  profileConfirmId = null;
  profileConfirmArm = 0;
  const m = $('profileShopModal');
  if (m) m.classList.remove('show');
}

function renderProfiles() {
  const list = $('profile-list'); if (!list) return;
  if (typeof profilesData === 'undefined' || !Array.isArray(profilesData)) return;
  list.innerHTML = '';
  profilesData.forEach(p => {
    if (!p || !p.id) return;
    const isOwned = Array.isArray(state.owned_profiles) && state.owned_profiles.includes(p.id);
    const isSelected = (p.id === state.active_profile);
    const cost = _uiNum(p.cost, 0);
    const canAfford = _uiNum(state.gold, 0) >= cost;
    let btnText = 'خرید', btnClass = '', isDisabled = '';
    if (isOwned) {
      if (isSelected) { btnText = 'انتخاب شده'; btnClass = 'selected-btn'; }
      else { btnText = 'انتخاب'; btnClass = 'owned'; }
    } else {
      if (!canAfford) { btnText = 'طلا کم است'; isDisabled = 'disabled'; }
    }
    const card = document.createElement('div');
    card.className = `profile-card ${isSelected ? 'selected' : ''}`;
    card.innerHTML = `<img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}" onerror="this.onerror=null;this.src='ghost/castle.png'"><div class="p-name">${escapeHtml(p.name)}</div><div class="p-price">${isOwned ? 'خریداری شده' : 'قیمت: ' + toFa(cost) + ' ' + iconHTML(_ICON.gold, 18, '🪙')}</div><button class="p-btn ${btnClass}" ${isDisabled} onclick="handleProfileClick('${escapeHtml(p.id)}')">${btnText}</button>`;
    list.appendChild(card);
  });
}

function handleProfileClick(id) {
  if (!acquireLock()) return;
  try {
    if (_uiIsBadKey(id)) return;
    const profile = Array.isArray(profilesData) ? profilesData.find(p => p && p.id === id) : null;
    if (!profile) { showToast('پروفایل نامعتبر است!', 'error'); return; }
    const cost = _uiNum(profile.cost, 0);
    if (!Array.isArray(state.owned_profiles)) state.owned_profiles = ['castle'];
    if (state.owned_profiles.includes(id)) {
      state.active_profile = id;
      saveGame(); updateUI();
      if (typeof renderProfiles === 'function') renderProfiles();
      showToast('پروفایل انتخاب شد! ✨'); playSFX('success');
    } else {
      if (_uiNum(state.gold, 0) >= cost) {
        if (profileConfirmId !== id || Date.now() > profileConfirmArm) {
          profileConfirmId = id; profileConfirmArm = Date.now() + 3000;
          showToast(`برای خرید به قیمت ${toFa(cost)} طلا، دوباره کلیک کن ⚠️`);
          return;
        }
        profileConfirmId = null; profileConfirmArm = 0;
        try {
          transaction(() => {
            if (!spendGold(cost)) throw new Error('gold spent failed');
            state.owned_profiles.push(id);
            state.active_profile = id;
          });
        } catch (e) { showToast('خطا در خرید! ❌', 'error'); playSFX('error'); return; }
        saveGame(); updateUI();
        if (typeof renderProfiles === 'function') renderProfiles();
        showToast('پروفایل خریداری شد! 🎉');
        playSFX('success'); playSoundFile('ghost/dropping-single-coin.mp3', 0.6);
      } else {
        showToast('طلا کافی نیست! ❌', 'error'); playSFX('error');
      }
    }
  } finally { releaseLock(); }
}

function renderLeaderboard() {
  const playerLvl = _uiNum(state.player_level, 1);
  const playerPower = (typeof getTotalPower === 'function') ? getTotalPower() : 0;
  
  let playerLeagueName = '🥉 لیگ برنز';
  let leagueColor = '#cd7f32';
  if (playerLvl > 5 && playerLvl < 20) { playerLeagueName = '🥈 لیگ نقره'; leagueColor = '#c0c0c0'; }
  else if (playerLvl >= 20) { playerLeagueName = '🥇 لیگ طلا'; leagueColor = '#ffd700'; }

  const myAttacks = _uiNum(state.player_level * 2, 0); // شبیه‌سازی تعداد حمله برای نمایش
  const botNames = ['شاهین', 'سردار فولاد', 'لرد اژدها', 'پادشاه شمال', 'نگهبان تاریکی', 'روح جنگجو', 'فرمانده سرخ', 'سایه شب'];
  const botAvatars = ['ghost/knight.jpg', 'ghost/robot.jpg', 'ghost/blood.jpg', 'ghost/kingn.jpg', 'ghost/wich.jpg', 'ghost/doktor.jpg', 'ghost/castle.png'];
  // ✅ رفع باگ: اعداد تصادفی در هر رندر عوض می‌شدند و رتبه‌ها می‌پریدند.
  // اکنون مقدارها با یک seed ثابت (سطح بازیکن + شماره ردیف) ساخته می‌شوند.
  const _seedRnd = (i, salt) => {
    const x = Math.sin(playerLvl * 7919 + i * 104729 + salt * 37.13) * 10000;
    return x - Math.floor(x);
  };
  let dynamicBots = [];
  for (let i = 0; i < 7; i++) {
    let botLevel = Math.max(1, playerLvl + Math.floor(_seedRnd(i, 1) * 5) - 2);
    let botAttacks;
    if (myAttacks > 0) { botAttacks = Math.max(1, myAttacks + Math.floor(_seedRnd(i, 2) * 15) - 5); }
    else { botAttacks = Math.floor(_seedRnd(i, 3) * 10) + 1; }
    let botPower = botLevel * 300 + Math.floor(_seedRnd(i, 4) * 500);

    dynamicBots.push({
      name: botNames[i % botNames.length],
      level: botLevel,
      power: botPower,
      bossAttacks: botAttacks,
      avatar: botAvatars[i % botAvatars.length],
      isPlayer: false
    });
  }

  const playerEntry = {
    name: (state.commanderName || 'آرش') + ' (شما)',
    level: playerLvl,
    power: playerPower,
    bossAttacks: myAttacks,
    avatar: (typeof profilesData !== 'undefined') ? (profilesData.find(p => p.id === state.active_profile)?.img || 'ghost/castle.png') : 'ghost/castle.png',
    isPlayer: true
  };

  const allPlayers = [...dynamicBots, playerEntry];
  allPlayers.sort((a, b) => b.bossAttacks - a.bossAttacks);

  let html = `
    <div class="leaderboard">
      <div class="leader-hero">
        <div class="lh-title">میدان نبرد شبانه</div>
        <div class="lh-sub">امشب بیشترین حمله به باس‌ها رو داشته باش و جایزه بگیر!</div>
        <div class="lh-league" style="color:${leagueColor};">لیگ فعلی شما: ${playerLeagueName} (سطح ${toFa(playerLvl)})</div>
        <div class="lh-note">جدول نمایشی آفلاین — رقابت آنلاین در نسخه بعدی</div>
      </div>
  `;

  allPlayers.forEach((p, index) => {
    let rankIcon = toFa(index + 1);
    if (index === 0) rankIcon = '🥇'; else if (index === 1) rankIcon = '🥈'; else if (index === 2) rankIcon = '🥉';
    const isTop3 = index < 3;
    const rewardBadge = isTop3 ? `<div class="leader-prize">🎁 جایزه شبانه</div>` : '';

    html += `<div class="leader-row ${isTop3 ? 'top' : ''} ${p.isPlayer ? 'me' : ''}">
      <div class="leader-rank">${rankIcon}</div>
      <img class="leader-avatar" src="${escapeHtml(p.avatar || 'ghost/castle.png')}" alt="" onerror="this.src='ghost/castle.png'">
      <div class="leader-info">
        <div class="leader-name">${escapeHtml(p.name || '')} <span class="lvl">(سطح ${toFa(p.level)})</span></div>
        <div class="leader-meta">⚔️ حملات به باس: <b>${toFa(p.bossAttacks)}</b></div>
        ${rewardBadge}
      </div>
    </div>`;
  });

  html += `</div>`;
  const mc = $('modal-content'); if (mc) mc.innerHTML = html;
}

function _missionTierReady(tier) {
  if (tier === 'exclusive') {
    const so = state.specialOffer;
    if (!so || !so.active) return false;
    const M = _uiIsPlainObj(state.missions) ? state.missions : {};
    const claimed = _uiIsPlainObj(M.claimed) ? M.claimed : {};
    if (claimed['exclusive']) return false;
    return (so.attackCur >= so.attackReq) && (so.farmCur >= so.farmReq) && (so.mineCur >= so.mineReq) && (so.lumberCur >= so.lumberReq) && (so.upgradeCur >= so.upgradeReq);
  }
  const list = MISSIONS.filter(m => m.tier === tier);
  // ✅ مورد ۱۰: مأموریت‌های ویژه از انبار «هفتگی» خوانده می‌شوند، نه روزانه
  const M = _uiIsPlainObj(state.missions) ? state.missions : {};
  const progress = (tier === 'special')
    ? (_uiIsPlainObj(M.weekProgress) ? M.weekProgress : {})
    : (_uiIsPlainObj(M.progress) ? M.progress : {});
  return list.length > 0 && list.every(m => _uiNum(progress[m.id], 0) >= m.target);
}

function updateMissionBadge() {
  const badge = $('mission-badge'); if (!badge) return;
  const M = _uiIsPlainObj(state.missions) ? state.missions : {};
  const claimed = _uiIsPlainObj(M.claimed) ? M.claimed : {};
  const weekClaimed = _uiIsPlainObj(M.weekClaimed) ? M.weekClaimed : {};
  const ready = ['beginner','intermediate','special','exclusive'].filter(t => {
    // ✅ مورد ۱۰: وضعیت «دریافت‌شدهٔ» دستهٔ ویژه در انبار هفتگی است
    const store = (t === 'special') ? weekClaimed : claimed;
    return _missionTierReady(t) && !store[t];
  }).length;
  badge.textContent = ready ? toFa(ready) : '';
  badge.classList.toggle('show', ready > 0);
}

let currentMissionCategory = 'beginner';
function selectMissionCategory(cat) {
  currentMissionCategory = cat;
  renderMissions();
}
function renderMissions() {
  const list = $('missions-list'); if (!list) return;
  const scroller = document.querySelector('#missionsModal .modal-body');
  const keepTop = scroller ? scroller.scrollTop : 0;
  if (typeof checkMissionDay === 'function') checkMissionDay();
  // اگر داده تغییری نکرده، DOM دوباره ساخته نمی‌شود (حذف پرش صفحهٔ ماموریت‌ها)
  const M = _uiIsPlainObj(state.missions) ? state.missions : {};
  const dayProgress = _uiIsPlainObj(M.progress) ? M.progress : {};
  const dayClaimed = _uiIsPlainObj(M.claimed) ? M.claimed : {};
  const wkProgress = _uiIsPlainObj(M.weekProgress) ? M.weekProgress : {};
  const wkClaimed = _uiIsPlainObj(M.weekClaimed) ? M.weekClaimed : {};
  const isSpecialCat = (currentMissionCategory === 'special');
  const progress = isSpecialCat ? wkProgress : dayProgress;
  const claimed = isSpecialCat ? wkClaimed : dayClaimed;
  const so = state.specialOffer;

  const _sig = currentMissionCategory + '|' + (M.day || '') + '|' + (M.week || '') + '|' +
    JSON.stringify(dayProgress) + '|' + JSON.stringify(dayClaimed) + '|' +
    JSON.stringify(wkProgress) + '|' + JSON.stringify(wkClaimed) + '|' +
    (so ? [so.active ? 1 : 0, so.isHalved ? 1 : 0, so.attackCur, so.farmCur, so.mineCur, so.lumberCur, so.upgradeCur].join(',') : '-');
  if (list.dataset.msig === _sig) { if (scroller) scroller.scrollTop = keepTop; return; }
  list.dataset.msig = _sig;

  const cats = [
    { id:'beginner', title:'مبتدی' },
    { id:'intermediate', title:'حرفه‌ای' },
    { id:'special', title:'ویژه' },
    { id:'exclusive', title:'اختصاصی (روزانه)' }
  ];
  const tabs = `<div class="mission-cat-tabs">${cats.map(c => `<button type="button" class="mission-cat-tab ${currentMissionCategory === c.id ? 'active' : ''}" onclick="selectMissionCategory('${c.id}')">${c.title}</button>`).join('')}</div>`;

  if (currentMissionCategory === 'exclusive') {
    if (!so || !so.active) {
      list.innerHTML = tabs + `<div class="mission-note">در حال حاضر پیشنهاد ویژه‌ای فعال نیست. کمی بعد دوباره بررسی کن.</div>`;
      if (scroller) scroller.scrollTop = keepTop;
      return;
    }
    const items = [
      { id:'so-attack', name:'حمله به دشمنان', req: so.attackReq, cur: so.attackCur, icon:'⚔️' },
      { id:'so-farm', name:'برداشت کامل از مزرعه', req: so.farmReq, cur: so.farmCur, icon:'🌾' },
      { id:'so-mine', name:'برداشت کامل از معدن', req: so.mineReq, cur: so.mineCur, icon:'⛏️' },
      { id:'so-lumber', name:'برداشت کامل از چوب‌بری', req: so.lumberReq, cur: so.lumberCur, icon:'🪵' },
      { id:'so-upgrade', name:'ارتقای یک ساختمان', req: so.upgradeReq, cur: so.upgradeCur, icon:'🏗️' }
    ].filter(x => x.req > 0);
    const done = items.filter(x => x.cur >= x.req).length;
    const ready = items.length > 0 && done === items.length;
    const isClaimed = !!dayClaimed['exclusive'];
    list.innerHTML = tabs + `<div class="mission-note">پیشنهاد ویژهٔ <b>روزانه</b>: هر روز ساعت ۰۰:۰۰ ریست می‌شود. جایزه: ${toFa(_missionBoost(so.rewardGold))} طلا و ${toFa(_missionBoost(so.rewardXP))} XP</div>` +
      items.map(x => {
        const p = Math.min(x.req, x.cur);
        return `<div class="mission-card ${p >= x.req ? 'done' : ''}"><div class="mission-icon">${escapeHtml(x.icon)}</div><div class="mission-info"><div class="mission-title">${escapeHtml(x.name)}</div><div class="mission-bar"><div style="width:${(p / x.req * 100).toFixed(1)}%"></div></div><div class="mission-progress">${toFa(p)} / ${toFa(x.req)}</div></div>${p >= x.req ? '<span class="mission-check">✓</span>' : ''}</div>`;
      }).join('') +
      `<button class="btn-recruit mission-claim" onclick="claimMission('exclusive')" ${(!ready || isClaimed) ? 'disabled' : ''}>${isClaimed ? '✅ جایزه دریافت شد' : ready ? '🎁 دریافت جایزه' : '🔒 تکمیل همه مأموریت‌ها'}</button>`;
    if (scroller) scroller.scrollTop = keepTop;
    return;
  }

  // ✅ نکتهٔ ۱ کاربر: TIER_MULT = ۱ (هم‌سان با MISSION_REWARD_MULT) — متن جوایز هم با همان مقادیر ×۱ نوشته شده
  const tierInfo = {
    beginner: { title:'🟢 مبتدی', reward:'آهن ۵ تا ۱۵ و فولاد ۱ تا ۳ + الماس ۵ تا ۱۰ + ۱۰۰ تا ۳۰۰ XP' },
    intermediate: { title:'🟡 حرفه‌ای', reward:'۵۰ تا ۵۰۰ طلا + ۱ تا ۳ کلید آهنی + ۱ کلید طلایی + ۳۰۰ تا ۸۰۰ XP' },
    special: { title:'🔴 ویژه (هفتگی)', reward:'۱۰ تا ۲۰ کریستال + ۱ کلید بنفش + ۸۰۰ تا ۱٬۲۰۰ XP' }
  };
  const t = tierInfo[currentMissionCategory];
  const ms = MISSIONS.filter(m => m.tier === currentMissionCategory);
  const done = ms.filter(m => _uiNum(progress[m.id],0) >= m.target).length;
  const ready = ms.length > 0 && done === ms.length;
  const isClaimed = !!claimed[currentMissionCategory];

  const noteText = isSpecialCat
    ? 'مأموریت‌های ویژه <b>هفتگی</b> هستند: هر شنبه ساعت ۰۰:۰۰ به وقت محلی دستگاه ریست می‌شوند. جایزه پس از تکمیل همه مأموریت‌های این دسته قابل دریافت است.'
    : 'ماموریت‌ها هر روز ساعت ۰۰:۰۰ به وقت محلی دستگاه ریست می‌شوند. جایزه هر دسته پس از تکمیل همه مأموریت‌های همان دسته قابل دریافت است.';

  list.innerHTML = tabs + `<div class="mission-note">${noteText}</div>` +
    `<section class="mission-tier mission-tier-${currentMissionCategory}">
      <div class="mission-tier-head"><div><strong>${t.title}</strong><div class="mission-tier-reward">جایزه نهایی: ${t.reward}</div></div><span>${toFa(done)} / ${toFa(ms.length)}</span></div>
      ${ms.map(m => {
        const p = Math.min(m.target, _uiNum(progress[m.id],0));
        return `<div class="mission-card ${p >= m.target ? 'done' : ''}"><div class="mission-icon">${escapeHtml(m.icon)}</div><div class="mission-info"><div class="mission-title">${escapeHtml(m.title)}</div><div class="mission-bar"><div style="width:${(p / m.target * 100).toFixed(1)}%"></div></div><div class="mission-progress">${toFa(p)} / ${toFa(m.target)}</div></div>${p >= m.target ? '<span class="mission-check">✓</span>' : ''}</div>`;
      }).join('')}
      <button class="btn-recruit mission-claim" onclick="claimMission('${currentMissionCategory}')" ${(!ready || isClaimed) ? 'disabled' : ''}>${isClaimed ? '✅ جایزه دریافت شد' : ready ? '🎁 دریافت جایزه دسته' : '🔒 تکمیل همه مأموریت‌ها'}</button>
    </section>`;
  if (scroller) scroller.scrollTop = keepTop;
}

function claimMission(tier) {
  if (!['beginner','intermediate','special','exclusive'].includes(tier) || !acquireLock()) return;
  try {
    if (typeof checkMissionDay === 'function') checkMissionDay();
    if (!_uiIsPlainObj(state.missions)) {
      state.missions = { day:'', progress:{}, claimed:{}, week:'', weekProgress:{}, weekClaimed:{} };
    }
    const M = state.missions;
    if (!_uiIsPlainObj(M.claimed)) M.claimed = {};
    if (!_uiIsPlainObj(M.weekClaimed)) M.weekClaimed = {};
    // ✅ مورد ۱۰: وضعیت «دریافت‌شدهٔ» دستهٔ ویژه در انبار هفتگی ذخیره می‌شود
    const claimStore = (tier === 'special') ? M.weekClaimed : M.claimed;

    if (!_missionTierReady(tier) || claimStore[tier]) return;

    const rand = (min,max) => Math.floor(Math.random() * (max-min+1)) + min;
    // ✅ نکتهٔ ۱ کاربر: ضریب جایزه از MISSION_REWARD_MULT سراسری (۱) خوانده می‌شود؛
    // قبلاً ×۱۰ هاردکد شده بود و ماموریت مبتدی ۵۰ تا ۱۰۰ الماس در روز می‌داد
    // (≈۳٫۷ روز تسریع رایگان در روز) و انتظار کول‌داون‌ها بی‌معنا می‌شد.
    const TIER_MULT = (typeof MISSION_REWARD_MULT === 'number' && isFinite(MISSION_REWARD_MULT) && MISSION_REWARD_MULT > 0) ? MISSION_REWARD_MULT : 1;
    let reward;

    if (tier === 'exclusive') {
      const so = state.specialOffer;
      if (!so || !so.active) return;
      reward = { gold: _missionBoost(so.rewardGold), xp: _missionBoost(so.rewardXP) };
    } else {
      reward = tier === 'beginner'
        ? { iron: rand(5,15), steel: rand(1,3), diamond: rand(5,10), xp: rand(100,300) }
        : tier === 'intermediate'
          ? { gold: rand(50,500), ironKey: rand(1,3), goldKey: 1, xp: rand(300,800) }
          : { crystal: rand(10,20), purpleKey: 1, xp: rand(800,1200) };
      for (const key of Object.keys(reward)) reward[key] = Math.floor(_uiNum(reward[key], 0) * TIER_MULT);
    }

    // ✅ FIX: XP باید با addXPCore (بدون side-effect) داخل transaction اعمال شود
    // و commitXPSideEffects فقط بعد از commit موفق صدا زده شود (همان الگوی resolveBattle).
    // قبلاً addXP داخل transaction صدا زده می‌شد که commitXPSideEffects (toast، صدا،
    // maybeDay1GoldKeys و scheduling دیالوگ) را حتی در صورت rollback اجرا می‌کرد.
    let _xpRes = { boosted: 0, gained: 0, level: (typeof state !== 'undefined') ? _uiInt(state.player_level, 1) : 1 };
    try {
      transaction(() => {
        claimStore[tier] = true;
        if (tier === 'exclusive' && state.specialOffer) {
          state.specialOffer.active = false;
          // روزانه: ریست ساعت ۱۲ شب (نیمه‌شب)
          const _nm = new Date(); _nm.setHours(24, 0, 0, 0);
          state.specialOffer.nextOfferTime = _nm.getTime();
        }
        for (const key of Object.keys(reward)) {
          if (key === 'xp') { _xpRes = (typeof addXPCore === 'function') ? addXPCore(reward[key]) : _xpRes; continue; }
          if (['gold','wood','azooghe','stone','iron','coal','diamond','crystal'].includes(key)) {
            state[key] = _uiNum(state[key],0) + reward[key];
          } else {
            if (!_uiIsPlainObj(state.inventory)) state.inventory = {};
            state.inventory[key] = _uiNum(state.inventory[key],0) + reward[key];
          }
        }
      });
    } catch(e) { showToast('خطا در دریافت جایزه!', 'error'); return; }

    // ✅ side-effects XP فقط پس از commit موفق تراکنش
    if (_xpRes && _xpRes.gained > 0 && typeof commitXPSideEffects === 'function') commitXPSideEffects(_xpRes);

    updateUI(); saveGame(); renderMissions();
    // 🎉 صفحهٔ جشن: انفجار نور، باران سکه و الماس، فهرست جایزه‌ها و دکمهٔ تایید
    playMissionCinematic(tier, reward);
  } finally { releaseLock(); }
}

/* ---------- جشن دریافت جایزهٔ مأموریت ---------- */
// ✅ MISSION_REWARD_MULT در config.js تعریف می‌شود (config.js اول لود می‌شود)
function _missionBoost(v) { return Math.floor(_uiNum(v, 0) * MISSION_REWARD_MULT); }

function _missionRewardRow(key, amount) {
  const iconRaw = (typeof RES_ICON !== 'undefined' && RES_ICON[key]) || (key === 'xp' ? '⭐' : '🎁');
  const icon = (typeof iconHTML === 'function') ? iconHTML(iconRaw, 32, '🎁') : iconRaw;
  const name = (typeof resNames !== 'undefined' && resNames[key]) || (key === 'xp' ? 'تجربه (XP)' : key);
  return `<div class="mc-item"><div class="mc-item-icon">${icon}</div><div class="mc-item-txt"><b>+${toFa(_uiNum(amount, 0))}</b><span>${escapeHtml(String(name))}</span></div></div>`;
}

function playMissionCinematic(tier, reward) {
  if (!_uiIsPlainObj(reward)) return;
  const old = document.getElementById('missionCinematic');
  if (old) old.remove();
  const tierLabel = { beginner: 'مأموریت مبتدی', intermediate: 'مأموریت حرفه‌ای', special: 'مأموریت ویژه', exclusive: 'پیشنهاد ویژه' }[tier] || 'مأموریت';
  const rows = Object.keys(reward)
    .filter(k => _uiNum(reward[k], 0) > 0)
    .map(k => _missionRewardRow(k, reward[k]))
    .join('');
  let coins = '';
  for (let i = 0; i < 22; i++) {
    const isGem = i % 3 === 0;
    const x = Math.round(Math.random() * 96) + 2;
    const delay = (Math.random() * 0.9).toFixed(2);
    const dur = (1.2 + Math.random() * 1.2).toFixed(2);
    const size = 15 + Math.round(Math.random() * 14);
    coins += `<span class="mc-coin ${isGem ? 'mc-gem' : 'mc-gold'}" style="--x:${x}%;--d:${delay}s;--t:${dur}s;font-size:${size}px">${isGem ? '💎' : '🪙'}</span>`;
  }
  const overlay = document.createElement('div');
  overlay.id = 'missionCinematic';
  overlay.className = 'mission-cine show';
  overlay.innerHTML = `
    <div class="mc-flash" aria-hidden="true"></div>
    <div class="mc-rays" aria-hidden="true"></div>
    <div class="mc-coins" aria-hidden="true">${coins}</div>
    <div class="mc-card" role="dialog" aria-modal="true" aria-label="جایزه مأموریت">
      <div class="mc-badge">🎉</div>
      <div class="mc-title">مأموریت تکمیل شد!</div>
      <div class="mc-sub">${escapeHtml(tierLabel)} • جایزه</div>
      <div class="mc-list">${rows || _missionRewardRow('gold', 0)}</div>
      <button type="button" class="mc-ok" onclick="closeMissionCinematic()">تایید ✅</button>
    </div>`;
  document.body.appendChild(overlay);
  if (typeof playSFX === 'function') playSFX('reward');
  if (typeof playSoundFile === 'function') playSoundFile('ghost/chest_bouns.mp3', 1.0);
}

function closeMissionCinematic() {
  const el = document.getElementById('missionCinematic');
  if (!el) return;
  el.classList.remove('show');
  setTimeout(() => { if (el && el.parentNode) el.parentNode.removeChild(el); }, 260);
}

function openMissions() { renderMissions(); const m = $('missionsModal'); if (m) m.classList.add('show'); }
function closeMissions() { const m = $('missionsModal'); if (m) m.classList.remove('show'); }

const SHOP_CATEGORIES = [
  { id: 'resources',     name: 'منابع',  icon: (typeof _ICON !== 'undefined' && _ICON.wood) || '' },
  { id: 'speedups',      name: 'تسریع', icon: (typeof _ICON !== 'undefined' && _ICON.timer) || '' },
  { id: 'exchange',      name: 'صرافی', icon: (typeof _ICON !== 'undefined' && _ICON.diamond) || '' },
  { id: 'diamond_packs', name: 'الماس', icon: (typeof _ICON !== 'undefined' && _ICON.diamond) || '' },
  { id: 'gold_packs',    name: 'سکه',   icon: (typeof _ICON !== 'undefined' && _ICON.gold) || '' },
  { id: 'crates',        name: 'صندوق', icon: (typeof _ICON !== 'undefined' && _ICON.chestDay) || '' }
];

const SPEEDUP_SHOP_ITEMS = [
  { name: 'تسریع ۱ دقیقه',  icon: (typeof _ICON !== 'undefined' && _ICON.timer) || '', cost: { diamond: 1 },              give: { inv: 'speedup_1m', n: 1 } },
  { name: 'تسریع ۱۰ دقیقه', icon: (typeof _ICON !== 'undefined' && _ICON.timer) || '', cost: { diamond: 7 },              give: { inv: 'speedup_10m', n: 1 } },
  { name: 'تسریع ۱ ساعت',   icon: (typeof _ICON !== 'undefined' && _ICON.timer) || '', cost: { diamond: 30, gold: 10 },   give: { inv: 'speedup_1h', n: 1 } },
  { name: 'تسریع ۱ روز',    icon: (typeof _ICON !== 'undefined' && _ICON.timer) || '', cost: { crystal: 1, diamond: 300 }, give: { inv: 'speedup_1d', n: 1 } }   // ✅ v168 (V3): هماهنگ با config.js
];

// ✅ مورد باز «صرافی معکوس»: قبلاً بسته‌های بزرگ‌تر نرخ بدتری می‌دادند
// (۵۰ الماس → ۴۵۰ طلا یعنی ۹ به‌جای ۱۰، و ۵۰۰ الماس → ۴۰۰۰ یعنی ۸ به‌جای ۱۰).
// اکنون نرخ هر الماس با حجم خرید بیشتر می‌شود: ۱۰، ۱۱، ۱۲ و ۱۳ طلا.
const EXCHANGE_PACKAGES = [
  { name: 'تبدیل ۱۰ الماس',  icon: (typeof _ICON !== 'undefined' && _ICON.diamond) || '', cost: { diamond: 10 },  give: { gold: 100 },  bonus: 0 },
  { name: 'تبدیل ۵۰ الماس',  icon: (typeof _ICON !== 'undefined' && _ICON.diamond) || '', cost: { diamond: 50 },  give: { gold: 550 },  bonus: 10 },
  { name: 'تبدیل ۱۰۰ الماس', icon: (typeof _ICON !== 'undefined' && _ICON.diamond) || '', cost: { diamond: 100 }, give: { gold: 1200 }, bonus: 20 },
  { name: 'تبدیل ۵۰۰ الماس', icon: (typeof _ICON !== 'undefined' && _ICON.diamond) || '', cost: { diamond: 500 }, give: { gold: 6500 }, bonus: 30 }
];

const _DIAMOND_PACKAGES = (typeof DIAMOND_PACKAGES !== 'undefined' && Array.isArray(DIAMOND_PACKAGES)) ? DIAMOND_PACKAGES : [
  { id: 'dia_100',   name: 'بسته شروع',      amount: 100,   bonusGold: 100,   price: 20000,   discount: 0  },
  { id: 'dia_300',   name: 'بسته ماجراجو',    amount: 300,   bonusGold: 500,   price: 55000,   discount: 8  },
  { id: 'dia_1000',  name: 'بسته استراتژیست', amount: 1000,  bonusGold: 700,   price: 149000,  discount: 25 },
  { id: 'dia_2000',  name: 'بسته فرمانده',    amount: 2000,  bonusGold: 2000,  price: 259000,  discount: 35, bonusCrystal: 3  },
  { id: 'dia_3000',  name: 'بسته امپراتور',   amount: 3000,  bonusGold: 5000,  price: 349000,  discount: 42, bonusCrystal: 10 },
  { id: 'dia_5000',  name: 'بسته سلطان',      amount: 5000,  bonusGold: 10000, price: 499000,  discount: 50, bonusCrystal: 30 },
  { id: 'dia_10000', name: 'بسته افسانه‌ای', amount: 10000, bonusGold: 30000, price: 899000,  discount: 55, bonusCrystal: 50 }
];

const _GOLD_PACKAGES = (typeof GOLD_PACKAGES !== 'undefined' && Array.isArray(GOLD_PACKAGES)) ? GOLD_PACKAGES : [
  { id: 'gold_100',    name: 'کیف پول',        amount: 100,    price: 10000,    discount: 0  },
  { id: 'gold_500',    name: 'صندوقچه',        amount: 500,    price: 45000,    discount: 10 },
  { id: 'gold_1000',   name: 'گنج کوچک',       amount: 1000,   price: 80000,    discount: 20 },
  { id: 'gold_2000',   name: 'گنج بزرگ',       amount: 2000,   price: 149000,   discount: 25 },
  { id: 'gold_5000',   name: 'خزانه',          amount: 5000,   price: 349000,   discount: 30 },
  { id: 'gold_10000',  name: 'خزانه سلطنتی',   amount: 10000,  price: 649000,   discount: 35 },
  { id: 'gold_50000',  name: 'ثروت پادشاه',    amount: 50000,  price: 2999000,  discount: 40 },
  { id: 'gold_100000', name: 'گنج افسانه‌ای', amount: 100000, price: 5499000,  discount: 45, bonusCrystal: 10 },
  { id: 'gold_300000', name: 'خدای ثروت',     amount: 300000, price: 14999000, discount: 50, bonusCrystal: 30 }
];

function _renderShopHeader() {
  let html = `<div class="shop-header">
    <div class="shop-balance">
      <span>${iconHTML((_ICON && _ICON.gold) || 'ghost/coin.jpg', 22, '🪙')} ${toFa(_uiNum(state.gold, 0))}</span>
      <span>${iconHTML((_ICON && _ICON.diamond) || 'ghost/ic_dimond.png', 22, '💎')} ${toFa(_uiNum(state.diamond, 0))}</span>
      <span>${iconHTML((_ICON && _ICON.crystal) || 'ghost/cristal.png', 22, '🔮')} ${toFa(_uiNum(state.crystal, 0))}</span>
    </div>
    <div class="shop-tabs">`;
  SHOP_CATEGORIES.forEach(cat => {
    const catIcon = iconHTML(cat.icon, 20, '');
    html += `<button class="shop-tab ${currentShopTab === cat.id ? 'active' : ''}" onclick="switchShopTab('${cat.id}')">${catIcon} ${cat.name}</button>`;
  });
  html += `</div></div>`;
  return html;
}

function renderShop() {
  if (currentShopTab === 'resources') return renderShopResources();
  if (currentShopTab === 'speedups') return renderShopSpeedups();
  if (currentShopTab === 'exchange') return renderShopExchange();
  if (currentShopTab === 'diamond_packs') return renderShopDiamondPacks();
  if (currentShopTab === 'gold_packs') return renderShopGoldPacks();
  if (currentShopTab === 'crates') return renderCrates();
  renderShopResources();
}

function _costHtml(cost) {
  let html = '';
  for (const r in cost) {
    if (_uiIsBadKey(r)) continue;
    const iconRaw = (typeof RES_ICON !== 'undefined' && RES_ICON[r]) || '🪙';
    const iconHtml = (typeof iconHTML === 'function') ? iconHTML(iconRaw, 20, '🪙') : iconRaw;
    html += `${iconHtml} ${toFa(_uiNum(cost[r], 0))} `;
  }
  return html;
}

function _afford(cost) {
  // ✅ FIX U5: هم state و هم inventory چک می‌شوند (سازگار با deductResources).
  for (const r in cost) {
    if (_uiIsBadKey(r)) continue;
    const have = (state[r] !== undefined) ? state[r] : ((state.inventory && state.inventory[r]) || 0);
    if (_uiNum(have, 0) < _uiNum(cost[r], 0)) return false;
  }
  return true;
}

function renderShopResources() {
  let html = _renderShopHeader() + `<div class="shop-items">`;
  const items = (typeof SHOP_ITEMS !== 'undefined' && SHOP_ITEMS.resources) || [];
  items.forEach((it, i) => {
    if (!it || !it.cost) return;
    const afford = _afford(it.cost);
    const costHtml = _costHtml(it.cost);
    const cardIcon = (it.icon && /\.(png|jpe?g|webp|svg|gif)$/i.test(it.icon))
      ? `<img src="${escapeHtml(it.icon)}" style="width:54px;height:54px;object-fit:contain;" alt="" onerror="var p=this.parentNode;this.style.display='none';if(p){p.textContent='🎁';p.style.fontSize='32px';}">`
      : escapeHtml(it.icon || '🎁');
    html += `<div class="shop-card">
      <div class="shop-card-icon">${cardIcon}</div>
      <div class="shop-card-info">
        <div class="shop-card-name">${escapeHtml(it.name || '')}</div>
        <div class="shop-card-cost">${costHtml}</div>
      </div>
      <button class="btn-buy" onclick="buyShopItem('resources', ${i})" ${afford ? '' : 'disabled'}>خرید</button>
    </div>`;
  });
  html += `</div>`;
  const mc = $('modal-content'); if (mc) mc.innerHTML = html;
}

function renderShopSpeedups() {
  let html = _renderShopHeader() + `<div class="shop-items">`;
  SPEEDUP_SHOP_ITEMS.forEach((it, i) => {
    if (!it || !it.cost) return;
    const afford = _afford(it.cost);
    const costHtml = _costHtml(it.cost);
    const cardIcon = iconHTML(it.icon, 54, '⏱️');
    html += `<div class="shop-card">
      <div class="shop-card-icon">${cardIcon}</div>
      <div class="shop-card-info">
        <div class="shop-card-name">${escapeHtml(it.name || '')}</div>
        <div class="shop-card-cost">${costHtml}</div>
      </div>
      <button class="btn-buy" onclick="buyShopItem('speedups', ${i})" ${afford ? '' : 'disabled'}>خرید</button>
    </div>`;
  });
  html += `</div>`;
  const mc = $('modal-content'); if (mc) mc.innerHTML = html;
}

function renderShopExchange() {
  let html = _renderShopHeader() + `<div class="shop-items" style="margin-top:5px;">
    <div style="background:rgba(245,198,107,0.1);border:1px solid rgba(245,198,107,0.3);border-radius:10px;padding:10px;margin-bottom:8px;text-align:center;font-size:13px;color:#f5c66b;">
      💱 نرخ پایه صرافی: ۱۰ 💎 = ۱۰۰ 🪙 — بسته‌های بزرگ‌تر نرخ بهتری دارند (تا ۳۰٪+)
    </div>`;
  EXCHANGE_PACKAGES.forEach((it, i) => {
    if (!it || !it.cost) return;
    const afford = _afford(it.cost);
    const costHtml = _costHtml(it.cost);
    const bonusBadge = it.bonus > 0 ? `<span style="background:#4caf50;color:#fff;padding:2px 8px;border-radius:10px;font-size:10px;margin-right:5px;">+${toFa(it.bonus)}٪</span>` : '';
    html += `<div class="shop-card">
      <div class="shop-card-icon">${iconHTML(it.icon, 54, '💎')}</div>
      <div class="shop-card-info">
        <div class="shop-card-name">${escapeHtml(it.name || '')} ${bonusBadge}</div>
        <div class="shop-card-cost">${costHtml} ${iconHTML(_ICON.gold, 20, '🪙')} ${toFa(_uiNum(it.give.gold, 0))}</div>
      </div>
      <button class="btn-buy" onclick="buyShopItem('exchange', ${i})" ${afford ? '' : 'disabled'}>تبدیل</button>
    </div>`;
  });
  html += `</div>`;
  const mc = $('modal-content'); if (mc) mc.innerHTML = html;
}

function renderShopDiamondPacks() {
  let html = _renderShopHeader() + `<div class="shop-items" style="margin-top:5px;">
    <div style="background:rgba(233,30,99,0.15);border:1px solid rgba(233,30,99,0.4);border-radius:10px;padding:8px;margin-bottom:8px;text-align:center;font-size:12px;color:#ff80ab;">
      💳 پرداخت تومانی — در نسخه نهایی به درگاه متصل می‌شود
    </div>`;
  _DIAMOND_PACKAGES.forEach((pkg, i) => {
    const discBadge = pkg.discount > 0 ? `<span style="background:#e53935;color:#fff;padding:2px 8px;border-radius:10px;font-size:10px;">${toFa(pkg.discount)}٪ تخفیف</span>` : '';
    const bonusText = pkg.bonusGold > 0 ? `+ ${toFa(pkg.bonusGold)} 🪙` : '';
    const crystalText = pkg.bonusCrystal > 0 ? `+ ${toFa(pkg.bonusCrystal)} 🔮` : '';
    html += `<div class="shop-card" style="border-color:${pkg.discount >= 40 ? '#e91e63' : 'rgba(245,198,107,0.3)'};">
      <div class="shop-card-icon">${iconHTML(_ICON.diamond, 54, '💎')}</div>
      <div class="shop-card-info">
        <div class="shop-card-name">${escapeHtml(pkg.name)} ${discBadge}</div>
        <div class="shop-card-desc" style="font-size:12px;color:#8bc34a;">${toFa(pkg.amount)} 💎 ${bonusText} ${crystalText}</div>
        <div class="shop-card-cost" style="color:#fff;">${toFa(pkg.price)} تومان</div>
      </div>
      <button class="btn-buy" style="background:linear-gradient(180deg,#e91e63,#c2185b);" onclick="buyDiamondPack(${i})">خرید</button>
    </div>`;
  });
  html += `</div>`;
  const mc = $('modal-content'); if (mc) mc.innerHTML = html;
}

function renderShopGoldPacks() {
  let html = _renderShopHeader() + `<div class="shop-items" style="margin-top:5px;">
    <div style="background:rgba(233,30,99,0.15);border:1px solid rgba(233,30,99,0.4);border-radius:10px;padding:8px;margin-bottom:8px;text-align:center;font-size:12px;color:#ff80ab;">
      💳 پرداخت تومانی — در نسخه نهایی به درگاه متصل می‌شود
    </div>`;
  _GOLD_PACKAGES.forEach((pkg, i) => {
    const discBadge = pkg.discount > 0 ? `<span style="background:#e53935;color:#fff;padding:2px 8px;border-radius:10px;font-size:10px;">${toFa(pkg.discount)}٪ تخفیف</span>` : '';
    const crystalText = pkg.bonusCrystal > 0 ? `+ ${toFa(pkg.bonusCrystal)} 🔮` : '';
    html += `<div class="shop-card" style="border-color:${pkg.discount >= 40 ? '#e91e63' : 'rgba(245,198,107,0.3)'};">
      <div class="shop-card-icon">${iconHTML(_ICON.gold, 54, '🪙')}</div>
      <div class="shop-card-info">
        <div class="shop-card-name">${escapeHtml(pkg.name)} ${discBadge}</div>
        <div class="shop-card-desc" style="font-size:12px;color:#8bc34a;">${toFa(pkg.amount)} 🪙 ${crystalText}</div>
        <div class="shop-card-cost" style="color:#fff;">${toFa(pkg.price)} تومان</div>
      </div>
      <button class="btn-buy" style="background:linear-gradient(180deg,#e91e63,#c2185b);" onclick="buyGoldPack(${i})">خرید</button>
    </div>`;
  });
  html += `</div>`;
  const mc = $('modal-content'); if (mc) mc.innerHTML = html;
}

function switchShopTab(tabId) {
  if (isProcessing) return;
  const validTabs = ['resources', 'speedups', 'exchange', 'diamond_packs', 'gold_packs', 'crates'];
  if (!validTabs.includes(tabId)) return;
  currentShopTab = tabId;
  renderShop();
  playSFX('click');
}

function buyShopItem(catId, index) {
  if (!acquireLock()) return;
  try {
    let it = null;
    if (catId === 'resources') {
      it = (typeof SHOP_ITEMS !== 'undefined' && SHOP_ITEMS.resources && SHOP_ITEMS.resources[index]);
    } else if (catId === 'speedups') {
      it = SPEEDUP_SHOP_ITEMS[index];
    } else if (catId === 'exchange') {
      it = EXCHANGE_PACKAGES[index];
    }
    if (!it || !it.cost || !it.give) return;
    try {
      transaction(() => {
        if (!deductResources(it.cost)) throw new Error('insufficient funds');
        for (const k in it.give) {
          if (_uiIsBadKey(k)) continue;
          if (k === 'inv') {
            if (!_uiIsPlainObj(state.inventory)) state.inventory = {};
            state.inventory[it.give.inv] = _uiNum(state.inventory[it.give.inv], 0) + _uiNum(it.give.n, 1);
          } else if (k !== 'n') {
            if (state[k] !== undefined) {
              state[k] = _uiNum(state[k], 0) + _uiNum(it.give[k], 0);
            } else {
              if (!_uiIsPlainObj(state.inventory)) state.inventory = {};
              state.inventory[k] = _uiNum(state.inventory[k], 0) + _uiNum(it.give[k], 0);
            }
          }
        }
      });
    } catch (e) {
      showToast('منابع کافی نیست! ❌', 'error'); playSFX('error'); return;
    }
    updateUI(); saveGame();
    if (catId === 'exchange' && typeof missionAdd === 'function') missionAdd('exchange100', _uiNum(it.cost.diamond, 0));
    renderShop();
    showToast(`${it.name} خریداری شد! 🎉`);
    playSFX('success'); playSoundFile('ghost/dropping-single-coin.mp3', 0.6);
  } finally { releaseLock(); }
}

function buyDiamondPack(idx) {
  if (!acquireLock()) return;
  try {
    const pkg = _DIAMOND_PACKAGES[idx];
    if (!pkg) return;
    showToast('⚠️ درگاه پرداخت هنوز متصل نیست. در نسخه نهایی فعال می‌شود.', 'error');
    playSFX('error');
  } finally { releaseLock(); }
}

function buyGoldPack(idx) {
  if (!acquireLock()) return;
  try {
    const pkg = _GOLD_PACKAGES[idx];
    if (!pkg) return;
    showToast('⚠️ درگاه پرداخت هنوز متصل نیست.', 'error');
    playSFX('error');
  } finally { releaseLock(); }
}

function renderCrates() {
  let html = _renderShopHeader() + `<div class="shop-items"><div class="mission-note">صندوق‌ها فقط با کلید هم‌نوع باز می‌شوند و محدودیت روزانه ندارند. با دکمهٔ «جوایز 🎁» می‌توانی محتوای هر صندوق و شانس آوردنش را ببینی.</div>`;
  for (const id of Object.keys(CRATE_DEFS || {})) {
    const def = CRATE_DEFS[id]; if (!def) continue;
    const keyCount = _uiNum(state.inventory && state.inventory[def.key], 0);
    html += `<div class="crate-card">
      <div class="crate-icon"><img src="${escapeHtml(def.icon)}" alt="${escapeHtml(def.name)}" style="width:100%;height:100%;object-fit:contain"></div>
      <div class="crate-info"><div class="crate-name">${escapeHtml(def.name)}</div>
      <div class="crate-meta">کلید موردنیاز: ${escapeHtml(resNames[def.key] || def.key)} — موجودی: ${toFa(keyCount)}</div></div>
      <div class="crate-actions">
        <button class="btn-crate-rewards" onclick="showCrateRewards('${id}')">جوایز 🎁</button>
        <button class="btn-buy" onclick="purchaseCrate('${id}')" ${keyCount < 1 ? 'disabled' : ''}>${keyCount ? 'باز کردن' : 'کلید نداری'}</button>
      </div>
    </div>`;
  }
  html += `</div>`;
  const mc = $('modal-content'); if (mc) mc.innerHTML = html;
}

// 🎁 مودال «جوایز صندوق» — لیست جوایز داخل هر صندوق + شانس آوردن هرکدام
function showCrateRewards(id) {
  const def = (typeof CRATE_DEFS !== 'undefined') && CRATE_DEFS[id];
  if (!def || !Array.isArray(def.pool) || !def.pool.length) { showToast('این صندوق جایزه‌ای ندارد.', 'error'); return; }
  if (typeof playSFX === 'function') playSFX('click');
  const old = document.getElementById('crateRewardsModal'); if (old && old.parentNode) old.parentNode.removeChild(old);
  const total = def.pool.reduce((s, it) => s + _uiNum(it && it.w, 1), 0);
  let rows = '';
  const pool = def.pool.slice().sort((a, b) => _uiNum(b && b.w, 1) - _uiNum(a && a.w, 1));
  for (const it of pool) {
    if (!it) continue;
    const key = it.res || it.inv;
    const n = _uiNum(it.n, 0);
    const iconRaw = (typeof RES_ICON !== 'undefined' && RES_ICON[key]) || '🎁';
    const iconHtml = (typeof iconHTML === 'function') ? iconHTML(iconRaw, 24, '🎁') : iconRaw;
    const name = (typeof resNames !== 'undefined' && resNames[key]) || key;
    const chance = total > 0 ? Math.max(1, Math.round(_uiNum(it.w, 1) / total * 100)) : 0;
    rows += `<div class="crt-row">
      <div class="crt-item">${iconHtml}<span class="crt-qty">${toFa(n)}</span><span class="crt-name">${escapeHtml(name)}</span>${it.rare ? '<span class="crt-rare">⭐ کمیاب</span>' : ''}</div>
      <div class="crt-meter"><div class="crt-bar"><i style="width:${chance}%"></i></div></div>
      <div class="crt-chance">${toFa(chance)}٪</div>
    </div>`;
  }
  const ov = document.createElement('div');
  ov.id = 'crateRewardsModal';
  ov.className = 'crt-ov';
  ov.innerHTML = `
    <div class="crt-box" role="dialog" aria-modal="true" aria-label="جوایز صندوق">
      <div class="crt-head">
        <img class="crt-img" src="${escapeHtml(def.icon)}" alt="" onerror="this.style.display='none'">
        <div class="crt-head-txt">
          <div class="crt-title">🎁 جوایز ${escapeHtml(def.name)}</div>
          <div class="crt-sub">هر بار باز کردن، یکی از این جوایز با شانسِ نوشته‌شده به دستت می‌آید</div>
        </div>
        <button type="button" class="crt-x" onclick="closeCrateRewards()" aria-label="بستن">✕</button>
      </div>
      <div class="crt-list">${rows}</div>
      <div class="crt-note">🔑 کلید لازم: ${escapeHtml((typeof resNames !== 'undefined' && resNames[def.key]) || def.key)} — موجودی تو: ${toFa(_uiNum(state.inventory && state.inventory[def.key], 0))}</div>
      <button type="button" class="btn-buy crt-open" onclick="closeCrateRewards(); purchaseCrate('${id}')" ${_uiNum(state.inventory && state.inventory[def.key], 0) < 1 ? 'disabled' : ''}>باز کردن صندوق ⚡</button>
    </div>`;
  document.body.appendChild(ov);
}
function closeCrateRewards() {
  const ov = document.getElementById('crateRewardsModal');
  if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
}

function getCrateRemaining(id) {
  return (CRATE_DEFS && CRATE_DEFS[id]) ? Number.MAX_SAFE_INTEGER : 0;
}
function canAffordCrate(id) {
  const def = CRATE_DEFS && CRATE_DEFS[id];
  return !!(def && state.inventory && _uiNum(state.inventory[def.key],0) >= 1);
}
function purchaseCrate(id) {
  if (!acquireLock()) return;
  try {
    const def = CRATE_DEFS && CRATE_DEFS[id];
    if (!def || !def.key) return;
    let rewards = null;
    try {
      transaction(() => {
        if (!_uiIsPlainObj(state.inventory)) state.inventory = {};
        if (_uiNum(state.inventory[def.key],0) < 1) throw new Error('no_key');
        state.inventory[def.key] -= 1;
        rewards = rollCrateRewards(id);
        applyReward(rewards);
      });
    } catch(e) {
      showToast(e.message === 'no_key' ? 'کلید مناسب این صندوق را نداری.' : 'باز کردن صندوق ناموفق بود.', 'error');
      return;
    }
    updateUI(); saveGame(); renderCrates();
    playCrateCinematic(def, rewards); playSFX('success');
  } finally { releaseLock(); }
}

function weightedPick(list) {
  if (!Array.isArray(list) || !list.length) return null;
  const total = list.reduce((sum, item) => sum + _uiNum(item.w, 1), 0);
  if (!isFinite(total) || total <= 0) return list[0];
  let roll = Math.random() * total;
  for (const item of list) {
    roll -= _uiNum(item.w, 1);
    if (roll <= 0) return item;
  }
  return list[list.length - 1];
}

function rollCrateRewards(id) {
  if (typeof CRATE_DEFS === 'undefined' || !CRATE_DEFS[id]) return {};
  const def = CRATE_DEFS[id];
  if (!def) return {};
  const rewards = {};
  const addReward = (key, amount) => {
    if (!key || _uiIsBadKey(key)) return;
    const a = _uiNum(amount, 0);
    if (a <= 0) return;
    rewards[key] = _uiNum(rewards[key], 0) + a;
  };
  let chosen = null;
  if (Math.random() < _uiNum(def.rareChance, 0)) {
    const rares = Array.isArray(def.pool) ? def.pool.filter(x => x && x.rare) : [];
    if (rares.length) chosen = weightedPick(rares);
  }
  if (!chosen) {
    const normals = Array.isArray(def.pool) ? def.pool.filter(x => x && !x.rare) : [];
    chosen = normals.length ? weightedPick(normals) : (Array.isArray(def.pool) ? weightedPick(def.pool) : null);
  }
  if (chosen) {
    if (chosen.res) addReward(chosen.res, chosen.n);
    if (chosen.inv) addReward(chosen.inv, chosen.n);
  }
  return rewards;
}

function applyReward(rewards) {
  if (!_uiIsPlainObj(rewards)) return;
  for (const key in rewards) {
    if (_uiIsBadKey(key)) continue;
    const amount = _uiNum(rewards[key], 0);
    if (amount <= 0) continue;
    if (state[key] !== undefined) {
      state[key] = _uiNum(state[key], 0) + amount;
    } else {
      if (!_uiIsPlainObj(state.inventory)) state.inventory = {};
      state.inventory[key] = _uiNum(state.inventory[key], 0) + amount;
    }
  }
}

function formatReward(rewards) {
  if (!_uiIsPlainObj(rewards)) return '—';
  const keys = Object.keys(rewards);
  if (!keys.length) return '—';
  return keys.filter(k => !_uiIsBadKey(k)).map(k => {
    const iconRaw = (typeof RES_ICON !== 'undefined' && RES_ICON[k]) || '🎁';
    const iconHtml = (typeof iconHTML === 'function') ? iconHTML(iconRaw, 18, '🎁') : iconRaw;
    const name = (typeof resNames !== 'undefined' && resNames[k]) || k;
    const amt = _uiNum(rewards[k], 0);
    if (amt <= 0) return '';
    return `${iconHtml} ${toFa(amt)} ${escapeHtml(name)}`;
  }).filter(Boolean).join(' | ');
}

function playCrateCinematic(def, rewards) {
  if (!def) return;
  const old = document.getElementById('crateCinematic'); if (old) old.remove();
  const overlay = document.createElement('div');
  overlay.id = 'crateCinematic';
  overlay.className = 'chest-anim-overlay show';
  overlay.innerHTML = `
    <img src="${escapeHtml(def.icon || 'ghost/chest1.png')}" class="chest-img-anim chest-shaking" id="animChestImg" alt="chest" onerror="this.src='ghost/chest1.png'">
    <div class="flash-effect" id="animFlash"></div>
    <div class="chest-reward-box" id="animRewardBox">
      <div class="chest-reward-title">🎉 صندوق باز شد!</div>
      <div class="chest-reward-text">${typeof formatReward === 'function' ? formatReward(rewards) : '—'}</div>
      <button class="btn-buy" onclick="document.getElementById('crateCinematic').remove()">دریافت جایزه ✅</button>
    </div>
  `;
  document.body.appendChild(overlay);
  const chest = document.getElementById('animChestImg');
  const flash = document.getElementById('animFlash');
  const rewardBox = document.getElementById('animRewardBox');
  setTimeout(() => {
    if (chest) chest.style.display = 'none';
    if (flash) flash.classList.add('flash-active');
    overlay.classList.add('overlay-flashing');
    playSoundFile('ghost/chest_bouns.mp3', 1.0);
    setTimeout(() => {
      if (flash) flash.style.display = 'none';
      overlay.classList.remove('overlay-flashing');
      if (rewardBox) rewardBox.style.display = 'flex';
    }, 1400);
  }, 1000);
}

function playLevelChestCinematic(goldReward) {
  const old = document.getElementById('levelChestCinematic'); if (old) old.remove();
  const overlay = document.createElement('div');
  overlay.id = 'levelChestCinematic';
  overlay.className = 'chest-anim-overlay show';
  const chestIcon = (_ICON && _ICON.chestDay) ? _ICON.chestDay : 'ghost/chest_for_upg_player.png';
  overlay.innerHTML = `
    <img src="${escapeHtml(chestIcon)}" class="chest-img-anim chest-shaking" id="lvlChestImg" alt="chest" onerror="this.onerror=null;this.src='ghost/chest1.png'">
    <div class="flash-effect" id="lvlChestFlash"></div>
    <div class="coin-burst-layer" id="lvlCoinLayer"></div>
    <div class="chest-reward-box" id="lvlChestRewardBox">
      <div class="chest-reward-title">🎉 صندوق لول‌آپ باز شد!</div>
      <div class="chest-reward-text">${iconHTML((_ICON && _ICON.gold) || 'ghost/coin.jpg', 22, '🪙')} +${toFa(goldReward)} طلا</div>
      <button class="btn-buy" onclick="document.getElementById('levelChestCinematic').remove()">دریافت جایزه ✅</button>
    </div>
  `;
  document.body.appendChild(overlay);
  const chest = document.getElementById('lvlChestImg');
  const flash = document.getElementById('lvlChestFlash');
  const coinLayer = document.getElementById('lvlCoinLayer');
  const rewardBox = document.getElementById('lvlChestRewardBox');
  const coinSrc = (_ICON && _ICON.gold) ? _ICON.gold : 'ghost/coin.jpg';

  setTimeout(() => {
    if (chest) chest.style.display = 'none';
    if (flash) flash.classList.add('flash-active');
    overlay.classList.add('overlay-flashing');
    playSoundFile('ghost/chest_bouns.mp3', 1.0);

    if (coinLayer) {
      const total = 50;
      for (let i = 0; i < total; i++) {
        const coin = document.createElement('img');
        coin.src = coinSrc;
        coin.className = 'burst-coin';
        coin.alt = '';
        const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.4;
        const distance = 140 + Math.random() * 280;
        const tx = Math.cos(angle) * distance;
        const ty = Math.sin(angle) * distance;
        const rot = Math.random() * 1080 - 540;
        const dur = 1.3 + Math.random() * 0.9;
        const delay = Math.random() * 0.25;
        coin.style.setProperty('--tx', tx + 'px');
        coin.style.setProperty('--ty', ty + 'px');
        coin.style.setProperty('--rot', rot + 'deg');
        coin.style.setProperty('--dur', dur + 's');
        coin.style.setProperty('--delay', delay + 's');
        coinLayer.appendChild(coin);
      }
    }

    setTimeout(() => {
      if (flash) flash.style.display = 'none';
      overlay.classList.remove('overlay-flashing');
      if (rewardBox) rewardBox.style.display = 'flex';
    }, 1400);
  }, 1000);
}

function openLevelChest() {
  if (typeof acquireLock !== 'function' || !acquireLock()) return;
  try {
    if (!isFinite(state.unopenedLevelChests)) state.unopenedLevelChests = 0;
    state.unopenedLevelChests = Math.min(9999, Math.max(0, _uiInt(state.unopenedLevelChests, 0)));
    if (state.unopenedLevelChests <= 0) return;
    const lvl = Math.max(1, _uiInt(state.player_level, 1));
    const goldReward = Math.floor(lvl * 100 * (0.8 + Math.random() * 0.4));
    try {
      transaction(() => {
        state.unopenedLevelChests--;
        state.gold = _uiNum(state.gold, 0) + Math.max(0, goldReward);
      });
    } catch (e) { return; }
    updateUI(); saveGame();
    playLevelChestCinematic(goldReward);
    playSFX('chest'); playSoundFile('ghost/chest_bouns.mp3', 0.8);
  } finally {
    if (typeof releaseLock === 'function') releaseLock();
  }
}

function toggleMusic() {
  const audio = $('bg-music'), btn = $('music-btn');
  if (!audio) return;
  try {
    if (audio.paused) {
      audio.play().then(() => {
        audio.volume = (typeof _musicVolume === 'function') ? _musicVolume() : 0.55;
        if (btn) btn.textContent = '🔊';
        if (typeof lsSet === 'function') lsSet('bok_music', 'on');
      }).catch(() => {
        showToast('مرورگر اجازه پخش موسیقی را نمی‌دهد! ❌', 'error');
      });
    } else {
      audio.pause();
      if (btn) btn.textContent = '🔇';
      if (typeof lsSet === 'function') lsSet('bok_music', 'off');
    }
  } catch (e) {}
}

document.querySelectorAll('.building').forEach(img => {
  img.addEventListener('click', () => {
    if (typeof openBuildingModal === 'function') {
      openBuildingModal(img.dataset.type, img.getAttribute('src'));
    }
  });
});

document.querySelectorAll('.nav button').forEach(btn => {
  btn.addEventListener('click', () => {
    if (isLoadingScreenActive) return;
    document.querySelectorAll('.nav button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentBuilding = null;
    const navName = btn.dataset.nav;
    const icon = btn.dataset.icon;
    const bgUrl = btn.dataset.bg;
    const ls = $('loadingScreen');
    // ✅ v162: تصویر بخش «تمام‌صفحه» است (کل صفحه با تصویر بخش پر می‌شود)
    // و متن لودینگ نام همان بخش را می‌گوید تا بازیکن از لودینگ لذت ببرد.
    const pim = $('loadingPortalImg');
    if (pim) {
      if (bgUrl) { pim.style.backgroundImage = `url('${escapeHtml(bgUrl)}')`; }
      else { pim.style.backgroundColor = '#0a1014'; pim.style.backgroundImage = 'none'; }
    } else if (ls) {
      if (bgUrl) { ls.style.backgroundImage = `url('${escapeHtml(bgUrl)}')`; }
      else { ls.style.backgroundColor = '#0a1014'; ls.style.backgroundImage = 'none'; }
    }
    const ltxt = document.querySelector('#loadingScreen .loading-text');
    if (ltxt) ltxt.textContent = (icon ? icon + ' ' : '') + 'در حال ورود به «' + navName + '»...';
    const lb = $('loadingBar');
    if (lb) {
      lb.style.animation = 'none';
      lb.style.transform = '';
      lb.offsetHeight;
      lb.style.animation = `fillBar ${LOADING_DURATION_MS}ms ease-in-out forwards`;
    }
    isLoadingScreenActive = true;
    if (ls) ls.classList.add('show');
    setTimeout(() => {
      if (ls) ls.classList.remove('show');
      isLoadingScreenActive = false;
      if (navName === 'نبرد') {
        if (typeof openBattleModal === 'function') openBattleModal();
        return;
      }
      const gm = $('gameModal');
      if (navName === 'برترین‌ها') {
        const mt = $('modal-title'); if (mt) mt.textContent = '🏆 برترین‌های پادشاهی';
        const mi = $('modal-img'); if (mi) mi.style.display = 'none';
        const mIcon = $('modal-icon'); if (mIcon) { mIcon.textContent = '🏆'; mIcon.style.display = 'block'; }
        try { if (typeof renderLeaderboard === 'function') renderLeaderboard(); } catch (e) { console.error(e); }
        if (gm) {
          if (bgUrl) { gm.style.backgroundImage = `linear-gradient(rgba(16,28,38,0.48), rgba(12,20,26,0.7)), url('${escapeHtml(bgUrl)}')`; }
          else { gm.style.backgroundImage = 'radial-gradient(circle at 50% 10%, #1a2930, #0a1014 90%)'; }
          gm.style.backgroundSize = 'cover';
          gm.style.backgroundPosition = 'center';
          gm.classList.add('show');
        }
        return;
      }
      if (navName === 'فروشگاه') {
        const mt = $('modal-title'); if (mt) mt.textContent = '🛒 بازار پادشاهی';
        const mi = $('modal-img'); if (mi) mi.style.display = 'none';
        const mIcon = $('modal-icon'); if (mIcon) { mIcon.textContent = '🛒'; mIcon.style.display = 'block'; }
        currentShopTab = 'resources';
        try { if (typeof renderShop === 'function') renderShop(); } catch (e) { console.error(e); }
        if (gm) {
          if (bgUrl) { gm.style.backgroundImage = `linear-gradient(rgba(16,28,38,0.55), rgba(12,20,26,0.78)), url('${escapeHtml(bgUrl)}')`; }
          else { gm.style.backgroundImage = 'radial-gradient(circle at 50% 10%, #1a2930, #0a1014 90%)'; }
          gm.style.backgroundSize = 'cover';
          gm.style.backgroundPosition = 'center';
          gm.classList.add('show');
        }
        return;
      }
      const mt = $('modal-title'); if (mt) mt.textContent = navName || '';
      const mi = $('modal-img'); if (mi) mi.style.display = 'none';
      const mIcon = $('modal-icon'); if (mIcon) { mIcon.textContent = icon || ''; mIcon.style.display = 'block'; }
      const mc = $('modal-content');
      if (mc) mc.innerHTML = `<div style="background:rgba(18,30,40,0.88);padding:30px;border-radius:15px;border:1px solid var(--gold);font-family:'Lalezar';font-size:20px;color:var(--gold);text-align:center;box-shadow:0 10px 30px rgba(0,0,0,0.8);margin-top:20px;">این بخش به‌زودی با امکانات کامل ساخته می‌شود...</div>`;
      if (gm) {
        if (bgUrl) { gm.style.backgroundImage = `linear-gradient(rgba(16,28,38,0.48), rgba(12,20,26,0.7)), url('${escapeHtml(bgUrl)}')`; }
        else { gm.style.backgroundImage = 'radial-gradient(circle at 50% 10%, #1a2930, #0a1014 90%)'; }
        gm.style.backgroundSize = 'cover';
        gm.style.backgroundPosition = 'center';
        gm.classList.add('show');
      }
    }, LOADING_DURATION_MS);
  });
});

document.addEventListener('click', (e) => {
  const btn = e.target.closest('button, .building, .nav button');
  if (!btn) return;
  const actualBtn = e.target.closest('button');
  if (actualBtn && actualBtn.disabled) playSFX('error');
  else playSFX('click');
});

document.addEventListener('click', (e) => {
  const interactiveEl = e.target.closest('button, .building, .btn-recruit, .btn-action, .btn-buy, .btn-upgrade, .btn-craft, .btn-speedup, .qty-btn, .p-btn');
  if (interactiveEl && isProcessing) {
    e.preventDefault();
    e.stopPropagation();
    if (!document.body.dataset.spamWarned) {
      document.body.dataset.spamWarned = "1";
      showToast('⏳ لطفاً صبر کنید...', 'error');
      setTimeout(() => { delete document.body.dataset.spamWarned; }, 800);
    }
  }
}, true);

// ============================================================
// ➕ باز کردن فروشگاه در تب الماس تومانی
// ============================================================
function openShopPaidTab() {
  const shopBtn = document.querySelector('.nav button[data-nav="فروشگاه"]');
  if (shopBtn) shopBtn.click();
  // ✅ BUGFIX: قبلاً تب بعد از ۹۰۰ms انتخاب می‌شد ولی هندلر ناوبری در پایان لودینگ
  // currentShopTab را به‌اجبار روی 'resources' می‌گذاشت؛ نتیجه: فروشگاه همیشه
  // روی تب منابع باز می‌شد نه تب الماس. اکنون بعد از پایان لودینگ (ثابت واحد
  // LOADING_DURATION_MS در config.js) و فقط اگر کاربر همچنان در بخش فروشگاه باشد، تب الماس انتخاب می‌شود.
  setTimeout(() => {
    try {
      if (typeof isLoadingScreenActive !== 'undefined' && isLoadingScreenActive) return;
      if (typeof currentBuilding !== 'undefined' && currentBuilding !== null) return;
      const gm = $('gameModal');
      if (gm && gm.classList.contains('show') && typeof switchShopTab === 'function') switchShopTab('diamond_packs');
    } catch (e) {}
  }, LOADING_DURATION_MS + 300);
}

// ============================================================
// ⚙️ مودال تنظیمات
// ============================================================
// ⚙️ تنظیمات صدا و حالت شب (فقط ظاهر/صدا — بدون دست‌زدن به سیو بازی)
// ============================================================
function _musicVolume() {
  let v = 0.55;
  try {
    const raw = (typeof lsGet === 'function') ? lsGet('bok_music_vol') : null;
    if (raw !== null && raw !== '' && isFinite(Number(raw))) v = Number(raw);
  } catch (e) {}
  return Math.max(0, Math.min(1, v));
}
// شب و روز خودکار از ساعت محلی دستگاه: ۱۸:۰۰ تا ۰۶:۰۰ = شب
const NIGHT_START_HOUR = 18;
const DAY_START_HOUR = 6;
function isNightByClock() {
  const h = new Date().getHours();
  return h >= NIGHT_START_HOUR || h < DAY_START_HOUR;
}
function isNightMode() { return isNightByClock(); }
function applyDayNight() {
  const night = isNightByClock();
  document.body.classList.toggle('theme-night', night);
  document.body.classList.toggle('theme-day', !night);
}
// استایل سفید/سیاه انتخابی کاربر (مستقل از تنظیمات گوشی)
function getThemeStyle() {
  try {
    const v = (typeof lsGet === 'function') ? lsGet('bok_theme_style') : null;
    return v === 'light' ? 'light' : 'dark';
  } catch (e) { return 'dark'; }
}
function applyThemeStyle(style) {
  const s = (style === 'light') ? 'light' : 'dark';
  document.body.classList.toggle('style-light', s === 'light');
  document.body.classList.toggle('style-dark', s === 'dark');
}
function applyNightMode() {
  applyDayNight();
  applyThemeStyle(getThemeStyle());
}
let _lastDaylightNight = null;
function refreshDaylight() {
  const night = isNightByClock();
  if (night === _lastDaylightNight) return;
  _lastDaylightNight = night;
  applyDayNight();
}
function _refreshSettingsToggles() {
  const audio = $('bg-music');
  const musicOn = !!(audio && !audio.paused && !audio.ended);
  const states = [
    ['set-music-toggle', musicOn],
    ['set-sfx-toggle', (typeof _sfxIsOn === 'function') ? _sfxIsOn() : true],
    ['set-lite-toggle', isLiteActive()]
  ];
  states.forEach(([id, on]) => {
    const btn = $(id); if (!btn) return;
    btn.classList.toggle('off', !on);
    btn.setAttribute('aria-pressed', String(!!on));
    const st = btn.querySelector('.state');
    if (st) st.textContent = on ? 'روشن' : 'خاموش';
  });
  // دو نمونه‌استایل کوچک: فقط نمونهٔ استایل فعلی فعال می‌ماند
  const isLight = getThemeStyle() === 'light';
  [['style-swatch-dark', false], ['style-swatch-light', true]].forEach(([id, wantsLight]) => {
    const b = $(id); if (!b) return;
    const on = (wantsLight === isLight);
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const mv = $('set-music-vol'), sv = $('set-sfx-vol');
  if (mv) mv.value = String(Math.round(_musicVolume() * 100));
  if (sv && typeof _sfxVolume === 'function') sv.value = String(Math.round(_sfxVolume() * 100));
}
function toggleMusicSetting() {
  toggleMusic();
  setTimeout(_refreshSettingsToggles, 350);
}
function toggleSFXSetting() {
  const turnOn = !(typeof _sfxIsOn === 'function' ? _sfxIsOn() : true);
  if (typeof lsSet === 'function') lsSet('bok_sfx', turnOn ? 'on' : 'off');
  _refreshSettingsToggles();
  if (turnOn && typeof playSFX === 'function') playSFX('click');
  if (typeof showToast === 'function') showToast(turnOn ? '🔊 جلوه‌های صوتی روشن شد' : '🔇 جلوه‌های صوتی خاموش شد');
}
function setSFXVolume(v) {
  const n = Math.max(0, Math.min(1, Number(v) / 100));
  if (typeof lsSet === 'function') lsSet('bok_sfx_vol', String(n));
}
function previewSFXVolume() {
  if (typeof playSFX === 'function') playSFX('click');
}
function setMusicVolume(v) {
  const n = Math.max(0, Math.min(1, Number(v) / 100));
  if (typeof lsSet === 'function') lsSet('bok_music_vol', String(n));
  const audio = $('bg-music');
  if (audio) audio.volume = n;
}
function setThemeStyle(style) {
  const next = style === 'light' ? 'light' : 'dark';
  if (typeof lsSet === 'function') lsSet('bok_theme_style', next);
  applyThemeStyle(next);
  _refreshSettingsToggles();
  if (typeof showToast === 'function') showToast(next === 'light' ? '☀️ استایل سفید فعال شد' : '🌙 استایل سیاه فعال شد');
}
function toggleThemeStyleSetting() {
  setThemeStyle(getThemeStyle() === 'light' ? 'dark' : 'light');
}

// ⚡ حالت سبک (موبایل‌های ضعیف) — v161
// کلاس html.lite جلوه‌های سنگین را خاموش می‌کند تا بازی روی گوشی‌های ضعیف روان بماند.
// اولویت: تنظیم دستی کاربر (bok_lite) > تشخیص خودکار دستگاه (اسکریپت سرِ index.html)
function isLiteActive() {
  return !!(document.documentElement && document.documentElement.classList.contains('lite'));
}
function setLiteMode(on) {
  const next = !!on;
  try { if (typeof lsSet === 'function') lsSet('bok_lite', next ? '1' : '0'); } catch (e) {}
  try { document.documentElement.classList.toggle('lite', next); } catch (e) {}
  _refreshSettingsToggles();
  if (typeof showToast === 'function') showToast(next ? '⚡ حالت سبک فعال شد — بازی روان‌تر اجرا می‌شود' : '✨ حالت کامل گرافیکی فعال شد');
}
function toggleLiteSetting() {
  setLiteMode(!isLiteActive());
}

function openSettingsModal() {
  let overlay = document.getElementById('settingsModal');
  if (overlay) overlay.remove();

  overlay = document.createElement('div');
  overlay.id = 'settingsModal';
  overlay.className = 'full-modal show';
  overlay.style.background = 'radial-gradient(circle at 50% 10%,#16293B,#050C14 90%)';
  overlay.innerHTML = `
    <div class="modal-header">
      <h2 class="modal-title" style="padding-left:0;padding-right:15px;display:flex;align-items:center;gap:8px;">
        <img src="ghost/setting.png" style="width:28px;height:28px;object-fit:contain;" onerror="this.style.display='none'" alt=""> تنظیمات
      </h2>
    </div>
    <div class="modal-body" style="align-items:center;justify-content:flex-start;padding-top:20px;">
      <div class="settings-stack">

        <section class="settings-card">
          <div class="settings-title">👤 حساب کاربری</div>
          <div class="settings-row">
            <input class="settings-input" type="text" id="set-username" value="${escapeHtml(state.commanderName || 'آرش')}" maxlength="20" aria-label="نام فرمانده">
            <button type="button" class="btn-action" style="margin:0;width:auto;padding:9px 14px;font-size:13px;" onclick="
              state.commanderName = document.getElementById('set-username').value.trim().slice(0,20) || 'آرش';
              if(typeof saveGame === 'function') saveGame();
              if(typeof updateUI === 'function') updateUI();
              if(typeof showToast === 'function') showToast('نام تغییر کرد ✅');
            ">ذخیره</button>
          </div>
        </section>

        <section class="settings-card">
          <div class="settings-title">🔊 صدا و موسیقی</div>
          <button type="button" class="settings-toggle" id="set-music-toggle" aria-pressed="true" onclick="toggleMusicSetting()">
            <span>موسیقی پس‌زمینه</span><span class="state">روشن</span><span class="knob" aria-hidden="true"></span>
          </button>
          <div class="settings-hint">میزان صدای موسیقی</div>
          <input type="range" class="settings-range" id="set-music-vol" min="0" max="100" step="5" aria-label="میزان صدای موسیقی" oninput="setMusicVolume(this.value)">
          <button type="button" class="settings-toggle" id="set-sfx-toggle" aria-pressed="true" onclick="toggleSFXSetting()" style="margin-top:10px;">
            <span>جلوه‌های صوتی</span><span class="state">روشن</span><span class="knob" aria-hidden="true"></span>
          </button>
          <div class="settings-hint">میزان صدای جلوه‌ها</div>
          <input type="range" class="settings-range" id="set-sfx-vol" min="0" max="100" step="5" aria-label="میزان صدای جلوه‌های صوتی" oninput="setSFXVolume(this.value)" onchange="previewSFXVolume()">
        </section>

        <section class="settings-card">
          <div class="settings-title">🎨 نمایش</div>
          <div class="settings-hint" style="margin-bottom:8px;">روی هر نمونه بزن تا همان استایل فعال شود.</div>
          <div class="style-swatch-row">
            <button type="button" class="style-swatch" id="style-swatch-dark" aria-pressed="false" onclick="setThemeStyle('dark')">
              <span class="style-swatch-preview swatch-dark" aria-hidden="true"><i class="sw-bar"></i><i class="sw-card sw-card-a"></i><i class="sw-card sw-card-b"></i><i class="sw-dot"></i></span>
              <span class="sw-name">🌙 استایل سیاه</span>
            </button>
            <button type="button" class="style-swatch" id="style-swatch-light" aria-pressed="false" onclick="setThemeStyle('light')">
              <span class="style-swatch-preview swatch-light" aria-hidden="true"><i class="sw-bar"></i><i class="sw-card sw-card-a"></i><i class="sw-card sw-card-b"></i><i class="sw-dot"></i></span>
              <span class="sw-name">☀️ استایل سفید</span>
            </button>
          </div>
          <div class="settings-hint">رنگ همهٔ متن‌ها و پنل‌ها با همین گزینه هم‌گام می‌شود. روز و شب نقشه خودکار از ساعت محلی دستگاه (۱۸ تا ۶ شب) تعیین می‌شود.</div>
        </section>

        <section class="settings-card">
          <div class="settings-title">⚡ عملکرد (موبایل ضعیف)</div>
          <button type="button" class="settings-toggle" id="set-lite-toggle" aria-pressed="false" onclick="toggleLiteSetting()">
            <span>حالت سبک گرافیک</span><span class="state">خاموش</span><span class="knob" aria-hidden="true"></span>
          </button>
          <div class="settings-hint">اگر بازی روی گوشی لگ دارد یا هنگ می‌کند، حالت سبک را روشن کن: بلور شیشه‌ای، انیمیشن‌های پس‌زمینه و سایه‌های لایه‌لایه خاموش می‌شوند و بازی روان‌تر اجرا می‌شود.</div>
        </section>

        <section class="settings-card">
          <div class="settings-title">✒️ فونت بازی</div>
          <div class="settings-hint">فونت پیش‌فرض (PersianFont) فعال است.</div>
          <button type="button" class="btn-action" style="margin:0;font-size:13px;opacity:.55;cursor:not-allowed;" disabled>🔒 به‌زودی: ۳ فونت</button>
        </section>

        <section class="settings-card">
          <div class="settings-title">📞 پشتیبانی</div>
          <button type="button" class="btn-action" style="margin:0 0 8px;font-size:13px;opacity:.55;cursor:not-allowed;" disabled>🐞 به‌زودی: گزارش باگ</button>
          <button type="button" class="btn-action" style="margin:0;font-size:13px;opacity:.55;cursor:not-allowed;background:linear-gradient(180deg,#63B8E8,#225B85);color:#fff;" disabled>💡 به‌زودی: پیشنهادات</button>
        </section>

        <section class="settings-card danger">
          <div class="settings-title" style="color:#FFB3B3;">⚠️ خطرناک</div>
          <button type="button" class="btn-action" style="margin:0;background:linear-gradient(180deg,#D45E5E,#913838);color:#fff;font-size:13px;" onclick="
            if(confirm('⚠️ آیا واقعا می‌خواهی کل بازی را ریست کنی؟ تمام پیشرفتت پاک می‌شود و قابل بازگشت نیست!')) {
              try { window.__RESET_GAME__ = true; } catch (e) {}
              try { setTimeout(function(){ try { window.__RESET_GAME__ = false; } catch(e){} }, 3000); } catch (e) {}
              try { localStorage.removeItem('bok_local_save'); } catch (e) {}
              try { localStorage.removeItem('bok_backup'); } catch (e) {}
              try { localStorage.removeItem('bok_corrupt'); } catch (e) {}
              try { localStorage.removeItem('tutorial_seen'); } catch (e) {}
              try { localStorage.removeItem('bok_d1_goldkeys_v1'); } catch (e) {}
              location.reload();
            }
          ">🗑️ ریست کامل بازی</button>
        </section>

      </div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn-close-full" onclick="document.getElementById('settingsModal').remove()">بستن تنظیمات</button>
    </div>
  `;
  document.body.appendChild(overlay);
  _refreshSettingsToggles();
  if (typeof playSFX === 'function') playSFX('click');
}

// دکمه‌های تبلیغاتی «پیشنهاد ویژه» حذف شده‌اند؛ مأموریت‌های آن داخل بخش مأموریت‌ها (دستهٔ اختصاصی) است.
function tickFomoOffer() {
  const container = $('fomoOfferContainer');
  if (!container) return;
  if (container.style.display !== 'none') { container.style.display = 'none'; container.innerHTML = ''; }
}

// ============================================================
// 😍 سیستم پیشنهاد ویژه (Special Offer)
// ============================================================
function generateSpecialOffer() {
  const now = Date.now();
  if (!_uiIsPlainObj(state.specialOffer)) state.specialOffer = { active: false, nextOfferTime: 0 };
  if (state.specialOffer.active) return;
  if (now < _uiNum(state.specialOffer.nextOfferTime, 0)) return;

  const rAttack = Math.floor(Math.random() * 5) + 1;
  const rFarm = Math.floor(Math.random() * 5) + 1;
  const rMine = Math.floor(Math.random() * 5) + 1;
  const rLumber = Math.floor(Math.random() * 5) + 1;

  let isAnyMax = false;
  if (_uiIsPlainObj(state.buildings)) {
    for (const b in state.buildings) {
      if (state.buildings[b] >= 30) { isAnyMax = true; break; }
    }
  }

  // 🧪 BALANCE: جایزه پیشنهاد ویژه بر اساس سطح قلعه و سطح بازیکن
  const _so = (typeof SPECIAL_OFFER_BALANCE !== 'undefined' && SPECIAL_OFFER_BALANCE) ? SPECIAL_OFFER_BALANCE : { goldMinBase: 300, goldMinPerCastleLevel: 100, goldMaxBase: 500, goldMaxPerCastleLevel: 150, xpBase: 150, xpPerPlayerLevel: 50, xpMax: 1200 };
  const castleLevel = Math.max(1, _uiInt(state.buildings && state.buildings.castle, 1));
  const playerLevel = Math.max(1, _uiInt(state.player_level, 1));
  const goldMin = Math.floor(_so.goldMinBase + _so.goldMinPerCastleLevel * castleLevel);
  const goldMax = Math.max(goldMin, Math.floor(_so.goldMaxBase + _so.goldMaxPerCastleLevel * castleLevel));
  let goldReward = Math.floor(Math.random() * (goldMax - goldMin + 1)) + goldMin;
  if (isAnyMax) goldReward = Math.floor(goldReward / 2);
  const xpReward = Math.max(1, Math.min(_so.xpMax, Math.floor(_so.xpBase + _so.xpPerPlayerLevel * playerLevel)));

  transaction(() => {
    if (state.missions && state.missions.claimed) delete state.missions.claimed['exclusive'];
    state.specialOffer = {
      active: true,
      attackTarget: 0, attackReq: rAttack, attackCur: 0,
      farmReq: rFarm, farmCur: 0,
      mineReq: rMine, mineCur: 0,
      lumberReq: rLumber, lumberCur: 0,
      upgradeReq: isAnyMax ? 0 : 1, upgradeCur: 0,
      rewardGold: goldReward, rewardXP: xpReward,
      isHalved: isAnyMax,
      nextOfferTime: 0
    };
  });
  saveGame();
  renderSpecialOfferBtn();
}

function renderSpecialOfferBtn() {
  const container = $('specialOfferContainer');
  if (!container) return;
  container.style.display = 'none';
  container.innerHTML = '';
}

// ✅ حذف کد مردهٔ پیشنهاد ویژه (مورد باز گزارش قبلی):
// «openSpecialOfferModal» / «closeSpecialOfferModal» / «claimSpecialOffer» از هیچ
// دکمه‌ای در UI قابل دسترس نبودند (دکمه‌های تبلیغاتی حذف شده‌اند) و تنها مسیر
// دریافت جایزهٔ اختصاصی، claimMission('exclusive') داخل تب «اختصاصی» ماموریت‌هاست.
// نسخهٔ حذف‌شده یک مسیر جایزهٔ تکراری/موازی بود که اگر روزی بازمی‌شد،
// جایزه را دوبرابر می‌داد.

function updateSpecialOfferProgress(type, detail) {
  const so = state.specialOffer;
  if (!so || !so.active) return;
  // ✅ FIX M3: همهٔ حملات (به هر دشمنی) شمرده می‌شوند.
  if (type === 'attack' && so.attackCur < so.attackReq) so.attackCur++;
  if (type === 'farm' && so.farmCur < so.farmReq) so.farmCur++;
  if (type === 'mine' && so.mineCur < so.mineReq) so.mineCur++;
  if (type === 'lumber' && so.lumberCur < so.lumberReq) so.lumberCur++;
  if (type === 'upgrade' && so.upgradeCur < so.upgradeReq) so.upgradeCur++;

  saveGame();
}

// ============================================================
// 👑 ROYAL ECONOMY — دفتر اقتصاد سلطنتی (بخش ۱۵ طرح بالانس)
// تمام اعداد از state و توابع واقعی بازی خوانده می‌شوند؛ هیچ محاسبه
// اقتصادی موازی در این بخش ساخته نشده است.
// ============================================================
let _royalEconomyBuilding = 'castle';
let _royalEconomyResource = 'gold';

const _ROYAL_RESOURCES = [
  { key: 'gold',    name: 'طلا' },
  { key: 'wood',    name: 'چوب' },
  { key: 'stone',   name: 'سنگ' },
  { key: 'azooghe', name: 'آذوقه' },
  { key: 'iron',    name: 'آهن' },
  { key: 'coal',    name: 'زغال' },
  { key: 'diamond', name: 'الماس' },
  { key: 'crystal', name: 'کریستال' }
];

const _ROYAL_LOW_STOCK = { gold: 100, wood: 100, stone: 100, azooghe: 100, iron: 20, coal: 20, diamond: 1, crystal: 1 };

function _ecoAmount(key) {
  if (!state || _uiIsBadKey(key)) return 0;
  if (typeof state[key] === 'number') return _uiNum(state[key], 0);
  if (_uiIsPlainObj(state.inventory) && typeof state.inventory[key] === 'number') return _uiNum(state.inventory[key], 0);
  return 0;
}

function _ecoResLabel(key) {
  if (typeof resNames !== 'undefined' && resNames[key]) return resNames[key];
  const hit = _ROYAL_RESOURCES.find(r => r.key === key);
  return hit ? hit.name : String(key);
}

function _ecoIcon(key, size) {
  const path = (typeof RES_ICON !== 'undefined' && RES_ICON[key]) ? RES_ICON[key] : '';
  if (typeof iconHTML === 'function' && path) return iconHTML(path, size || 18, '');
  return '';
}

function _ecoRates() {
  const farm = (typeof getProdRatePerMin === 'function') ? getProdRatePerMin('farm') : { azooghe: 0, wood: 0 };
  const mine = (typeof getProdRatePerMin === 'function') ? getProdRatePerMin('mine') : { stone: 0, coal: 0, diamond: 0 };
  const lumber = (typeof getProdRatePerMin === 'function') ? getProdRatePerMin('lumberProd') : { wood: 0 };
  const gold = (typeof getCastleRatePerMin === 'function') ? getCastleRatePerMin() : 0;
  return {
    gold: _uiNum(gold, 0),
    azooghe: _uiNum(farm.azooghe, 0),
    wood: _uiNum(farm.wood, 0) + _uiNum(lumber.wood, 0),
    stone: _uiNum(mine.stone, 0),
    coal: _uiNum(mine.coal, 0),
    diamond: _uiNum(mine.diamond, 0),
    iron: 0,
    crystal: 0
  };
}

function _ecoProductionBuildings() {
  return [
    { kind: 'farm', bKey: 'farm', label: 'مزرعه', store: () => _uiNum(state.farm && state.farm.accumulatedAzooghe, 0) + _uiNum(state.farm && state.farm.accumulatedWood, 0), start: 'startFarmProduction', harvest: 'harvestFarm', producing: !!(state.farm && state.farm.isProducing) },
    { kind: 'mine', bKey: 'mine', label: 'معدن', store: () => _uiNum(state.mine && state.mine.accumulatedStone, 0) + _uiNum(state.mine && state.mine.accumulatedCoal, 0) + _uiNum(state.mine && state.mine.accumulatedDiamond, 0), start: 'startMineProduction', harvest: 'harvestMine', producing: !!(state.mine && state.mine.isProducing) },
    { kind: 'lumberProd', bKey: 'lumber', label: 'چوب‌بری', store: () => _uiNum(state.lumberProd && state.lumberProd.accumulatedWood, 0), start: 'startLumberProd', harvest: 'harvestLumberProd', producing: !!(state.lumberProd && state.lumberProd.isProducing) }
  ];
}

function _ecoCostRow(key, need, have) {
  const missing = Math.max(0, need - have);
  const color = missing > 0 ? '#ff5252' : '#8bc34a';
  return `<div class="royal-econ-row" style="color:${color};"><span>${_ecoIcon(key, 16)} ${_ecoResLabel(key)}</span><span>${toFa(need)} / ${toFa(have)}${missing > 0 ? ` — کمبود ${toFa(missing)}` : ' ✅'}</span></div>`;
}

function _ecoResourceUsage(key) {
  const produced = [];
  const prodBuildings = { azooghe: 'مزرعه', wood: 'مزرعه و چوب‌بری', stone: 'معدن', coal: 'معدن', diamond: 'معدن' };
  if (key === 'gold') {
    const _gr = (typeof getCastleRatePerMin === 'function') ? getCastleRatePerMin() : 0;
    const _ru = (typeof _rateNumUnit === 'function') ? _rateNumUnit(_gr) : { n: '۰', u: 'در دقیقه' };
    produced.push(`مالیات قلعه (+${_ru.n} ${_ru.u})`);
  }
  if (prodBuildings[key]) produced.push(prodBuildings[key]);
  const madeIn = { iron: 'آهنگری (ساخت آهن)', steel: 'آهنگری (ساخت فولاد)', spear: 'آهنگری', helmet: 'آهنگری', shield: 'آهنگری', armor: 'آهنگری', horseArmor: 'آهنگری', bow: 'چوب‌بری', arrow: 'چوب‌بری', staff: 'چوب‌بری', wall: 'چوب‌بری', catapult: 'چوب‌بری' };
  if (madeIn[key]) produced.push(madeIn[key]);
  if (key === 'crystal') produced.push('جوایز نبرد و مأموریت ویژه');
  if (key === 'diamond') produced.push('جوایز نبرد و مأموریت مبتدی');
  if (key === 'gold') produced.push('جوایز نبرد، مأموریت و صرافی');

  const consumed = [];
  if (typeof BUILDINGS_INFO !== 'undefined' && BUILDINGS_INFO) {
    for (const b in BUILDINGS_INFO) {
      const info = BUILDINGS_INFO[b];
      if (info && info.baseCost && _uiNum(info.baseCost[key], 0) > 0) consumed.push(`ارتقای ${info.name}`);
    }
  }
  if (typeof SMITH_RECIPES !== 'undefined' && SMITH_RECIPES) {
    for (const r in SMITH_RECIPES) { const rec = SMITH_RECIPES[r]; if (rec && rec.cost && _uiNum(rec.cost[key], 0) > 0) consumed.push(`ساخت ${rec.name}`); }
  }
  if (typeof LUMBER_RECIPES !== 'undefined' && LUMBER_RECIPES) {
    for (const r in LUMBER_RECIPES) { const rec = LUMBER_RECIPES[r]; if (rec && rec.cost && _uiNum(rec.cost[key], 0) > 0) consumed.push(`ساخت ${rec.name}`); }
  }
  if (typeof UNITS_INFO !== 'undefined' && UNITS_INFO) {
    for (const u in UNITS_INFO) { const un = UNITS_INFO[u]; if (un && un.cost && _uiNum(un.cost[key], 0) > 0) consumed.push(`آموزش ${un.name}`); }
  }
  if (typeof HEAL_COSTS !== 'undefined' && HEAL_COSTS) {
    for (const u in HEAL_COSTS) { const c = HEAL_COSTS[u]; if (c && _uiNum(c[key], 0) > 0) consumed.push(`درمان ${(typeof UNITS_INFO !== 'undefined' && UNITS_INFO[u] && UNITS_INFO[u].name) || u}`); }
  }
  if (key === 'gold' && typeof SHOP_ITEMS !== 'undefined' && SHOP_ITEMS && Array.isArray(SHOP_ITEMS.resources)) consumed.push('خرید منابع از فروشگاه');
  if (key === 'diamond') consumed.push('صرافی الماس به طلا، ساخت عصای جادو و آموزش جادوگر');

  return { produced, consumed };
}

function selectEconomyResource(key) {
  if (_uiIsBadKey(key) || !_ROYAL_RESOURCES.some(r => r.key === key)) return;
  _royalEconomyResource = key;
  renderRoyalEconomy(true);
}

function selectEconomyBuilding(type) {
  if (_uiIsBadKey(type) || typeof BUILDINGS_INFO === 'undefined' || !BUILDINGS_INFO[type]) return;
  _royalEconomyBuilding = type;
  renderRoyalEconomy(true);
}

function openRoyalEconomy() {
  const modal = $('royalEconomyModal');
  if (!modal) { if (typeof showToast === 'function') showToast('دفتر اقتصاد در دسترس نیست ❌', 'error'); return; }
  renderRoyalEconomy(true);
  modal.classList.add('show');
  if (typeof playSFX === 'function') playSFX('click');
}

function closeRoyalEconomy() {
  const modal = $('royalEconomyModal');
  if (modal) modal.classList.remove('show');
}

function refreshRoyalEconomy() {
  const modal = $('royalEconomyModal');
  if (!modal || !modal.classList.contains('show')) return;
  renderRoyalEconomy(false);
}
// اثر انگشت سادهٔ متن پنل؛ تا وقتی خروجی عوض نشده، DOM دوباره ساخته نمی‌شود (جلوگیری از کندی و پرش)
function _ecoHash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

function renderRoyalEconomy(force) {
  const host = $('royal-economy-body');
  if (!host) return;
  const scroller = document.querySelector('#royalEconomyModal .modal-body');
  const keepTop = scroller ? scroller.scrollTop : 0;

  const rates = _ecoRates();
  const castleLvl = Math.max(1, _uiInt(state.buildings && state.buildings.castle, 1));
  const playerLvl = Math.max(1, _uiInt(state.player_level, 1));

  let html = `<div class="royal-econ-head">
    <div class="royal-econ-title">👑 ROYAL ECONOMY</div>
    <div class="royal-econ-sub">دفتر اقتصاد سلطنتی</div>
    <div class="royal-econ-meta"><span>سطح بازیکن: <b>${toFa(playerLvl)}</b></span><span>سطح قلعه: <b>${toFa(castleLvl)}</b></span></div>
  </div>`;

  // منابع پادشاهی (نوارهای ظرفیت)
  html += `<div class="royal-econ-section-title">💰 منابع پادشاهی</div><div class="royal-econ-grid">`;
  _ROYAL_RESOURCES.forEach(r => {
    const amount = _ecoAmount(r.key);
    const perMin = _uiNum(rates[r.key], 0);
    html += `<div class="royal-econ-res static">
      <span class="royal-econ-res-icon">${_ecoIcon(r.key, 22) || '🪙'}</span>
      <span class="royal-econ-res-name">${r.name}</span>
      <span class="royal-econ-res-amount">${toFa(Math.floor(amount))}</span>
      <span class="royal-econ-res-rate">${perMin > 0 ? '+' + ((typeof _rateNumUnit === 'function') ? _rateNumUnit(perMin).n + ' ' + _rateNumUnit(perMin).u : toFa(perMin)) : 'بدون تولید'}</span>
    </div>`;
  });
  html += `</div>`;

  // ساختمان‌های تولیدی (نوار ظرفیت)
  html += `<div class="royal-econ-section-title">🌾 ساختمان‌های تولیدی</div><div class="royal-econ-prod-grid">`;
  _ecoProductionBuildings().forEach(pb => {
    const lvl = Math.max(1, _uiInt(state.buildings && state.buildings[pb.bKey], 1));
    const cap = (typeof getProdCapacity === 'function') ? getProdCapacity(pb.kind) : 0;
    const cur = pb.store();
    const rIdx = (typeof getProdRatePerMin === 'function') ? getProdRatePerMin(pb.kind) : {};
    const rateText = Object.keys(rIdx).map(k => {
        const _ru = (typeof _rateNumUnit === 'function') ? _rateNumUnit(_uiNum(rIdx[k], 0)) : null;
        return `+${_ru ? _ru.n + ' ' + _ecoResLabel(k) + ' ' + _ru.u : _uiNum(rIdx[k], 0)}`;
      }).join(' | ');
    html += `<div class="royal-econ-panel">
      <div class="royal-econ-panel-title">${pb.label} — سطح ${toFa(lvl)}</div>
      <div class="royal-econ-row"><span>سرعت تولید</span><span>${rateText}</span></div>
      <div class="royal-econ-row"><span>انبار موقت</span><span>${toFa(Math.floor(cur))} از ${toFa(cap)}</span></div>
      <div class="royal-econ-bar"><div style="width:${cap > 0 ? Math.min(100, cur / cap * 100) : 0}%"></div></div>
    </div>`;
  });
  html += `</div>`;

  // اسلحه‌خانه (لیست سلاح‌های موجود)
  const weaponKeys = ['spear','helmet','shield','armor','horseArmor','bow','arrow','staff','wall','catapult'];
  html += `<div class="royal-econ-section-title">🗡️ اسلحه‌خانه</div><div class="royal-econ-grid">`;
  weaponKeys.forEach(k => {
    const val = _uiNum(state.inventory && state.inventory[k], 0);
    const name = (typeof resNames !== 'undefined' && resNames[k]) || k;
    html += `<div class="royal-econ-res static"><span class="royal-econ-res-name">${escapeHtml(name)}</span><span class="royal-econ-res-amount">${toFa(val)}</span></div>`;
  });
  html += `</div>`;

  // سربازخانه (لیست سربازها + قدرت دفاعی/تهاجمی)
  html += `<div class="royal-econ-section-title">⚔️ سربازخانه</div>`;
  if (typeof UNITS_INFO !== 'undefined' && UNITS_INFO) {
    for (const key in UNITS_INFO) {
      if (_uiIsBadKey(key)) continue;
      const u = UNITS_INFO[key];
      if (!u) continue;
      const count = _uiNum(state.army && state.army[key], 0);
      const atk = (typeof getUnitAttackPower === 'function') ? getUnitAttackPower(key) : (u.atk || u.power || 0);
      const def = (typeof getUnitDefensePower === 'function') ? getUnitDefensePower(key) : (u.def || u.power || 0);
      html += `<div class="royal-econ-panel">
        <div class="royal-econ-panel-title">${escapeHtml(u.name || key)} — تعداد: ${toFa(count)}</div>
        <div class="royal-econ-row"><span>قدرت تهاجمی (هر واحد)</span><span>${toFa(atk)}</span></div>
        <div class="royal-econ-row"><span>قدرت دفاعی (هر واحد)</span><span>${toFa(def)}</span></div>
      </div>`;
    }
  }

  // مجموع قدرت + شکست/پیروزی
  const totalAtk = (typeof getArmyAttackPower === 'function') ? getArmyAttackPower() : ((typeof getTotalPower === 'function') ? getTotalPower() : 0);
  const totalDef = ((typeof getArmyDefensePower === 'function') ? getArmyDefensePower() : 0) + ((typeof getDefensePower === 'function') ? getDefensePower() : 0);
  html += `<div class="royal-econ-section-title">📊 مجموع قدرت</div>
    <div class="royal-econ-panel">
      <div class="royal-econ-row"><span>قدرت تهاجمی کل</span><span>${toFa(totalAtk)}</span></div>
      <div class="royal-econ-row"><span>قدرت دفاعی کل</span><span>${toFa(totalDef)}</span></div>
      <div class="royal-econ-row"><span>پیروزی‌ها</span><span>${toFa(_uiNum(state.playerWins, 0))}</span></div>
      <div class="royal-econ-row"><span>شکست‌ها</span><span>${toFa(_uiNum(state.playerLosses, 0))}</span></div>
    </div>`;

  const signature = html.length + ':' + _ecoHash(html);
  if (!force && host.dataset.sig === signature && host.dataset.built === '1') {
    if (scroller) scroller.scrollTop = keepTop;
    return;
  }
  host.innerHTML = html;
  host.dataset.built = '1';
  host.dataset.sig = signature;
  if (scroller) scroller.scrollTop = keepTop;
}

// ============================================================
// 🧺 دکمهٔ «نمایش منابع» (v162) — طبق طراحی کاربر:
// طلا و الماس همیشه در نوار منابع دیده می‌شوند (با دکمهٔ خرید +)؛
// با زدن این دکمه، بقیهٔ منابع (کریستال/چوب/آذوقه/سنگ/آهن/زغال)
// به صورت گرافیکی کنار طلا و الماس می‌آیند و دوباره مخفی می‌شوند.
// انتخاب کاربر در localStorage (bok_show_res) ذخیره می‌شود.
// ============================================================
function updateResToggleUI() {
  const b = document.getElementById('resToggleBtn');
  if (b) b.classList.toggle('on', document.body.classList.contains('show-res'));
}
function toggleResBar() {
  document.body.classList.toggle('show-res');
  const on = document.body.classList.contains('show-res');
  try { lsSet('bok_show_res', on ? '1' : '0'); } catch (e) {}
  playSFX('click');
  updateResToggleUI();
  if (typeof showToast === 'function') {
    showToast(on ? '🧺 نمایش همهٔ منابع' : '🧺 منابع پنهان شد (طلا و الماس ماندند)');
  }
}
(function _initResToggle() {
  try {
    if (typeof lsGet === 'function' && lsGet('bok_show_res') === '1') {
      document.body.classList.add('show-res');
    }
  } catch (e) {}
  if (document.readyState === 'complete') updateResToggleUI();
  else {
    try { window.addEventListener('load', function () { try { updateResToggleUI(); } catch (e) {} }); } catch (e) {}
  }
})();

/* ==================================================================
   🎓 INTRO SLIDER (v165) — آموزش اسلایدیِ اولین ورود
   ------------------------------------------------------------------
   طبق درخواست کاربر (v165):
   • سیستم آموزش قبلی (v140 / v161 / v163) کاملاً حذف شد؛ این بخش جایگزین آن است.
   • کد فقط در ui.js و style.css نوشته شده و به هیچ‌وجه با منطق بازی کاری ندارد:
     battle.js / buildings.js / state.js / config.js دست‌نخورده‌اند.
   • فقط یک بار در شروع بازی نمایش داده می‌شود؛ پرچم آن در LocalStorage
     با کلید «tutorial_seen» ذخیره می‌شود تا دیگر نیاید.
   • لایهٔ تمام‌صفحه با پس‌زمینهٔ تاریک؛ هر اسلاید = آیکون بزرگ + عنوان
     کوتاه + متن حداکثر ۲ خط.
   • دکمهٔ «بعدی» وقتی اسلاید جدید باز می‌شود ۲ ثانیه غیرفعال است و بعد
     از گذشت ۲ ثانیه ظاهر/فعال می‌شود.
   • اسلاید آخر فقط دکمهٔ «شروع بازی» دارد که این لایه را می‌بندد.
   • انیمیشن: فقط یک محو‌شدن سادهٔ ۰٫۲ ثانیه‌ای؛ هیچ انیمیشن پیچیده‌ای نیست.
   • کلیدهای آموزش‌های قدیمی هم یک بار از LocalStorage پاک می‌شوند.
   • v167: جایزهٔ پایان آموزش بازگشت — ۳٬۰۰۰ طلا + ۱٬۰۰۰ از هر منبع + ۵ نیزه‌دار؛
     فقط با تمام‌کردن اسلایدها و دکمهٔ «شروع بازی» داده می‌شود.
   • v167: دکمهٔ «رد کردن آموزش» اضافه شد (جایزه ندارد) و بازیکنی که قبلاً
     پیشرفت داشته (سطح>۱ یا XP یا برد) آموزش را نمی‌بیند.
   ================================================================== */
(function () {
  'use strict';
  if (window.__introSlider) return;

  var SEEN_KEY = 'tutorial_seen';   // پرچم «آموزش دیده شد» در LocalStorage
  var WAIT_MS = 2000;               // ۲ ثانیه تا فعال‌شدن دکمهٔ «بعدی»

  // اسلایدها به ترتیب خواسته‌شده (۱۴ اسلاید)
  var SLIDES = [
    { icon: '🏰', title: 'به نبرد سلاطین خوش آمدید!', text: 'این قلعهٔ توست؛ مرکز فرماندهی و قلب امپراتوری. همه‌چیز از همین‌جا آغاز می‌شود.' },
    { icon: '🌾', title: 'مزرعه', text: 'در مزرعه آذوقه تولید می‌شود؛ خوراک سربازان و مردم از همین‌جا تأمین می‌شود.' },
    { icon: '⛏️', title: 'معدن', text: 'از معدن سنگ، زغال و الماس استخراج می‌شود؛ ستون فقرات ساخت‌وساز قلعهٔ توست.' },
    { icon: '🪵', title: 'چوب‌بری', text: 'چوب‌بری چوب تولید می‌کند؛ مادهٔ اصلی ساختمان‌ها و ابزارهای جنگی توست.' },
    { icon: '🔨', title: 'آهنگری', text: 'در آهنگری، سلاح و زرهٔ سربازانت ساخته و تقویت می‌شود.' },
    { icon: '🛡️', title: 'سربازخانه', text: 'سربازخانه محل آموزش و اعزام نیروست؛ اینجا ارتش قدرتمند خود را بساز.' },
    { icon: '🏥', title: 'بیمارستان', text: 'بیمارستان سربازان زخمی را درمان می‌کند تا ارتش تو همیشه آمادهٔ نبرد باشد.' },
    { icon: '🗼', title: 'برج مراقبت', text: 'برج مراقبت دشمن را زودتر می‌بیند و از حرکات او باخبرت می‌کند.' },
    { icon: '🛕', title: 'معبد', text: 'معبد مرکز برکت و قدرت معنوی قلعه است و نعمت‌های ویژه‌ای به تو می‌بخشد.' },
    { icon: '🧱', title: 'دیوار دفاعی', text: 'دیوار دفاعی سپر قلعهٔ توست؛ دشمن را پیش از رسیدن به دروازه متوقف می‌کند.' },
    { icon: '⚔️', title: 'سیستم جنگ', text: 'با PvE به کمپ‌های دشمن حمله کن و در PvP با فرماندهان دیگر روبه‌رو شو.' },
    { icon: '🏴', title: 'اتحاد', text: 'اینجا مقر فرماندهی اتحاد است؛ با رهبری فرماندهٔ اتحاد، اعضا به اهدافشان می‌رسند.' },
    { icon: '📜', title: 'ماموریت‌ها', text: 'ماموریت‌ها را کامل کن تا جوایز ارزشمند بگیری و سریع‌تر پیشرفت کنی.' },
    { icon: '🚀', title: 'همه‌چیز آماده است!', text: 'امپراتوری منتظر فرماندهٔ خودش است. حالا وقت شروع است!' }
  ];

  var overlay = null, card = null, iconEl = null, titleEl = null, textEl = null, btn = null;
  var idx = 0, timer = 0;

  // پاک‌سازی کلیدهای آموزش‌های قدیمی (v140 / v161 / v163) که دیگر جایی استفاده نمی‌شوند
  function cleanupOldKeys() {
    var old = ['bok_tutorial_v1', 'bok_tutorial_v2', 'bok_tutorial_v2_step',
               'bok_tut3', 'bok_tut3_step', 'bok_tut3_given', 'bok_tut3_nudge'];
    for (var i = 0; i < old.length; i++) {
      try { localStorage.removeItem(old[i]); } catch (e) {}
    }
  }

  function build() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.id = 'tsl-overlay';
    overlay.innerHTML =
      '<div class="tsl-card" role="dialog" aria-label="آموزش بازی">' +
        '<div class="tsl-icon" id="tsl-icon"></div>' +
        '<div class="tsl-title" id="tsl-title"></div>' +
        '<div class="tsl-text" id="tsl-text"></div>' +
        '<button type="button" class="tsl-btn" id="tsl-btn"></button>' +
        '<button type="button" id="tsl-skip" style="background:none;border:0;color:#9fb3bd;margin-top:10px;font-size:12px;text-decoration:underline;cursor:pointer;font-family:inherit">رد کردن آموزش</button>' +
      '</div>';
    document.body.appendChild(overlay);
    card = overlay.querySelector('.tsl-card');
    iconEl = document.getElementById('tsl-icon');
    titleEl = document.getElementById('tsl-title');
    textEl = document.getElementById('tsl-text');
    btn = document.getElementById('tsl-btn');
    btn.addEventListener('click', goNext);
    var _sk = document.getElementById('tsl-skip');
    if (_sk) _sk.addEventListener('click', function () { finish(false); });
  }

  function render() {
    var s = SLIDES[idx];
    var isLast = (idx === SLIDES.length - 1);
    iconEl.textContent = s.icon;
    titleEl.textContent = s.title;
    textEl.textContent = s.text;
    btn.textContent = isLast ? 'شروع بازی' : 'بعدی';
    // دکمه ۲ ثانیه غیرفعال است؛ بعد از گذشت ۲ ثانیه ظاهر/فعال می‌شود
    btn.disabled = true;
    btn.classList.add('wait');
    if (timer) { clearTimeout(timer); timer = 0; }
    timer = setTimeout(function () {
      timer = 0;
      btn.disabled = false;
      btn.classList.remove('wait');
    }, WAIT_MS);
    // محو‌شدن ساده هنگام تغییر اسلاید
    card.classList.remove('tsl-anim');
    void card.offsetWidth;
    card.classList.add('tsl-anim');
  }

  function goNext() {
    if (!btn || btn.disabled) return;
    if (idx < SLIDES.length - 1) { idx++; render(); }
    else { finish(true); }   // v167: تمام‌کردن آموزش ← جایزه می‌گیرد
  }

  // 🎁 v167 (درخواست کاربر): جایزهٔ پایان آموزش — همان جمع جایزهٔ آموزش قدیمی:
  // ۳٬۰۰۰ طلا + ۱٬۰۰۰ از هر منبع + ۵ نیزه‌دار.
  // فقط با تمام‌کردن اسلایدها و دکمهٔ «شروع بازی» داده می‌شود؛ «رد کردن آموزش» جایزه ندارد.
  function _tutReward() {
    try {
      if (typeof state === 'undefined' || !state) return;
      state.gold = (Number(state.gold) || 0) + 3000;
      state.azooghe = (Number(state.azooghe) || 0) + 1000;
      state.wood = (Number(state.wood) || 0) + 1000;
      state.stone = (Number(state.stone) || 0) + 1000;
      state.iron = (Number(state.iron) || 0) + 1000;
      state.coal = (Number(state.coal) || 0) + 1000;
      if (!state.army || typeof state.army !== 'object') state.army = {};
      state.army.spearman = (Number(state.army.spearman) || 0) + 5;
      try { if (typeof econLog === 'function') econLog('tutorial', 'جایزهٔ پایان آموزش', { gold: 3000, azooghe: 1000, wood: 1000, stone: 1000, iron: 1000, coal: 1000, spearman: 5 }); } catch (e2) {}
      try { if (typeof saveGame === 'function') saveGame(); } catch (e2) {}
      try { if (typeof updateUI === 'function') updateUI(); } catch (e2) {}
      try { if (typeof playSFX === 'function') playSFX('success'); } catch (e2) {}
      try { if (typeof showToast === 'function') showToast('🎁 جایزهٔ پایان آموزش: ۳٬۰۰۰ طلا + ۱٬۰۰۰ از هر منبع + ۵ نیزه‌دار'); } catch (e2) {}
    } catch (e) { console.warn('tutorial reward failed', e); }
  }

  function finish(completed) {
    if (timer) { clearTimeout(timer); timer = 0; }
    try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
    if (completed) _tutReward();   // فقط با تمام‌کردن آموزش (نه «رد کردن»)
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = card = iconEl = titleEl = textEl = btn = null;
  }

  function start() {
    cleanupOldKeys();
    var seen = false;
    try { seen = (localStorage.getItem(SEEN_KEY) === '1'); } catch (e) {}
    if (seen) return; // قبلاً دیده شده — دیگر نمایش داده نمی‌شود
    // بازیکنی که قبلاً پیشرفت داشته (آپدیت نسخه) نیازی به آموزش ندارد
    try {
      var _sv = JSON.parse(localStorage.getItem('bok_local_save') || 'null');
      if (_sv && ((_sv.player_level || 1) > 1 || (_sv.xp || 0) > 0 || (_sv.playerWins || 0) > 0)) {
        localStorage.setItem(SEEN_KEY, '1');
        return;
      }
    } catch (e) {}
    build();
    idx = 0;
    render();
  }

  // اجرا: به‌محض آماده‌شدن صفحه — کاملاً مستقل از منطق اصلی بازی
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  // برای دیباگ/تست
  window.__introSlider = { start: start, slides: SLIDES };
})();
