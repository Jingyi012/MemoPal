import { SystemConfigEditor } from './SystemConfigEditor';
import { AUTH_LOGIN_METHODS_DEFAULT, AUTH_LOGIN_METHODS_SCHEMA } from '../../../schemas/systemSettings';

export function AuthLoginMethodsConfigTab() {
  return (
    <SystemConfigEditor
      configKey="auth.login_methods"
      defaults={AUTH_LOGIN_METHODS_DEFAULT}
      schema={AUTH_LOGIN_METHODS_SCHEMA}
    />
  );
}

export default AuthLoginMethodsConfigTab;
