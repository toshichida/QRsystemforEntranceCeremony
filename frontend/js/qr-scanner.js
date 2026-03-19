/**
 * qr-scanner.js - QR読み取り・カメラ制御
 * 参照: 要件定義書 4.3, 6 - getUserMedia, enumerateDevices, カメラ選択・切り替え
 */
let html5QrCode = null;
let isScanning = false;

/** 連続スキャン防止のクールダウン（ミリ秒） */
const SCAN_COOLDOWN_MS = 3000;
let lastScanTime = 0;

/**
 * 利用可能なカメラを取得
 */
async function getCameras() {
  try {
    const devices = await Html5Qrcode.getCameras();
    return devices || [];
  } catch (err) {
    console.error('Camera enumeration failed:', err);
    return [];
  }
}

/**
 * カメラ選択UIを更新
 */
async function updateCameraSelect() {
  const select = document.getElementById('camera-select');
  const statusEl = document.getElementById('camera-status');
  select.innerHTML = '<option value="">読み込み中...</option>';

  const cameras = await getCameras();
  select.innerHTML = '';

  if (cameras.length === 0) {
    select.innerHTML = '<option value="">カメラが見つかりません</option>';
    if (statusEl) statusEl.textContent = 'カメラにアクセスできません。ブラウザの設定でカメラの使用を許可してください。';
    return;
  }

  cameras.forEach((cam, i) => {
    const opt = document.createElement('option');
    opt.value = cam.id;
    opt.textContent = cam.label || `カメラ ${i + 1}`;
    select.appendChild(opt);
  });

  if (statusEl) statusEl.textContent = `${cameras.length}台のカメラを検出しました。`;
}

/**
 * QRスキャナーを開始
 * @param {string} cameraId - カメラID（省略時は最初のカメラ）
 * @param {function} onScan - スキャン成功時のコールバック (decodedText) => void
 */
async function startQrScanner(cameraId, onScan) {
  const readerEl = document.getElementById('qr-reader');
  const statusEl = document.getElementById('camera-status');
  if (!readerEl) return;

  if (html5QrCode && isScanning) {
    await stopQrScanner();
  }

  const cameras = await getCameras();
  if (cameras.length === 0) {
    if (statusEl) statusEl.textContent = 'カメラにアクセスできません。HTTPS環境で、カメラの使用を許可してください。';
    return;
  }

  const targetId = cameraId || cameras[0].id;
  html5QrCode = new Html5Qrcode('qr-reader');

  try {
    await html5QrCode.start(
      targetId,
      { fps: 10, qrbox: { width: 250, height: 250 } },
      (decodedText) => {
        const now = Date.now();
        if (now - lastScanTime < SCAN_COOLDOWN_MS) return;
        lastScanTime = now;
        if (onScan) onScan(decodedText);
      },
      () => {}
    );
    isScanning = true;
    if (statusEl) statusEl.textContent = 'カメラを起動しました。QRコードをかざしてください。';
  } catch (err) {
    console.error('Camera start failed:', err);
    if (statusEl) {
      statusEl.textContent = 'カメラの起動に失敗しました。カメラの使用が許可されているか確認してください。';
    }
  }
}

/**
 * QRスキャナーを停止
 */
async function stopQrScanner() {
  if (html5QrCode && isScanning) {
    try {
      await html5QrCode.stop();
    } catch (err) {
      console.error('Stop error:', err);
    }
    isScanning = false;
  }
}

/**
 * カメラを切り替え
 * @param {string} cameraId - 新しいカメラID
 * @param {function} onScan - スキャン成功時のコールバック
 */
async function switchCamera(cameraId, onScan) {
  await startQrScanner(cameraId, onScan);
}
