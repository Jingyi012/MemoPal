import { apiClient } from '../lib/apiClient';
export type Picture = { key: string; names: string[]; category: string; credit: string; version: string };
type Library = { pictures: Picture[]; links: { itemId: string; key: string }[] };
const url = '/v1/word-pictures';
async function library(): Promise<Library> {
  const { data } = await apiClient.get(url);
  return data.data ?? data;
}

export const workbookFiles = {
  library,
  thumbnail(picture: Picture) {
    return (
      apiClient.defaults.baseURL +
      url +
      '/' +
      encodeURIComponent(picture.key) +
      '/' +
      picture.version +
      '/thumb'
    );
  },
  async link(itemId: string, key: string) {
    await apiClient.put(url + '/links', { itemId, key });
  },
  async save(picture: Omit<Picture, 'version'> & { full: string; thumb: string }, replace = false) {
    const { data } = await apiClient.put(url + '?replace=' + replace, picture);
    return (data.data ?? data).key as string;
  },
  async remoteImage(ref: string) {
    const response = await fetch(ref, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    });
    if (!response.ok || !response.headers.get('Content-Type')?.startsWith('image/')) throw Error();
    return response.blob();
  },
  async image(key: string, version: string) {
    const response = await apiClient.get<ArrayBuffer>(
      url + '/' + encodeURIComponent(key) + '/' + encodeURIComponent(version) + '/full',
      { responseType: 'arraybuffer' },
    );
    return new Uint8Array(response.data);
  },
};

export async function addWorkbookPicture(key: string, image: { full: string; thumb: string }, credit: string) {
  const savedKey = await workbookFiles.save({
    key,
    names: [key],
    category: 'Course illustrations',
    credit,
    ...image,
  });
  if (savedKey !== key) throw Error('Picture key mismatch');
}
