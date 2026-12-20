import {
  Alert,
  Button,
  Card,
  Col,
  Input,
  Row,
  Segmented,
  Skeleton,
  Space,
  Switch,
  Tag,
  Typography,
  message,
} from 'antd';
import { useState } from 'react';
import {
  defaultTrialRules,
  isTrialPlan,
  isTrialRules,
  trialFields,
  trialLevels,
  trialSteps,
  type TrialLevel,
  type TrialPlan,
  type TrialRules,
  type TrialWord,
} from '../../../../../../shared/learning/trialRules';
import { useConfigEditor } from '../../../hooks/useConfigEditor';

const levels = { beginner: 'Beginner', some: 'Intermediate', confident: 'Challenge' };
const labels = { speak: 'Speak', picture: 'Picture', meaning: 'Meaning', spell: 'Spell', write: 'Write' };
const columns = { english: 'English', chinese: 'Chinese', malay: 'Malay', clue: 'English clue' };

export function TrialSettings() {
  const editor = useConfigEditor({ configKey: 'learning.trial', defaultValue: defaultTrialRules });
  const [toast, context] = message.useMessage();
  if (editor.isInitialLoad) return <Skeleton active />;
  if (editor.loadError || !isTrialRules(editor.config)) {
    return (
      <Alert
        type="error"
        message={editor.loadError || 'Invalid trial settings.'}
        action={<Button onClick={() => void editor.refreshConfig()}>Retry</Button>}
      />
    );
  }
  return (
    <>
      {context}
      <TrialEditor
        key={JSON.stringify(editor.config)}
        initial={editor.config}
        saving={editor.isLoading}
        error={editor.error}
        onSave={async (draft) => {
          await editor.saveConfig(draft);
          void toast.success('Onboarding trial saved');
        }}
      />
    </>
  );
}

type Props = {
  initial: TrialRules;
  saving: boolean;
  error: string | null;
  onSave: (draft: TrialRules) => Promise<void>;
};

export function TrialEditor({ initial, saving, error, onSave }: Props) {
  const [level, setLevel] = useState<TrialLevel>('beginner');
  const [draft, setDraft] = useState(initial);
  const plan = draft[level];
  const changed = JSON.stringify(initial) !== JSON.stringify(draft);
  const invalid = trialLevels.filter((id) => !isTrialPlan(draft[id])).map((id) => levels[id]);
  function update(patch: Partial<TrialPlan>) {
    setDraft({ ...draft, [level]: { ...plan, ...patch } });
  }
  function edit(index: number, field: keyof TrialWord, value: string) {
    update({ words: plan.words.map((word, i) => (i === index ? { ...word, [field]: value } : word)) });
  }
  return (
    <Card title="First lesson" extra={changed && <Tag color="gold">Unsaved changes</Tag>}>
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        <Segmented
          value={level}
          onChange={setLevel}
          options={trialLevels.map((value) => ({ value, label: levels[value] }))}
        />
        <Typography.Text type="secondary">
          Choose 3–5 words. Learners read them in order, listen, play the selected activities and recall each
          word in the room.
        </Typography.Text>
        <Row gutter={8}>
          {trialFields.map(field => <Col key={field} xs={0} lg={field === 'clue' ? 8 : 4}>
            <Typography.Text strong>{columns[field]}</Typography.Text>
          </Col>)}
        </Row>
        {plan.words.map((word, i) => (
          <Row gutter={[8, 8]} key={i} align="middle">
            {trialFields.map((field) => (
              <Col key={field} xs={12} lg={field === 'clue' ? 8 : 4}>
                <Input
                  aria-label={columns[field] + ' ' + (i + 1)}
                  placeholder={columns[field]}
                  value={word[field]}
                  maxLength={field === 'clue' ? 100 : 32}
                  disabled={saving}
                  onChange={(event) => edit(i, field, event.target.value)}
                />
              </Col>
            ))}
            <Col>
              <Button
                type="text"
                disabled={saving || plan.words.length === 3}
                onClick={() => update({ words: plan.words.filter((_, index) => index !== i) })}
              >
                Remove
              </Button>
            </Col>
          </Row>
        ))}
        <Button
          disabled={saving || plan.words.length >= 5}
          onClick={() =>
            update({ words: [...plan.words, { english: '', chinese: '', malay: '', clue: '' }] })
          }
        >
          Add word
        </Button>
        <Space size="large" wrap>
          {trialSteps.map((step) => (
            <Space key={step}>
              <Switch
                aria-label={labels[step]}
                checked={plan[step]}
                disabled={saving}
                onChange={(value) => update({ [step]: value })}
              />
              {labels[step]}
            </Space>
          ))}
        </Space>
        <Typography.Text type="secondary">
          Picture matching needs two illustrated options after the first word. Spelling uses the first word in
          English or Malay with 2–12 letters.
        </Typography.Text>
        {invalid.length > 0 && (
          <Alert
            showIcon
            type="warning"
            message={
              invalid.join(', ') +
              ': complete every field, remove extra spaces and use unique entries in each column. Clues must differ from answers.'
            }
          />
        )}
        {error && <Alert showIcon type="error" message={error} />}
        <Space wrap>
          <Button
            type="primary"
            loading={saving}
            disabled={!changed || !!invalid.length || saving}
            onClick={() => void onSave(draft).catch(() => undefined)}
          >
            Save trial
          </Button>
          <Button disabled={!changed || saving} onClick={() => setDraft(initial)}>
            Discard edits
          </Button>
          <Button type="link" disabled={saving} onClick={() => update(defaultTrialRules[level])}>
            Reset this level
          </Button>
        </Space>
      </Space>
    </Card>
  );
}
