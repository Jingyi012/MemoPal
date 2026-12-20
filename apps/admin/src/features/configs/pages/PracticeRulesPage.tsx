import { useSearchParams } from 'react-router-dom';
import { TrialSettings } from '../components/TrialSettings';
import { Tabs, Alert, Button, Skeleton, message } from 'antd';
import { defaultPracticeRules, isPracticeRules } from '../../../../../../shared/learning/practiceRules';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import { useConfigEditor } from '../../../hooks/useConfigEditor';
import { PracticeRulesForm } from '../components/PracticeRulesForm';

export default function PracticeRulesPage() {
  const [params, setParams] = useSearchParams();
  return (
    <PortalPageContainer
      title="Practice rules"
      eyebrow="Practice & rooms"
      description="Changes apply to the selected tab. Save each tab separately."
    >
      <Tabs
        activeKey={params.get('tab') === 'trial' ? 'trial' : 'courses'}
        onChange={key => setParams(key === 'trial' ? { tab: key } : {})}
        items={[
          { key: 'courses', label: 'Public & personal courses', children: <PracticeSettings /> },
          { key: 'trial', label: 'Onboarding trial', children: <TrialSettings /> },
        ]}
      />
    </PortalPageContainer>
  );
}

function PracticeSettings() {
  const [toast, context] = message.useMessage();
  const editor = useConfigEditor({ configKey: 'learning.practice', defaultValue: defaultPracticeRules });
  if (editor.isInitialLoad) return <Skeleton active />;
  if (editor.loadError || !isPracticeRules(editor.config)) {
    return (
      <Alert
        type="error"
        showIcon
        message={editor.loadError || 'The stored lesson rules are invalid.'}
        action={<Button onClick={() => void editor.refreshConfig()}>Retry</Button>}
      />
    );
  }
  return (
    <>
      {context}
      <PracticeRulesForm
        key={JSON.stringify(editor.config)}
        initial={editor.config}
        saving={editor.isLoading}
        error={editor.error}
        onSave={async (values) => {
          await editor.saveConfig(values);
          void toast.success('Lesson practice saved');
        }}
      />
    </>
  );
}
