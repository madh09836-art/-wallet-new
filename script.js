const STORAGE_KEY = 'vf_cash_family_wallet_v2';

const DEFAULT_STATE = {
  users: {
    admin: {
      id: 'admin',
      name: 'الأدمن',
      fullName: 'الأدمن (الإدارة)',
      pin: '123456',
      balance: 15450
    },
    yazeed: {
      id: 'yazeed',
      name: 'يذيد محمد مصطفى',
      fullName: 'يذيد محمد مصطفى',
      pin: '849271',
      balance: 7200
    },
    rawan: {
      id: 'rawan',
      name: 'روان محمد مصطفى',
      fullName: 'روان محمد مصطفى',
      pin: '395164',
      balance: 8250
    }
  },
  transactions: [
    {
      id: 'VC94810',
      from: 'admin',
      to: 'yazeed',
      amount: 200,
      type: 'transfer',
      note: 'تحويل من الأدمن',
      date: 'اليوم 11:20 ص'
    },
    {
      id: 'VC94809',
      from: 'yazeed',
      to: 'rawan',
      amount: 100,
      type: 'transfer',
      note: 'تحويل محفظة',
      date: 'أمس 08:30 م'
    }
  ],
  notifications: {
    admin: [],
    yazeed: [
      {
        id: 1,
        title: 'تم استلام تحويل جديد! 💰',
        msg: 'تم إضافة 200.00 ج.م إلى رصيدك من الأدمن',
        time: 'اليوم 11:20 ص',
        unread: true
      }
    ],
    rawan: [
      {
        id: 2,
        title: 'تم استلام تحويل جديد! 💰',
        msg: 'تم إضافة 100.00 ج.م إلى رصيدك من يذيد محمد مصطفى',
        time: 'أمس 08:30 م',
        unread: true
      }
    ]
  }
};

let appState = loadState();
let currentUser = null;
let isBalanceRevealed = false;
let selectedRecipient = null;
let selectedDeductTarget = 'yazeed';
let currentPinInput = '';
let pendingPinAction = null;

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
}

function formatMoney(num) {
  return Number(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }) + ' ج.م';
}

function getCurrentTimeLabel() {
  const now = new Date();
  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'م' : 'ص';
  hours = hours % 12 || 12;
  return `الآن ${hours}:${minutes} ${ampm}`;
}

function playBankSound(type = 'success') {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.45);
      if (navigator.vibrate) navigator.vibrate([40, 30, 60]);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.setValueAtTime(160, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.35);
      if (navigator.vibrate) navigator.vibrate([120, 50, 120]);
    }
  } catch (e) {}
}

let toastTimer = null;
function showToast(title, msg, isError = false) {
  const banner = document.getElementById('toastBanner');
  document.getElementById('toastTitle').textContent = title;
  document.getElementById('toastMsg').textContent = msg;
  document.getElementById('toastIcon').textContent = isError ? '⚠️' : '💰';
  banner.classList.toggle('error', isError);
  banner.classList.add('show');
  playBankSound(isError ? 'error' : 'success');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    banner.classList.remove('show');
  }, 4200);
}

function loginAs(userId) {
  currentUser = userId;
  isBalanceRevealed = false;

  document.getElementById('accountSelectScreen').classList.add('hidden');
  document.getElementById('mainDashboard').classList.remove('hidden');
  document.getElementById('bottomNav').classList.remove('hidden');
  document.getElementById('expensesView').classList.remove('active');

  renderDashboard();
  checkUnreadNotificationsOnOpen();
}

function switchAccount() {
  currentUser = null;
  document.getElementById('mainDashboard').classList.add('hidden');
  document.getElementById('bottomNav').classList.add('hidden');
  document.getElementById('expensesView').classList.remove('active');
  document.getElementById('accountSelectScreen').classList.remove('hidden');
}

function checkUnreadNotificationsOnOpen() {
  const list = appState.notifications[currentUser] || [];
  const unreadItems = list.filter(n => n.unread);
  if (unreadItems.length > 0) {
    const latest = unreadItems[0];
    setTimeout(() => {
      showToast(latest.title, latest.msg, false);
    }, 350);
  }
}

function renderDashboard() {
  if (!currentUser) return;
  const userObj = appState.users[currentUser];
  const isAdmin = currentUser === 'admin';

  document.getElementById('headerTitle').textContent = isAdmin ? 'فودافون كاش - الإدارة' : 'فودافون كاش';
  document.getElementById('greetingName').textContent = `أهلاً، ${userObj.name}`;
  document.getElementById('statusText').textContent = isAdmin ? 'حساب الإدارة: نشط' : 'المحفظة: نشطة';

  document.getElementById('userBalanceCard').classList.toggle('hidden', isAdmin);
  document.getElementById('adminBalanceCard').classList.toggle('hidden', !isAdmin);
  document.getElementById('userActionsGrid').classList.toggle('hidden', isAdmin);
  document.getElementById('adminActionsGrid').classList.toggle('hidden', !isAdmin);

  if (isAdmin) {
    document.getElementById('adminBalanceDisplay').textContent = formatMoney(appState.users.admin.balance);
    document.getElementById('adminSubYazeed').textContent = formatMoney(appState.users.yazeed.balance);
    document.getElementById('adminSubRawan').textContent = formatMoney(appState.users.rawan.balance);
  } else {
    const balEl = document.getElementById('userBalanceDisplay');
    balEl.textContent = formatMoney(userObj.balance);
    balEl.classList.toggle('blurred', !isBalanceRevealed);
  }

  const unreadCount = (appState.notifications[currentUser] || []).filter(n => n.unread).length;
  const badge = document.getElementById('notifBadge');
  badge.textContent = unreadCount;
  badge.classList.toggle('active', unreadCount > 0);

  renderTransactions('recentTxList', 4);
}
function renderTransactions(containerId, limit = null) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  const userTxs = appState.transactions.filter(tx => {
    if (currentUser === 'admin') return true;
    return tx.from === currentUser || tx.to === currentUser;
  });

  const sliced = limit ? userTxs.slice(0, limit) : userTxs;

  if (sliced.length === 0) {
    container.innerHTML = '<div style="text-align:center; color:var(--text-muted); padding:20px; font-size:13px;">لا توجد عمليات مسجلة حتى الآن</div>';
    return;
  }

  sliced.forEach(tx => {
    let isIncoming = false;
    let title = '';

    if (tx.type === 'topup') {
      isIncoming = true;
      title = 'شحن رصيد الأدمن';
    } else if (tx.type === 'deduct') {
      if (currentUser === 'admin') {
        isIncoming = true;
        title = `خصم من ${appState.users[tx.from].name}`;
      } else {
        isIncoming = false;
        title = `خصم رصيد (${tx.note || 'الإدارة'})`;
      }
    } else {
      if (currentUser === tx.to) {
        isIncoming = true;
        title = `استلام من ${appState.users[tx.from].name}`;
      } else {
        isIncoming = false;
        title = `تحويل إلى ${appState.users[tx.to].name}`;
      }
    }

    const item = document.createElement('div');
    item.className = 'tx-item';
    item.innerHTML = `
      <div class="tx-right">
        <div class="tx-icon ${isIncoming ? 'in' : 'out'}">${isIncoming ? '↙' : '↗'}</div>
        <div>
          <div class="tx-title">${title}</div>
          <div class="tx-date">${tx.date}</div>
        </div>
      </div>
      <div class="tx-amount ${isIncoming ? 'in' : 'out'}">
        ${isIncoming ? '+' : '-'}${formatMoney(tx.amount)}
      </div>
    `;
    container.appendChild(item);
  });
}

function toggleBalanceVisibility() {
  if (isBalanceRevealed) {
    isBalanceRevealed = false;
    renderDashboard();
    return;
  }
  openPinPrompt('إظهار الرصيد', 'أدخل الرقم السري المكون من 6 أرقام لإظهار رصيدك', () => {
    isBalanceRevealed = true;
    renderDashboard();
  });
}

function requestExpensesAccess() {
  if (currentUser === 'admin') {
    openExpensesView();
    return;
  }
  openPinPrompt('عرض مصروفاتك', 'أدخل الرقم السري المكون من 6 أرقام لعرض مصروفاتك وسجل العمليات', () => {
    isBalanceRevealed = true;
    renderDashboard();
    openExpensesView();
  });
}

function handleHistoryClick() {
  if (currentUser === 'admin') {
    openExpensesView();
  } else {
    requestExpensesAccess();
  }
}

function openExpensesView() {
  document.getElementById('mainDashboard').classList.add('hidden');
  document.getElementById('expensesView').classList.add('active');

  const userObj = appState.users[currentUser];
  document.getElementById('expAvailableBal').textContent = formatMoney(userObj.balance);

  const totalOut = appState.transactions
    .filter(tx => tx.from === currentUser && tx.type !== 'topup')
    .reduce((sum, tx) => sum + Number(tx.amount), 0);

  document.getElementById('expTotalSpent').textContent = formatMoney(totalOut);
  renderTransactions('fullTxList', null);
}

function closeExpensesView() {
  document.getElementById('expensesView').classList.remove('active');
  document.getElementById('mainDashboard').classList.remove('hidden');
  renderDashboard();
}

function openTransferModal() {
  const container = document.getElementById('recipientChoices');
  container.innerHTML = '';

  let targets = [];
  if (currentUser === 'yazeed') {
    targets = ['admin', 'rawan'];
  } else if (currentUser === 'rawan') {
    targets = ['admin', 'yazeed'];
  } else {
    targets = ['yazeed', 'rawan'];
  }

  selectedRecipient = targets[0];

  targets.forEach((id, index) => {
    const u = appState.users[id];
    const card = document.createElement('div');
    card.className = `recipient-card ${index === 0 ? 'selected' : ''}`;
    card.onclick = () => {
      selectedRecipient = id;
      document.querySelectorAll('#recipientChoices .recipient-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
    };
    card.innerHTML = `
      <div class="recipient-card-icon">${id === 'admin' ? '🛡️' : '👤'}</div>
      <div class="recipient-card-name">${u.name}</div>
      <div class="recipient-card-sub">${id === 'admin' ? 'حساب الإدارة' : 'محفظة فودافون كاش'}</div>
    `;
    container.appendChild(card);
  });

  document.getElementById('transferAmountInput').value = '';
  openModal('transferModal');
}

function proceedTransferToPin() {
  const amount = parseFloat(document.getElementById('transferAmountInput').value);
  if (!amount || amount <= 0) {
    showToast('تنبيه', 'يرجى إدخال مبلغ صحيح للتحويل', true);
    return;
  }
  if (amount > appState.users[currentUser].balance) {
    showToast('رصيد غير كافٍ', 'المبلغ المطلوب أكبر من رصيدك الحالي', true);
    return;
  }

  const targetName = appState.users[selectedRecipient].name;
  closeModal('transferModal');

  openPinPrompt(
    'تأكيد التحويل',
    `تحويل ${formatMoney(amount)} إلى ${targetName}`,
    () => executeTransfer(selectedRecipient, amount)
  );
}

function executeTransfer(toId, amount) {
  const fromUser = appState.users[currentUser];
  const toUser = appState.users[toId];
  const timeLabel = getCurrentTimeLabel();
  const refId = 'VC' + Math.floor(10000 + Math.random() * 90000);

  fromUser.balance -= amount;
  toUser.balance += amount;

  appState.transactions.unshift({
    id: refId,
    from: currentUser,
    to: toId,
    amount: amount,
    type: 'transfer',
    note: 'تحويل فودافون كاش',
    date: timeLabel
  });

  if (!appState.notifications[toId]) appState.notifications[toId] = [];
  appState.notifications[toId].unshift({
    id: Date.now(),
    title: 'تم استلام تحويل جديد! 💰',
    msg: `تم إضافة ${formatMoney(amount)} إلى رصيدك من ${fromUser.name}`,
    time: timeLabel,
    unread: true
  });

  saveState();
  renderDashboard();
  playBankSound('success');

  document.getElementById('receiptTitle').textContent = 'تم التحويل بنجاح!';
  document.getElementById('receiptSubtitle').textContent = `تم إرسال مبلغ ${formatMoney(amount)} إلى ${toUser.name} بنجاح`;
  document.getElementById('recAmount').textContent = formatMoney(amount);
  document.getElementById('recParty').textContent = toUser.name;
  document.getElementById('recTime').textContent = timeLabel;
  document.getElementById('recRef').textContent = '#' + refId;
  openModal('receiptModal');
}

function openAdminTopupModal() {
  document.getElementById('modalAdminCurrentBal').textContent = formatMoney(appState.users.admin.balance);
  document.getElementById('topupAmountInput').value = '';
  openModal('adminTopupModal');
}

function setTopupAmount(val) {
  document.getElementById('topupAmountInput').value = val;
}

function confirmAdminTopup() {
  const amount = parseFloat(document.getElementById('topupAmountInput').value);
  if (!amount || amount <= 0) {
    showToast('تنبيه', 'يرجى إدخال مبلغ صحيح للشحن', true);
    return;
  }
  closeModal('adminTopupModal');
  openPinPrompt(
    'تأكيد شحن المحفظة',
    `إضافة ${formatMoney(amount)} إلى رصيد الأدمن`,
    () => {
      const timeLabel = getCurrentTimeLabel();
      const refId = 'VC' + Math.floor(10000 + Math.random() * 90000);
      appState.users.admin.balance += amount;
      appState.transactions.unshift({
        id: refId,
        from: 'admin',
        to: 'admin',
        amount: amount,
        type: 'topup',
        note: 'شحن رصيد الأدمن',
        date: timeLabel
      });
      saveState();
      renderDashboard();
      showToast('تم شحن المحفظة بنجاح', `تمت إضافة ${formatMoney(amount)} إلى رصيد الأدمن`, false);
    }
  );
}

function openAdminDeductModal() {
  document.getElementById('deductBalYazeed').textContent = formatMoney(appState.users.yazeed.balance);
  document.getElementById('deductBalRawan').textContent = formatMoney(appState.users.rawan.balance);
  document.getElementById('deductAmountInput').value = '';
  document.getElementById('deductReasonInput').value = '';
  selectDeductTarget('yazeed');
  openModal('adminDeductModal');
}

function selectDeductTarget(targetId) {
  selectedDeductTarget = targetId;
  document.getElementById('deductCardYazeed').classList.toggle('selected', targetId === 'yazeed');
  document.getElementById('deductCardRawan').classList.toggle('selected', targetId === 'rawan');
}

function proceedDeductToPin() {
  const amount = parseFloat(document.getElementById('deductAmountInput').value);
  const reason = document.getElementById('deductReasonInput').value.trim() || 'خصم إداري';
  const targetUser = appState.users[selectedDeductTarget];

  if (!amount || amount <= 0) {
    showToast('تنبيه', 'يرجى إدخال مبلغ صحيح للخصم', true);
    return;
  }
  if (amount > targetUser.balance) {
    showToast('خطأ في الرصيد', `رصيد ${targetUser.name} الحالي لا يكفي لخصم هذا المبلغ`, true);
    return;
  }

  closeModal('adminDeductModal');
  openPinPrompt(
    'تأكيد خصم الرصيد',
    `خصم ${formatMoney(amount)} من ${targetUser.name}`,
    () => {
      const timeLabel = getCurrentTimeLabel();
      const refId = 'VC' + Math.floor(10000 + Math.random() * 90000);

      targetUser.balance -= amount;
      appState.users.admin.balance += amount;

      appState.transactions.unshift({
        id: refId,
        from: selectedDeductTarget,
        to: 'admin',
        amount: amount,
        type: 'deduct',
        note: reason,
        date: timeLabel
      });

      if (!appState.notifications[selectedDeductTarget]) appState.notifications[selectedDeductTarget] = [];
      appState.notifications[selectedDeductTarget].unshift({
        id: Date.now(),
        title: 'تنبيه خصم رصيد من الإدارة',
        msg: `تم خصم ${formatMoney(amount)} من محفظتك (${reason})`,
        time: timeLabel,
        unread: true
      });

      saveState();
      renderDashboard();
      showToast('تم الخصم بنجاح', `تم خصم ${formatMoney(amount)} من ${targetUser.name} وإعادتها لرصيد الأدمن`, false);
    }
  );
}

function openPinPrompt(title, summary, onSuccessCallback) {
  currentPinInput = '';
  pendingPinAction = onSuccessCallback;
  document.getElementById('pinModalTitle').textContent = '🔒 ' + title;
  document.getElementById('pinActionSummary').textContent = summary;
  updatePinBoxesUI();
  openModal('pinModal');
}

function pressPinDigit(digit) {
  if (currentPinInput.length >= 6) return;
  currentPinInput += digit;
  updatePinBoxesUI();
  if (currentPinInput.length === 6) {
    setTimeout(verifyPinAndExecute, 180);
  }
}

function backspacePin() {
  currentPinInput = currentPinInput.slice(0, -1);
  updatePinBoxesUI();
}

function updatePinBoxesUI() {
  const boxes = document.querySelectorAll('#pinBoxes .pin-dot-box');
  boxes.forEach((box, idx) => {
    box.classList.toggle('filled', idx < currentPinInput.length);
  });
}

function verifyPinAndExecute() {
  const expectedPin = appState.users[currentUser].pin;
  if (currentPinInput === expectedPin) {
    closeModal('pinModal');
    if (typeof pendingPinAction === 'function') {
      pendingPinAction();
    }
  } else {
    const boxContainer = document.getElementById('pinBoxes');
    boxContainer.classList.remove('shake');
    void boxContainer.offsetWidth;
    boxContainer.classList.add('shake');
    showToast('الرقم السري غير صحيح', 'يرجى التأكد من الرقم السري المكون من 6 أرقام والمحاولة مرة أخرى', true);
    currentPinInput = '';
    updatePinBoxesUI();
  }
}

function openNotificationsModal() {
  const list = appState.notifications[currentUser] || [];
  const container = document.getElementById('notificationsList');
  container.innerHTML = '';

  if (list.length === 0) {
    container.innerHTML = '<div style="text-align:center; color:var(--text-muted); padding:24px; font-size:13px;">لا توجد إشعارات جديدة</div>';
  } else {
    list.forEach(n => {
      n.unread = false;
      const item = document.createElement('div');
      item.className = 'tx-item';
      item.innerHTML = `
        <div class="tx-right">
          <div class="tx-icon in">🔔</div>
          <div>
            <div class="tx-title">${n.title}</div>
            <div class="tx-date" style="color:#fff; margin: 3px 0;">${n.msg}</div>
            <div class="tx-date">${n.time}</div>
          </div>
        </div>
      `;
      container.appendChild(item);
    });
  }

  saveState();
  renderDashboard();
  openModal('notificationsModal');
}

function openModal(id) {
  document.getElementById(id).classList.add('open');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}
window.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const directUser = params.get('user');
  if (directUser && appState.users[directUser]) {
    loginAs(directUser);
    document.querySelectorAll('.back-switch-btn, .bottom-nav .nav-item:last-child').forEach(el => {
      el.style.display = 'none';
    });
  }
});
// ==========================================
// ربط المحفظة السحابي مع Firebase Realtime DB
// ==========================================
const dbPart1 = "vf-wallet-online-default-rtdb";
const dbPart2 = "firebaseio.com";
const FIREBASE_DB_URL = "https://" + dbPart1 + "." + dbPart2 + "/walletState.json";

async function pushStateToCloud() {
  try {
    await fetch(FIREBASE_DB_URL, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(appState)
    });
  } catch (err) {
    console.error("خطأ في المزامنة السحابية:", err);
  }
}

const originalSaveState = typeof saveState === "function" ? saveState : null;
saveState = function () {
  if (originalSaveState) originalSaveState();
  pushStateToCloud();
};

async function syncStateFromCloud() {
  try {
    const res = await fetch(FIREBASE_DB_URL);
    const cloudData = await res.json();

    if (!cloudData) {
      await pushStateToCloud();
      return;
    }

    if (!cloudData.transactions) cloudData.transactions = [];
    if (!cloudData.notifications) cloudData.notifications = { yazeed: [], rawan: [], admin: [] };

    const oldJson = JSON.stringify(appState);
    const newJson = JSON.stringify(cloudData);

    if (oldJson !== newJson) {
      appState = cloudData;
      if (originalSaveState) originalSaveState();

      if (currentUser) {
        renderDashboard();
        checkUnreadNotificationsOnOpen();
      }
    }
  } catch (err) {
    console.error("تعذر جلب التحديثات من السحابة:", err);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  syncStateFromCloud();
  setInterval(syncStateFromCloud, 3000);
});
