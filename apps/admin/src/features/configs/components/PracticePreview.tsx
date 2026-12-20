import { Card, Segmented, Space, Statistic, Tag, Timeline, Typography } from 'antd';
import { useState } from 'react';
import { writingPlan, type PracticeRules } from '../../../../../../shared/learning/practiceRules';

export function PracticePreview({ rules }: { rules: PracticeRules }) {
  const [count, setCount] = useState(10);
  const listening = Math.min(count, rules.listeningLimit);
  const speaking = Math.min(count, rules.speakingLimit);
  const writing = writingPlan(
    Array.from({ length: count }, () => true),
    rules,
  );
  const extras = [rules.includePicture && 'Picture match', rules.includeMeaning && 'Meaning match'].filter(
    Boolean,
  );
  const steps = [
    { children: `Listen · ${listening} ${listening === 1 ? 'prompt' : 'prompts'} with ${Math.min(count, rules.listeningChoices)} choices` },
    { children: `Speak · ${speaking} ${speaking === 1 ? 'prompt' : 'prompts'}` },
    {
      children: (
        <Space size={[2, 6]} wrap>
          {writing.map((kind, index) => (
            <Tag key={index} color={kind === 'spell' ? 'cyan' : 'geekblue'}>
              {index + 1} · {kind === 'spell' ? 'Tiles' : 'Write'}
            </Tag>
          ))}
        </Space>
      ),
    },
    ...extras.map((label) => ({ children: label })),
    { children: `Memory room · up to ${Math.min(count, rules.matchingChoices)} choices` },
  ];
  return (
    <Card title="Lesson preview">
      <Space direction="vertical" size="large">
        <Segmented
          value={count}
          onChange={setCount}
          options={[2, 5, 10].map((value) => ({ value, label: value + ' words' }))}
        />
        <Statistic
          title="Activities after reading"
          value={listening + speaking + writing.length + extras.length}
        />
        <Timeline items={steps} />
        <Typography.Text type="secondary">
          Example with distinct words, pictures and meanings. Words unsuitable for letter tiles use keyboard
          dictation. Changes apply when learners next open a course after settings refresh.
        </Typography.Text>
      </Space>
    </Card>
  );
}
