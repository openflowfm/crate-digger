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
