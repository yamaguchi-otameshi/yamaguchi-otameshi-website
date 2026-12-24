// サイトの設定はこのファイルだけを編集します。
//
// 仮("…") で囲んだ値は、まだ決まっていない仮の内容です。
// 画面では点線の下線と「［仮］」が付きます。決まったら 仮( ) を外して書き換えてください。
// null は「未定」です。画面では「準備中」と表示されます。
(function () {
  const 仮 = (value) => ({ value, provisional: true });

  globalThis.OTAMESHI_CONFIG = {
    // --- 予定と営業表示 ---------------------------------------------------
    calendar: {
      // 公開GoogleカレンダーのID（例: xxxx@group.calendar.google.com）
      id: "06bbd43d8dcd0e90d41c0be70d55c1960aa5966fb4ae77640b96f34c1bab4dbf@group.calendar.google.com",
      // Google Calendar APIのキー。公開されるので、必ずサイトのURLだけに制限する（READMEを参照）
      apiKey: "AIzaSyBxQkdPaaZUhUjGVoO8LLr-xy3GsOnxj1w",
      // タイトルがこの言葉で始まり、時刻が入っている予定を「オープン」とみなす
      openTitlePrefix: "オープン",
    },
    // カレンダーIDとAPIキーの両方が入るまで使う、仮の営業日時（日本時間）
    // weekday: 0=日 1=月 2=火 3=水 4=木 5=金 6=土
    provisionalHours: [
      { weekday: 5, start: "16:00", end: "18:00" },
      { weekday: 6, start: "9:00", end: "12:00" },
    ],

    // --- 基本情報 ---------------------------------------------------------
    founded: "2026年11月1日",
    hoursText: "金曜 16:00〜18:00、土曜 9:00〜12:00",

    // --- 連絡先 -----------------------------------------------------------
    email: "yamaguchi.otameshi@gmail.com",
    // お問い合わせのGoogleフォーム（回答者用のURL。末尾は /viewform）
    contactFormUrl:
      "https://docs.google.com/forms/d/e/1FAIpQLSf9qe5i17y4o64H6oB2pBAWYCiO3hvIrMAR8IXQQ2tc6NJAAQ/viewform",
    address: "山口県山口市米屋町2-4",

    // --- 文章 -------------------------------------------------------------
    intro:
      "山口おためし研究所は、山口市中心商店街を拠点に、まちの中で小さな実験をくり返しながら、ものづくりや学びの場をひらいていく研究所です。",
    philosophy:
      "山口おためし研究所は、山口市における中学校の部活動の地域展開の過程で生まれた活動です。山口市周辺の中学生およそ20名の研究員が、木工やロボット製作などをはじめとした広範なものづくりを展開しています。\n" +
      "名前にある「おためし」は、完成させることよりも、まず手を動かしてみることを大切にするための合言葉です。やってみてわかったことを、他のひとに手渡していきます。",
  };
})();
