export const districts = [
  ["Док №7", "Казна +3 за победу"],
  ["Север", "Участникам +5 XP за победу"],
  ["Ядро", "Фракции +10 XP за победу"],
  ["Завод", "Казна +2 за победу"],
  ["Архив", "Участникам +8 XP за победу"],
  ["Маяк", "Фракции +15 XP за победу"],
];
function leader(points) {
  const max = Math.max(...points);
  return points.filter((x) => x === max).length === 1
    ? points.indexOf(max)
    : -1;
}
function note(m, text) {
  m.news = [text, ...(m.news || [])].slice(0, 8);
}
export function cityTurn(
  world,
  m,
  stats,
  action,
  config = {},
  now = Date.now(),
) {
  const { members, teams } = world,
    t = m.team,
    g = teams[t],
    day = Math.floor(now / 86400000),
    week = Math.floor((day + 3) / 7),
    hour = Math.floor(now / 3600000);
  let c = world.city;
  if (c) {
    const hours = Math.max(
      0,
      Math.min(hour, ((c.week + 1) * 7 - 3) * 24) - c.hour,
    );
    for (const i of c.owners) if (i >= 0) teams[i].fund += hours * 2;
    c.hour = hour;
  }
  if (!c || week !== c.week) {
    const totals = teams.map(
      (_, i) => c?.owners.filter((x) => x === i).length || 0,
    );
    const winner = leader(totals);
    if (winner >= 0) teams[winner].fund += 250;
    c = world.city = {
      hour,
      week,
      winner,
      totals,
      points: districts.map(() => [0, 0, 0]),
      owners: districts.map(() => -1),
      wins: [0, 0, 0],
    };
  }
  const slot = Math.floor(now / 1800000);
  if (c.event?.slot !== slot)
    c.event = {
      slot,
      kind: Math.floor(Math.random() * 6),
      end: slot * 1800000 + 900000,
      zone: Math.floor(Math.random() * 6),
    };
  const event = c.event;
  const live = now < event.end ? event.kind : -1;
  c.buildings ??= districts.map(() => [0, 0, 0]);
  if (action?.type === "build") {
    const i = m.district,
      r = c.buildings[i]?.[t];
    if (
      c.owners[i] !== t ||
      r !== action.rank ||
      r >= 3 ||
      g.fund < 40 * (r + 1)
    )
      throw Error("Проверьте контроль района, уровень и казну");
    g.fund -= 40 * (r + 1);
    c.buildings[i][t]++;
  }
  if (!m.seen || now - m.seen >= 10000) m.seen = now;
  m.contacts ??= [];
  m.district ??= 0;
  if (m.day !== day) {
    m.day = day;
    m.today = 0;
    m.types = [];
    m.records = 0;
    m.clean = 0;
  }
  if (m.week !== week) {
    m.week = week;
    m.weekly = 0;
  }
  const owns = (i) => c.owners[i] === t;
  const bonus = [
    (owns(0) ? 3 : 0) + (owns(3) ? 2 : 0),
    (owns(1) ? 5 : 0) + (owns(4) ? 8 : 0),
    (owns(2) ? 10 : 0) + (owns(5) ? 15 : 0),
  ];
  const before = [
    m.today,
    m.types.length,
    m.records,
    m.weekly,
    c.wins[t],
    m.clean,
  ];
  if (m.enrolled)
    stats.forEach((s, i) => {
      const old = m.stats[i],
        n = s.wins - old.wins;
      if (n <= 0) return;
      if (n > 200) return;
      m.today += n;
      m.weekly += n;
      c.wins[t] += n;
      if (!m.types.includes(i)) m.types.push(i);
      if (action?.type === "win" && action.game === i && action.clean === true)
        m.clean++;
      if (s.best && old.best && s.best < old.best) m.records++;
      if (s.best && (!old.best || s.best < old.best)) {
        const top = members
          .filter((a) => a.stats[i].best)
          .sort((a, b) => a.stats[i].best - b.stats[i].best)[0];
        if (top && top !== m && top.stats[i].best > s.best)
          note(top, m.login + " побил ваш рекорд в игре №" + (i + 1));
      }
      c.points[m.district][t] +=
        n * (live === 2 && m.district === event.zone ? 2 : 1);
      c.flash = { zone: m.district, team: t, time: now };
      g.fund +=
        n *
        ((live === 0 ? 10 : 0) +
          (owns(m.district) ? c.buildings[m.district][t] * 4 : 0));
      if (live === 1) m.xp += n * 25;
      if (live === 3 && c.wins[t] >= 20 && !c.opened?.[t]) {
        c.opened ??= {};
        c.opened[t] = true;
        g.fund += 150;
      }
      g.fund += n * (bonus[0] + (config.extra || 0));
      m.xp += n * bonus[1];
      g.xp += n * bonus[2];
    });
  m.enrolled = true;
  c.owners = c.points.map(leader);
  const current = [
    m.today,
    m.types.length,
    m.records,
    m.weekly,
    c.wins[t],
    m.clean,
  ];
  const tasks = [
    "Одержать 3 победы",
    "Победить в двух разных играх",
    "Улучшить своё время",
    "Одержать 15 побед",
    "Вместе одержать 50 побед",
    "Три победы без подсказок",
  ].map((label, i) => {
    const goal = [3, 2, 1, 15, 50, 3][i],
      reward = [50, 60, 100, 250, 500, 80][i],
      done = current[i] >= goal;
    if (done && before[i] < goal) {
      if (i === 4) g.fund += reward;
      else {
        m.rewards = (m.rewards || 0) + reward;
        note(m, label + " · +" + reward + " DC");
      }
    }
    return {
      label: i === 5 && !done ? "Секрет • без помощи системы" : label,
      goal,
      reward,
      done,
      count: current[i],
    };
  });
  let dm = [];
  if (action?.type === "district") {
    if (!Number.isInteger(action.index) || !districts[action.index])
      throw Error("Выберите район");
    m.district = action.index;
  }
  if (["friend", "dm"].includes(action?.type)) {
    const a = members.find((x) => x.id === action.id);
    if (!a || a === m) throw Error("Выберите игрока");
    if (action.type === "friend") {
      if (action.add && !m.contacts.includes(a.id)) {
        m.contacts.push(a.id);
        note(a, m.login + " добавил вас в друзья");
      }
      if (!action.add) m.contacts = m.contacts.filter((id) => id !== a.id);
    } else dm = [[m.id, a.id].sort((a, b) => a - b).join(":")];
  }
  for (const a of members)
    if (a !== m) dm.push([m.id, a.id].sort((a, b) => a - b).join(":"));
  return {
    city: c,
    event: live >= 0 ? event : null,
    tasks,
    dm,
    contacts: m.contacts,
    news: m.news || [],
    rewards: m.rewards || 0,
    now,
    config,
  };
}
