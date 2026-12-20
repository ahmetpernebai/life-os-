// Minimal Lucide-style inline SVG icons

const base = (size, inner) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

export const icons = {
  sun: (s = 18) =>
    base(s, '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'),
  moon: (s = 18) =>
    base(s, '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'),
  target: (s = 18) =>
    base(s, '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>'),
  checkSquare: (s = 18) =>
    base(s, '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m9 12 2 2 4-4"/>'),
  check: (s = 14) =>
    base(s, '<path d="m5 12.5 4.2 4.2L19 7" stroke-width="2.5"/>'),
  flame: (s = 16) =>
    base(s, '<path d="M12 2c.5 4-3 5.5-3 9.5a3 3 0 0 0 6 0c0-1.5-.5-2.5-1-3.5 2.5 1.5 4 4 4 6.5a6 6 0 1 1-12 0c0-4 3-7 6-12.5z"/>'),
  settings: (s = 18) =>
    base(s, '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'),
  plus: (s = 16) =>
    base(s, '<path d="M12 5v14M5 12h14"/>'),
  trash: (s = 15) =>
    base(s, '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>'),
  x: (s = 17) =>
    base(s, '<path d="M18 6 6 18M6 6l12 12"/>'),
  play: (s = 15) =>
    base(s, '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/>'),
  pause: (s = 15) =>
    base(s, '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>'),
  rotateCcw: (s = 15) =>
    base(s, '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  chevronLeft: (s = 16) =>
    base(s, '<path d="m15 18-6-6 6-6"/>'),
  chevronRight: (s = 16) =>
    base(s, '<path d="m9 18 6-6-6-6"/>'),
  sparkles: (s = 15) =>
    base(s, '<path d="m12 3-1.9 5.8L4 11l6.1 2.2L12 19l1.9-5.8L20 11l-6.1-2.2z"/>'),
  note: (s = 16) =>
    base(s, '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'),
  download: (s = 15) =>
    base(s, '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>'),
  upload: (s = 15) =>
    base(s, '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>'),
  arrowRight: (s = 15) =>
    base(s, '<path d="M5 12h14M13 6l6 6-6 6"/>'),
  alert: (s = 14) =>
    base(s, '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>'),
  listChecks: (s = 16) =>
    base(s, '<path d="m3 17 2 2 4-4M3 7l2 2 4-4M13 6h8M13 12h8M13 18h8"/>'),
  activity: (s = 16) =>
    base(s, '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>'),
  calendar: (s = 18) =>
    base(s, '<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
  barChart: (s = 18) =>
    base(s, '<path d="M18 20V10M12 20V4M6 20v-6"/>'),
  sunrise: (s = 18) =>
    base(s, '<path d="M12 2v8M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M8 6l4-4 4 4M16 18a4 4 0 0 0-8 0"/>'),
  clock: (s = 14) =>
    base(s, '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  mapPin: (s = 14) =>
    base(s, '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>'),
  lightbulb: (s = 16) =>
    base(s, '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.3 1 2.1V17h6v-.2c0-.8.3-1.6 1-2.1A7 7 0 0 0 12 2z"/>'),
  edit: (s = 14) =>
    base(s, '<path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  bed: (s = 16) =>
    base(s, '<path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9"/>'),
  fileText: (s = 15) =>
    base(s, '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>'),
  trendingUp: (s = 15) =>
    base(s, '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>'),
  bookOpen: (s = 18) =>
    base(s, '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'),
  volume: (s = 15) =>
    base(s, '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>'),
};
