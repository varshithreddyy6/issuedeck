import { initials } from '../../utils/format';

interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  title?: string;
}

export function Avatar({ name, size = 'md', title }: AvatarProps) {
  const classes = ['avatar', size !== 'md' ? `avatar--${size}` : ''].filter(Boolean).join(' ');
  return (
    <span className={classes} title={title ?? name} aria-hidden="true">
      {initials(name) || '?'}
    </span>
  );
}
