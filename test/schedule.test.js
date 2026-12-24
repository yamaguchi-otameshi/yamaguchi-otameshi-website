const test = require("node:test");
const assert = require("node:assert/strict");
require("../schedule.js");
const S = globalThis.OtameshiSchedule;

const at = (text) => Date.parse(`${text}+09:00`);
const hours = [{ weekday: 6, start: "13:00", end: "17:00" }];
const sample = S.provisionalEvents(hours, S.rangeAround(at("2026-12-24T10:00:00")));

test("開始ちょうどに開き、終了ちょうどに閉まる", () => {
  const isOpen = (t) => Boolean(S.statusAt(sample, at(t)).current);
  assert.equal(isOpen("2026-12-26T12:59:59"), false);
  assert.equal(isOpen("2026-12-26T13:00:00"), true);
  assert.equal(isOpen("2026-12-26T16:59:59"), true);
  assert.equal(isOpen("2026-12-26T17:00:00"), false);
  assert.equal(isOpen("2026-12-24T14:00:00"), false);
});

test("次のオープンは、予定表に出るのと同じ予定から選ぶ", () => {
  const { next } = S.statusAt(sample, at("2026-12-24T10:00:00"));
  assert.equal(S.formatDay(next.start), "12月26日（土）");
  assert.deepEqual(S.eventsOnDay(sample, at("2026-12-26T00:00:00")), [next]);
});

test("閉店後は翌週、年をまたいでも次のオープンを出す", () => {
  const { next } = S.statusAt(sample, at("2026-12-26T17:00:00"));
  assert.equal(S.formatDay(next.start), "1月2日（土）");
});

test("オープンの予定がなければ、次は未定になる", () => {
  assert.deepEqual(S.statusAt([], at("2026-12-26T14:00:00")), { current: null, next: null });
});

test("これからの開所は、いま開いている回から順に出し、時刻は予定ごとに違ってよい", () => {
  const open = (start, end) => ({ title: "オープン", start: at(start), end: at(end), allDay: false, isOpen: true });
  const winter = open("2026-12-25T09:00:00", "2026-12-25T12:00:00");
  const usual = open("2027-01-08T16:00:00", "2027-01-08T18:00:00");
  const workshop = { ...open("2026-12-26T09:00:00", "2026-12-26T12:00:00"), isOpen: false };
  const events = [usual, workshop, winter];
  assert.deepEqual(S.upcomingOpenings(events, at("2026-12-25T10:00:00"), 3), [winter, usual]);
  assert.deepEqual(S.upcomingOpenings(events, at("2026-12-25T12:00:00"), 3), [usual]);
  assert.deepEqual(S.upcomingOpenings(events, at("2026-12-24T00:00:00"), 1), [winter]);
});

test("Googleの予定は、時刻つきで決めた言葉から始まるものだけをオープンとする", () => {
  const parse = (item) => S.parseGoogleEvent(item, "オープン");
  const timed = { start: { dateTime: "2026-12-26T04:00:00Z" }, end: { dateTime: "2026-12-26T17:00:00+09:00" } };
  const open = parse({ summary: "オープン日", ...timed });
  assert.equal(open.isOpen, true);
  assert.equal(open.start, at("2026-12-26T13:00:00"));
  assert.equal(parse({ summary: "はんだづけ教室", ...timed }).isOpen, false);
  assert.equal(parse(timed).title, "予定あり");
  const allDay = parse({ summary: "オープン", start: { date: "2026-12-26" }, end: { date: "2026-12-27" } });
  assert.equal(allDay.isOpen, false);
  assert.equal(S.eventsOnDay([allDay], at("2026-12-26T00:00:00")).length, 1);
  assert.equal(S.eventsOnDay([allDay], at("2026-12-27T00:00:00")).length, 0);
});

test("月のマスは月曜始まりで、日数と曜日が合う", () => {
  const december = S.monthWeeks(2026, 11);
  assert.equal(december[0][0], null);
  assert.equal(december[0][1], at("2026-12-01T00:00:00"));
  assert.equal(december.flat().filter((d) => d !== null).length, 31);
  assert.ok(december.every((week) => week.length === 7));
});
