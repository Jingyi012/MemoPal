import { SearchOutlined } from '@ant-design/icons';
import { AutoComplete, Button, Input, Modal } from 'antd';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { workspaceLinks } from '../navigation/workspaceSearch';

export function WorkspaceSearch({ zh, guardian }: { zh: boolean; guardian: boolean }) {
  const searchRef = useRef<ComponentRef<typeof AutoComplete>>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const links = useMemo(() => workspaceLinks(zh, guardian), [zh, guardian]);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 'k' &&
        !document.querySelector('[role="dialog"]')
      ) {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  const label = zh ? '查找功能' : 'Find a tool';
  const terms = query.toLowerCase().trim().split(/\s+/);
  const options = links
    .filter((item) => terms.every((word) => item.search.includes(word)))
    .map((item) => ({
      value: item.value,
      label: (
        <div className="workspace-result">
          <span>{item.title}</span>
          <small>{item.group}</small>
        </div>
      ),
    }));
  function close() {
    setOpen(false);
    setQuery('');
  }
  return (
    <>
      <Button
        type="text"
        className="workspace-find"
        icon={<SearchOutlined />}
        aria-label={label}
        title={label + ' (Ctrl / ⌘ K)'}
        onClick={() => setOpen(true)}
      >
        <span className="workspace-find-label">{label}</span>
      </Button>
      <Modal
        title={label}
        open={open}
        afterOpenChange={(visible) => {
          if (visible) searchRef.current?.focus();
        }}
        destroyOnHidden
        onCancel={close}
        footer={null}
        style={{ top: '10vh' }}
        width={520}
      >
        <AutoComplete
          style={{ width: '100%' }}
          ref={searchRef}
          open={open}
          value={query}
          options={options}
          onChange={setQuery}
          onSelect={(path) => {
            close();
            navigate(path);
          }}
          defaultActiveFirstOption
          notFoundContent={zh ? '没有找到匹配的功能' : 'No matching tools'}
          virtual={false}
          getPopupContainer={(node) => node.parentElement!}
          listHeight={300}
        >
          <Input
            size="large"
            prefix={<SearchOutlined />}
            aria-label={label}
            placeholder={zh ? '搜索课程、XP、付款方式…' : 'Search courses, XP, payments…'}
          />
        </AutoComplete>
        <div style={{ height: 'min(330px, 48vh)' }} />
      </Modal>
    </>
  );
}
