import { Avatar } from '@mui/material';

/** "Jane Doe" -> "JD", "Cher" -> "C". Uses code points, so non-Latin and emoji names work. */
function initials(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  const first = [...(words[0] ?? '')][0] ?? '';
  const last = words.length > 1 ? ([...(words[words.length - 1] ?? '')][0] ?? '') : '';
  return (first + last).toUpperCase();
}

/** Initials in a circle. Decorative: the name is always shown or announced next to it. */
export function UserAvatar({ fullName, size = 34 }: { fullName: string; size?: number }) {
  return (
    <Avatar aria-hidden sx={{ width: size, height: size }}>
      {initials(fullName)}
    </Avatar>
  );
}
