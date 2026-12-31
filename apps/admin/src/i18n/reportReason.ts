const reasons = new Map([
  ['incorrect', ['Incorrect content', '内容有误']],
  ['inappropriate', ['Inappropriate content', '不当内容']],
  ['personal-info', ['Personal information', '涉及个人信息']],
  ['copyright', ['Copyright', '版权问题']],
  ['spam', ['Spam', '垃圾信息']],
  ['other', ['Other', '其他']],
]);

export function reportReason(code: string, zh: boolean) {
  return reasons.get(code)?.[zh ? 1 : 0] ?? code;
}
