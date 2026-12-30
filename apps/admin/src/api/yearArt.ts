import { apiClient } from '../lib/apiClient';

export async function addYearPicture(key: string, image: { full: string; thumb: string }) {
  const { data } = await apiClient.put('/v1/word-pictures?replace=false', {
    key, names: [key], category: 'Year 3', credit: 'MemoPal AI illustrations', ...image,
  });
  if ((data.data ?? data).key !== key) throw Error('Picture key mismatch');
}
