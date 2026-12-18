const attrs = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;
const icons = {
  expand: <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />,
  collapse: <path d="M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5" />,
  chef: <path d="M7 14a4 4 0 0 1-1-7.8 6 6 0 0 1 12 0A4 4 0 0 1 17 14v6H7ZM7 17h10" />,
  book: <path d="M5 3h14v18l-7-4-7 4ZM9 7h6M9 10h4" />,
  bookmark: <path d="M6.5 4h11v16L12 16l-5.5 4V4Z" />,
  send: <path d="m2 3 20 8-8 3-3 8L2 3Zm0 0 12 11" />,
  chat: <path d="M20 11a8 8 0 0 1-8 8H4l1-5a8 8 0 1 1 15-3ZM8 10h8M8 13h5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></>,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  check: <path d="m5 12 4 4 10-10" />,
};

export function KitchenIcon({ name = 'chef' }: { name?: keyof typeof icons }) {
  return <svg {...attrs}>{icons[name]}</svg>;
}
