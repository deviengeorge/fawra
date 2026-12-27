import { useEffect, useState } from 'react';
import type { BillLine } from '../lib/money';
import { receiptImage } from '../lib/receiptImage';
import { shareFile, waLink } from '../lib/share';
import { playerText } from '../lib/summary';
import type { Session } from '../lib/types';
import { useStore } from '../store';
import { avatarUri } from './Avatar';
import { Dialog } from './Dialog';

export function Receipt({ session, line, onClose }: { session: Session; line: BillLine; onClose: () => void }) {
  const { data } = useStore();
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);

  // built up front: iOS rejects navigator.share after slow async work
  useEffect(() => {
    let url = '';
    let closed = false;
    receiptImage(session, line, avatarUri(line.id)).then(
      (file) => { if (!closed) setImage({ file, url: (url = URL.createObjectURL(file)) }); },
      () => setFailed(true),
    );
    return () => { closed = true; URL.revokeObjectURL(url); };
  }, [line.id]); // the session cannot change while this dialog is open

  return (
    <Dialog title="الإيصال" onClose={onClose}>
      {image && <div className="receipt-scroll"><img className="receipt" src={image.url} alt={`إيصال ${line.name}: ${line.total} ج`} /></div>}
      {failed && <p className="error">معرفناش نعمل الصورة. ابعتها رسالة.</p>}
      <button disabled={!image} onClick={() => shareFile(image!.file)}>{image || failed ? 'ابعت صورة' : 'بيتجهز…'}</button>
      <a className="button" target="_blank" rel="noopener" href={waLink(data.players.find((p) => p.id === line.id)?.phone, playerText(session, line, false))}>ابعت رسالة</a>
    </Dialog>
  );
}
