import { SystemConfigEditor } from './SystemConfigEditor';
import {
  HELP_FAQ_CONFIG_DEFAULT,
  HELP_FAQ_CONFIG_SCHEMA,
  HELP_FAQ_CONFIG_UI_SCHEMA,
} from '../../../schemas/systemSettings';

export function HelpFaqConfigTab() {
  return (
    <SystemConfigEditor
      configKey="support.help_faq"
      defaults={HELP_FAQ_CONFIG_DEFAULT}
      schema={HELP_FAQ_CONFIG_SCHEMA}
      uiSchema={HELP_FAQ_CONFIG_UI_SCHEMA}
    />
  );
}

export default HelpFaqConfigTab;
