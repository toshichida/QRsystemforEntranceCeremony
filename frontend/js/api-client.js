/**
 * api-client.js - GAS API 連携
 * 参照: API設計書
 * デプロイ時は GAS_URL を GAS Web アプリの URL に設定してください
 */
const API_CONFIG = {
  // GAS Web アプリのデプロイURL（実装計画書 4.1）
  GAS_URL: 'https://script.google.com/macros/s/AKfycbz-rn1iVTU4hgWMGVpDbaf8uOKSENnZcaYu-Buad5Fb_PS1tHEbJwR9uhvOYOj-K2E/exec'
};

/**
 * 参加者データを取得（GET）
 * @param {string} id - 参加者ID
 * @returns {Promise<Object>} 参加者データ または エラー
 */
async function fetchParticipant(id) {
  if (!API_CONFIG.GAS_URL) {
    return mockFetchParticipant(id);
  }

  try {
    const url = `${API_CONFIG.GAS_URL}?id=${encodeURIComponent(id)}`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.error) {
      return { error: data.error, message: data.message };
    }
    return data;
  } catch (err) {
    console.error('API Error:', err);
    return { error: 'NETWORK_ERROR', message: 'ネットワークエラーが発生しました。接続を確認してください。' };
  }
}

/**
 * 受付登録（POST）
 * CORS 対策のため form-urlencoded で送信
 * @param {string} id - 参加者ID
 * @returns {Promise<Object>} 登録結果
 */
async function registerCheckin(id) {
  if (!API_CONFIG.GAS_URL) {
    return mockRegisterCheckin(id);
  }

  try {
    const res = await fetch(API_CONFIG.GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `id=${encodeURIComponent(id)}`
    });
    const data = await res.json();

    if (data.error && data.success === false) {
      return { success: false, error: data.error, message: data.message };
    }
    return data;
  } catch (err) {
    console.error('API Error:', err);
    return { error: 'NETWORK_ERROR', message: 'ネットワークエラーが発生しました。接続を確認してください。' };
  }
}

/**
 * 受付登録＋参加者取得を1回のAPI呼び出しで実行（高速化）
 * @param {string} id - 参加者ID
 * @returns {Promise<Object>} 参加者データ＋登録結果
 */
async function checkinAndFetchParticipant(id) {
  if (!API_CONFIG.GAS_URL) {
    return mockCheckinAndFetchParticipant(id);
  }

  try {
    const res = await fetch(API_CONFIG.GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `id=${encodeURIComponent(id)}`
    });
    const data = await res.json();

    if (data.error) {
      return { error: data.error, message: data.message };
    }
    if (data.success === false) {
      return { success: false, error: data.error, message: data.message };
    }
    return data;
  } catch (err) {
    console.error('API Error:', err);
    return { error: 'NETWORK_ERROR', message: 'ネットワークエラーが発生しました。接続を確認してください。' };
  }
}

/**
 * 開発用モック: 参加者取得
 */
function mockFetchParticipant(id) {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (id === 'notfound' || id === '') {
        resolve({ error: 'ID_NOT_FOUND', message: '指定されたIDは参加者データに存在しません' });
      } else {
        resolve({
          id: id,
          participantName: '山田 太郎',
          studentNumber: '2024001',
          studentName: '山田 花子',
          interpreterNeeded: '必要',
          checkinStatus: '',
          checkinDatetime: ''
        });
      }
    }, 300);
  });
}

/**
 * 開発用モック: 受付登録
 */
function mockRegisterCheckin(id) {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (id === 'notfound' || id === '') {
        resolve({ success: false, error: 'ID_NOT_FOUND', message: '指定されたIDは参加者データに存在しません' });
      } else {
        resolve({
          success: true,
          id: id,
          checkinStatus: '済',
          checkinDatetime: new Date().toISOString().slice(0, 19).replace('T', ' '),
          alreadyCheckedIn: false
        });
      }
    }, 300);
  });
}

/**
 * 開発用モック: 受付＋参加者取得（統合）
 */
function mockCheckinAndFetchParticipant(id) {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (id === 'notfound' || id === '') {
        resolve({ error: 'ID_NOT_FOUND', message: '指定されたIDは参加者データに存在しません' });
      } else {
        resolve({
          success: true,
          id: id,
          participantName: '山田 太郎',
          studentNumber: '2024001',
          studentName: '山田 花子',
          interpreterNeeded: '必要',
          checkinStatus: '済',
          checkinDatetime: new Date().toISOString().slice(0, 19).replace('T', ' '),
          alreadyCheckedIn: false
        });
      }
    }, 150);
  });
}
