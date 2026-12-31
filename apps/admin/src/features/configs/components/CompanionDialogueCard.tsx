import { useAdminLanguage } from '../../../i18n/adminLanguage';
import { DeleteOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Collapse,
  Form,
  Input,
  InputNumber,
  Pagination,
  Row,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
} from 'antd';
import { useEffect, useState } from 'react';
import { adminSystemSettingsApi } from '../../../api/adminSystemSettingsApi';

const SETTING_KEY = 'companion.dialogues';
const TRIGGERS = [
  { value: 'tap', label: 'Tap · everyday interaction', zh: '点击 · 日常互动' },
  { value: 'star', label: 'Star · after catching a memory star', zh: '星星 · 接住记忆星星后' },
  { value: 'greeting', label: 'Greeting · daily wave', zh: '问候 · 每日招手' },
  { value: 'practice', label: 'Practice · after review', zh: '练习 · 复习后' },
  { value: 'outfit', label: 'Outfit · after changing clothes', zh: '装扮 · 更换服装后' },
  { value: 'bond', label: 'Bond · relationship milestone', zh: '成长 · 亲密度升级' },
  { value: 'return', label: 'Return · welcome back', zh: '回归 · 欢迎回来' },
] as const;
const REACTIONS = [
  { value: 'bounce', label: 'Bounce', zh: '弹跳' },
  { value: 'tilt', label: 'Tilt', zh: '歪头' },
  { value: 'sparkle', label: 'Sparkle', zh: '闪光' },
  { value: 'catch_star', label: 'Catch star', zh: '接星星' },
] as const;

type Trigger = (typeof TRIGGERS)[number]['value'];
type Reaction = (typeof REACTIONS)[number]['value'];
type Character = { companionKey: string; personalityEn: string; personalityZh: string };
type DialogueLine = {
  id: string;
  companionKey: string | null;
  trigger: Trigger;
  stageKey: string | null;
  textEn: string;
  textZh: string;
  reaction: Reaction;
  enabled: boolean;
  weight: number;
};
type DialogueConfig = { characters: Character[]; lines: DialogueLine[] };

const emptyConfig = (): DialogueConfig => ({ characters: [], lines: [] });

function parseDialogueConfig(value: string): DialogueConfig {
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
    throw new Error('Expected a dialogue configuration object.');
  const config = parsed as Partial<DialogueConfig>;
  if (!Array.isArray(config.characters) || !Array.isArray(config.lines))
    throw new Error('Expected characters and lines arrays.');
  if (
    config.characters.some(
      (character) =>
        !character ||
        typeof character.companionKey !== 'string' ||
        typeof character.personalityEn !== 'string' ||
        typeof character.personalityZh !== 'string',
    )
  ) {
    throw new Error('A character entry has an invalid shape.');
  }
  if (
    config.lines.some(
      (line) =>
        !line ||
        typeof line.id !== 'string' ||
        (line.companionKey !== null && typeof line.companionKey !== 'string') ||
        typeof line.trigger !== 'string' ||
        (line.stageKey !== null && typeof line.stageKey !== 'string') ||
        typeof line.textEn !== 'string' ||
        typeof line.textZh !== 'string' ||
        typeof line.reaction !== 'string' ||
        typeof line.enabled !== 'boolean' ||
        typeof line.weight !== 'number',
    )
  ) {
    throw new Error('A dialogue line has an invalid shape.');
  }
  return config as DialogueConfig;
}

function textRules(zh: boolean, label: string, maxLength: number) {
  return [
    {
      validator: async (_: unknown, value: string | undefined) => {
        const trimmed = value?.trim() ?? '';
        if (!trimmed) throw new Error(zh ? `请填写${label}` : `${label} is required.`);
        if (trimmed.length > maxLength)
          throw new Error(
            zh ? `${label}最多 ${maxLength} 个字符` : `${label} must be ${maxLength} characters or fewer.`,
          );
      },
    },
  ];
}

function normalizeConfig(values: DialogueConfig): DialogueConfig {
  return {
    characters: values.characters.map((character) => ({
      companionKey: character.companionKey.trim(),
      personalityEn: character.personalityEn.trim(),
      personalityZh: character.personalityZh.trim(),
    })),
    lines: values.lines.map((line) => ({
      id: line.id.trim(),
      companionKey: line.companionKey?.trim() || null,
      trigger: line.trigger,
      stageKey: line.stageKey?.trim() || null,
      textEn: line.textEn.trim(),
      textZh: line.textZh.trim(),
      reaction: line.reaction,
      enabled: line.enabled,
      weight: line.weight,
    })),
  };
}

export function CompanionDialogueCard() {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const triggers = TRIGGERS.map((item) => ({ ...item, label: zh ? item.zh : item.label }));
  const reactions = REACTIONS.map((item) => ({ ...item, label: zh ? item.zh : item.label }));
  const [form] = Form.useForm<DialogueConfig>();
  const [lineSearch, setLineSearch] = useState('');
  const [triggerFilter, setTriggerFilter] = useState<Trigger | ''>('');
  const [linePage, setLinePage] = useState(1);
  const lines = Form.useWatch('lines', form) ?? [];
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const setting = useQuery({
    queryKey: ['admin-system-settings', SETTING_KEY],
    queryFn: async () => {
      try {
        const saved = await adminSystemSettingsApi.getByKey(SETTING_KEY);
        return saved ? parseDialogueConfig(saved.value) : emptyConfig();
      } catch (error) {
        if ((error as { response?: { status?: number } }).response?.status === 404) return emptyConfig();
        throw error;
      }
    },
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (setting.data) form.setFieldsValue(setting.data);
  }, [form, setting.data]);

  const save = useMutation({
    mutationFn: (values: DialogueConfig) =>
      adminSystemSettingsApi.upsert({
        key: SETTING_KEY,
        value: JSON.stringify(normalizeConfig(values)),
        description: 'Localized companion personalities and contextual interaction dialogue.',
      }),
    onSuccess: () => {
      message.success(zh ? '伙伴对话已保存' : 'Companion dialogue saved.');
      void queryClient.invalidateQueries({ queryKey: ['admin-system-settings', SETTING_KEY] });
    },
  });

  return (
    <Card
      title={zh ? '伙伴互动与对话' : 'Companion interactions & dialogue'}
      extra={<Tag color="purple">EN + 中文</Tag>}
      style={{ marginBottom: 18 }}
    >
      <Typography.Paragraph type="secondary">
        <span>
          {zh
            ? '为不同场景编写回应。伙伴或阶段留空时适用于全部，请保留已发布的台词标识。'
            : 'Write a response for each moment. Leave the companion or stage blank to include everyone. Keep published IDs stable.'}
        </span>
      </Typography.Paragraph>
      {setting.isLoading ? (
        <Typography.Text type="secondary">{zh ? '正在加载对话…' : 'Loading dialogue…'}</Typography.Text>
      ) : null}
      {setting.isError ? (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          message={
            setting.data
              ? zh
                ? '无法刷新伙伴对话'
                : 'Could not refresh companion dialogue'
              : zh
                ? '无法加载伙伴对话'
                : 'Could not load companion dialogue'
          }
          description={
            !zh && setting.error instanceof Error
              ? setting.error.message
              : zh
                ? '请检查配置格式和服务连接。'
                : 'Check the admin API connection.'
          }
          action={
            <Button size="small" onClick={() => void setting.refetch()} loading={setting.isFetching}>
              {zh ? '重试' : 'Retry'}
            </Button>
          }
        />
      ) : null}
      {!setting.isLoading && (setting.data !== undefined || !setting.isError) ? (
        <Form
          form={form}
          layout="vertical"
          initialValues={emptyConfig()}
          onFinish={(values) => save.mutate(values)}
        >
          {setting.data?.characters.length === 0 && setting.data.lines.length === 0 ? (
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 18 }}
              message={zh ? '正在使用默认对话' : 'No dialogue override saved yet'}
              description={
                zh
                  ? '保存至少一条台词后将使用自定义对话。'
                  : 'Default dialogue stays active until you save at least one line.'
              }
            />
          ) : null}
          <Typography.Title level={5}>{zh ? '角色性格' : 'Character voices'}</Typography.Title>
          <Typography.Paragraph type="secondary">
            {zh
              ? '填写学习伙伴列表中的标识，用性格描述帮助编辑保持语气一致。'
              : 'Use the companion catalog’s internal key. Personality notes help editors keep each character’s tone consistent.'}
          </Typography.Paragraph>
          <Form.List
            name="characters"
            rules={[
              {
                validator: async (_, entries: Character[] = []) => {
                  if (entries.length > 100)
                    throw new Error(zh ? '最多设置 100 个角色。' : 'Use at most 100 character voices.');
                  const keys = entries.map((entry) => entry?.companionKey?.trim().toLowerCase()).filter(Boolean);
                  if (new Set(keys).size !== keys.length)
                    throw new Error(
                      zh ? '每个伙伴只能设置一次性格。' : 'Each companion can have only one personality entry.',
                    );
                },
              },
            ]}
          >
            {(fields, { add, remove }, { errors }) => (
              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                {fields.map((field, index) => (
                  <Card
                    key={field.key}
                    size="small"
                    title={zh ? `角色 ${index + 1}` : `Character ${index + 1}`}
                    extra={
                      <Button danger size="small" icon={<DeleteOutlined />} onClick={() => remove(field.name)}>
                        {zh ? '移除' : 'Remove'}
                      </Button>
                    }
                  >
                    <Row gutter={16}>
                      <Col xs={24} md={8}>
                        <Form.Item
                          {...field}
                          name={[field.name, 'companionKey']}
                          label={zh ? '伙伴标识' : 'Companion key'}
                          rules={textRules(zh, zh ? '伙伴标识' : 'Companion key', 80)}
                        >
                          <Input maxLength={80} placeholder={zh ? '见学习伙伴列表' : 'From companion catalog'} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={8}>
                        <Form.Item
                          {...field}
                          name={[field.name, 'personalityEn']}
                          label={zh ? '英文性格描述' : 'Personality (EN)'}
                          rules={textRules(zh, zh ? '英文性格描述' : 'English personality', 240)}
                        >
                          <Input.TextArea maxLength={240} autoSize={{ minRows: 2, maxRows: 4 }} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={8}>
                        <Form.Item
                          {...field}
                          name={[field.name, 'personalityZh']}
                          label={zh ? '中文性格描述' : 'Personality (ZH)'}
                          rules={textRules(zh, zh ? '中文性格描述' : 'Chinese personality', 240)}
                        >
                          <Input.TextArea maxLength={240} autoSize={{ minRows: 2, maxRows: 4 }} />
                        </Form.Item>
                      </Col>
                    </Row>
                  </Card>
                ))}
                <Form.ErrorList errors={errors} />
                <Button
                  icon={<PlusOutlined />}
                  disabled={fields.length >= 100}
                  onClick={() => add({ companionKey: '', personalityEn: '', personalityZh: '' })}
                >
                  {zh ? '添加角色性格' : 'Add character voice'}
                </Button>
              </Space>
            )}
          </Form.List>

          <Typography.Title level={5} style={{ marginTop: 28 }}>
            {zh ? '互动台词' : 'Dialogue lines'}
            <Tag>{lines.length}</Tag>
          </Typography.Title>
          <Typography.Paragraph type="secondary">
            {zh
              ? '按场景筛选并展开台词。权重为 1 至 100，数值越大，被选中的机会越高。'
              : 'Search or filter by moment, then expand only the line you want to edit. Weight 1–100 controls how often a line is chosen among matches.'}
          </Typography.Paragraph>
          <Space wrap style={{ width: '100%', marginBottom: 12 }}>
            <Input.Search
              allowClear
              value={lineSearch}
              onChange={(event) => {
                setLineSearch(event.target.value);
                setLinePage(1);
              }}
              placeholder={zh ? '搜索标识、伙伴或台词' : 'Search ID, companion or dialogue'}
              style={{ width: 300 }}
            />
            <Select
              allowClear
              value={triggerFilter || undefined}
              onChange={(value) => {
                setTriggerFilter(value ?? '');
                setLinePage(1);
              }}
              placeholder={zh ? '全部场景' : 'All moments'}
              style={{ width: 220 }}
              options={[...triggers]}
            />
            <Typography.Text type="secondary">
              {lines.length} saved · {lines.filter((line: DialogueLine) => line.enabled).length} active
            </Typography.Text>
          </Space>
          <Form.List
            name="lines"
            rules={[
              {
                validator: async (_, lines: DialogueLine[] = []) => {
                  if (lines.length === 0)
                    throw new Error(zh ? '请至少添加一条台词。' : 'Add at least one dialogue line.');
                  if (lines.length > 500)
                    throw new Error(zh ? '最多添加 500 条台词。' : 'Use at most 500 dialogue lines.');
                  const ids = lines.map((line) => line?.id?.trim().toLowerCase()).filter(Boolean);
                  if (new Set(ids).size !== ids.length)
                    throw new Error(zh ? '台词标识不能重复。' : 'Every dialogue ID must be unique.');
                  if (
                    lines.some(
                      (line) => line?.stageKey !== null && line?.stageKey !== undefined && !line.stageKey.trim(),
                    )
                  )
                    throw new Error(
                      zh ? '不指定阶段时请清空输入框。' : 'Clear an unused stage key instead of entering spaces.',
                    );
                },
              },
            ]}
          >
            {(fields, { add, remove }, { errors }) => {
              const query = lineSearch.trim().toLowerCase();
              const filtered = fields.filter((field) => {
                const line = lines[field.name] as DialogueLine | undefined;
                if (!line) return !query && !triggerFilter;
                if (triggerFilter && line.trigger !== triggerFilter) return false;
                if (!query) return true;
                return [line.id, line.companionKey, line.textEn, line.textZh, line.stageKey].some((value) =>
                  value?.toLowerCase().includes(query),
                );
              });
              const pageSize = 10;
              const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
              const safePage = Math.min(linePage, pageCount);
              const visibleFields = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
              return (
                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  {visibleFields.length ? (
                    <Collapse
                      size="small"
                      accordion
                      items={visibleFields.map((field) => {
                        const line = lines[field.name] as DialogueLine | undefined;
                        const moment =
                          triggers.find((item) => item.value === line?.trigger)?.label ??
                          (zh ? '选择场景' : 'Choose a moment');
                        const label = (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                            <Tag color="purple" style={{ marginInlineEnd: 0, flexShrink: 0 }}>
                              {moment.split(' · ')[0]}
                            </Tag>
                            <div style={{ minWidth: 0, flex: 1, lineHeight: 1.35 }}>
                              <Typography.Text ellipsis style={{ display: 'block', maxWidth: 620 }}>
                                {(zh ? line?.textZh : line?.textEn)?.trim() ||
                                  (zh ? line?.textEn : line?.textZh)?.trim() ||
                                  line?.id ||
                                  (zh ? '新台词' : 'New dialogue line')}
                              </Typography.Text>
                              {line?.textZh && line?.textEn ? (
                                <Typography.Text
                                  type="secondary"
                                  ellipsis
                                  style={{ display: 'block', maxWidth: 620, fontSize: 11 }}
                                >
                                  {zh ? line.textEn : line.textZh}
                                </Typography.Text>
                              ) : null}
                            </div>
                            <Tag
                              color={line?.enabled ? 'green' : 'default'}
                              style={{ marginInlineEnd: 0, flexShrink: 0 }}
                            >
                              {line?.enabled ? (zh ? '启用' : 'On') : zh ? '停用' : 'Off'}
                            </Tag>
                          </div>
                        );
                        return {
                          key: String(field.key),
                          label,
                          extra: (
                            <Button
                              aria-label={zh ? '删除台词' : 'Remove dialogue'}
                              danger
                              type="text"
                              size="small"
                              icon={<DeleteOutlined />}
                              onClick={(event) => {
                                event.stopPropagation();
                                remove(field.name);
                              }}
                            />
                          ),
                          children: (
                            <div style={{ padding: '12px 4px 4px' }}>
                              <Row gutter={16}>
                                <Col xs={24} sm={12} lg={6}>
                                  <Form.Item
                                    {...field}
                                    name={[field.name, 'id']}
                                    label={zh ? '台词标识' : 'Stable ID'}
                                    rules={[
                                      ...textRules(zh, zh ? '台词标识' : 'Dialogue ID', 80),
                                      {
                                        pattern: /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/,
                                        message: zh
                                          ? '请使用字母、数字、点、下划线或连字符。'
                                          : 'Use letters, numbers, dots, underscores or hyphens.',
                                      },
                                    ]}
                                  >
                                    <Input maxLength={80} placeholder="owl.tap.01" />
                                  </Form.Item>
                                </Col>
                                <Col xs={24} sm={12} lg={6}>
                                  <Form.Item
                                    {...field}
                                    name={[field.name, 'companionKey']}
                                    label={zh ? '伙伴标识' : 'Companion key'}
                                    extra={
                                      zh
                                        ? '选填，留空适用于全部伙伴。'
                                        : 'Optional catalog key; blank means every companion.'
                                    }
                                    rules={[{ max: 80 }]}
                                  >
                                    <Input maxLength={80} placeholder={zh ? '全部伙伴' : 'All companions'} />
                                  </Form.Item>
                                </Col>
                                <Col xs={24} sm={12} lg={6}>
                                  <Form.Item
                                    {...field}
                                    name={[field.name, 'trigger']}
                                    label={zh ? '互动场景' : 'Moment'}
                                    rules={[
                                      { required: true, type: 'enum', enum: triggers.map((item) => item.value) },
                                    ]}
                                  >
                                    <Select options={[...triggers]} />
                                  </Form.Item>
                                </Col>
                                <Col xs={24} sm={12} lg={6}>
                                  <Form.Item
                                    {...field}
                                    name={[field.name, 'stageKey']}
                                    label={zh ? '亲密度阶段' : 'Relationship stage'}
                                    extra={
                                      zh
                                        ? '选填，使用亲密度成长中的阶段标识。'
                                        : 'Optional stable stage key from Bond progression.'
                                    }
                                    rules={[{ max: 40 }]}
                                  >
                                    <Input maxLength={40} placeholder={zh ? '全部阶段' : 'All stages'} />
                                  </Form.Item>
                                </Col>
                                <Col xs={24} md={12}>
                                  <Form.Item
                                    {...field}
                                    name={[field.name, 'textEn']}
                                    label={zh ? '英文台词 · 最多 96 个字符' : 'Speech bubble (EN) · 96 max'}
                                    rules={textRules(zh, zh ? '英文台词' : 'English line', 96)}
                                  >
                                    <Input.TextArea showCount autoSize={{ minRows: 2, maxRows: 3 }} />
                                  </Form.Item>
                                </Col>
                                <Col xs={24} md={12}>
                                  <Form.Item
                                    {...field}
                                    name={[field.name, 'textZh']}
                                    label={zh ? '中文台词 · 最多 48 个字符' : 'Speech bubble (ZH) · 48 max'}
                                    rules={textRules(zh, zh ? '中文台词' : 'Chinese line', 48)}
                                  >
                                    <Input.TextArea showCount autoSize={{ minRows: 2, maxRows: 3 }} />
                                  </Form.Item>
                                </Col>
                                <Col xs={12} sm={8}>
                                  <Form.Item
                                    {...field}
                                    name={[field.name, 'reaction']}
                                    label={zh ? '动作' : 'Reaction'}
                                    rules={[
                                      { required: true, type: 'enum', enum: reactions.map((item) => item.value) },
                                    ]}
                                  >
                                    <Select options={[...reactions]} />
                                  </Form.Item>
                                </Col>
                                <Col xs={12} sm={8}>
                                  <Form.Item
                                    {...field}
                                    name={[field.name, 'weight']}
                                    label={zh ? '抽取权重' : 'Rotation weight'}
                                    rules={[{ required: true, type: 'integer', min: 1, max: 100 }]}
                                  >
                                    <InputNumber min={1} max={100} precision={0} style={{ width: '100%' }} />
                                  </Form.Item>
                                </Col>
                                <Col xs={24} sm={8}>
                                  <Form.Item
                                    {...field}
                                    name={[field.name, 'enabled']}
                                    label={zh ? '对玩家开放' : 'Available to players'}
                                    valuePropName="checked"
                                  >
                                    <Switch
                                      checkedChildren={zh ? '启用' : 'On'}
                                      unCheckedChildren={zh ? '停用' : 'Off'}
                                    />
                                  </Form.Item>
                                </Col>
                              </Row>
                              <Form.Item noStyle shouldUpdate>
                                {() => {
                                  const currentLine = form.getFieldValue(['lines', field.name]) as
                                    DialogueLine | undefined;
                                  return (
                                    <div style={{ borderRadius: 12, padding: '12px 16px', background: '#f7f4ff' }}>
                                      <Space wrap size={6}>
                                        <Typography.Text strong>
                                          {zh ? '台词预览' : 'Speech preview'}
                                        </Typography.Text>
                                        <Tag>
                                          {triggers.find((item) => item.value === currentLine?.trigger)?.label ??
                                            (zh ? '选择场景' : 'Choose a moment')}
                                        </Tag>
                                        <Tag color="purple">
                                          {reactions.find((item) => item.value === currentLine?.reaction)?.label ??
                                            (zh ? '选择动作' : 'Choose a reaction')}
                                        </Tag>
                                      </Space>
                                      <Row gutter={12} style={{ marginTop: 8 }}>
                                        <Col xs={24} md={12}>
                                          <Typography.Text type="secondary">EN</Typography.Text>
                                          <div
                                            style={{
                                              marginTop: 4,
                                              padding: '9px 12px',
                                              borderRadius: 14,
                                              background: '#fff',
                                              minHeight: 58,
                                            }}
                                          >
                                            <span
                                              style={{
                                                display: '-webkit-box',
                                                WebkitBoxOrient: 'vertical',
                                                WebkitLineClamp: 2,
                                                overflow: 'hidden',
                                                overflowWrap: 'anywhere',
                                                lineHeight: '20px',
                                              }}
                                            >
                                              {currentLine?.textEn?.trim() ||
                                                (zh
                                                  ? '英文台词将在这里显示。'
                                                  : 'Your English line appears here.')}
                                            </span>
                                          </div>
                                        </Col>
                                        <Col xs={24} md={12}>
                                          <Typography.Text type="secondary">中文</Typography.Text>
                                          <div
                                            style={{
                                              marginTop: 4,
                                              padding: '9px 12px',
                                              borderRadius: 14,
                                              background: '#fff',
                                              minHeight: 58,
                                            }}
                                          >
                                            <span
                                              style={{
                                                display: '-webkit-box',
                                                WebkitBoxOrient: 'vertical',
                                                WebkitLineClamp: 2,
                                                overflow: 'hidden',
                                                overflowWrap: 'anywhere',
                                                lineHeight: '20px',
                                              }}
                                            >
                                              {currentLine?.textZh?.trim() || '中文台词预览'}
                                            </span>
                                          </div>
                                        </Col>
                                      </Row>
                                    </div>
                                  );
                                }}
                              </Form.Item>
                            </div>
                          ),
                        };
                      })}
                    />
                  ) : (
                    <Alert
                      type="info"
                      showIcon
                      message={
                        fields.length
                          ? zh
                            ? '没有符合筛选条件的台词。'
                            : 'No dialogue lines match these filters.'
                          : zh
                            ? '暂无台词，请先添加一条。'
                            : 'No dialogue lines yet. Add one to begin.'
                      }
                    />
                  )}
                  <Pagination
                    size="small"
                    current={safePage}
                    pageSize={pageSize}
                    total={filtered.length}
                    showSizeChanger={false}
                    showTotal={(total, range) => `${range[0]}–${range[1]} ${zh ? '/' : 'of'} ${total}`}
                    onChange={(page) => setLinePage(page)}
                    style={{ display: filtered.length > pageSize ? 'flex' : 'none', justifyContent: 'flex-end' }}
                  />
                  <Form.ErrorList errors={errors} />
                  <Button
                    icon={<PlusOutlined />}
                    disabled={fields.length >= 500}
                    onClick={() => {
                      add({
                        id: '',
                        companionKey: null,
                        trigger: 'tap',
                        stageKey: null,
                        textEn: '',
                        textZh: '',
                        reaction: 'bounce',
                        enabled: true,
                        weight: 1,
                      });
                      setTriggerFilter('');
                      setLineSearch('');
                      setLinePage(Math.ceil((fields.length + 1) / pageSize));
                    }}
                  >
                    {zh ? '添加台词' : 'Add dialogue line'}
                  </Button>
                </Space>
              );
            }}
          </Form.List>
          {save.isError ? (
            <Alert
              type="error"
              showIcon
              style={{ marginTop: 18 }}
              message={zh ? '无法保存伙伴对话' : 'Could not save companion dialogue'}
              description={
                !zh && save.error instanceof Error
                  ? `${save.error.message} Your edits are still here.`
                  : zh
                    ? '已保留编辑内容，请检查连接后重试。'
                    : 'Your edits are still here. Check the connection and try saving again.'
              }
            />
          ) : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
            <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={save.isPending}>
              {zh ? '保存对话' : 'Save dialogue'}
            </Button>
          </div>
        </Form>
      ) : null}
    </Card>
  );
}
