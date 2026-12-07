// Crate-Digger's few glyphs, drawn in zen's Icon (they take the text colour and size).
import { Icon, type IconProps } from '@satoramoto/zen';

type P = Omit<IconProps, 'children'>;
export const PlayIcon = (p: P) => <Icon {...p}><path d="M7 4.5v15l12.5-7.5z" fill="currentColor" /></Icon>;
export const PauseIcon = (p: P) => <Icon {...p}><path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z" fill="currentColor" /></Icon>;
export const SearchIcon = (p: P) => <Icon {...p}><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></Icon>;
export const CloseIcon = (p: P) => <Icon {...p}><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></Icon>;
export const ChevronIcon = ({ open, ...p }: P & { open?: boolean }) => <Icon {...p}><path d={open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></Icon>;
export const FolderIcon = (p: P) => <Icon {...p}><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4l2 2h9A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" fill="none" stroke="currentColor" strokeWidth="1.8" /></Icon>;
export const LogoIcon = (p: P) => <Icon {...p}><circle cx="12" cy="12" r="10" fill="none" stroke="var(--action)" strokeWidth="2" /><circle cx="12" cy="12" r="3.4" fill="var(--action)" /></Icon>;
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
export const PlusIcon = (p: P) => <Icon {...p}><path d="M5 12h14M12 5v14" {...line} /></Icon>;
export const CrateIcon = (p: P) => <Icon {...p}><path d="M3.5 8.5h17l-1.2 10a1 1 0 0 1-1 .9H5.7a1 1 0 0 1-1-.9zM7 8.5V5.5M10.3 8.5V4.5M13.7 8.5V5M17 8.5V6M9 13h6" {...line} /></Icon>;
export const StemsIcon = (p: P) => <Icon {...p}><path d="M4 7h3M4 12h7M4 17h4M11 7h9M15 12h5M12 17h8" {...line} /><circle cx="9" cy="7" r="2" {...line} /><circle cx="13" cy="12" r="2" {...line} /><circle cx="10" cy="17" r="2" {...line} /></Icon>;
export const SettingsIcon = (p: P) => <Icon {...p}><circle cx="12" cy="12" r="3" {...line} /><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18" {...line} /></Icon>;
export const CheckIcon = (p: P) => <Icon {...p}><path d="M5 12.5 10 17.5 19 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></Icon>;
export const SleevesIcon = (p: P) => <Icon {...p}><rect x="8" y="7" width="12" height="14" rx="1.5" {...line} /><path d="M5 17V4h12" {...line} /></Icon>;
export const ListIcon = (p: P) => <Icon {...p}><path d="M8 6h13M8 12h13M8 18h13M3 6h.2M3 12h.2M3 18h.2" {...line} /></Icon>;
export const MoreIcon = (p: P) => <Icon {...p}>{[5, 12, 19].map(x => <circle key={x} cx={x} cy="12" r="1.65" fill="currentColor" />)}</Icon>;
