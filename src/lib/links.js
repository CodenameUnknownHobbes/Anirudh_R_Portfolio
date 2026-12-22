// Links that leave the site open in a new tab and cannot reach back to this one.
export const external = (url) =>
  (url.startsWith('https://') ? { target: '_blank', rel: 'noopener noreferrer' } : {});

export const bare = (url) => url.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '');
