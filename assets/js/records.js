(() => {
  "use strict";

  const key = "n0moretosay-journal-v1";
  const habitForm = document.querySelector("#habit-form");
  const eventForm = document.querySelector("#event-form");
  const habitList = document.querySelector("#habit-list");
  const eventList = document.querySelector("#event-list");
  const status = document.querySelector("#storage-status");
  const dayMs = 86400000;
  let renderedDay;

  function dateKey(date = new Date()) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return [date.getFullYear(), month, day].join("-");
  }

  function readRecords() {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : { habits: [], events: [] };
  }

  function update(edit) {
    try {
      const records = readRecords();
      edit(records);
      localStorage.setItem(key, JSON.stringify(records));
      refresh();
      return true;
    } catch {
      status.textContent = "保存失败。请检查浏览器的站点存储设置。";
      return false;
    }
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function button(text, action, className) {
    const node = element("button", text, className);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }

  function renderHabits(habits, today) {
    habitList.replaceChildren();
    if (!habits.length) {
      habitList.append(element("li", "还没有打卡项目。", "muted empty"));
    }
    for (const habit of habits) {
      const done = habit.dates.includes(today);
      const item = element("li", "", "row");
      const info = element("div");
      const actions = element("div", "", "actions");
      const history = element("details");
      history.append(element("summary", "已打卡 " + habit.dates.length + " 天"));
      if (habit.dates.length) {
        const dates = element("ul", "", "dates");
        for (const date of [...habit.dates].sort().reverse()) {
          dates.append(element("li", date));
        }
        history.append(dates);
      } else {
        history.append(element("p", "暂无历史记录。", "muted"));
      }
      info.append(element("strong", habit.name), history);
      const toggle = button("今日打卡", () => {
        const day = dateKey();
        update(records => {
          const current = records.habits.find(entry => entry.id === habit.id);
          if (current) {
            current.dates = current.dates.includes(day)
              ? current.dates.filter(date => date !== day)
              : [...current.dates, day];
          }
        });
      }, done ? "checked" : "");
      toggle.setAttribute("aria-pressed", String(done));
      toggle.title = done ? "点击撤销今日打卡" : "点击记录今日打卡";
      const remove = button("删除", () => {
        if (window.confirm("删除「" + habit.name + "」及其全部打卡记录？")) {
          update(records => {
            records.habits = records.habits.filter(entry => entry.id !== habit.id);
          });
        }
      }, "quiet");
      actions.append(toggle, remove);
      item.append(info, actions);
      habitList.append(item);
    }
  }

  function renderEvents(events, today) {
    eventList.replaceChildren();
    if (!events.length) {
      eventList.append(element("li", "还没有倒计时。", "muted empty"));
    }
    const sorted = [...events].sort((first, second) => {
      const firstPast = Number(first.date < today);
      const secondPast = Number(second.date < today);
      return firstPast - secondPast || first.date.localeCompare(second.date);
    });
    for (const event of sorted) {
      const item = element("li", "", "row");
      const info = element("div");
      const time = element("time", event.date);
      time.dateTime = event.date;
      const days = (Date.parse(event.date) - Date.parse(today)) / dayMs;
      let remaining = "就是今天";
      if (days > 0) remaining = "还有 " + days + " 天";
      if (days < 0) remaining = "已过去 " + Math.abs(days) + " 天";
      const actions = element("div", "", "actions");
      actions.append(element("strong", remaining, "remaining"));
      actions.append(button("删除", () => {
        update(records => {
          records.events = records.events.filter(entry => entry.id !== event.id);
        });
      }, "quiet"));
      info.append(element("strong", event.name), time);
      item.append(info, actions);
      eventList.append(item);
    }
  }

  function refresh() {
    try {
      const records = readRecords();
      const today = dateKey();
      renderHabits(records.habits, today);
      renderEvents(records.events, today);
      renderedDay = today;
      status.textContent = "打卡和倒计时保存在此浏览器。";
    } catch {
      status.textContent = "无法读取此浏览器中的打卡和倒计时记录。";
    }
  }

  habitForm.addEventListener("submit", event => {
    event.preventDefault();
    const name = new FormData(habitForm).get("habit").trim();
    if (!name) return;
    if (update(records => {
      records.habits.push({ id: crypto.randomUUID(), name, dates: [] });
    })) habitForm.reset();
  });

  eventForm.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(eventForm);
    const name = data.get("event").trim();
    const date = data.get("date");
    if (!name || !date) return;
    if (update(records => {
      records.events.push({ id: crypto.randomUUID(), name, date });
    })) eventForm.reset();
  });

  function checkDate() {
    if (renderedDay !== dateKey()) refresh();
  }

  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) refresh();
  });
  document.addEventListener("visibilitychange", checkDate);
  window.setInterval(checkDate, 30000);
  refresh();
})();
