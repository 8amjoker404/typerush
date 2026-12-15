export const places = ['1st', '2nd', '3rd', '4th']
export const fmt = (ms) =>
  Math.floor(ms / 60000) +
  ':' +
  ((Math.floor(ms / 100) / 10) % 60).toFixed(1).padStart(4, '0')
