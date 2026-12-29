import { apiClient } from '../lib/apiClient';
type Picture = { key: string; names: string[]; category: string; credit: string; version: string };
type Library = { pictures: Picture[]; links: { itemId: string; key: string }[] };
const url = '/v1/word-pictures';
async function library(): Promise<Library> {
  const { data } = await apiClient.get(url);
  return data.data ?? data;
}

export const workbookFiles = {
  library,
  async image(key: string, version: string) {
    const response = await apiClient.get<ArrayBuffer>(
      url + '/' + encodeURIComponent(key) + '/' + encodeURIComponent(version) + '/full',
      { responseType: 'arraybuffer' },
    );
    return new Uint8Array(response.data);
  },
};
