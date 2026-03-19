/**
 * SpreadsheetSetup.gs - スプレッドシート初期設定
 * 参照: 要件定義書 3.0, 3.1, 3.2, 3.3, 4.1
 * 参加者データシート・メール設定シート・手動受付用シートを自動作成
 */

// 参加者データシートの列定義（要件定義書 3.1）
const PARTICIPANT_HEADERS = [
  'ID',
  'メールアドレス',
  '参加者氏名',
  '学籍番号',
  '学生氏名',
  '同時通訳機の必要有無',
  '下書き作成日時',
  '送信日時',
  '送信ステータス',
  '受付ステータス',
  '受付日時'
];

// メール設定シートの列定義（要件定義書 3.2）
const MAIL_SETTINGS_HEADERS = [
  '項目',
  '値'
];

// メール設定の項目（要件定義書 3.2, 8.3 に基づくデフォルト値）
function getMailSettingsItemsForInit() {
  return [
    ['送信者名', '創価大学国際部 / SOKA University International Affairs Office'],
    ['返信先アドレス', 'ryugakusei@soka.ac.jp'],
    ['返信先名', '創価大学国際部 / SOKA University International Affairs Office'],
    ['CCアドレス', 'chida@soka.ac.jp'],
    ['件名', '【テスト】EN: 創価大学入学式受付QRコードのご案内 / [Important] QR Code for Soka University Entrance Ceremony'],
    ['一斉送信メール本文', getDefaultMailBody()]
  ];
}

/**
 * スプレッドシートの初期設定を実行
 */
function setupSpreadsheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. 参加者データシート
  createParticipantsSheet(ss);

  // 2. メール設定シート
  createMailSettingsSheet(ss);

  // 3. 手動受付用シート
  createManualCheckinSheet(ss);
}

/**
 * 参加者データシートを作成
 */
function createParticipantsSheet(ss) {
  let sheet = ss.getSheetByName(SHEET_NAMES.PARTICIPANTS);
  if (sheet) {
    ss.deleteSheet(sheet);
  }
  sheet = ss.insertSheet(SHEET_NAMES.PARTICIPANTS, 0);
  sheet.getRange(1, 1, 1, PARTICIPANT_HEADERS.length).setValues([PARTICIPANT_HEADERS]);
  sheet.getRange(1, 1, 1, PARTICIPANT_HEADERS.length).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

/**
 * メール設定シートを作成
 */
function createMailSettingsSheet(ss) {
  let sheet = ss.getSheetByName(SHEET_NAMES.MAIL_SETTINGS);
  if (sheet) {
    ss.deleteSheet(sheet);
  }
  sheet = ss.insertSheet(SHEET_NAMES.MAIL_SETTINGS, 1);
  sheet.getRange(1, 1, 1, MAIL_SETTINGS_HEADERS.length).setValues([MAIL_SETTINGS_HEADERS]);
  sheet.getRange(1, 1, 1, MAIL_SETTINGS_HEADERS.length).setFontWeight('bold');
  const mailSettingsItems = getMailSettingsItemsForInit();
  for (let i = 0; i < mailSettingsItems.length; i++) {
    sheet.getRange(i + 2, 1, 1, 2).setValues([mailSettingsItems[i]]);
  }
  sheet.setColumnWidth(1, 150);
  sheet.setColumnWidth(2, 400);
  sheet.setFrozenRows(1);
}

/**
 * 手動受付用シートを作成（要件定義書 3.3）
 * ID入力欄、参加者氏名・同時通訳機の必要有無をVLOOKUPで表示、重複時は赤字
 */
function createManualCheckinSheet(ss) {
  let sheet = ss.getSheetByName(SHEET_NAMES.MANUAL_CHECKIN);
  if (sheet) {
    ss.deleteSheet(sheet);
  }
  sheet = ss.insertSheet(SHEET_NAMES.MANUAL_CHECKIN, 2);

  // ヘッダー行
  const headers = ['ID入力', '参加者氏名', '同時通訳機の必要有無', '受付ステータス', '備考'];
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  sheet.setFrozenRows(1);

  // ID入力欄（A2）
  sheet.getRange('A1').setNote('ここにIDを入力してください。参加者氏名・同時通訳機の必要有無が自動表示されます。');

  // B2: 参加者氏名をVLOOKUPで取得（参加者データシートのA列=ID, C列=参加者氏名）
  // C2: 同時通訳機の必要有無をVLOOKUPで取得（参加者データシートのA列=ID, F列=同時通訳機の必要有無）
  // D2: 受付済みの場合は「重複」、未受付の場合は受付ステータスを表示
  const participantsSheetName = SHEET_NAMES.PARTICIPANTS;
  const vlookupName = `=IF(ISBLANK(A2),"",IFERROR(VLOOKUP(A2,${participantsSheetName}!A:J,3,FALSE),"該当なし"))`;
  const vlookupInterpreter = `=IF(ISBLANK(A2),"",IFERROR(VLOOKUP(A2,${participantsSheetName}!A:J,6,FALSE),""))`;
  const vlookupStatus = `=IF(ISBLANK(A2),"",IFERROR(IF(VLOOKUP(A2,${participantsSheetName}!A:J,10,FALSE)="済","重複",""),""))`;

  sheet.getRange('B2').setFormula(vlookupName);
  sheet.getRange('C2').setFormula(vlookupInterpreter);
  sheet.getRange('D2').setFormula(vlookupStatus);

  // 数式を下にコピー（10行分）
  sheet.getRange('B2:D2').copyTo(sheet.getRange('B2:D11'), SpreadsheetApp.CopyPasteType.PASTE_FORMULA, false);

  // 条件付き書式: D列が「重複」の場合、赤字で表示
  const statusRange = sheet.getRange('D2:D11');
  const rule = SpreadsheetApp.newConditionalFormatRule()
    .whenTextEqualTo('重複')
    .setFontColor('#cc0000')
    .setBold(true)
    .setRanges([statusRange])
    .build();
  const rules = sheet.getConditionalFormatRules();
  rules.push(rule);
  sheet.setConditionalFormatRules(rules);

  // 列幅調整
  sheet.setColumnWidth(1, 120);
  sheet.setColumnWidth(2, 150);
  sheet.setColumnWidth(3, 180);
  sheet.setColumnWidth(4, 100);
  sheet.setColumnWidth(5, 150);
}
