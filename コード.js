function sendManabaTaskToGoogleTasks() {
  // 1. タスクを追加するリスト（デフォルトを使用）
  const taskListId = '@default';

  // 2. Gmailからmanabaの未読メールを検索
  const query = '(subject:"小テスト公開のお知らせ" OR subject:"レポート公開のお知らせ") is:unread';
  const threads = GmailApp.search(query, 0, 10); 

  if (threads.length === 0) {
    return; // 新着メールがなければ終了
  }

  for (let i = 0; i < threads.length; i++) {
    const messages = threads[i].getMessages();

    for (let j = 0; j < messages.length; j++) {
      const message = messages[j];

      // 未読メッセージのみ処理
      if (message.isUnread()) {
        const body = message.getPlainBody();

        // 3. 正規表現を使ってメール本文からテキストを抽出
        const courseMatch = body.match(/\[コース名\]\s*:\s*(.*)/);
        const taskMatch = body.match(/\[課題名\]\s*:\s*(.*)/);
        const deadlineMatch = body.match(/\[受付終了日時\]\s*:\s*(.*)/);

        if (courseMatch && taskMatch && deadlineMatch) {
          const courseName = courseMatch[1].split('※')[0].trim();
          const taskName = taskMatch[1].trim();
          const deadlineStr = deadlineMatch[1].trim();

          // Google Tasksの「期限日」に設定するための日付処理 (YYYY-MM-DD形式)
          const dateOnly = deadlineStr.split(' ')[0];
          const dueString = dateOnly + "T00:00:00.000Z";

          // 4. Google Tasksに登録するデータの組み立て
          const taskDetails = {
            title: `${courseName}`, // タスク名
            notes: `課題名： ${taskName}\n締切日時: ${deadlineStr}`,       // メモ欄に詳細な時間を記載
            due: dueString                       // 期限日
          };

          // 5. Google Tasksへ追加
          try {
            Tasks.Tasks.insert(taskDetails, taskListId);
          } catch (e) {
            console.error("タスクの追加に失敗しました:", e);
          }
        }

        // 6. 処理したメールを既読にする
        message.markRead();
      }
    }
  }
}

// --- 外部（ブックマークレット）からのデータを受信するAPI関数 ---
function doGet(e) {
  const courseName = e.parameter.course || "不明な科目";
  const taskName = e.parameter.task || "不明な課題";
  const deadlineDate = e.parameter.date || ""; 
  const deadlineTime = e.parameter.time || ""; // ★追加：時間データ

  const taskListId = '@default';
  let dueString = null;
  if (deadlineDate) {
    dueString = deadlineDate.replace(/\//g, '-') + "T00:00:00.000Z";
  }

  // ★タイトルに時間を追加し、メモ欄にも詳細を記載
  const taskDetails = {
    title: `${courseName} `, 
    notes: `課題名: ${taskName}\n締切日時: ${deadlineDate} ${deadlineTime}\n(手動追加)`
  };
  if (dueString) taskDetails.due = dueString;

  try {
    Tasks.Tasks.insert(taskDetails, taskListId);
    return ContentService.createTextOutput("Success");
  } catch (error) {
    return ContentService.createTextOutput("Error");
  }
}