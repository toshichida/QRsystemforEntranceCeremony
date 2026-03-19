/**
 * app.js - アプリケーション制御
 * 参照: 要件定義書 4.3, 4.4, 9 - 参加者情報表示、表示項目カスタマイズ、音声、エラー処理
 */

// 表示項目のデフォルト（参加者氏名を最優先で大きく表示）
const DEFAULT_DISPLAY_FIELDS = [
  { key: 'participantName', label: '参加者氏名', enabled: true },
  { key: 'studentName', label: '学生氏名', enabled: true },
  { key: 'studentNumber', label: '学籍番号', enabled: true },
  { key: 'interpreterNeeded', label: '同時通訳機の必要有無', enabled: true },
  { key: 'id', label: 'ID', enabled: true }
];

let displayFields = JSON.parse(localStorage.getItem('displayFields') || JSON.stringify(DEFAULT_DISPLAY_FIELDS));

/**
 * スキャン瞬間のビープ音（QR読み取り直後に即再生）
 */
function playScanBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 1200;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.08);
  } catch (_) {}
}

/**
 * 音声再生（mp3 が無い場合は Web Audio API でビープ音）
 */
function playSuccessSound() {
  playSound('success');
}

function playErrorSound() {
  playSound('error');
}

function playSound(type) {
  const isSuccess = type === 'success';
  const audio = new Audio(`assets/${type}.mp3`);
  audio.volume = 0.5;
  audio.play().catch(() => {
    // mp3 が無い場合のフォールバック: Web Audio API でビープ
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = isSuccess ? 800 : 200;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.2);
  });
}

/**
 * 参加者情報を表示
 */
function showParticipantInfo(data, alreadyCheckedIn = false) {
  const infoEl = document.getElementById('participant-info');
  const errorEl = document.getElementById('error-message');
  const detailsEl = document.getElementById('participant-details');
  const statusEl = document.getElementById('checkin-status');

  errorEl.classList.add('hidden');
  infoEl.classList.remove('hidden');

  detailsEl.innerHTML = '';
  displayFields.filter(f => f.enabled).forEach(field => {
    const dt = document.createElement('dt');
    dt.textContent = field.label;
    dt.dataset.field = field.key;
    const dd = document.createElement('dd');
    dd.textContent = data[field.key] || '-';
    dd.dataset.field = field.key;
    detailsEl.appendChild(dt);
    detailsEl.appendChild(dd);
  });

  if (alreadyCheckedIn) {
    statusEl.textContent = '受付済み';
    statusEl.className = 'checkin-status checked-in';
  } else {
    statusEl.textContent = '受付完了';
    statusEl.className = 'checkin-status checked-in';
  }
}

/**
 * エラーメッセージを表示
 */
function showError(message) {
  const infoEl = document.getElementById('participant-info');
  const errorEl = document.getElementById('error-message');

  infoEl.classList.add('hidden');
  errorEl.classList.remove('hidden');
  errorEl.textContent = message;
}

/**
 * 表示をクリア
 */
function clearDisplay() {
  document.getElementById('participant-info').classList.add('hidden');
  document.getElementById('error-message').classList.add('hidden');
}

/**
 * QRスキャン時の処理
 * - スキャン直後にピッとビープ音を再生
 * - APIは1回の呼び出しで参加者取得と受付登録を実行（高速化）
 */
async function handleScan(decodedText) {
  const id = decodedText.trim();
  if (!id) return;

  playScanBeep();
  clearDisplay();

  try {
    const result = await checkinAndFetchParticipant(id);
    if (result.error) {
      showError(result.message || 'IDが見つかりません');
      playErrorSound();
      return;
    }
    if (result.success === false) {
      showError(result.message || '受付登録に失敗しました');
      playErrorSound();
      return;
    }

    showParticipantInfo(result, result.alreadyCheckedIn);
  } catch (err) {
    console.error(err);
    showError('ネットワークエラーが発生しました。接続を確認してください。');
    playErrorSound();
  }
}

/**
 * 表示項目カスタマイズUIを構築
 */
function buildDisplaySettings() {
  const container = document.getElementById('display-settings');
  if (!container) return;

  container.innerHTML = '';
  displayFields.forEach((field, i) => {
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = field.enabled;
    checkbox.addEventListener('change', () => {
      displayFields[i].enabled = checkbox.checked;
      localStorage.setItem('displayFields', JSON.stringify(displayFields));
    });
    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(field.label));
    container.appendChild(label);
  });
}

/**
 * 初期化
 */
async function init() {
  await updateCameraSelect();

  const cameraSelect = document.getElementById('camera-select');
  cameraSelect.addEventListener('change', () => {
    const id = cameraSelect.value;
    if (id) switchCamera(id, handleScan);
  });

  buildDisplaySettings();

  const cameras = await getCameras();
  if (cameras.length > 0) {
    startQrScanner(cameras[0].id, handleScan);
  } else {
    document.getElementById('camera-status').textContent =
      'カメラにアクセスできません。HTTPS環境で、カメラの使用を許可してください。';
  }
}

document.addEventListener('DOMContentLoaded', init);
