/**
 * Mail.gs - メール送信・下書き作成
 * 参照: 要件定義書 4.1, 4.2, 8（メール本文ひな形・テンプレート）
 */

const GOQR_API_BASE = 'https://api.qrserver.com/v1/create-qr-code/';

// デフォルトメール本文ひな形（要件定義書 8.1, 8.2, 8.3）
const DEFAULT_MAIL_BODY = `{{name}} 様 / Dear {{name}},

この度はご入学おめでとうございます。
Congratulations on your admission to the university.

4月2日に行われる入学式の受付についてご案内します。
当日は、受付にて以下のQRコードをスキャンします。
We are writing to provide you with the QR code for the entrance ceremony to be held on April 2.
Please present this QR code at the reception desk on the day of the event.

このQRコードは受付に必須ですので、大切に保管してください。
This QR code is required for check-in. Please make sure not to lose it.

【重要】<span style="color:red; font-weight:bold;">このQRコードは入学新入生ご本人ではなく、新入生が招待している保護者等のご家族、もしくはご友人の同伴者の方が使用するQRコードです。</span>
【Important】<span style="color:red; font-weight:bold;">This QR code is for use by companions (e.g., family members, guardians, or friends invited by the new student), NOT for the new student themselves.</span>

本メールに添付のQRコードは、入学式の会場に入場される方ご本人がご使用ください。このメールを受け取られた方が、会場に入場される方と異なる場合は、本メール（またはQRコード）を必ず入学式の会場に入場される方に転送してください。
The QR code attached to this email is for use by the person who will enter the venue on the day of the entrance ceremony. If you are not the person who will enter the venue, please forward this email (or the QR code) to the person who will attend.

--------------------------------------------------
■登録情報 / Registered Information
--------------------------------------------------
参加者氏名 / Participant Name: {{name}}
学籍番号 / Student ID: {{studentNumber}}
学生氏名 / Student Name: {{studentName}}
同時通訳機の必要有無 / Simultaneous Interpretation Device: {{interpreterNeeded}}

--------------------------------------------------
■当日提示用QRコード / QR Code for Check-in
--------------------------------------------------
（下の番号とQRコードを当日ご提示ください）
Please present the number and QR code below at the reception.

{{qrCode}}

--------------------------------------------------

4月2日の入学式会場でお待ちしております。
We look forward to seeing you at the entrance ceremony on April 2.

創価大学国際部 
SOKA University International Affairs Office`;

/**
 * メール設定ダイアログを開く
 */
function openMailSettings() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const mailSheet = ss.getSheetByName(SHEET_NAMES.MAIL_SETTINGS);
  if (!mailSheet) {
    SpreadsheetApp.getUi().alert('メール設定シートが存在しません。先に「スプレッドシート初期設定」を実行してください。');
    return;
  }

  const html = HtmlService.createHtmlOutputFromFile('MailSettingsDialog')
    .setWidth(600)
    .setHeight(500)
    .setTitle('メール設定');
  SpreadsheetApp.getUi().showModalDialog(html, 'メール設定');
}

/**
 * デフォルトメール本文を取得
 */
function getDefaultMailBody() {
  return DEFAULT_MAIL_BODY;
}

/**
 * メール設定を取得
 */
function getMailSettings() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAMES.MAIL_SETTINGS);
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  const settings = {};
  for (let i = 1; i < data.length; i++) {
    if (data[i][0]) {
      settings[data[i][0]] = data[i][1] || '';
    }
  }
  return settings;
}

/**
 * メール設定を保存
 */
function saveMailSettings(settings) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAMES.MAIL_SETTINGS);
  if (!sheet) return;

  const items = ['送信者名', '返信先アドレス', '返信先名', 'CCアドレス', '件名', '一斉送信メール本文'];
  for (let i = 0; i < items.length; i++) {
    const row = i + 2;
    sheet.getRange(row, 2).setValue(settings[items[i]] || '');
  }
}

/**
 * GoQR APIでQRコード画像URLを生成
 */
function getQrCodeImageUrl(id) {
  const encodedId = encodeURIComponent(id);
  return GOQR_API_BASE + '?size=150x150&data=' + encodedId;
}

/**
 * メール本文の差し込み変数を置換
 * {{name}}, {{studentNumber}}, {{studentName}}, {{interpreterNeeded}}, {{qrCode}}
 * スプレッドシートの改行（\n）をHTMLの<br>に変換して反映する
 */
function replaceMailVariables(template, participant) {
  const qrUrl = getQrCodeImageUrl(participant.id);
  const id = participant.id || '';
  // QRコードの真上にID番号を大きく表示（システム障害時の手動入力用）
  const qrImg = '<div style="text-align: center; margin: 16px 0;">' +
    '<div style="font-size: 28px; font-weight: bold; letter-spacing: 0.15em; font-family: monospace; margin-bottom: 12px; color: #333;">' + id + '</div>' +
    '<img src="' + qrUrl + '" alt="QR Code" width="150" height="150" />' +
    '</div>';
  let body = template
    .replace(/\{\{name\}\}/g, participant.participantName || '')
    .replace(/\{\{studentNumber\}\}/g, participant.studentNumber || '')
    .replace(/\{\{studentName\}\}/g, participant.studentName || '')
    .replace(/\{\{interpreterNeeded\}\}/g, participant.interpreterNeeded || '')
    .replace(/\{\{qrCode\}\}/g, qrImg);
  // スプレッドシートの改行をHTMLで表示するため<br>に変換
  body = body.replace(/\r\n/g, '<br>').replace(/\n/g, '<br>').replace(/\r/g, '<br>');
  return body;
}

/**
 * 参加者データを取得（メールアドレスがある行のみ）
 */
function getParticipantsWithEmail() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAMES.PARTICIPANTS);
  if (!sheet) return [];

  const data = sheet.getDataRange().getValues();
  const participants = [];
  for (let i = 1; i < data.length; i++) {
    const email = data[i][PARTICIPANT_COLS.EMAIL - 1];
    if (email && String(email).trim()) {
      participants.push({
        row: i + 1,
        id: String(data[i][PARTICIPANT_COLS.ID - 1] || '').trim(),
        email: String(email).trim(),
        participantName: String(data[i][PARTICIPANT_COLS.PARTICIPANT_NAME - 1] || '').trim(),
        studentNumber: String(data[i][PARTICIPANT_COLS.STUDENT_NUMBER - 1] || '').trim(),
        studentName: String(data[i][PARTICIPANT_COLS.STUDENT_NAME - 1] || '').trim(),
        interpreterNeeded: String(data[i][PARTICIPANT_COLS.INTERPRETER_NEEDED - 1] || '').trim()
      });
    }
  }
  return participants;
}

/**
 * 下書き一括作成
 */
function createDrafts() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const participantsSheet = ss.getSheetByName(SHEET_NAMES.PARTICIPANTS);
  const mailSheet = ss.getSheetByName(SHEET_NAMES.MAIL_SETTINGS);
  if (!participantsSheet || !mailSheet) {
    SpreadsheetApp.getUi().alert('参加者データまたはメール設定シートが存在しません。');
    return;
  }

  const settings = getMailSettings();
  if (!settings['件名'] || !settings['一斉送信メール本文']) {
    SpreadsheetApp.getUi().alert('メール設定で「件名」と「一斉送信メール本文」を設定してください。');
    return;
  }

  const participants = getParticipantsWithEmail();
  if (participants.length === 0) {
    SpreadsheetApp.getUi().alert('メールアドレスが入力された参加者がいません。');
    return;
  }

  const now = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm:ss');
  let created = 0;

  for (const p of participants) {
    const body = replaceMailVariables(settings['一斉送信メール本文'], p);
    const options = {
      htmlBody: body,
      name: settings['送信者名'] || undefined,
      replyTo: settings['返信先アドレス'] || undefined,
      cc: settings['CCアドレス'] || undefined
    };
    GmailApp.createDraft(p.email, settings['件名'], '', options);
    participantsSheet.getRange(p.row, PARTICIPANT_COLS.DRAFT_CREATED).setValue(now);
    created++;
  }

  SpreadsheetApp.getUi().alert(created + '件の下書きを作成しました。Gmailの下書きを確認してください。');
}

/**
 * 一斉送信
 */
function sendAllEmails() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const participantsSheet = ss.getSheetByName(SHEET_NAMES.PARTICIPANTS);
  const mailSheet = ss.getSheetByName(SHEET_NAMES.MAIL_SETTINGS);
  if (!participantsSheet || !mailSheet) {
    SpreadsheetApp.getUi().alert('参加者データまたはメール設定シートが存在しません。');
    return;
  }

  const settings = getMailSettings();
  const participants = getParticipantsWithEmail();
  if (participants.length === 0) {
    SpreadsheetApp.getUi().alert('メールアドレスが入力された参加者がいません。');
    return;
  }

  const drafts = GmailApp.getDrafts();
  if (drafts.length === 0) {
    SpreadsheetApp.getUi().alert('送信する下書きがありません。先に「下書き一括作成」を実行してください。');
    return;
  }

  const now = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm:ss');
  const participantEmails = participants.map(p => p.email);
  let sent = 0;

  for (const draft of drafts) {
    const msg = draft.getMessage();
    const to = msg.getTo();
    if (participantEmails.includes(to)) {
      draft.send();
      const idx = participantEmails.indexOf(to);
      const p = participants[idx];
      participantsSheet.getRange(p.row, PARTICIPANT_COLS.SENT_DATETIME).setValue(now);
      participantsSheet.getRange(p.row, PARTICIPANT_COLS.SENT_STATUS).setValue('送信済み');
      sent++;
    }
  }

  SpreadsheetApp.getUi().alert(sent + '件のメールを送信しました。');
}
