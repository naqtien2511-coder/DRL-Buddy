/** Display only: use the signed-in account, never the shared student profile. */
export function shortGreetingName(user) {
  if (!user) return '';
  const value = user.display_name || user.username || '';
  if (typeof value !== 'string') return '';
  const clean = value.replace(/[\u0000-\u001f\u007f]/g, ' ').split(/[([（]/u)[0].trim();
  const first = clean.split(/\s+/u)[0] || '';
  // Do not turn an email/URL into a friendly name, or let an unbroken handle
  // stretch the hero. The actual account identity is unchanged everywhere else.
  if (/@|:\/\//u.test(first)) return '';
  const chars = Array.from(first);
  return chars.length > 24 ? chars.slice(0, 24).join('') + '…' : first;
}

export function dashboardGreeting(name = '', hour = new Date().getHours()) {
  const greeting = hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  return `${greeting}${name ? `, ${name}` : ''}!`;
}
