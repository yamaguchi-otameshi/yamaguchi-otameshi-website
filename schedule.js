// 予定データの取得と、営業中かどうかの判定。画面には触らない。
// 営業表示と予定表は、必ずここで作った同じ予定の配列を使う。
(function () {
  const HOUR = 3600000;
  const DAY = 24 * HOUR;
  const JST = 9 * HOUR; // 日本時間は夏時間がないので固定でよい
  const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

  // 見る人の端末の時間帯に関係なく、日本時間の年月日時分に分解する
  function jst(ms) {
    const d = new Date(ms + JST);
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth(),
      day: d.getUTCDate(),
      weekday: d.getUTCDay(),
      time: `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, "0")}`,
    };
  }

  const fromJst = (year, month, day) => Date.UTC(year, month, day) - JST;

  const formatDay = (ms) => {
    const d = jst(ms);
    return `${d.month + 1}月${d.day}日（${WEEKDAYS[d.weekday]}）`;
  };

  // 先月の初めから6か月先の月末まで
  function rangeAround(now) {
    const { year, month } = jst(now);
    return { from: fromJst(year, month - 1, 1), to: fromJst(year, month + 7, 1) };
  }

  function provisionalEvents(hours, { from, to }) {
    const offset = (hhmm) => {
      const [h, m] = hhmm.split(":").map(Number);
      return h * HOUR + m * 60000;
    };
    const events = [];
    for (let day = from; day < to; day += DAY) {
      for (const h of hours) {
        if (jst(day).weekday !== h.weekday) continue;
        events.push({
          title: "オープン",
          start: day + offset(h.start),
          end: day + offset(h.end),
          allDay: false,
          isOpen: true,
        });
      }
    }
    return events;
  }

  function parseGoogleEvent(item, openTitlePrefix) {
    const allDay = Boolean(item.start.date);
    const at = (t) => Date.parse(allDay ? `${t.date}T00:00:00+09:00` : t.dateTime);
    const title = item.summary ?? "予定あり";
    return {
      title,
      start: at(item.start),
      end: at(item.end),
      allDay,
      isOpen: !allDay && title.startsWith(openTitlePrefix),
    };
  }

  async function fetchGoogleEvents({ id, apiKey, openTitlePrefix }, { from, to }) {
    const events = [];
    let pageToken = "";
    do {
      const query = new URLSearchParams({
        key: apiKey,
        singleEvents: "true",
        orderBy: "startTime",
        timeMin: new Date(from).toISOString(),
        timeMax: new Date(to).toISOString(),
        maxResults: "2500",
      });
      if (pageToken) query.set("pageToken", pageToken);
      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(id)}/events?${query}`
      );
      if (!res.ok) throw new Error(`Google Calendar API: HTTP ${res.status}`);
      const body = await res.json();
      events.push(...body.items.map((item) => parseGoogleEvent(item, openTitlePrefix)));
      pageToken = body.nextPageToken;
    } while (pageToken);
    return events;
  }

  // 開始時刻ちょうどから開き、終了時刻ちょうどに閉まる
  function statusAt(events, now) {
    const openings = events.filter((e) => e.isOpen).sort((a, b) => a.start - b.start);
    return {
      current: openings.find((e) => e.start <= now && now < e.end) ?? null,
      next: openings.find((e) => e.start > now) ?? null,
    };
  }

  // これからの開所。いま開いている回も含む
  const upcomingOpenings = (events, now, count) =>
    events
      .filter((e) => e.isOpen && e.end > now)
      .sort((a, b) => a.start - b.start)
      .slice(0, count);

  const eventsOnDay = (events, dayStart) =>
    events.filter((e) => e.start < dayStart + DAY && e.end > dayStart);

  // 月曜始まり。前後の月にあたるマスは null
  function monthWeeks(year, month) {
    const first = fromJst(year, month, 1);
    const count = Math.round((fromJst(year, month + 1, 1) - first) / DAY);
    const cells = Array((jst(first).weekday + 6) % 7).fill(null);
    for (let i = 0; i < count; i++) cells.push(first + i * DAY);
    while (cells.length % 7) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  }

  globalThis.OtameshiSchedule = {
    jst,
    formatDay,
    rangeAround,
    provisionalEvents,
    parseGoogleEvent,
    fetchGoogleEvents,
    statusAt,
    upcomingOpenings,
    eventsOnDay,
    monthWeeks,
  };
})();
