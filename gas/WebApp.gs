/**
 * WebApp.gs - doGet / doPost（Web API）
 * 参照: API設計書, 要件定義書 4.1
 */

/**
 * CORSヘッダーを付与したレスポンスを作成
 */
function createResponse(data, statusCode) {
  const output = ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
  return output;
}

/**
 * doGet - 参加者データ取得（クエリパラメータ id）
 */
function doGet(e) {
  const id = e?.parameter?.id;
  if (!id || !String(id).trim()) {
    return createResponse({
      error: 'ID_REQUIRED',
      message: 'idパラメータを指定してください'
    });
  }

  const participant = getParticipantById(String(id).trim());
  if (!participant) {
    return createResponse({
      error: 'ID_NOT_FOUND',
      message: '指定されたIDは参加者データに存在しません'
    });
  }

  return createResponse({
    id: participant.id,
    participantName: participant.participantName,
    studentNumber: participant.studentNumber,
    studentName: participant.studentName,
    interpreterNeeded: participant.interpreterNeeded,
    checkinStatus: participant.checkinStatus,
    checkinDatetime: participant.checkinDatetime
  });
}

/**
 * doPost - 受付登録（リクエストボディ id）
 */
function doPost(e) {
  let id = null;
  const contentType = e?.postData?.type || '';

  if (contentType.indexOf('application/json') !== -1) {
    try {
      const body = JSON.parse(e.postData.contents);
      id = body.id;
    } catch (err) {
      return createResponse({
        success: false,
        error: 'INVALID_JSON',
        message: 'リクエストボディが不正です'
      });
    }
  } else if (contentType.indexOf('application/x-www-form-urlencoded') !== -1) {
    const params = e.postData.contents.split('&');
    for (const param of params) {
      const [key, value] = param.split('=');
      if (key === 'id') {
        id = decodeURIComponent((value || '').replace(/\+/g, ' '));
        break;
      }
    }
  }

  if (!id || !String(id).trim()) {
    return createResponse({
      success: false,
      error: 'ID_REQUIRED',
      message: 'idを指定してください'
    });
  }

  const result = registerCheckin(String(id).trim());
  if (!result) {
    return createResponse({
      success: false,
      error: 'ID_NOT_FOUND',
      message: '指定されたIDは参加者データに存在しません'
    });
  }

  return createResponse(result);
}

/**
 * IDで参加者を検索
 */
function getParticipantById(id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAMES.PARTICIPANTS);
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    const rowId = String(data[i][PARTICIPANT_COLS.ID - 1] || '').trim();
    if (rowId === id) {
      return {
        id: rowId,
        participantName: String(data[i][PARTICIPANT_COLS.PARTICIPANT_NAME - 1] || '').trim(),
        studentNumber: String(data[i][PARTICIPANT_COLS.STUDENT_NUMBER - 1] || '').trim(),
        studentName: String(data[i][PARTICIPANT_COLS.STUDENT_NAME - 1] || '').trim(),
        interpreterNeeded: String(data[i][PARTICIPANT_COLS.INTERPRETER_NEEDED - 1] || '').trim(),
        checkinStatus: String(data[i][PARTICIPANT_COLS.CHECKIN_STATUS - 1] || '').trim(),
        checkinDatetime: String(data[i][PARTICIPANT_COLS.CHECKIN_DATETIME - 1] || '').trim(),
        row: i + 1
      };
    }
  }
  return null;
}

/**
 * 受付登録を実行
 * 既に受付済みの場合は alreadyCheckedIn: true で返す
 * 参加者情報をまとめて返し、フロントのAPI呼び出しを1回で完結させる（高速化）
 */
function registerCheckin(id) {
  const participant = getParticipantById(id);
  if (!participant) return null;

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAMES.PARTICIPANTS);
  const alreadyCheckedIn = participant.checkinStatus === '済';

  if (!alreadyCheckedIn) {
    const now = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm:ss');
    sheet.getRange(participant.row, PARTICIPANT_COLS.CHECKIN_STATUS).setValue('済');
    sheet.getRange(participant.row, PARTICIPANT_COLS.CHECKIN_DATETIME).setValue(now);
    return {
      success: true,
      id: id,
      participantName: participant.participantName,
      studentNumber: participant.studentNumber,
      studentName: participant.studentName,
      interpreterNeeded: participant.interpreterNeeded,
      checkinStatus: '済',
      checkinDatetime: now,
      alreadyCheckedIn: false
    };
  }

  return {
    success: true,
    id: id,
    participantName: participant.participantName,
    studentNumber: participant.studentNumber,
    studentName: participant.studentName,
    interpreterNeeded: participant.interpreterNeeded,
    checkinStatus: participant.checkinStatus,
    checkinDatetime: participant.checkinDatetime,
    alreadyCheckedIn: true
  };
}
