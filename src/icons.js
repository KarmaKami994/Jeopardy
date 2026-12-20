const shapes = {
  users: '<circle cx="9" cy="8" r="3.6"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5q4 1 4 5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M9 9v1m6-1v1m-6.5 4.5q3.5 4 7 0"/>',
  star: '<path d="m12 2 3.1 6.5 7.1 1-5.1 5 1.2 7-6.3-3.4-6.3 3.4 1.2-7-5.1-5 7.1-1Z"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  play: '<path fill="currentColor" d="M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  shrink: '<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  sound: '<path d="M3 9v6h4l5 5V4L7 9Zm13-1q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9v6h4l5 5V4L7 9Zm13 0 6 6m-6 0 6-6"/>',
  undo: '<path d="m8 5-5 5 5 5m-5-5h11q7 0 7 9"/>',
  reset: '<path d="M3 4v6h6M3.5 10a9 9 0 1 1 2 8"/>',
  stats: '<path d="M3 3v18h18M8 16v-5m5 5V5m5 11V8"/>',
  cup: '<path d="M6 3h12v5q0 7-6 7T6 8zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v6m-4 0h8"/>',
  snow: Array.from({length:6},(_,i)=>'<path transform="rotate('+60*i+' 12 12)" d="M12 12V1M9 3l3 3 3-3"/>').join(''),
  tree: '<path d="M12 2 5.5 10h3l-5 7.5h17l-5-7.5h3ZM12 18v4"/>',
  gift: '<path d="M4 12v9h16v-9M2 8h20v4H2Zm10 0v13m0-13Q1 8 6 3q4-2 6 5 2-7 6-5 5 5-6 5Z"/>',
  heart: '<path d="M12 21 4 13C-2 6 6-1 12 6c6-7 14 0 8 7Z"/>',
  bell: '<path d="M12 2v2m0 0c-8 0-5 9-9 13h18c-4-4-1-13-9-13ZM10 20q2 3 4 0"/>'
};
export const icon = name => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + shapes[name] + '</svg>';
export const badges = ['snow','tree','star','gift','heart','bell'];
