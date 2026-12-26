const prefix = "darknet.account.";
export function browserProfiles() {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(prefix))
    .map((k) => k.slice(prefix.length))
    .sort();
}
export function browserSignIn(login: string, create: boolean) {
  if (!/^[a-z0-9_.-]{3,24}$/.test(login)) throw Error("Проверьте логин");
  const key = prefix + login,
    stored = JSON.parse(localStorage.getItem(key) ?? "null");
  if (create && stored) throw Error("Этот логин уже занят");
  if (!create && !stored) throw Error("Профиль не найден");
  if (stored) return stored.data;
  const first = !Object.keys(localStorage).some((k) => k.startsWith(prefix));
  const data = first ? localStorage.darknet || "{}" : "{}";
  localStorage.setItem(key, JSON.stringify({ data }));
  return data;
}
export function browserSave(login: string, data: string) {
  const key = prefix + login,
    account = JSON.parse(localStorage.getItem(key) ?? "null");
  if (!account) throw Error("Аккаунт не найден");
  localStorage.setItem(key, JSON.stringify({ ...account, data }));
}
