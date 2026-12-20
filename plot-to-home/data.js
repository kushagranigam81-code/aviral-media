/* Plot-to-Home Simulator: layout templates, regional styles, Vastu and narration.
   All layouts are illustrative concepts, not Aviral Infratech project layouts. */
(function () {
const FM = 3.3; // front open margin in ft (about 1 m, UP Building Bye-laws 2025, plotted homes under 150 sq m)

/* Slicing trees in feet. 'h' splits along depth (front to back), 'v' splits along width (left to right). */
const H = (...a) => ({ d: 'h', a }), V = (...a) => ({ d: 'v', a });
/* Every plan has a circulation spine, the way an architect draws it: entry porch -> living -> dining (the central hall) -> a family lounge/passage in deeper homes.
   Each bedroom, the kitchen and the common toilet open off that spine; the staircase starts from the living or lounge; attached toilets sit beside their bedroom.
   The staircase rectangle is the same on both floors. scene.js wallsFor() places the doors from these adjacencies. */
const T = {
600: { w: 20, d: 30,
 G: H([10, V([8, 'park'], [12, 'living'])], [16.7, V([13, H([7.7, V([7.5, 'kitchen'], [5.5, 'dining'])], [9, 'mbed'])], [7, H([10, 'stairs'], [6.7, 'toilet'])])]),
 F: H([10, V([8, 'balc'], [12, 'bed'])], [16.7, V([13, H([7.7, 'lounge'], [9, V([9, 'terr'], [4, 'util'])])], [7, H([10, 'stairs'], [6.7, 'toilet'])])]) },
800: { w: 20, d: 40,
 G: H([16, V([8, 'park'], [12, H([5, V([4, 'pooja'], [8, 'porch'])], [11, 'living'])])], [20.7, V([12.5, H([8, V([7, 'kitchen'], [5.5, 'dining'])], [12.7, 'mbed'])], [7.5, H([10.5, 'stairs'], [5.7, 'toilet'], [4.5, 'util'])])]),
 F: H([16, H([4, 'balc'], [12, V([12.5, 'bed'], [7.5, 'toilet'])])], [20.7, V([12.5, H([8, 'lounge'], [12.7, 'bed'])], [7.5, H([10.5, 'stairs'], [5.7, 'toilet'], [4.5, 'util'])])]) },
1000: { w: 25, d: 40,
 G: H([16, V([10, 'park'], [15, H([5, V([4, 'pooja'], [11, 'porch'])], [11, 'living'])])], [9, V([9, 'kitchen'], [16, 'dining'])], [11.7, V([13, 'mbed'], [5, 'toilet'], [7, 'stairs'])]),
 F: H([4, 'balc'], [12, V([15, 'bed'], [10, 'study'])], [9, 'lounge'], [11.7, V([13, 'bed'], [5, 'toilet'], [7, 'stairs'])]) },
1200: { w: 30, d: 40,
 G: H([16, V([11, 'park'], [19, H([5, V([4, 'pooja'], [15, 'porch'])], [11, 'living'])])], [9.5, V([9, 'kitchen'], [13, 'dining'], [8, 'stairs'])], [11.2, V([13, 'mbed'], [5, 'toilet'], [12, 'bed'])]),
 F: H([16, H([4, 'balc'], [12, V([12, 'bed'], [5, 'toilet'], [13, 'study'])])], [9.5, V([22, 'lounge'], [8, 'stairs'])], [11.2, V([13, 'bed'], [5, 'toilet'], [12, 'terr'])]) },
1400: { w: 35, d: 40,
 G: H([16, V([11, 'park'], [24, H([5, V([4, 'pooja'], [20, 'porch'])], [11, 'living'])])], [9.5, V([9, 'kitchen'], [15, 'dining'], [11, 'stairs'])], [11.2, V([13, 'mbed'], [5.5, 'toilet'], [11, 'bed'], [5.5, 'toilet'])]),
 F: H([16, H([4, 'balc'], [12, V([14, 'bed'], [6, 'toilet'], [15, 'bed'])])], [9.5, V([24, 'lounge'], [11, 'stairs'])], [11.2, V([13, 'study'], [5.5, 'toilet'], [16.5, 'terr'])]) },
1600: { w: 40, d: 40,
 G: H([16, V([12, 'park'], [28, H([5, V([24, 'porch'], [4, 'pooja'])], [11, V([11, 'bed'], [17, 'living'])])])], [9.5, V([10, 'kitchen'], [17, 'dining'], [9, 'stairs'], [4, 'toilet'])], [11.2, V([14, 'mbed'], [6, 'toilet'], [13, 'bed'], [7, 'toilet'])]),
 F: H([16, H([4, 'balc'], [12, V([16, 'bed'], [6, 'toilet'], [18, 'study'])])], [9.5, V([27, 'lounge'], [9, 'stairs'], [4, 'toilet'])], [11.2, V([14, 'bed'], [6, 'toilet'], [20, 'terr'])]) },
2000: { w: 40, d: 50,
 G: H([16, V([12, 'park'], [28, H([5, V([24, 'porch'], [4, 'pooja'])], [11, V([11, 'bed'], [17, 'living'])])])], [12.7, V([11, 'kitchen'], [19, 'dining'], [10, 'stairs'])], [18, V([15, 'mbed'], [6, 'toilet'], [13, 'bed'], [6, 'toilet'])]),
 F: H([16, H([4, 'balc'], [12, V([16, 'bed'], [6, 'toilet'], [18, 'study'])])], [12.7, V([30, 'lounge'], [10, 'stairs'])], [18, V([15, 'bed'], [6, 'toilet'], [19, 'terr'])]) },
2400: { w: 40, d: 60,
 G: H([16, V([12, 'park'], [28, H([5, V([24, 'porch'], [4, 'pooja'])], [11, V([11, 'bed'], [17, 'living'])])])], [12.7, V([11, 'kitchen'], [19, 'dining'], [10, 'stairs'])], [28, V([15, H([14, 'bed'], [14, 'mbed'])], [10, H([18, 'lounge'], [5, 'toilet'], [5, 'toilet'])], [15, H([14, V([10, 'bed'], [5, 'toilet'])], [14, 'study'])])]),
 F: H([16, H([4, 'balc'], [12, V([16, 'bed'], [6, 'toilet'], [18, 'study'])])], [12.7, V([30, 'lounge'], [10, 'stairs'])], [14, V([15, 'bed'], [6, 'toilet'], [19, 'bed'])], [14, V([34, 'terr'], [6, 'toilet'])]) },
3000: { w: 50, d: 60,
 G: H([16, V([12, 'park'], [12, 'park'], [26, H([5, V([22, 'porch'], [4, 'pooja'])], [11, V([10, 'bed'], [16, 'living'])])])], [12.7, V([6, 'util'], [13, 'kitchen'], [21, 'dining'], [10, 'stairs'])], [28, V([17, H([14, 'bed'], [14, 'mbed'])], [12, H([18, 'lounge'], [5, 'toilet'], [5, 'toilet'])], [21, H([14, V([15, 'bed'], [6, 'toilet'])], [14, 'study'])])]),
 F: H([16, H([4, 'balc'], [12, V([18, 'bed'], [7, 'toilet'], [25, 'study'])])], [12.7, V([14, 'study'], [26, 'lounge'], [10, 'stairs'])], [28, V([17, H([14, 'bed'], [14, 'bed'])], [12, H([18, 'lounge'], [5, 'toilet'], [5, 'toilet'])], [21, 'terr'])]) },
4000: { w: 50, d: 80,
 G: H([16, V([12, 'park'], [12, 'park'], [26, H([5, V([22, 'porch'], [4, 'pooja'])], [11, V([10, 'bed'], [16, 'living'])])])], [12.7, V([6, 'util'], [13, 'kitchen'], [21, 'dining'], [10, 'stairs'])], [48, V([17, H([16, 'bed'], [16, 'study'], [16, 'mbed'])], [12, H([38, 'lounge'], [5, 'toilet'], [5, 'toilet'])], [21, H([16, V([15, 'bed'], [6, 'toilet'])], [16, 'lounge'], [16, V([15, 'bed'], [6, 'toilet'])])])]),
 F: H([16, H([4, 'balc'], [12, V([18, 'bed'], [7, 'toilet'], [25, 'study'])])], [12.7, V([14, 'study'], [26, 'lounge'], [10, 'stairs'])], [32, V([17, H([16, 'bed'], [16, 'bed'])], [12, H([22, 'lounge'], [5, 'toilet'], [5, 'toilet'])], [21, 'terr'])], [16, 'terr']) },
5000: { w: 50, d: 100,
 G: H([16, V([12, 'park'], [12, 'park'], [26, H([5, V([22, 'porch'], [4, 'pooja'])], [11, V([10, 'bed'], [16, 'living'])])])], [12.7, V([6, 'util'], [13, 'kitchen'], [21, 'dining'], [10, 'stairs'])], [68, V([17, H([16, 'bed'], [16, 'study'], [16, 'bed'], [20, 'mbed'])], [12, H([56, 'lounge'], [6, 'toilet'], [6, 'toilet'])], [21, H([16, V([15, 'bed'], [6, 'toilet'])], [16, 'lounge'], [16, V([15, 'bed'], [6, 'toilet'])], [20, 'study'])])]),
 F: H([16, H([4, 'balc'], [12, V([18, 'bed'], [7, 'toilet'], [25, 'study'])])], [12.7, V([14, 'study'], [26, 'lounge'], [10, 'stairs'])], [48, V([17, H([16, 'bed'], [16, 'bed'], [16, 'bed'])], [12, H([38, 'lounge'], [5, 'toilet'], [5, 'toilet'])], [21, 'terr'])], [20, 'terr']) }
};
const SIZES = [600, 800, 1000, 1200, 1400, 1600], ALL = [...SIZES, 2000, 2400, 3000, 4000, 5000], PHOTO = SIZES;

/* Regional styles. top = roof/crown type used by the 3D builder and the elevation. */
const S = [
{ id: 'awadhi', name: 'Awadhi', region: 'Lucknow, UP', wall: '#efe3cc', trim: '#c9a56b', acc: '#7a4a2a', roof: '#e2d4b8', win: 'arch', rail: 'jaali', top: 'kangura', court: 'Light-well court', porch: 'Arched portico',
 el: ['Arched entry portico with a recessed door', 'Jaali screens on the balcony', 'Small open-to-sky light well inside', 'Lime-plaster look with sandstone trim'], mat: 'Ivory lime plaster, sandstone trim, lakhori-brick texture, wrought iron', why: 'Jaali screens cut the harsh summer sun and dust but let air move, and a light well pulls hot air up and out.',
 say: 'Awadhi style mein aage arched portico hai, balcony par jaali hai, aur beech mein ek chhota light-well hai jo garmi mein hawa ko upar nikaal deta hai.' },
{ id: 'raj', name: 'Rajasthani haveli', region: 'Rajasthan', wall: '#e3ad72', trim: '#c4733d', acc: '#8a3b1d', roof: '#d99a5e', win: 'arch', rail: 'jaali', top: 'chhatri', court: 'Chowk (courtyard)', porch: 'Shaded chowk entry',
 el: ['Jharokha bay window on the first floor', 'Carved stone jaali on the facade', 'Small chowk (courtyard) inside', 'Chhatri pavilion on the terrace'], mat: 'Pink or ochre sandstone, terracotta, carved stone brackets', why: 'Thick walls and deep shade slow the day heat in a dry, very hot climate.',
 say: 'Rajasthani haveli style mein upar jharokha hai, terrace par chhoti chhatri hai, aur andar ek chowk hai. Mote deewar aur chhaaya garmi ko bahar rakhte hain.' },
{ id: 'kerala', name: 'Kerala nalukettu', region: 'Kerala', wall: '#f4f0e6', trim: '#6b3f22', acc: '#3f2412', roof: '#a8482a', win: 'rect', rail: 'wood', top: 'hip', court: 'Nadumuttam (open court)', porch: 'Charupadi verandah',
 el: ['Sloping clay-tile roof with deep eaves', 'Pillared front verandah (charupadi) with seating', 'Nadumuttam: a small open-to-sky court', 'Wooden window louvres'], mat: 'Mangalore clay tiles, laterite, teak, white walls', why: 'Deep eaves throw off heavy monsoon rain, and the open court lets humid air escape.',
 say: 'Kerala style mein dhalwaan tiled roof hai, aage pillars wala charupadi verandah hai, aur beech mein nadumuttam yaani khula aangan. Baarish aur nami dono ke liye accha.' },
{ id: 'bengal', name: 'Bengali bari', region: 'West Bengal', wall: '#eec350', trim: '#fbf8f0', acc: '#2f6b4f', roof: '#e3b43a', win: 'louver', rail: 'metal', top: 'stepped', court: 'Uthon (inner yard)', porch: 'Roak (front sit-out)',
 el: ['Green louvred window shutters (khorkhori)', 'Roak: a raised sit-out by the door', 'Stepped parapet on the roof', 'Open terrace (chhad) for evenings'], mat: 'Mustard or terracotta lime plaster, white trim, dark green wood', why: 'Louvres block glare and rain but keep the cross-breeze going in humid weather.',
 say: 'Bengali bari style mein hare louvre shutters hain, darwaze ke paas roak yaani baithne ki jagah, aur upar khuli chhad. Nami wale mausam mein hawa chalti rehti hai.' },
{ id: 'guj', name: 'Gujarati pol', region: 'Ahmedabad, Gujarat', wall: '#ecdcbd', trim: '#7b4b2a', acc: '#2e5e7a', roof: '#c79b6a', win: 'rect', rail: 'wood', top: 'hood', court: 'Chowk shaft', porch: 'Otla (raised porch)',
 el: ['Otla: a raised front porch', 'Deep timber balcony with carved brackets', 'Chowk: a ventilation shaft inside', 'Carved door frame'], mat: 'Cream and ochre plaster, exposed brick, teak', why: 'Built for narrow row plots: shared walls and a deep shaft keep the sun off and pull air through.',
 say: 'Gujarati pol style mein aage otla hai, upar lakdi ki balcony hai, aur andar ek chowk shaft hai jo patle plot mein bhi hawa aur roshni laata hai.' },
{ id: 'chet', name: 'Chettinad', region: 'Tamil Nadu', wall: '#f6f1e5', trim: '#a33b2b', acc: '#1f4e79', roof: '#b5532f', win: 'rect', rail: 'wood', top: 'chet', court: 'Mutram (open court)', porch: 'Thinnai verandah',
 el: ['Thinnai: a raised pillared verandah', 'Sloped tiled portico over the entrance', 'Athangudi tile accents on the floor', 'High clerestory windows'], mat: 'Egg-shell lime plaster, Athangudi tiles, Burma teak, granite', why: 'High ceilings, thick walls and a deep verandah keep rooms cool in strong tropical heat.',
 say: 'Chettinad style mein aage thinnai yaani pillars wala baithne ka verandah hai, upar tiled portico, aur andar mutram aangan. Unchi chhat se ghar thanda rehta hai.' },
{ id: 'punjab', name: 'Punjabi kothi', region: 'Punjab, North India', wall: '#ebe9e3', trim: '#4b4945', acc: '#1d1d1d', roof: '#bdb6a9', win: 'big', rail: 'glass', top: 'slab', court: 'Double-height lounge', porch: 'Wide sit-out',
 el: ['Stepped cantilever slabs', 'Wrap-around shaded balcony', 'Wide front sit-out', 'Stone cladding with vertical fins'], mat: 'Travertine beige, warm grey, slate cladding, black metal', why: 'Deep sunshades block the summer sun, and big windows catch the winter sun.',
 say: 'Punjabi kothi style mein bade cantilever slab hain, chaudi balcony aur stone cladding. Garmi mein chhaaya aur sardi mein dhoop dono milte hain.' },
{ id: 'goa', name: 'Goan-Portuguese', region: 'Goa, Konkan', wall: '#3d78ad', trim: '#ffffff', acc: '#8b2b1d', roof: '#b4482b', win: 'louver', rail: 'wood', top: 'gable', court: 'Inner court', porch: 'Balcão porch',
 el: ['Balcão: a covered porch with built-in seats', 'Pitched red-tile roof', 'Tall louvred windows', 'White trim and corner pilasters'], mat: 'Bright lime-washed walls (indigo, ochre, green), white trim, laterite', why: 'Lime-washed walls resist fungus, and the pitched roof and porch handle coastal rain.',
 say: 'Goan style mein aage balcão hai jahan baith sakte hain, laal tiles ki dhalwaan chhat, aur safed trim wali rangeen deewarein.' },
{ id: 'himal', name: 'Himalayan kath-kuni', region: 'Himachal, Uttarakhand', wall: '#d6cfbf', trim: '#5a3b24', acc: '#3a2617', roof: '#5f6368', win: 'small', rail: 'wood', top: 'steep', court: 'Skylight well', porch: 'Covered entry',
 el: ['Stone and timber bands on the walls', 'Steep slate-look roof', 'Deep wooden balcony', 'Small, deep-set windows'], mat: 'Grey slate, deodar wood, river stone, cream plaster', why: 'Steep roofs shed snow, and layered stone and timber keep the cold out.',
 say: 'Himalayan kath-kuni style mein pathar aur lakdi ki pattiyan hain, tez dhalaan wali chhat, aur lakdi ki balcony. Thand ke liye bana hua.' },
{ id: 'modern', name: 'Contemporary Indian', region: 'Pan-India, urban', wall: '#f2f1ec', trim: '#7d7d77', acc: '#b5562e', roof: '#9a9a94', win: 'big', rail: 'glass', top: 'thin', court: 'Double-height void', porch: 'Entry court',
 el: ['Terracotta jaali block screen', 'Floating concrete sunshade (chajja)', 'Double-height void or court', 'Green terrace pocket'], mat: 'Exposed concrete grey, wire-cut brick, matte white, teak louvres', why: 'Shade, daylight and low upkeep for hot, crowded city streets.',
 say: 'Contemporary style mein terracotta jaali screen hai, patla floating chajja, aur andar double height space. Simple, kam maintenance wala design.' },
{ id: 'wood', look: 1, int: { wall: '#f6f2ea', feat: '#a8774c', skirt: '#6b4a2f', wood: '#a8774c', sofa: '#e8e0d2', cushion: '#c98b5b', chair: '#d9cdbb', head: '#d8cbb8', duvet: '#efe8dc', rug: '#cdbfa8', cab: '#f1ede6', top: '#f4f2ee' }, floors: { stone: ['#efe9de', .22], wood: ['#c79a6b', .5], tile: ['#e6e1d8', .3] }, name: 'White & Wood', region: 'Modern luxury · golden hour', wall: '#f4f3ef', trim: '#2b2b2b', acc: '#9a6a3f', roof: '#8f8f8a', win: 'big', rail: 'glass', top: 'thin', court: 'Double-height void', porch: 'Entry court',
 el: ['Crisp white cantilevered boxes', 'Floor-to-ceiling glass, slim black frames', 'Teak wood slat cladding', 'Grey stone feature wall', 'Frameless glass balconies and roof pergola', 'Warm hidden LED cove lighting'], mat: 'Matte white plaster, teak or WPC slats, Italian grey stone, black aluminium, toughened glass', why: 'Clean lines and warm wood feel premium, and deep overhangs shade the glass from the Lucknow sun.',
 say: 'Yeh White and Wood look hai. Safed cantilever box, poori unchaai ke glass, teak ki wooden slats, grey stone ki wall, aur raat ko warm LED lighting. Ekdum premium aur clean.' },
{ id: 'tropical', look: 1, int: { wall: '#eef0e6', feat: '#7f9a6a', skirt: '#5a4a35', wood: '#8a6040', sofa: '#9fb08a', cushion: '#d9c39a', chair: '#c4a678', head: '#b9a27e', duvet: '#e9e4d4', rug: '#c9b48e', cab: '#6f7f56', top: '#e9e5dc' }, floors: { stone: ['#d9d2c4', .3], wood: ['#a97b52', .55], tile: ['#cfd3c6', .35] }, name: 'Tropical Green', region: 'Modern luxury · morning light', wall: '#cfc6b4', trim: '#6d5536', acc: '#4f7a3a', roof: '#8a8578', win: 'big', rail: 'glass', top: 'thin', court: 'Green courtyard', porch: 'Entry court',
 el: ['Exposed concrete and beige sandstone', 'Bronze vertical louvres', 'Green vertical garden wall', 'Deep shaded balconies with planters', 'Roof garden with small trees', 'Large glass sliding doors'], mat: 'Board-formed concrete, sandstone, bronze-finish aluminium louvres, planters with drip irrigation, glass', why: 'Louvres and plants cut heat and glare, so rooms stay cooler while the house looks green and fresh.',
 say: 'Yeh Tropical Green look hai. Concrete aur sandstone, bronze louvres, poori hari vertical garden wall, aur chhat par chhota sa garden. Garmi kam lagti hai aur ghar hara bhara dikhta hai.' },
{ id: 'luxe', look: 1, int: { wall: '#e9e5df', feat: '#2e2b29', skirt: '#1a1a1a', wood: '#4a3426', sofa: '#5c5a58', cushion: '#b08a52', chair: '#3d3b39', head: '#4a4744', duvet: '#d9d4cc', rug: '#6d655c', cab: '#2a2a2c', top: '#2c2c2e' }, floors: { stone: ['#4a4846', .18], wood: ['#5e4330', .45], tile: ['#5b5856', .25] }, name: 'Dark Luxe', region: 'Modern luxury · blue hour', wall: '#2d2f31', trim: '#141414', acc: '#b08a52', roof: '#3a3a3a', win: 'big', rail: 'glass', top: 'thin', court: 'Double-height void', porch: 'Entry court',
 el: ['Charcoal and black fluted panels', 'Backlit white onyx feature wall', 'Bronze metal fins', 'Double-height glass entrance', 'Linear warm LED strips', 'Uplit palms and planters'], mat: 'Charcoal fluted panels, backlit onyx or quartz, bronze-finish metal, black aluminium, toughened glass', why: 'Dark, bold and dramatic at night, with glowing stone and warm light that stands out on any street.',
 say: 'Yeh Dark Luxe look hai. Charcoal aur black fluted panels, peeche se roshan white onyx wall, bronze fins, aur double height glass entrance. Shaam ko ekdum shaandaar dikhta hai.' }
];

const NAME = { park: 'Parking', porch: 'Entry', living: 'Living', dining: 'Dining', kitchen: 'Kitchen', mbed: 'Master bedroom', bed: 'Bedroom', toilet: 'Toilet', stairs: 'Stairs', pooja: 'Pooja', lounge: 'Family lounge', study: 'Study', balc: 'Balcony', terr: 'Open terrace', util: 'Utility' };
const FILL = { park: '#e4e4e0', porch: '#eee0c2', living: '#fbe3b4', dining: '#f6e8c8', kitchen: '#f6c9b5', mbed: '#c9ddf0', bed: '#d6e6f4', toilet: '#c8e6e9', stairs: '#d9d5cd', pooja: '#ffdc7a', lounge: '#e2d9f2', study: '#e2d9f2', balc: '#d6ecd0', terr: '#d6ecd0', util: '#d9d5cd' };
const OPEN = { balc: 1, terr: 1, park: 1 };

function slice(n, x, y, w, d, out) {
 if (typeof n === 'string') { out.push({ t: n, x, y, w, d }); return out; }
 const tot = n.a.reduce((s, p) => s + p[0], 0); let o = 0;
 for (const [sz, c] of n.a) { const f = sz / tot;
  if (n.d === 'h') slice(c, x, y + o * d, w, f * d, out); else slice(c, x + o * w, y, f * w, d, out); o += f; }
 return out;
}
function nearest(w, d) { if (T.own && T.own.w === w && T.own.d === d) return 'own'; // the visitor's own uploaded plan // closest template by width and building depth, so odd sizes like 28 x 47 stretch as little as possible
 const sc = k => Math.abs(Math.log(w / T[k].w)) + Math.abs(Math.log((d - FM) / (T[k].d - FM)));
 return ALL.reduce((b, k) => sc(k) < sc(b) ? k : b, ALL[0]); }
function photoKey(w, d) { const a = w * d, sc = k => Math.abs(Math.log(w / T[k].w)) + Math.abs(Math.log(d / T[k].d)) + Math.abs(Math.log(a / (T[k].w * T[k].d))); return PHOTO.reduce((b, k) => sc(k) < sc(b) ? k : b, PHOTO[0]); }
/* rooms(): x from left, y from the building front (after the front margin), both in ft */
function rooms(key, W, D, mir) {
 const t = T[key], bd = D - FM, out = {};
 for (const f of ['G', 'F']) {
  let r = t.rects ? t.rects[f].map(o => ({ t: o.t, x: o.x * W, y: o.y * bd, w: o.w * W, d: o.d * bd })) : slice(t[f], 0, 0, W, bd, []);
  if (mir) r = r.map(o => ({ ...o, x: W - o.x - o.w }));
  r.forEach((o, i) => { o.id = f + i; o.f = f; });
  out[f] = r;
 }
 let n = 2; for (const f of ['G', 'F']) out[f].forEach(o => { if (o.t === 'bed') o.n = n++; });
 return out;
}

/* Compass: F = compass bearing of the road side (0 N, 90 E ...). Screen down = road. */
const rad = a => a * Math.PI / 180;
function zone(cx, cy, W, D, F) {
 const x = cx / W - .5, u = cy / D - .5, R = F + 270, U = F + 180;
 const n = x * Math.cos(rad(R)) + u * Math.cos(rad(U)), e = x * Math.sin(rad(R)) + u * Math.sin(rad(U)), t = .12;
 const z = (n > t ? 'N' : n < -t ? 'S' : '') + (e > t ? 'E' : e < -t ? 'W' : ''); return z || 'C';
}
const ZN = { N: 'north', S: 'south', E: 'east', W: 'west', NE: 'north-east', NW: 'north-west', SE: 'south-east', SW: 'south-west', C: 'centre' };
function vastu(R, W, D, F, floors) {
 const g = R.G, all = [...R.G, ...(floors > 1 ? R.F : [])];
 const z = o => zone(o.x + o.w / 2, FM + o.y + o.d / 2, W, D, F);
 const first = t => g.find(o => o.t === t);
 const ent = first('porch') || first('park'), k = first('kitchen'), m = first('mbed') || first('bed'), p = first('pooja'), sr = first('stairs'), lv = first('living');
 const res = [];
 const rule = (label, o, good, part, tip) => { const zz = o ? z(o) : null; const s = !o ? 'part' : good.includes(zz) ? 'ok' : part.includes(zz) ? 'part' : 'off';
  res.push({ label, s, txt: o ? `Now in the ${ZN[zz]}. ${tip}` : tip }); };
 rule('Main entrance', ent, ['N', 'NE', 'E'], ['NW'], 'Best in the north, north-east or east.');
 rule('Kitchen', k, ['SE'], ['NW', 'S', 'E'], 'Best in the south-east (Agni corner); north-west is the usual second choice.');
 rule('Master bedroom', m, ['SW'], ['S', 'W'], 'Best in the south-west, the heaviest corner.');
 if (p) rule('Pooja room', p, ['NE'], ['N', 'E'], 'Best in the north-east (Ishanya corner).');
 else res.push({ label: 'Pooja', s: 'ok', txt: 'No separate room on this size: keep a wall niche in the north-east corner of the living room.' });
 if (lv) rule('Living room', lv, ['N', 'NE', 'E'], ['NW', 'W'], 'Best in the north, east or north-east, where morning light comes in.');
 if (sr) rule('Staircase', sr, ['S', 'SW', 'W'], ['NW', 'SE'], 'Best in the south, west or south-west, climbing clockwise; never in the north-east or centre.');
 const bad = all.filter(o => o.t === 'toilet' && ['NE', 'C'].includes(z(o)));
 res.push({ label: 'Toilets', s: bad.length ? 'off' : 'ok', txt: bad.length ? 'A toilet falls in the north-east or centre; the west or north-west is better.' : 'None in the north-east or centre.' });
 const sc = res.reduce((s, r) => s + (r.s === 'ok' ? 1 : r.s === 'part' ? .5 : 0), 0);
 return { res, sc, max: res.length };
}

/* bestVastu(): mirror the plan and swap same-class ground-floor rooms (e.g. kitchen and dining, pooja and toilet) to score best. */
function bestVastu(key, W, D, F, floors) {
 const fix = { park: 1, porch: 1, living: 1, dining: 1, lounge: 1, stairs: 1, balc: 1, terr: 1 }, cls = o => o.w * o.d < 45 ? 's' : 'b';
 let best = null;
 for (const mir of [false, true]) {
  const R = rooms(key, W, D, mir); let v = vastu(R, W, D, F, floors), moved = 0;
  for (let pass = 0; pass < 4; pass++) { let imp = false;
   const g = R.G.filter(o => !fix[o.t]);
   for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const a = g[i], b = g[j]; if (a.t === b.t || cls(a) !== cls(b)) continue;
    if ((a.t === 'kitchen' || b.t === 'kitchen') && Math.min(a.w, a.d, b.w, b.d) < 7) continue;
    [a.t, b.t] = [b.t, a.t]; const v2 = vastu(R, W, D, F, floors); if (v2.sc > v.sc + .01) { v = v2; moved++; imp = true; } else [a.t, b.t] = [b.t, a.t]; }
   if (!imp) break; }
  if (moved) { let n = 2; for (const f of ['G', 'F']) R[f].forEach(o => { if (o.t === 'bed') o.n = n++; else delete o.n; }); }
  if (!best || v.sc > best.v.sc + .01) best = { R, v, mir, moved };
 }
 return best;
}


/* Choose-your-BHK: turn study / terrace / lounge into bedrooms (or extra bedrooms back into a study or lounge) */
const isBed = o => o.t === 'mbed' || o.t === 'bed', canBed = o => Math.min(o.w, o.d) >= 8.5 && o.w * o.d >= 85, ADD = ['study', 'terr', 'lounge'];
function bhkList(R, floors) { return (floors > 1 ? ['G', 'F'] : ['G']).flatMap(f => R[f]); }
const touch = (a, b) => a !== b && a.f === b.f && a.x < b.x + b.w + .05 && b.x < a.x + a.w + .05 && a.y < b.y + b.d + .05 && b.y < a.y + a.d + .05;
const okAdd = (o, L) => ADD.includes(o.t) && canBed(o) && (o.t !== 'lounge' || (L.filter(x => x.f === o.f && x.t === 'lounge').length > 1 && !L.some(x => (x.t === 'stairs' || x.t === 'lounge') && touch(o, x)))); // a lounge that is the passage stays a lounge
function bhkRange(key, W, D, floors) { const L = bhkList(rooms(key, W, D, false), floors), now = L.filter(isBed).length, cov = L.filter(o => !OPEN[o.t] || o.t === 'park').reduce((a, o) => a + o.w * o.d, 0);
 const cap = Math.max(now, Math.min(now + 2, Math.round(cov / 350))), extra = L.filter(o => okAdd(o, L)).length;
 return { min: 1, def: now, max: Math.min(Math.max(now, now + extra), cap) }; }
function setBhk(R, target, floors) { const L = () => bhkList(R, floors), n = () => L().filter(isBed).length; let moved = 0;
 while (n() < target) { const LL = L(), c = LL.filter(o => okAdd(o, LL)).sort((a, b) => ADD.indexOf(a.t) - ADD.indexOf(b.t) || (a.f === b.f ? b.w * b.d - a.w * a.d : a.f === 'F' ? -1 : 1))[0]; if (!c) break; c.was = c.t; c.t = 'bed'; moved++; }
 while (n() > Math.max(1, target)) { const c = L().filter(o => o.t === 'bed').sort((a, b) => (a.f === b.f ? a.w * a.d - b.w * b.d : a.f === 'F' ? -1 : 1))[0]; if (!c) break; c.was = 'bed'; c.t = c.f === 'F' && !L().some(o => o.f === 'F' && o.t === 'lounge') ? 'lounge' : 'study'; moved++; }
 let k = 2; for (const f of ['G', 'F']) R[f].forEach(o => { if (o.t === 'bed') o.n = k++; else delete o.n; });
 return moved; }
function bhkSummary(R, floors) { const L = bhkList(R, floors), c = t => L.filter(o => (Array.isArray(t) ? t.includes(o.t) : o.t === t)).length, out = [];
 const b = c(['mbed', 'bed']), tl = c('toilet'); out.push(`${b} bedroom${b > 1 ? 's' : ''}`); if (tl) out.push(`${tl} toilet${tl > 1 ? 's' : ''}`);
 for (const [t, nm] of [['living', 'living'], ['lounge', 'family lounge'], ['dining', 'dining'], ['kitchen', 'kitchen'], ['study', 'study'], ['pooja', 'pooja'], ['util', 'utility'], ['park', 'parking'], ['balc', 'balcony'], ['terr', 'open terrace']]) { const k = c(t); if (k) out.push(k > 1 ? `${k} ${nm === 'study' ? 'studies' : nm === 'utility' ? 'utility rooms' : nm + 's'}` : nm); }
 return out.join(' · '); }

const ftin = v => { const i = Math.round(v * 12); return `${Math.floor(i / 12)}'${i % 12}"`; };
function label(o, sty, floors) {
 if (o.t === 'porch') return sty.porch;
 if (o.t === 'park') return o.w < 9 ? 'Bike parking' : 'Car parking';
 if (o.t === 'bed') return 'Bedroom ' + o.n;
 if (o.t === 'stairs' && floors === 1) return 'Stairs to roof';
 return NAME[o.t];
}
function courtCell(list) { const d = list.find(o => o.t === 'dining'); return d && Math.min(d.w, d.d) >= 8.5 ? d : null; }

function narration(st, R, sty, W, D, area, vs) {
 const g = R.G, F = R.F, face = { 0: 'North', 90: 'East', 180: 'South', 270: 'West' }[st.face];
 const get = (l, t) => l.find(o => o.t === t);
 const dim = o => `${Math.round(o.w)} by ${Math.round(o.d)}`;
 const beds = g.filter(o => /bed/.test(o.t)).length + (st.floors > 1 ? F.filter(o => o.t === 'bed').length : 0);
 const s = [];
 s.push(`Namaste. Yeh hai ${W} by ${D} ka plot, yaani ${area} square feet, lagbhag ${Math.round(area / 9)} gaj. Road ${face} side par hai.`);
 const pk = get(g, 'park'), lv = get(g, 'living'), kt = get(g, 'kitchen'), mb = get(g, 'mbed'), dn = get(g, 'dining');
 s.push(`Ground floor par sabse aage ${pk.w < 9 ? 'bike parking' : 'car parking'} hai${get(g, 'porch') ? `, aur saath mein ${sty.porch}` : ''}. Phir aata hai ${dim(lv)} feet ka living room.`);
 s.push(`${dn ? `Uske peeche dining${courtCell(g) ? ` aur ${sty.court}, jo ghar mein roshni aur hawa laata hai` : ''}, ` : ''}${[kt ? `kitchen ${dim(kt)} feet ka` : '', mb ? `${dim(mb)} feet ka master bedroom` : ''].filter(Boolean).join(', aur ') || 'baaki kamre'}.`);
 if (st.floors > 1) { const fb = F.filter(o => o.t === 'bed'); s.push(`First floor par ${fb.length} bedroom${fb.length > 1 ? 's' : ''}${F.some(o => o.t === 'lounge') ? ', family lounge' : ''}${F.some(o => o.t === 'balc') ? ', aur aage balcony' : ''} hai.${F.some(o => o.t === 'terr') ? ' Peeche open terrace bhi hai.' : ''}`); }
 s.push(`Kul milaakar yeh ${beds} BHK ka idea hai.`);
 s.push(sty.say);
 s.push('3D view mein aap ghar ko ghuma sakte hain, andar jhaank sakte hain, aur din ke har waqt ki dhoop aur chhaaya dekh sakte hain.');
 if (st.vastu) s.push(`Vastu view mein is plan ka score ${vs.sc} out of ${vs.max} hai.`);
 s.push('Dhyaan rahe, yeh sirf ek illustrative concept hai, Aviral ka project layout ya approved naksha nahi. Asli design ke liye architect aur authority approval zaroori hai.');
 s.push('Baat karne ke liye call kijiye 6 3 9 2 7, 7 1 4 7 6 par, ya WhatsApp kijiye 7 0 8 0 6, 6 6 6 6 5 par.');
 return s;
}

window.P2H = { FM, T, SIZES, ALL, photoKey, bestVastu, bhkRange, setBhk, bhkSummary, S, NAME, FILL, OPEN, rooms, nearest, zone, ZN, vastu, ftin, label, courtCell, narration };
})();
