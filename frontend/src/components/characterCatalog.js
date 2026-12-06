// Recipe IDs are also allowlisted server-side in drl/characters.py.
export const CHARACTER_OPTIONS={
 kind:[['human','Bạn hoạt hình'],['whale','Buddy cá voi']],
 skin:[['sand','Cát ấm','#e6b18b'],['peach','Đào','#f5c3a5'],['honey','Mật ong','#c88f5b'],['bronze','Đồng','#ad704e'],['umber','Nâu ấm','#87533c'],['espresso','Nâu đậm','#583a30'],['rose','Hồng ấm','#e9ac9c'],['ivory','Ngà','#ffdbc4']],
 hair:[['sweep','Mái nghiêng'],['bob','Tóc ngắn ôm'],['curls','Tóc xoăn'],['crop','Tóc gọn'],['bun','Tóc búi'],['none','Không tóc']],
 hair_color:[['ink','Đen mực','#293447'],['brown','Nâu','#674335'],['chestnut','Hạt dẻ','#995c40'],['gold','Vàng','#d5a54e'],['silver','Bạc','#b7c4d5'],['plum','Tím mận','#765575']],
 eyes:[['bright','Rạng rỡ'],['happy','Vui vẻ'],['calm','Thư thái']],
 mouth:[['smile','Mỉm cười'],['grin','Cười tươi'],['soft','Nhẹ nhàng']],
 outfit:[['hoodie','Áo hoodie'],['jacket','Áo khoác'],['tee','Áo phông']],
 shirt:[['teal','Xanh ngọc','#159d99'],['blue','Xanh biển','#3678bd'],['violet','Tím','#8770c1'],['coral','Cam san hô','#db7d6d'],['gold','Vàng nắng','#d9a84c'],['slate','Xanh đá','#556a85']],
 accessory:[['none','Không phụ kiện'],['round','Kính tròn'],['square','Kính vuông'],['headphones','Tai nghe'],['cap','Mũ lưỡi trai']],
 background:[['mint','Vườn bạc hà','#d6f3e9'],['sky','Mây xanh','#dceefa'],['lilac','Chiều tím','#eae2f8'],['peach','Nắng đào','#fae5d9'],['night','Đêm sao','#23354d']],
 whale_color:[['ocean','Đại dương','#37b6d6'],['mint','Bạc hà','#4cbca6'],['violet','Tử đinh hương','#aa8bd4'],['rose','Hồng biển','#e391b4'],['gold','Nắng biển','#e5b85e']],
 whale_pattern:[['plain','Trơn'],['stars','Ngôi sao'],['freckles','Đốm nhỏ']],
 whale_accessory:[['none','Không phụ kiện'],['round','Kính tròn'],['scarf','Khăn quàng'],['headphones','Tai nghe'],['sailor','Mũ thủy thủ']],
};
export const DEFAULT_CHARACTER={version:1,...Object.fromEntries(Object.entries(CHARACTER_OPTIONS).map(([key,options])=>[key,options[0][0]]))};
export const normalizeCharacter=value=>Object.fromEntries(Object.entries(DEFAULT_CHARACTER).map(([key,fallback])=>[key,key==='version'?1:CHARACTER_OPTIONS[key].some(([id])=>id===value?.[key])?value[key]:fallback]));
export const characterColor=(key,value)=>CHARACTER_OPTIONS[key]?.find(([id])=>id===value)?.[2]||'#159d99';
export const CHARACTER_GROUPS={human:[['skin','Màu da'],['hair','Kiểu tóc'],['hair_color','Màu tóc'],['eyes','Đôi mắt'],['mouth','Nụ cười'],['outfit','Trang phục'],['shirt','Màu áo'],['accessory','Phụ kiện'],['background','Phông nền']],whale:[['whale_color','Màu Buddy'],['whale_pattern','Họa tiết'],['eyes','Đôi mắt'],['mouth','Nụ cười'],['whale_accessory','Phụ kiện'],['background','Phông nền']]};
