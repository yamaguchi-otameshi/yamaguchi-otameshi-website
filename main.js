(function () {
  const config = globalThis.OTAMESHI_CONFIG;
  const S = globalThis.OtameshiSchedule;
  const $ = (id) => document.getElementById(id);

  function el(tag, className, ...children) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...children);
    return node;
  }

  // 設定の値を表示する。仮の値には印を付ける
  function show(node, setting) {
    if (setting?.provisional) {
      node.append(el("span", "provisional", setting.value), el("span", "provisional-mark", "［仮］"));
    } else {
      node.append(setting ?? "準備中");
    }
    return node;
  }

  // ---- 文章・連絡先 ----
  show($("intro"), config.intro);
  show($("philosophy"), config.philosophy);
  show($("address"), config.address);
  show($("founded"), config.founded);
  show($("info-address"), config.address);

  // ---- お問い合わせ（Googleフォームを埋め込む） ----
  const mail = el("a", "", config.email);
  mail.href = `mailto:${config.email}`;
  $("email").append(mail);
  $("contact-frame").src = `${config.contactFormUrl}?embedded=true`;
  $("contact-link").href = config.contactFormUrl;

  // ---- 予定と営業表示 ----
  const { calendar } = config;
  const isLive = Boolean(calendar.id && calendar.apiKey);

  // 手元での確認用: ?now=2026-12-26T14:00 で日本時間の現在時刻を差し替える
  const isLocal = ["localhost", "127.0.0.1", ""].includes(location.hostname);
  const fakeNow = isLocal ? new URLSearchParams(location.search).get("now") : null;
  const now = () => (fakeNow ? Date.parse(`${fakeNow}:00+09:00`) : Date.now());

  let events = null; // null は未取得、または取得失敗
  let failed = false;
  let shown = S.jst(now());

  function renderStatus() {
    const { current, next } = events ? S.statusAt(events, now()) : {};
    const mark = isLive ? "" : "［時間：仮］";
    let state, label, detail;
    if (!events) {
      state = "unknown";
      label = failed ? "予定を読み込めませんでした" : "予定を確認しています";
      detail = failed ? "お越しの前にお問い合わせください" : "";
    } else if (current) {
      state = "open";
      label = "いま、ひらいています";
      detail = `本日 ${S.jst(current.end).time}まで${mark} ふらっとどうぞ`;
    } else {
      state = "closed";
      label = "いまは閉まっています";
      detail = next
        ? `次のオープン：${S.formatDay(next.start)}${S.jst(next.start).time}〜${S.jst(next.end).time}${mark}`
        : "次のオープンは未定です";
    }
    $("status").dataset.state = state;
    // 読み上げが毎回走らないよう、変わったときだけ書き換える
    if ($("status-label").textContent !== label) $("status-label").textContent = label;
    if ($("status-detail").textContent !== detail) $("status-detail").textContent = detail;
  }

  // 基本情報の開所時間。時期によって変わるので、予定からこれからの3回分を出す
  function renderHours() {
    const openings = events ? S.upcomingOpenings(events, now(), 3) : [];
    $("hours-note").hidden = !openings.length;
    $("hours").replaceChildren(
      ...openings.map((e) => el("li", "", `${S.formatDay(e.start)} ${timeText(e)}`))
    );
  }

  const timeText = (e) => (e.allDay ? "終日" : `${S.jst(e.start).time}〜${S.jst(e.end).time}`);

  function renderMonth() {
    const { year, month } = shown;
    $("month-title").textContent = `${year}年 ${month + 1}月`;
    const range = S.rangeAround(now());
    const index = year * 12 + month;
    const first = S.jst(range.from);
    const last = S.jst(range.to - 1);
    $("prev-month").disabled = index <= first.year * 12 + first.month;
    $("next-month").disabled = index >= last.year * 12 + last.month;

    const today = S.jst(now());
    const rows = [];
    const list = [];
    for (const week of S.monthWeeks(year, month)) {
      const row = el("tr");
      for (const day of week) {
        if (day === null) {
          row.append(el("td", "outside"));
          continue;
        }
        const d = S.jst(day);
        const cell = el("td", "", el("span", "day", String(d.day)));
        if (d.weekday === 6) cell.classList.add("saturday");
        if (d.weekday === 0) cell.classList.add("sunday");
        if (d.year === today.year && d.month === today.month && d.day === today.day) {
          cell.setAttribute("aria-current", "date");
        }
        for (const e of S.eventsOnDay(events ?? [], day)) {
          const kind = e.isOpen ? "open" : "event";
          const text = el("span", "chip-text", el("span", "", e.title));
          if (!e.allDay) text.append(" ", el("span", "chip-time", timeText(e)));
          cell.append(el("span", `chip ${kind}`, text));
          list.push(
            el("li", kind, el("span", "list-day", S.formatDay(day)), el("span", "", `${timeText(e)} ${e.title}`))
          );
        }
        row.append(cell);
      }
      rows.push(row);
    }
    $("month-body").replaceChildren(...rows);
    $("month-list").replaceChildren(...list);

    let note = "";
    if (failed) note = "予定を読み込めませんでした。時間をおいて開き直してください。";
    else if (!events) note = "予定を読み込んでいます。";
    else if (!isLive) note = "この予定は仮のものです。Googleカレンダーにはまだつながっていません。";
    else if (!list.length) note = "この月の予定はまだありません。";
    $("month-note").textContent = note;
    $("month-note").hidden = !note;
  }

  function moveMonth(step) {
    const index = shown.year * 12 + shown.month + step;
    shown = { year: Math.floor(index / 12), month: index % 12 };
    renderMonth();
  }
  $("prev-month").addEventListener("click", () => moveMonth(-1));
  $("next-month").addEventListener("click", () => moveMonth(1));

  if (calendar.id) {
    const id = encodeURIComponent(calendar.id);
    $("calendar-add").href = `https://calendar.google.com/calendar/render?cid=${id}`;
    $("calendar-open").href = `https://calendar.google.com/calendar/embed?src=${id}&ctz=Asia%2FTokyo`;
    $("calendar-links").hidden = false;
  }

  async function load() {
    const range = S.rangeAround(now());
    try {
      events = isLive
        ? await S.fetchGoogleEvents(calendar, range)
        : S.provisionalEvents(config.provisionalHours, range);
      failed = false;
    } catch (error) {
      console.error(error);
      // 古い予定で「ひらいています」と出さないよう、失敗したら予定を捨てる
      events = null;
      failed = true;
    }
    renderStatus();
    renderHours();
    renderMonth();
  }

  renderStatus();
  renderMonth();
  load();
  setInterval(renderStatus, 15 * 1000);
  setInterval(load, 10 * 60 * 1000);
})();
