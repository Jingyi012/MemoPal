import { useSearchParams } from 'react-router-dom';
import { TrialSettings } from '../components/TrialSettings';
import { SpeechSettings } from '../components/SpeechSettings';
import { useAdminLanguage } from '../../../i18n/adminLanguage';
import { Tabs, Alert, Button, Skeleton, message } from 'antd';
import { defaultPracticeRules, isPracticeRules } from '../../../../../../shared/learning/practiceRules';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import { useConfigEditor } from '../../../hooks/useConfigEditor';
import { PracticeRulesForm } from '../components/PracticeRulesForm';

export default function PracticeRulesPage() {
  const [params, setParams] = useSearchParams();
  const zh = useAdminLanguage().language === 'zh-Hans';
  const tab = params.get('tab');
  return (
    <PortalPageContainer
      title={zh ? '练习设置' : 'Practice rules'}
      eyebrow={zh ? '练习与房间' : 'Practice & rooms'}
      description={zh ? '各页设置分别保存。' : 'Changes apply to the selected tab. Save each tab separately.'}
    >
      <Tabs
        activeKey={tab === 'trial' || tab === 'speech' ? tab : 'courses'}
        onChange={key => setParams({ tab: key })}
        items={[
          { key: 'courses', label: zh ? '公开与自建课程' : 'Public & personal courses', children: <PracticeSettings /> },
          { key: 'trial', label: zh ? '体验课' : 'Onboarding trial', children: <TrialSettings /> },
          { key: 'speech', label: zh ? '跟读识别' : 'Speaking', children: <SpeechSettings zh={zh} /> },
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
