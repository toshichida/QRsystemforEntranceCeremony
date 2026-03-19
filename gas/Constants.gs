/**
 * Constants.gs - プロジェクト共通定数
 * 複数ファイルで参照する定数を一元管理（GASは全.gsを結合するため重複宣言を避ける）
 */
const SHEET_NAMES = {
  PARTICIPANTS: '参加者データ',
  MAIL_SETTINGS: 'メール設定',
  MANUAL_CHECKIN: '手動受付用'
};

const PARTICIPANT_COLS = {
  ID: 1,
  EMAIL: 2,
  PARTICIPANT_NAME: 3,
  STUDENT_NUMBER: 4,
  STUDENT_NAME: 5,
  INTERPRETER_NEEDED: 6,
  DRAFT_CREATED: 7,
  SENT_DATETIME: 8,
  SENT_STATUS: 9,
  CHECKIN_STATUS: 10,
  CHECKIN_DATETIME: 11
};
