export function rewardText(credits: number, days: number, zh: boolean, xp = 0) {
  const parts: string[] = [];
  if (xp > 0) parts.push(xp + ' XP');
  if (credits > 0) parts.push(credits + (zh ? ' AI 积分' : credits === 1 ? ' AI credit' : ' AI credits'));
  if (days > 0) parts.push(days + (zh ? ' 天会员' : days === 1 ? ' Premium day' : ' Premium days'));
  return parts.join(' + ');
}
