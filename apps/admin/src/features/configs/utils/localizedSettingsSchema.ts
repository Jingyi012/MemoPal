const messages: Record<string, string> = {
  'Authentication Login Methods': '登录方式',
  'Enable or disable each sign-in method exposed to clients': '设置客户端可用的登录方式。',
  'Email + Password': '邮箱和密码',
  'Allow users to sign in and register with email/password': '允许用户通过邮箱和密码注册及登录',
  'Allow users to sign in with Google': '允许通过 Google 登录',
  'Allow users to sign in with Facebook': '允许通过 Facebook 登录',
  'Privacy Policy Configuration': '隐私政策',
  'Configure privacy policy content shown in mobile settings': '编辑手机设置中显示的隐私政策。',
  'Policy Title': '政策标题',
  'Policy Sections': '政策章节',
  Section: '章节',
  Heading: '小标题',
  Body: '正文',
  'Help & FAQ Configuration': '帮助与常见问题',
  'Configure FAQ entries and support contact visibility in mobile app': '管理手机端常见问题和客服联系方式。',
  'FAQ Items': '常见问题',
  'FAQ Item': '问题',
  'English Question': '英文问题',
  'English Answer': '英文解答',
  'Chinese Question': '中文问题',
  'Chinese Answer': '中文解答',
  'Shown when the mobile app is using Simplified Chinese.': '用于简体中文界面。',
  'Support Contact': '客服联系方式',
  'Show Email Support Button': '显示邮件支持按钮',
  'Support Email': '客服邮箱',
  'Email Button Title': '邮件按钮标题',
  'Email Button Subtitle': '邮件按钮副标题',
  'Chinese Email Button Title': '邮件按钮中文标题',
  'Chinese Email Button Subtitle': '邮件按钮中文副标题',
  Provider: '服务提供方',
  Model: '模型名称',
  'API endpoint': 'API 地址',
  'API key (optional for local Ollama)': 'API 密钥（本地 Ollama 可选）',
  'Batch size': '每批请求数量',
  'Maximum concurrent requests': '最大并发请求数',
  'Timeout (seconds)': '超时（秒）',
  'OpenRouter maximum output tokens per batch': 'OpenRouter 每批最大输出 Token 数',
  'OpenRouter extended reasoning (slower; leave off for short stories)':
    'OpenRouter 深度推理（速度较慢，短故事建议关闭）',
  'Image model': '图片模型',
  'Image API endpoint': '图片服务地址',
  'Image API key': '图片服务密钥',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

// Translate schema labels only. Never walk saved data, default values or enum keys.
export function localizedSettingsSchema(schema: Record<string, unknown>): Record<string, unknown> {
  const result = { ...schema };
  for (const key of ['title', 'description']) {
    const text = schema[key];
    if (typeof text === 'string') result[key] = messages[text] ?? text;
  }
  if (isRecord(schema.properties))
    result.properties = Object.fromEntries(
      Object.entries(schema.properties).map(([key, value]) => [
        key,
        isRecord(value) ? localizedSettingsSchema(value) : value,
      ]),
    );
  if (isRecord(schema.items)) result.items = localizedSettingsSchema(schema.items);
  return result;
}
