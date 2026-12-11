/*!
 * Lucide icon license.
 * https://lucide.dev/license
 * ISC License
 * Copyright (c) 2026 Lucide Icons and Contributors
 *
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
 * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 */

const icons = {
  up: <path d="M12 19V5m-6 6 6-6 6 6" />,
  search: <><circle cx="10.75" cy="10.75" r="5.75" /><path d="m15 15 4.5 4.5" /></>,
  recipes: <>
    <path fill="currentColor" fillOpacity=".12"
      d="M6 14.3a4.25 4.25 0 0 1 .8-8.4c.4 0 .8.05 1.2.16a4.5 4.5 0 0 1 8 0c.4-.11.8-.16 1.2-.16a4.25 4.25 0 0 1 .8 8.4v4.45A2.25 2.25 0 0 1 15.75 21h-7.5A2.25 2.25 0 0 1 6 18.75Z" />
    <path d="M6.3 16.8h11.4" />
  </>,
  cooking: <>
    <path fill="currentColor" fillOpacity=".12" d="M3.5 12.5h13v2a4.5 4.5 0 0 1-4.5 4.5H8a4.5 4.5 0 0 1-4.5-4.5Z" />
    <path d="m16.5 14 4.25-1.75M7.5 9c-1.65-1.6 1.65-2.65 0-4.25m4.5 4.25c-1.65-1.6 1.65-2.65 0-4.25M18.5 4.75v4m-2-2h4" />
  </>,
  articles: <>
    <path fill="currentColor" fillOpacity=".12"
      d="M6 3.5h11v14.75a2.25 2.25 0 0 0 2.25 2.25H6a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3Z" />
    <path d="M17 8h4.5v10.25a2.25 2.25 0 0 1-2.25 2.25M6.75 8h6.5M6.75 11.75h6.5M6.75 15.5h3.5" />
  </>,
  about: <>
    <circle cx="9.25" cy="8" r="3.5" fill="currentColor" fillOpacity=".12" />
    <path fill="currentColor" fillOpacity=".12"
      d="M2.75 19.5v-1a5.25 5.25 0 0 1 5.25-5.25h2.5a5.25 5.25 0 0 1 5.25 5.25v1Z" />
    <path d="M16 5.1a3.15 3.15 0 0 1 0 6.1m1.5 2.55a4.75 4.75 0 0 1 3.75 4.65v1.1" />
  </>,
};

export function NavIcon({ name }: { name: keyof typeof icons }) {
  return <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.85"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{icons[name]}</svg>;
}
