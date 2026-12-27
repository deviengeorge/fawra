import { Avatar as DiceBear, Style } from '@dicebear/core';
import bottts from '@dicebear/styles/bottts.json';

const style = new Style(bottts);
const cache = new Map<string, string>();

/** Same id, same robot. Drawn on the device, nothing saved. */
export function avatarUri(id: string) {
  let src = cache.get(id);
  if (!src) cache.set(id, (src = new DiceBear(style, { seed: id }).toDataUri()));
  return src;
}

export const Avatar = ({ id }: { id: string }) => <img className="avatar" src={avatarUri(id)} alt="" />;
