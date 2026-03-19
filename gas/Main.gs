/**
 * Main.gs - メニュー・エントリポイント
 * 参照: 要件定義書 4.1, リポジトリ構造定義書 2.3
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('QR受付システム')
    .addItem('スプレッドシート初期設定', 'runSpreadsheetSetup')
    .addItem('メール設定', 'openMailSettings')
    .addItem('下書き一括作成', 'createDrafts')
    .addItem('一斉送信', 'sendAllEmails')
    .addToUi();
}

/**
 * スプレッドシート初期設定を実行
 */
function runSpreadsheetSetup() {
  setupSpreadsheet();
  SpreadsheetApp.getUi().alert('初期設定が完了しました。参加者データ・メール設定・手動受付用の3シートが作成されました。');
}
