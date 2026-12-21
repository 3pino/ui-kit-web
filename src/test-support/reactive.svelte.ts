// 試験から、部品に渡す props を後から変えるための、反応する入れ物
export function reactive<T extends object>(initial: T): T {
  const s = $state(initial);
  return s;
}
