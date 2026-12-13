export type LoginMethods = { emailPassword: boolean; google: boolean; facebook: boolean };

export function isLoginMethods(value: unknown): value is LoginMethods {
  if (!value || typeof value !== 'object') return false;
  const { emailPassword, google, facebook } = value as Partial<LoginMethods>;
  return typeof emailPassword === 'boolean' && typeof google === 'boolean' && typeof facebook === 'boolean';
}

export function enabledSocialProviders(methods: LoginMethods) {
  return (['google', 'facebook'] as const).filter(provider => methods[provider]);
}
