import { useState } from 'react';
import { Alert, App, Button, Pagination, Spin, Collapse, Input, Select, Space, Popconfirm } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { workbookFiles, type Picture } from '../../../api/workbookFiles';
import { useAdminLanguage } from '../../../i18n/adminLanguage';
import { raster, unpack } from './pictureImport';

type Row = { id: string; primary: string; stableKey: string };
const libraryKey = ['word-pictures'] as const;
const clean = (s: string) => s.normalize('NFKC').trim().toLowerCase();
const stem = (s: string) => clean(s.split('/').pop()!).replace(/\.(png|jpg|jpeg|webp)$/i, '');
const thumb = (p: Picture) => (
  <img alt="" width={52} height={52} loading="lazy" src={workbookFiles.thumbnail(p)} />
);

export function WordPictures({
  rows,
  refsByKey,
  preview = false,
}: {
  rows: Row[];
  refsByKey: Record<string, string>;
  preview?: boolean;
}) {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const { message } = App.useApp();
  const [query, setQuery] = useState(''),
    [credit, setCredit] = useState(''),
    [category, setCategory] = useState('');
  const [aliases, setAliases] = useState(''),
    [busy, setBusy] = useState(false);
  const [uploaded, setUploaded] = useState<Record<string, string>>({});
  const library = useQuery({ queryKey: libraryKey, queryFn: workbookFiles.library });
  const { pictures = [], links = [] } = library.data ?? {};
  const filtered = pictures.filter((p) =>
    clean([p.key, p.category, ...p.names].join(' ')).includes(clean(query)),
  );
  const pageSize = 12;
  const counts = new Map<string, number>();
  for (const link of links) counts.set(link.key, (counts.get(link.key) ?? 0) + 1);
  const choices = [
    { value: '', label: zh ? '自动匹配' : 'Auto match' },
    { value: '-', label: zh ? '不使用图片' : 'No image' },
    ...pictures.map((p) => ({ value: p.key, label: p.key + ' · ' + p.names.join(' / ') })),
  ];
  async function run(work: () => Promise<void>) {
    setBusy(true);
    try {
      await work();
      message.success(zh ? '已保存' : 'Saved');
    } catch {
      message.error(
        zh
          ? '无法保存，请检查文件、授权和图片编号。原词条未变。'
          : 'Could not save. Check the file, rights and image key. Existing words are unchanged.',
      );
    } finally {
      await client.invalidateQueries({ queryKey: libraryKey });
      setBusy(false);
    }
  }
  async function upload(name: string, blob: Blob, replace?: Picture) {
    const normalized = stem(name);
    const key =
      replace?.key ?? (normalized.replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || crypto.randomUUID());
    const names = aliases.trim()
      ? aliases
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : (replace?.names ?? [normalized]);
    const savedKey = await workbookFiles.save(
      {
        key,
        names,
        category: category.trim() || replace?.category || 'General',
        credit,
        ...(await raster(blob)),
      },
      !!replace,
    );
    setUploaded((prev) => ({ ...prev, [normalized]: savedKey }));
  }
  if (library.isPending) return <Spin size="small" />;
  if (library.isError)
    return (
      <Alert
        type="error"
        message={zh ? '图库加载失败' : 'Image library unavailable'}
        action={<Button onClick={() => void library.refetch()}>{zh ? '重试' : 'Retry'}</Button>}
      />
    );
  const entries = rows.map((row) => {
    const ref = Object.hasOwn(refsByKey, row.stableKey) ? refsByKey[row.stableKey] : '';
    const key = stem(ref || row.primary);
    const override = links.find((l) => l.itemId === row.id)?.key;
    const exact = override || (ref && (uploaded[key] || pictures.find((p) => p.key === key)?.key));
    const matches = pictures.filter((p) => (exact ? p.key === exact : p.names.some((n) => clean(n) === key)));
    return { row, ref, override, matches, pic: matches.length === 1 ? matches[0] : undefined };
  });
  const review = (
    <div style={{ maxHeight: 320, overflow: 'auto' }}>
      {entries.map(({ row, ref, override, matches, pic }, i) => (
        <div key={i} style={{ padding: 6, borderBottom: '1px solid #ddd' }}>
          <Space wrap>
            {pic && thumb(pic)}
            <strong>{row.primary}</strong>
            {override === '-'
              ? zh
                ? '不使用图片'
                : 'No image'
              : pic
                ? pic.key
                : matches.length
                  ? zh
                    ? '多个匹配项'
                    : 'Ambiguous'
                  : ref
                    ? (zh ? '未找到 · ' : 'Missing · ') + ref
                    : zh
                      ? '纯文字'
                      : 'Text only'}
            {!preview && (
              <Select
                aria-label={(zh ? '图片 · ' : 'Image for ') + row.primary}
                style={{ width: 165 }}
                disabled={busy}
                showSearch
                optionFilterProp="label"
                value={override ?? ''}
                options={choices}
                onChange={(key) => void run(() => workbookFiles.link(row.id, key))}
              />
            )}
            {!preview && ref && !override && pic && (
              <Button disabled={busy} onClick={() => void run(() => workbookFiles.link(row.id, pic.key))}>
                {zh ? '应用图片' : 'Apply image'}
              </Button>
            )}
            {!preview && /^https:\/\//i.test(ref) && !override && (
              <Button
                disabled={busy || !credit.trim()}
                onClick={() =>
                  void run(async () => {
                    await upload(ref, await workbookFiles.remoteImage(ref));
                  })
                }
              >
                {zh ? '从链接导入图库' : 'Copy URL to library'}
              </Button>
            )}
          </Space>
        </div>
      ))}
    </div>
  );
  if (preview)
    return (
      <>
        {review}
        <small>
          {zh
            ? '图片为可选项。导入后可检查并应用图片关联。'
            : 'Optional images. Review and apply explicit references after import.'}
        </small>
      </>
    );
  return (
    <Collapse
      items={[
        {
          key: 'pictures',
          label:
            (zh ? '词语图片 · ' : 'Word images · ') + entries.filter((e) => e.pic).length + ' / ' + rows.length,
          children: (
            <>
              {review}
              <h4>{zh ? '公开图库' : 'Public image library'}</h4>
              <p>
                {zh
                  ? '请仅上传有权公开的图片。文件名作为图片编号，批量上传时请将别名留空。'
                  : 'Upload only artwork you can publish. Use filenames as image keys. For bulk upload leave names blank.'}
              </p>
              <Space direction="vertical" style={{ width: '100%' }}>
                <Input
                  placeholder={zh ? '版权所有者及授权（必填）' : 'Owner and licence (required)'}
                  value={credit}
                  onChange={(e) => setCredit(e.target.value)}
                />
                <Input
                  placeholder={zh ? '分类（可选）' : 'Category (optional)'}
                  aria-label={zh ? '分类' : 'Category'}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
                <Input
                  placeholder={zh ? '别名，例如 pencil, 铅笔' : 'Names, e.g. pencil, 铅笔'}
                  value={aliases}
                  onChange={(e) => setAliases(e.target.value)}
                />
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.zip"
                  multiple
                  disabled={busy || !credit.trim()}
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = '';
                    void run(async () => {
                      for (const f of files) {
                        if (/\.zip$/i.test(f.name)) {
                          for (const [name, blob] of await unpack(f, /\.(png|webp|jpe?g)$/i))
                            await upload(name, blob);
                        } else await upload(f.name, f);
                      }
                    });
                  }}
                />
                <Input
                  placeholder={zh ? '搜索名称、编号或分类' : 'Search by name, key or category'}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                />
                <div style={{ maxHeight: 300, overflow: 'auto' }}>
                  {filtered.slice((page - 1) * pageSize, page * pageSize).map((p) => (
                    <div key={p.key}>
                      <Space wrap>
                        {thumb(p)}
                        {p.key} · {p.names.join(' / ')} · {p.category} · {p.credit} · {counts.get(p.key) ?? 0}{' '}
                        {zh ? '处引用' : 'explicit links'}
                        <Popconfirm
                          title={
                            zh ? '确定在所有引用处替换此图？' : 'Replace this picture everywhere it is used?'
                          }
                          onConfirm={() => document.getElementById('replace-' + p.key)?.click()}
                        >
                          <Button disabled={busy || !credit.trim()}>
                            {zh ? '替换所有引用' : 'Replace everywhere'}
                          </Button>
                        </Popconfirm>
                        <input
                          hidden
                          id={'replace-' + p.key}
                          type="file"
                          accept="image/png,image/webp,image/jpeg"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void run(() => upload(f.name, f, p));
                            e.target.value = '';
                          }}
                        />
                      </Space>
                    </div>
                  ))}
                </div>
                <Pagination
                  size="small"
                  hideOnSinglePage
                  current={page}
                  onChange={setPage}
                  total={filtered.length}
                  pageSize={pageSize}
                  showSizeChanger={false}
                />
              </Space>
            </>
          ),
        },
      ]}
    />
  );
}
