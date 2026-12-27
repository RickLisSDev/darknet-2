export function chat(w, m, a, allowed, now) {
  const groups = (w.groups ??= []);
  if (a?.type === "group") {
    if (
      !Array.isArray(a.ids) ||
      a.ids.length > 30 ||
      typeof a.title !== "string" ||
      !a.title.trim() ||
      a.title.length > 32 ||
      groups.filter((g) => g.owner === m.id).length >= 15
    )
      throw Error("Проверьте название и участников группы");
    const ids = [...new Set([m.id, ...a.ids])];
    if (ids.length < 2 || ids.some((i) => !w.members.some((x) => x.id === i)))
      throw Error("Выберите собеседников");
    groups.push({
      owner: m.id,
      ids,
      title: a.title.trim(),
      channel: "g" + groups.length,
    });
  }
  const mine = groups.filter((g) => g.ids.includes(m.id));
  allowed.push(...mine.map((g) => g.channel));
  for (const v of w.messages) v.uid ??= w.msgSeq = (w.msgSeq || 0) + 1;
  m.read ??= {};
  if (a?.type === "chat") {
    const { channel, op, uid, emoji } = a;
    if (!allowed.includes(channel)) throw Error("Нет доступа к каналу");
    const msgs = w.messages.filter((x) => x.channel === channel);
    if (op === "typing") m.typing = { channel, until: now + 3500 };
    else if (op === "read") m.read[channel] = msgs.at(-1)?.uid || 0;
    else {
      const v = msgs.find((x) => x.uid === uid);
      if (!v) throw Error("Сообщение не найдено");
      if (op === "pin") {
        if (!v.pin) for (const x of msgs) x.pin = false;
        v.pin = !v.pin;
      } else if (op === "react" && ["⚡", "❤", "👍", "😂"].includes(emoji)) {
        v.reactions ??= {};
        if (v.reactions[m.id] === emoji) delete v.reactions[m.id];
        else v.reactions[m.id] = emoji;
      } else throw Error("Действие недоступно");
    }
  }
  return {
    seen: Object.fromEntries(
      w.members
        .filter((x) => x !== m)
        .map((x) => {
          const c = [x.id, m.id].sort((a, b) => a - b).join(":");
          return [c, x.read?.[c] || 0];
        }),
    ),
    groups: mine,
    read: m.read,
    typing: w.members
      .filter(
        (x) =>
          x !== m &&
          x.typing?.until > now &&
          allowed.includes(x.typing.channel),
      )
      .map((x) => ({ id: x.id, channel: x.typing.channel })),
  };
}
