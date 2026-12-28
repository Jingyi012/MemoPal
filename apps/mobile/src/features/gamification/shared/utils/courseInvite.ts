export function courseInvite(origin: string | undefined, id: string | undefined, ratio: string, zh: boolean) {
  if (!origin || !/^https:\/\/[a-z0-9.-]+\/?$/i.test(origin) || !id || !/^[a-zA-Z0-9_-]{1,64}$/.test(id)) return;
  const url = origin.replace(/\/$/, '') + '/course.html?id=' + id;
  const message = zh ? `我在 MemoPal 得了 ${ratio}！一起挑战这门课吧！`
    : `I scored ${ratio} on MemoPal! Try this course with me!`;
  return { url, caption: message + '\n' + url };
}
