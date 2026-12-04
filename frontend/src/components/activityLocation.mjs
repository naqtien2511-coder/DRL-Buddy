/** Display-only shortening for a known, explicitly stated NVC address.
 * Never infer a room/campus; retain the full source for disclosure. */
export function activityLocation(location, campus) {
  const full = String(location || '').trim();
  const place = String(campus || '').trim();
  const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
  const isNvc = normalize(place).replace(/[^a-z]/g, '') === 'nvc';
  const first = full.split(',')[0].trim();
  const knownAddress = /227\s+nguyen van cu/.test(normalize(full));
  const room = /^(phong|hoi truong|giang duong|sanh|khu|toa)\s/.test(normalize(first));
  const short = isNvc && knownAddress && room && first.length <= 80 && first.length < full.length ? first : full;
  return { full, short, shortened: short !== full, badge: place ? (/^cơ sở\s/i.test(place) ? place : `Cơ sở ${place}`) : '' };
}
