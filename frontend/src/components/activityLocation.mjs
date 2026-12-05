/** Display-only venue/campus labels from explicit saved evidence.
 * Never turn a room alone or generic DHQG affiliation into a guessed campus. */
export function activityLocation(location, campus) {
  const full=String(location||'').trim(),place=String(campus||'').trim();
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
  const text=normalize(full),code=normalize(place).replace(/[^a-z]/g,'');
  const campusNvc=/^(?:coso)?(?:nvc|nguyenvancu)$/.test(code);
  const campusDhqg=/^(?:coso)?(?:dhqg|linhtrung|khudothidhqg)$/.test(code);
  const addressNvc=/227\s+nguyen van cu/.test(text);
  const addressDhqg=/khu do thi\s+(?:dai hoc quoc gia|dhqg)|co so\s+(?:linh trung|dhqg)/.test(text);
  const conflict=(campusNvc&&addressDhqg)||(campusDhqg&&addressNvc)||(addressNvc&&addressDhqg);
  const nvc=!conflict&&(campusNvc||(!place&&addressNvc));
  const dhqg=!conflict&&(campusDhqg||(!place&&addressDhqg));
  const first=full.split(',')[0].trim();
  const room=/^(phong|hoi truong|giang duong|sanh|toa)\s/.test(normalize(first));
  const known=(!conflict)&&((nvc&&addressNvc)||(dhqg&&addressDhqg));
  const short=known&&room&&first.length<=80&&first.length<full.length?first:full;
  const badge=nvc?'Cơ sở NVC':dhqg?'Cơ sở ĐHQG':place?(/^cơ sở\s/i.test(place)?place:`Cơ sở ${place}`):'';
  return {full,short,shortened:short!==full,badge};
}
export function activityListLocation(location,campus){
  const result=activityLocation(location,campus);
  return result.shortened&&result.badge?`${result.short} · ${result.badge}`:result.short;
}
