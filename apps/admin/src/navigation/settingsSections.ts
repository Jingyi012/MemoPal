export function billingGroups(zh: boolean) {
  return [
    {
      name: zh ? '积分规则' : 'Credit rules',
      items: [
        { key: 'rewards', label: zh ? '积分奖励' : 'Earn credits' },
        { key: 'costs', label: zh ? 'AI 消耗' : 'AI costs' },
      ],
    },
    {
      name: zh ? '商品与付款' : 'Store',
      items: [
        { key: 'packs', label: zh ? '积分包' : 'Credit packs' },
        { key: 'premium', label: zh ? 'Premium 订阅' : 'Premium plans' },
        { key: 'checkout', label: zh ? '付款方式' : 'Payment methods' },
      ],
    },
    {
      name: zh ? '会员管理' : 'Members',
      items: [
        { key: 'subscriptions', label: zh ? '订阅记录' : 'Subscriptions' },
        { key: 'wallet', label: zh ? '会员钱包' : 'Member wallets' },
      ],
    },
  ] as const;
}
export function systemSections(zh: boolean) {
  return {
    ai: zh ? 'AI 服务' : 'AI Configuration',
    'auth-login-methods': zh ? '登录方式' : 'Sign-in methods',
    'help-faq': zh ? '帮助与常见问题' : 'Help & FAQ',
    'privacy-policy': zh ? '隐私政策' : 'Privacy policy',
    advanced: zh ? '高级设置' : 'Advanced settings',
  };
}
