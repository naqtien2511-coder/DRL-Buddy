/** Search only the literal saved place; never infer coordinates, room or campus. */
export function activityMap(location) {
  const query=String(location||'').replace(/\s+/g,' ').trim();
  const normalized=query.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
  if(!query || /^(?:[-–—?.]+|n\/?a|null|none|tbd|chua.*|khong ro.*|se thong bao.*|dang cap nhat.*)$/i.test(normalized))return null;
  // A meeting URL or online platform is not a physical address. Mixed-mode
  // locations are left untouched for the user to check against the source.
  if(/https?:\/\/|truc tuyen|\bonline\b|\bzoom\b|\bteams\b|google meet|\bvirtual\b/.test(normalized))return null;
  if(/^(?:phong|hoi truong|giang duong|toa|tang|sanh)\s+[a-z]?\d*[a-z]?\d*$/i.test(normalized))return null;
  return {
    query,
    search:`https://www.google.com/maps/search/?${new URLSearchParams({api:'1',query})}`,
    directions:`https://www.google.com/maps/dir/?${new URLSearchParams({api:'1',destination:query})}`,
    embed:`https://maps.google.com/maps?${new URLSearchParams({q:query,output:'embed'})}`,
  };
}
