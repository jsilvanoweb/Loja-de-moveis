import {
  Armchair,
  Bed,
  BedDouble,
  Briefcase,
  DoorClosed,
  FolderTree,
  Lamp,
  LayoutGrid,
  Sofa,
  Sparkles,
  Tv,
  Utensils,
  type LucideIcon,
} from 'lucide-react';

export const CATEGORY_ICON_OPTIONS: { value: string; label: string; icon: LucideIcon }[] = [
  { value: 'Sofa', label: 'Sofá', icon: Sofa },
  { value: 'BedDouble', label: 'Quarto / Casal', icon: BedDouble },
  { value: 'Bed', label: 'Cama', icon: Bed },
  { value: 'Utensils', label: 'Jantar / Cozinha', icon: Utensils },
  { value: 'DoorClosed', label: 'Guarda-Roupa', icon: DoorClosed },
  { value: 'Tv', label: 'Sala / TV', icon: Tv },
  { value: 'Armchair', label: 'Poltrona', icon: Armchair },
  { value: 'Briefcase', label: 'Escritório', icon: Briefcase },
  { value: 'Sparkles', label: 'Decoração', icon: Sparkles },
  { value: 'Lamp', label: 'Iluminação', icon: Lamp },
  { value: 'LayoutGrid', label: 'Geral', icon: LayoutGrid },
  { value: 'FolderTree', label: 'Coleção', icon: FolderTree },
];

const ICON_MAP: Record<string, LucideIcon> = Object.fromEntries(
  CATEGORY_ICON_OPTIONS.map((item) => [item.value, item.icon])
);

export function CategoryIcon({
  name,
  size = 20,
  className = '',
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const Icon = ICON_MAP[name] ?? LayoutGrid;
  return <Icon size={size} className={className} />;
}
