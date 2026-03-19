/**
 * ManualCheckin.gs - 手動受付用シート連携
 * 参照: 要件定義書 3.3, 4.1, 7.3
 * ID入力に応じて参加者データシートの受付ステータス・受付日時を更新
 */

// 手動受付用シートの列
const MANUAL_CHECKIN_COLS = {
  ID_INPUT: 1,      // A列
  PARTICIPANT_NAME: 2,
  INTERPRETER: 3,
  STATUS: 4,
  NOTE: 5
};

/**
 * 手動受付用シートのID入力欄（A2）の変更を監視
 * 編集時に受付登録を実行するトリガーを設定する場合は、この関数をonEditから呼ぶ
 * またはボタンで「受付登録」を実行する方式も可能
 */
function onEdit(e) {
  if (!e) return;
  const sheet = e.source.getActiveSheet();
  if (sheet.getName() !== SHEET_NAMES.MANUAL_CHECKIN) return;

  const range = e.range;
  const row = range.getRow();
  const col = range.getColumn();

  // A列（ID入力欄）の編集のみ処理（2行目以降）
  if (col === MANUAL_CHECKIN_COLS.ID_INPUT && row >= 2) {
    const id = String(range.getValue() || '').trim();
    if (id) {
      processManualCheckin(sheet, row, id);
    }
  }
}

/**
 * 手動受付を処理
 * IDが有効で未受付の場合、参加者データシートを更新
 */
function processManualCheckin(manualSheet, row, id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const participantsSheet = ss.getSheetByName(SHEET_NAMES.PARTICIPANTS);
  if (!participantsSheet) return;

  const data = participantsSheet.getDataRange().getValues();
  let targetRow = -1;
  for (let i = 1; i < data.length; i++) {
    const rowId = String(data[i][PARTICIPANT_COLS.ID - 1] || '').trim();
    if (rowId === id) {
      targetRow = i + 1;
      break;
    }
  }

  if (targetRow === -1) {
    // IDが存在しない
    manualSheet.getRange(row, MANUAL_CHECKIN_COLS.NOTE).setValue('該当データなし');
    return;
  }

  const currentStatus = String(data[targetRow - 1][PARTICIPANT_COLS.CHECKIN_STATUS - 1] || '').trim();
  if (currentStatus === '済') {
    // 既に受付済み → 備考に「重複」を表示（VLOOKUPでD列に「済」が表示され、条件付き書式で赤字になる）
    manualSheet.getRange(row, MANUAL_CHECKIN_COLS.NOTE).setValue('重複');
    return;
  }

  // 初回受付 → 参加者データシートを更新
  const now = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm:ss');
  participantsSheet.getRange(targetRow, PARTICIPANT_COLS.CHECKIN_STATUS).setValue('済');
  participantsSheet.getRange(targetRow, PARTICIPANT_COLS.CHECKIN_DATETIME).setValue(now);
  manualSheet.getRange(row, MANUAL_CHECKIN_COLS.NOTE).setValue('受付完了');
}

/**
 * 手動受付用シートの「受付登録」ボタン用
 * 現在のID入力欄の値で受付を実行
 */
function executeManualCheckin() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const manualSheet = ss.getSheetByName(SHEET_NAMES.MANUAL_CHECKIN);
  if (!manualSheet) {
    SpreadsheetApp.getUi().alert('手動受付用シートが存在しません。');
    return;
  }

  const id = String(manualSheet.getRange('A2').getValue() || '').trim();
  if (!id) {
    SpreadsheetApp.getUi().alert('IDを入力してください。');
    return;
  }

  processManualCheckin(manualSheet, 2, id);
  SpreadsheetApp.getUi().alert('処理が完了しました。');
}
