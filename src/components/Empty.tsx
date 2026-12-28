import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/** Nothing here yet: what is missing, and the one thing that fills it. */
export const Empty = ({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) => (
  <div className="flex flex-col items-center gap-2 rounded-card border-[1.5px] border-dashed border-line px-4 py-6 text-center">
    <span className="grid size-14 place-items-center rounded-full bg-deep text-soft [&_svg]:size-7">
      <Icon name={icon} />
    </span>
    <p className="font-display text-title font-extrabold">{title}</p>
    {children}
  </div>
);
