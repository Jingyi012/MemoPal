import { SystemConfigEditor } from './SystemConfigEditor';
import { PRIVACY_POLICY_CONFIG_DEFAULT, PRIVACY_POLICY_CONFIG_SCHEMA } from '../../../schemas/systemSettings';

export function PrivacyPolicyConfigTab() {
  return (
    <SystemConfigEditor
      configKey="support.privacy_policy"
      defaults={PRIVACY_POLICY_CONFIG_DEFAULT}
      schema={PRIVACY_POLICY_CONFIG_SCHEMA}
    />
  );
}

export default PrivacyPolicyConfigTab;
