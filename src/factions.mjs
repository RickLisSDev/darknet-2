import { life } from "./life.mjs";
import { arena } from "./arena.mjs";
import { chat } from "./chat.mjs";
import { cityTurn } from "./city.mjs";
export const factions = [
  { name: "Вега", color: "#55edcc", motto: "Навигаторы порта" },
  { name: "Пульсар", color: "#ffb35d", motto: "Инженеры орбиты" },
  { name: "Зенит", color: "#bca0ff", motto: "Разведчики высот" },
];
export const upgrades = [
  { name: "Генератор", effect: "+5 кредитов в казну за победу", price: 50 },
  { name: "Академия", effect: "+10 опыта участнику за победу", price: 40 },
  { name: "Штаб", effect: "+15 опыта фракции за победу", price: 60 },
];
export function newWorld() {
  return {
    teams: factions.map(() => ({
      fund: 0,
      xp: 0,
      levels: [0, 0, 0],
      history: [],
    })),
    members: [],
    messages: [],
  };
}
export const level = (xp, unit) => 1 + Math.floor(xp / unit);
export function channels(team) {
  return [
    "team" + team,
    "global",
    ...[0, 1, 2]
      .filter((i) => i !== team)
      .map((i) => "pair" + Math.min(i, team) + Math.max(i, team)),
  ];
}
function valid(value, max) {
  return Number.isSafeInteger(value) && value >= 0 && value <= max;
}
function check(ok, message = "Некорректный запрос") {
  if (!ok) throw Error(message);
}
// The caller commits the entire snapshot only after this function succeeds.
export function transact(world, request, config = {}, now = Date.now()) {
  const { token, login, team, stats, action } = request;
  check(
    typeof token === "string" &&
      /^[a-f0-9-]{36}$/.test(token) &&
      typeof login === "string" &&
      /^[a-z0-9_.-]{3,24}$/i.test(login) &&
      valid(team, 2),
  );
  check(
    Array.isArray(stats) &&
      stats.length === 17 &&
      stats.every(
        (s) =>
          valid(s.wins, 10000000) && valid(s.best, 1e9) && valid(s.score, 1e10),
      ),
  );
  let member = world.members.find((m) => m.token === token);
  if (!member) {
    const id = world.members.length + 1;
    member = {
      id,
      token,
      login,
      team,
      xp: 0,
      wins: 0,
      stats: stats.map(() => ({ wins: 0, best: 0, score: 0 })),
    };
    world.members.push(member);
  }
  check(
    member.team === team && member.login === login,
    "Этот профиль уже состоит в другой группировке",
  );
  if (config.release !== undefined && member.enrolled) {
    const elapsed = Math.max(
      0,
      now - (member.lastWinSync ?? member.seen ?? now),
    );
    const allowance = Math.min(5000, (member.allowance ?? 30) + elapsed / 2000);
    const wins = stats.reduce(
      (n, s, i) => n + Math.max(0, s.wins - member.stats[i].wins),
      0,
    );
    check(
      wins <= allowance,
      "Слишком быстрый рост побед. Повторите синхронизацию позже.",
    );
    if (wins || !member.lastWinSync) {
      member.allowance = allowance - wins;
      member.lastWinSync = now;
    }
  }
  if (Array.isArray(request.showcase))
    member.showcase = request.showcase
      .filter((v) => typeof v === "string" && v.length <= 80)
      .slice(-4);
  const extra = cityTurn(world, member, stats, action, config, now);
  if (valid(request.avatar, 5)) member.avatar = request.avatar;
  if (valid(request.badges, 10000)) member.badges = request.badges;
  if (valid(request.frame, 2)) member.frame = request.frame;
  const group = world.teams[team];
  const [generator, academy, headquarters] = group.levels;
  stats.forEach((s, i) => {
    const previous = member.stats[i],
      delta = Math.max(0, s.wins - previous.wins);
    previous.wins += delta;
    if (s.wins && s.best && (!previous.best || previous.best > s.best))
      previous.best = s.best;
    previous.score = Math.max(s.score, previous.score);
    member.wins += delta;
    member.xp += delta * (25 + 10 * academy);
    group.xp += delta * (25 + 15 * headquarters);
    group.fund += delta * (10 + 5 * generator);
  });
  const lifestyle = life(world, member, action, now, config);
  extra.config = { ...config };
  delete extra.config.stations;
  const allowed = channels(team).concat(extra.dm);
  const social = chat(world, member, action, allowed, now),
    rooms = arena(world, member, action, now);
  if (action?.type === "buy") {
    const { index, rank } = action;
    check(
      valid(index, 2) && valid(rank, 2) && group.levels[index] === rank,
      "Улучшение уже куплено. Обновите данные.",
    );
    const item = upgrades[index],
      cost = item.price * (rank + 1);
    check(group.fund >= cost, "Недостаточно средств в казне");
    group.fund -= cost;
    group.levels[index]++;
    group.history.unshift({
      id: member.id,
      index,
      rank: rank + 1,
      cost,
      time: Date.now(),
    });
  } else if (action?.type === "send" || action?.type === "dm") {
    const channel = action.type === "dm" ? extra.dm[0] : action.channel,
      text = action.text;
    check(
      allowed.includes(channel) &&
        typeof text === "string" &&
        text.trim() &&
        text.length <= 400,
      "Проверьте канал и текст сообщения",
    );
    if (channel.includes(":")) {
      const a = world.members.find(
        (x) => x.id !== member.id && channel.split(":").includes(String(x.id)),
      );
      a.news = ["Личное сообщение от " + login, ...(a.news || [])].slice(0, 8);
    }
    const messages = world.messages.filter((m) => m.channel === channel);
    if (messages.length >= 100)
      world.messages.splice(world.messages.indexOf(messages[0]), 1);
    const reply = messages.find((x) => x.uid === action.reply);
    const disk = action.disk;
    if (disk) {
      check(
        channel.includes(":") &&
          disk.format === "darknet-disk" &&
          JSON.stringify(disk).length <= 180000,
        "Только личные сообщения и дискеты до 180 КБ",
      );
      const attachments = world.messages.filter((x) => x.disk);
      if (attachments.length >= 10) delete attachments[0].disk;
    }
    if (channel.startsWith("g") && channel !== "global") {
      const group = social.groups.find((g) => g.channel === channel);
      for (const player of world.members)
        if (player !== member && group?.ids.includes(player.id))
          player.news = [
            "DARKCHAT · " + group.title + " · " + member.login,
            ...(player.news || []),
          ].slice(0, 8);
    }
    member.typing = null;
    world.messages.push({
      uid: (world.msgSeq = (world.msgSeq || 0) + 1),
      replyId: reply?.uid,
      reply: reply?.text.slice(0, 90),
      disk,
      channel,
      text: text.trim(),
      time: Date.now(),
      id: member.id,
    });
  } else
    check(
      !action ||
        [
          "life",
          "friend",
          "district",
          "win",
          "arena",
          "chat",
          "group",
          "build",
        ].includes(action.type),
    );
  if (request.brief)
    return {
      me: member.id,
      teams: world.teams.map((t) => ({ levels: t.levels })),
      members: [],
      messages: [],
      home: lifestyle.home,
      radio: lifestyle.radio,
      config: extra.config,
      rewards: extra.rewards,
      event: extra.event,
      now,
      news: extra.news,
    };
  return {
    me: member.id,
    ...social,
    ...lifestyle,
    rooms,
    ...extra,
    dm: undefined,
    teams: world.teams.map((g, i) => (i === team ? g : { xp: g.xp })),
    members: world.members.map(
      ({
        token,
        contacts,
        news,
        rewards,
        types,
        read,
        typing,
        home,
        ...publicData
      }) => ({
        ...publicData,
        flat: {
          level: home.level,
          sign: home.sign,
          items: home.items.filter((x) => x.pos !== null || x.equipped),
        },
      }),
    ),
    messages: world.messages.filter((m) => allowed.includes(m.channel)),
  };
}

export { districts } from "./city.mjs";
