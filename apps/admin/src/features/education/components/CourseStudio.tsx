import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, Dropdown, Empty, Input, Modal, Select, Skeleton, Tag } from 'antd';
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DeleteOutlined,
  EditOutlined,
  MoreOutlined,
  PlusOutlined,
  SearchOutlined,
  SwapOutlined,
  RightOutlined,
} from '@ant-design/icons';
import type { EducationObjectiveDto, EducationCourseOutlineRequest } from '../../../types/educationAuthoring';
import { adminPaths } from '../../../navigation/adminPaths';
import { useCourseStudio } from '../hooks/useCourseStudio';
import { courseGroups, lessonState, relocateLesson, reorder, ungrouped } from '../utils/courseStudio';
import './courseStudio.css';

type Props = { userId: string; courseId: string; lessons: EducationObjectiveDto[]; zh: boolean };
type Dialog = 'addUnit' | 'rename' | 'remove' | 'addLesson' | 'move';

export function CourseStudio({ userId, courseId, lessons, zh }: Props) {
  const { outline, save, create, busy } = useCourseStudio(userId, courseId, zh);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<Dialog>();
  const [name, setName] = useState('');
  const [moving, setMoving] = useState('');
  const units = outline.data?.units ?? [];
  const groups = courseGroups(units, lessons, zh);
  const selected = groups.find((g) => g.id === params.get('unit')) ?? groups[0];
  const loose = selected?.id === ungrouped;
  const unitIndex = groups.indexOf(selected);
  const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  const query = search.trim().toLowerCase();
  const matches = groups.filter(
    (group) =>
      group.title.toLowerCase().includes(query) ||
      group.objectiveIds.some((id) => byId.get(id)?.title.toLowerCase().includes(query)),
  );
  const current = matches.includes(selected) ? selected : matches[0];
  const activeUnit = useRef<HTMLButtonElement>(null);
  const focusedId = !query && params.has('unit') ? current?.id : undefined;
  useEffect(() => {
    if (focusedId) activeUnit.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [focusedId]);

  const labels = {
    addUnit: zh ? '新建单元' : 'Add unit',
    rename: zh ? '重命名单元' : 'Rename unit',
    remove: zh ? '移除单元' : 'Remove unit',
    addLesson: zh ? '新建课节' : 'Add lesson',
    move: zh ? '移动课节' : 'Move lesson',
  };

  function choose(id?: string) {
    setSearch('');
    setParams(
      (previous) => {
        if (id) previous.set('unit', id);
        else previous.delete('unit');
        return previous;
      },
      { replace: true },
    );
  }

  function open(mode: Dialog, id = '') {
    setMoving(id);
    setName(mode === 'rename' ? selected.title : '');
    setDialog(mode);
  }

  async function commit(next: EducationCourseOutlineRequest['units'], focus?: number) {
    if (!outline.data || busy) return;
    try {
      const result = await save.mutateAsync({ expectedVersion: outline.data.version, units: next });
      if (focus !== undefined) choose(result.units[focus]?.id);
      setDialog(undefined);
    } catch {
      /* Preserve input for retry. */
    }
  }

  async function confirm() {
    if (busy || !outline.data) return;
    const title = name.trim();
    switch (dialog) {
      case 'addUnit':
        return commit([...units, { id: null, title, objectiveIds: [] }], units.length);
      case 'rename':
        return commit(units.map((u) => (u.id === selected.id ? { ...u, title } : u)));
      case 'remove':
        return commit(
          units.filter((u) => u.id !== selected.id),
          0,
        );
      case 'move':
        return commit(
          relocateLesson(units, moving, name),
          units.findIndex((u) => u.id === name),
        );
      case 'addLesson': {
        try {
          const lesson = await create.mutateAsync({ title, unitId: selected.id, version: outline.data.version });
          navigate(lessonUrl(lesson.id, selected.id));
        } catch {
          /* Keep the dialog open. */
        }
      }
    }
  }

  function lessonUrl(id: string, unit: string) {
    return adminPaths.educationObjective(courseId, id) + '?unit=' + encodeURIComponent(unit);
  }

  if (outline.isPending) return <Skeleton active />;
  if (!outline.data || outline.isError)
    return (
      <Alert
        type="error"
        message={zh ? '课程目录加载失败' : 'Could not load course outline'}
        action={<Button onClick={() => void outline.refetch()}>{zh ? '重试' : 'Retry'}</Button>}
      />
    );

  const addUnit = (
    <Button icon={<PlusOutlined />} disabled={busy || units.length >= 50} onClick={() => open('addUnit')}>
      {labels.addUnit}
    </Button>
  );
  const unitActions = [
    { key: 'rename', label: labels.rename, icon: <EditOutlined /> },
    { key: 'up', label: zh ? '上移单元' : 'Move unit up', icon: <ArrowUpOutlined />, disabled: unitIndex === 0 },
    {
      key: 'down',
      label: zh ? '下移单元' : 'Move unit down',
      icon: <ArrowDownOutlined />,
      disabled: unitIndex >= units.length - 1,
    },
    { key: 'remove', label: labels.remove, danger: true, icon: <DeleteOutlined /> },
  ];
  const count = (n: number) => (zh ? n + ' 节课' : n + (n === 1 ? ' lesson' : ' lessons'));
  return (
    <>
      <div className="studio-layout">
        <aside className="studio-directory">
          <div className="studio-directory-top">
            <strong>
              {zh ? '课程目录' : 'Outline'} <span>{units.length}</span>
            </strong>
            {addUnit}
          </div>
          <Input
            allowClear
            prefix={<SearchOutlined />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={zh ? '查找单元或课节' : 'Find a unit or lesson'}
          />
          <nav aria-label={zh ? '课程目录' : 'Course outline'}>
            {matches.map((group) => (
              <button
                key={group.id}
                type="button"
                aria-current={current === group ? 'true' : undefined}
                ref={current === group ? activeUnit : undefined}
                onClick={() => choose(group.id)}
              >
                <span className="studio-number">
                  {group.id === ungrouped ? '–' : String(groups.indexOf(group) + 1).padStart(2, '0')}
                </span>
                <span>
                  {group.title}
                  <small>{count(group.objectiveIds.length)}</small>
                </span>
                {current === group && <RightOutlined />}
              </button>
            ))}
          </nav>
        </aside>
        <section className="studio-lessons">
          {!current ? (
            <Empty
              description={
                query
                  ? zh
                    ? '没有匹配的单元或课节'
                    : 'No matching units or lessons'
                  : zh
                    ? '先新建一个单元，再添加课节和词语。'
                    : 'Create a unit, then add lessons and words.'
              }
            >
              {query ? <Button onClick={() => setSearch('')}>{zh ? '清空搜索' : 'Clear search'}</Button> : addUnit}
            </Empty>
          ) : (
            <>
              <div className="studio-lesson-head">
                <div>
                  <small>
                    {current.id === ungrouped
                      ? zh
                        ? '待整理'
                        : 'Unassigned'
                      : (zh ? '单元 ' : 'UNIT ') + (groups.indexOf(current) + 1)}{' '}
                    · {count(current.objectiveIds.length)}
                  </small>
                  <h3>{current.title}</h3>
                </div>
                {query ? (
                  <Button onClick={() => choose(current.id)}>{zh ? '打开单元' : 'Open unit'}</Button>
                ) : (
                  !loose && (
                    <div className="studio-tools">
                      <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        disabled={busy}
                        onClick={() => open('addLesson')}
                      >
                        {labels.addLesson}
                      </Button>
                      <Dropdown
                        disabled={busy}
                        trigger={['click']}
                        menu={{
                          items: unitActions,
                          onClick: ({ key }) => {
                            if (key === 'rename' || key === 'remove') open(key);
                            else {
                              const delta = key === 'up' ? -1 : 1;
                              void commit(reorder(units, unitIndex, delta), unitIndex + delta);
                            }
                          },
                        }}
                      >
                        <Button aria-label={zh ? '单元操作' : 'Unit actions'} icon={<MoreOutlined />} />
                      </Dropdown>
                    </div>
                  )
                )}
              </div>
              {current.id === ungrouped && (
                <p>
                  {zh
                    ? '移动到单元，安排课节的学习顺序。'
                    : 'Move these lessons into a unit to set the learning order.'}
                </p>
              )}
              {!current.objectiveIds.length && (
                <Empty
                  description={
                    zh
                      ? '还没有课节。新建课节后即可添加词语。'
                      : 'No lessons yet. Add a lesson to start its word list.'
                  }
                />
              )}
              {current.objectiveIds.map((id, index) => {
                const lesson = byId.get(id);
                if (!lesson)
                  return (
                    <Alert
                      type="warning"
                      key={id}
                      message={zh ? '课节已变更，请刷新页面。' : 'Lesson changed. Refresh the page.'}
                    />
                  );
                if (
                  query &&
                  !current.title.toLowerCase().includes(query) &&
                  !lesson.title.toLowerCase().includes(query)
                )
                  return null;
                const state = lessonState(lesson, zh);
                const link = lessonUrl(id, current.id);
                const drafts = (lesson.wordCount ?? 0) - (lesson.publishedWordCount ?? 0);
                return (
                  <div className="studio-row" key={id}>
                    <span className="studio-number">{String(index + 1).padStart(2, '0')}</span>
                    <div className="studio-copy">
                      <Link to={link}>{lesson.title}</Link>
                      <small>
                        {lesson.wordCount ?? 0}
                        {zh ? ' 个词' : lesson.wordCount === 1 ? ' word' : ' words'}
                        {drafts > 0 && (zh ? ' · ' + drafts + ' 个草稿' : ' · ' + drafts + ' drafts')}
                      </small>
                    </div>
                    <Tag color={state.color}>{state.label}</Tag>
                    <div className="studio-tools">
                      <Link to={link}>
                        {state.action} <RightOutlined />
                      </Link>
                      {!query && (
                        <Dropdown
                          trigger={['click']}
                          disabled={busy}
                          menu={{
                            items: [
                              {
                                key: 'move',
                                label: labels.move,
                                icon: <SwapOutlined />,
                                disabled: units.length <= (loose ? 0 : 1),
                              },
                              {
                                key: 'up',
                                label: zh ? '上移课节' : 'Move lesson up',
                                icon: <ArrowUpOutlined />,
                                disabled: loose || index === 0,
                              },
                              {
                                key: 'down',
                                label: zh ? '下移课节' : 'Move lesson down',
                                icon: <ArrowDownOutlined />,
                                disabled: loose || index === current.objectiveIds.length - 1,
                              },
                            ],
                            onClick: ({ key }) => {
                              if (key === 'move') open('move', id);
                              else
                                void commit(
                                  relocateLesson(units, id, current.id, index + (key === 'up' ? -1 : 1)),
                                );
                            },
                          }}
                        >
                          <Button
                            type="text"
                            aria-label={(zh ? '课节操作 · ' : 'Lesson actions · ') + lesson.title}
                            icon={<MoreOutlined />}
                          />
                        </Dropdown>
                      )}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </section>
      </div>
      <Modal
        title={dialog && labels[dialog]}
        open={!!dialog}
        onCancel={() => setDialog(undefined)}
        cancelButtonProps={{ disabled: busy }}
        maskClosable={!busy}
        closable={!busy}
        keyboard={!busy}
        confirmLoading={busy}
        okText={
          dialog === 'addLesson'
            ? zh
              ? '创建并编辑词表'
              : 'Create and edit words'
            : dialog === 'remove'
              ? labels.remove
              : zh
                ? '保存'
                : 'Save'
        }
        okButtonProps={{ danger: dialog === 'remove', disabled: dialog !== 'remove' && !name.trim() }}
        onOk={confirm}
        destroyOnHidden
      >
        {dialog === 'remove' ? (
          <p>
            {selected?.title} ·{' '}
            {zh
              ? '课节和学习记录会保留，课节将转到「待分配课节」。'
              : 'Lessons move to Unassigned. Learning history is kept.'}
          </p>
        ) : dialog === 'move' ? (
          <Select
            style={{ width: '100%' }}
            aria-label={zh ? '目标单元' : 'Destination unit'}
            placeholder={zh ? '选择目标单元' : 'Choose destination'}
            value={name || undefined}
            onChange={setName}
            options={units.filter((u) => u.id !== selected.id).map((u) => ({ label: u.title, value: u.id }))}
          />
        ) : (
          <Input
            autoFocus
            aria-label={dialog && labels[dialog]}
            maxLength={200}
            value={name}
            placeholder={
              dialog === 'addLesson' ? (zh ? '课节名称' : 'Lesson title') : zh ? '单元名称' : 'Unit title'
            }
            onChange={(e) => setName(e.target.value)}
            onPressEnter={() => {
              if (name.trim()) void confirm();
            }}
          />
        )}
      </Modal>
    </>
  );
}
