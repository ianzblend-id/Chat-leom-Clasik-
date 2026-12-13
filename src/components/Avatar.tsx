import React from 'react';
import { Bookmark, Megaphone, Users } from 'lucide-react';
import { ChatType } from '../types/chat';

interface AvatarProps {
  initials: string;
  color: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  chatType?: ChatType;
  className?: string;
}

const COLOR_GRADIENTS: Record<string, string> = {
  '#F97316': 'from-[#FB923C] to-[#EA580C]',
  '#EA580C': 'from-[#F97316] to-[#C2410C]',
  '#D97706': 'from-[#F59E0B] to-[#B45309]',
  '#B45309': 'from-[#D97706] to-[#92400E]',
  '#52525B': 'from-[#71717A] to-[#3F3F46]',
  '#3F3F46': 'from-[#52525B] to-[#27272A]',
  '#DC2626': 'from-[#EF4444] to-[#B91C1C]',
  '#78716C': 'from-[#A8A29E] to-[#57534E]',
};

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  initials,
  color,
  size = 'md',
  chatType = 'direct',
  className = '',
}) => {
  const gradient = COLOR_GRADIENTS[color] || COLOR_GRADIENTS['#F97316'];
  const sizeClass = SIZE_CLASSES[size];
  const iconDim = size === 'xl' ? 'w-7 h-7' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  return (
    <div
      className={`rounded-xl bg-gradient-to-br ${gradient} ${sizeClass} border border-white/15 shadow-sm flex items-center justify-center font-bold text-white select-none shrink-0 tracking-tight ${className}`}
      aria-hidden="true"
    >
      {chatType === 'saved' ? (
        <Bookmark className={`${iconDim} fill-current`} />
      ) : chatType === 'channel' ? (
        <Megaphone className={iconDim} />
      ) : chatType === 'group' ? (
        <Users className={iconDim} />
      ) : (
        initials
      )}
    </div>
  );
};
