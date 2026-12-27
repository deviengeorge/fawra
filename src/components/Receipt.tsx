import { Avatar } from './Avatar';
import { useEffect, useRef, useState } from 'react';
import { clock, date } from '../lib/format';
import type { BillLine } from '../lib/money';
import { receiptFile, shareFile } from '../lib/share';
import type { Session } from '../lib/types';
import { Dialog } from './Dialog';

export function Receipt({ session, line, onClose }: { session: Session; line: BillLine; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [files, setFiles] = useState<{ png: File; pdf: File } | null>(null);
  const [failed, setFailed] = useState(false);

  // built up front: iOS rejects navigator.share after slow async work
  useEffect(() => {
    const name = `receipt-${line.name}`;
    (async () => {
      const png = await receiptFile(ref.current!, name, 'png');
      const pdf = await receiptFile(ref.current!, name, 'pdf');
      setFiles({ png, pdf });
    })().catch(() => setFailed(true));
  }, [line.name]);

  return (
    <Dialog title="الإيصال" onClose={onClose}>
      <div className="receipt-scroll">
        <div className="receipt" ref={ref}>
          <header>
            <p>حساب الروم · صفارة النهاية</p>
            <h3>{session.room.name}</h3>
            <p>{date(session.createdAt)}</p>
          </header>
          <p className="who"><Avatar id={line.id} /> {line.name}</p>
          <dl>
            <dt>وقت السنجل</dt><dd><bdi>{clock(line.singleMs)}</bdi></dd>
            <dt>وقت المالتي</dt><dd><bdi>{clock(line.multiMs)}</bdi></dd>
            <dt>حساب اللعب</dt><dd>{line.play} ج</dd>
            {line.items.map((o) => (
              <div className="pair" key={o.id}><dt>{o.name}</dt><dd>{o.price} ج</dd></div>
            ))}
          </dl>
          <p className="sum"><span>الإجمالي</span><b>{line.total} ج</b></p>
        </div>
      </div>
      {failed && <p className="error">معرفناش نعمل الإيصال. اقفل وجرب تاني.</p>}
      <button disabled={!files} onClick={() => shareFile(files!.png)}>{files ? 'ابعت صورة' : 'بيتجهز…'}</button>
      <button disabled={!files} onClick={() => shareFile(files!.pdf)}>ابعت PDF</button>
    </Dialog>
  );
}
