# API設計書

**参照**: [要件定義書](./要件定義書.md) セクション2.3, 4.1

---

## 1. 概要

本システムのフロントエンド（QR読み取りアプリ）は、Google Apps Script (GAS) の Web アプリとしてデプロイされた REST API を経由して、参加者データの取得および受付登録を行う。

| 項目 | 内容 |
|------|------|
| プロトコル | HTTPS |
| リクエスト形式 | GET: クエリパラメータ / POST: JSON または application/x-www-form-urlencoded |
| レスポンス形式 | JSON |
| 認証 | オプションA「全員」を推奨（リンクを知っている誰でもアクセス可能） |

---

## 2. ベースURL

GAS Webアプリのデプロイ時に発行されるURL。例：

```
https://script.google.com/macros/s/{DEPLOYMENT_ID}/exec
```

---

## 3. 参加者データ取得API（GET）

### 3.1 概要

IDをキーに参加者情報を取得する。QRスキャン時にフロントエンドから呼び出される。

### 3.2 メソッド・エンドポイント

| 項目 | 内容 |
|------|------|
| メソッド | GET |
| エンドポイント | `{ベースURL}` |
| クエリパラメータ | `id`（必須）: 参加者ID |

### 3.3 リクエスト例

```
GET {ベースURL}?id=abc123
```

### 3.4 レスポンス（成功時）

| 項目 | 内容 |
|------|------|
| Content-Type | application/json |
| ステータス | 200 OK |

**レスポンスボディ例**:

```json
{
  "id": "abc123",
  "participantName": "山田 太郎",
  "studentNumber": "2024001",
  "studentName": "山田 花子",
  "interpreterNeeded": "必要",
  "checkinStatus": "済",
  "checkinDatetime": "2025-04-02 10:30:00"
}
```

| 項目 | 型 | 説明 |
|------|------|------|
| id | string | 参加者ID |
| participantName | string | 参加者氏名 |
| studentNumber | string | 学籍番号 |
| studentName | string | 学生氏名 |
| interpreterNeeded | string | 同時通訳機の必要有無 |
| checkinStatus | string | 受付ステータス（空または「済」） |
| checkinDatetime | string | 受付日時（ISO 8601 または 日本語形式） |

### 3.5 レスポンス（エラー時：ID未登録）

| 項目 | 内容 |
|------|------|
| ステータス | 404 Not Found または 200（エラー時は JSON で error を返す） |

**レスポンスボディ例**:

```json
{
  "error": "ID_NOT_FOUND",
  "message": "指定されたIDは参加者データに存在しません"
}
```

---

## 4. 受付登録API（POST）

### 4.1 概要

QRスキャン時に受付ステータス・受付日時をスプレッドシートに書き戻す。

### 4.2 メソッド・エンドポイント

| 項目 | 内容 |
|------|------|
| メソッド | POST |
| エンドポイント | `{ベースURL}` |
| Content-Type | application/json または application/x-www-form-urlencoded |

### 4.3 リクエストボディ

| 項目 | 型 | 必須 | 説明 |
|------|------|------|------|
| id | string | ○ | 参加者ID |

**リクエスト例（JSON）**:

```json
{
  "id": "abc123"
}
```

**リクエスト例（form-urlencoded）**:

```
id=abc123
```

### 4.4 レスポンス（成功時：初回受付）

| 項目 | 内容 |
|------|------|
| ステータス | 200 OK |

**レスポンスボディ例**:

```json
{
  "success": true,
  "id": "abc123",
  "checkinStatus": "済",
  "checkinDatetime": "2025-04-02 10:30:00",
  "alreadyCheckedIn": false
}
```

### 4.5 レスポンス（成功時：重複スキャン）

同一参加者の複数回スキャンは許可する。既に受付済みの場合は「受付済み」と返す。

**レスポンスボディ例**:

```json
{
  "success": true,
  "id": "abc123",
  "checkinStatus": "済",
  "checkinDatetime": "2025-04-02 10:30:00",
  "alreadyCheckedIn": true
}
```

### 4.6 レスポンス（エラー時：ID未登録）

| 項目 | 内容 |
|------|------|
| ステータス | 404 Not Found または 200（エラー時は JSON で error を返す） |

**レスポンスボディ例**:

```json
{
  "success": false,
  "error": "ID_NOT_FOUND",
  "message": "指定されたIDは参加者データに存在しません"
}
```

---

## 5. 注意事項

- GAS の doGet / doPost は同一 URL で処理されるため、メソッドで区別する
- CORS 対応: フロントエンド（GitHub Pages）からのクロスオリジンリクエストを許可するため、GAS のレスポンスに適切な CORS ヘッダーを付与する必要がある
- フロントエンドは `fetch` または `XMLHttpRequest` で API を呼び出す

---

*最終更新: 2025年3月*
