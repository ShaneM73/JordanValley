// Jordan Valley data. Positions are pixels read off the 1933 Sanborn mosaic (1464 px wide view).
// Feet = (px - origin) * 1.715, origin = centre of Boonville Ave x Mill St. x = east, z = south.
// The scale was checked against modern street coordinates: 1.71 to 1.73 ft per px on both axes.
window.JV = (() => {
const K = 1.715, OX = 965, OY = 522;
const fx = p => (p - OX) * K, fz = p => (p - OY) * K;

// Modern USGS ground elevation in feet, 11 columns (west to east) x 8 rows (north to south).
const DEM = `1293.6 1298.5 1294.6 1291 1284.1 1290.9 1295.7 1300.3 1301.4 1289.8 1301.3
1288.2 1292.5 1290.5 1280.5 1282.6 1291.3 1288.7 1290.1 1293.6 1281.2 1291.9
1278.3 1279.6 1275.4 1272.4 1275 1279.7 1280 1280.1 1280.1 1277.5 1277.7
1267.6 1267.5 1266.8 1266.8 1267.7 1271.1 1274.3 1275 1275 1274.5 1274.8
1263.7 1263.5 1263.5 1266 1267.3 1268.6 1271.9 1273.8 1274.2 1275.2 1276.7
1260 1260 1260.4 1271 1272.4 1274.6 1276.3 1278.5 1278.1 1279.4 1282.6
1262.9 1266.7 1272.5 1283.1 1293.6 1301.5 1298.8 1296.3 1302.9 1294.8 1290.2
1283 1282.6 1275.7 1290.7 1296.3 1302.4 1306.7 1310.3 1311.1 1302.4 1296.9`.split('\n').map(r => r.split(' ').map(Number));
const lonFt = 291240, latFt = 364120;
const X0 = (-93.2985 + 93.2923) * lonFt, DX = .001 * lonFt, Z0 = -(37.2143 - 37.21143) * latFt, DZ = .0007 * latFt;

// Creek centre line, east to west. Shape Campbell to Boonville: 1884 map. Elsewhere: 1933 map.
const creek = [[1560,380],[1490,386],[1415,391],[1367,392],[1333,403],[1262,437],[1211,466],[1155,500],[1118,530],[1085,556],[1054,585],[1012,620],[985,627],[965,627],[935,626],[887,630],[839,627],[790,630],[758,624],[720,634],[688,641],[662,639],[640,634],[600,646],[540,655],[452,667],[400,668],[320,662],[254,656],[157,655],[80,655],[0,660],[-60,668],[-120,676]];
// Streets that cross the creek: [px x, px y, half length along creek px, kind]
const crossings = [[1415,391,16,'Jefferson'],[1137,515,30,'Mill'],[969,627,18,'Boonville'],[641,634,17,'Campbell'],[256,656,18,'Main']];

const streets = [
 ['Phelps',52,[[-90,319],[0,318],[262,316],[640,312],[965,307],[1150,294],[1420,286],[1530,284]]],
 ['Mill',60,[[-90,512],[0,514],[250,521],[640,522],[965,523],[1150,517],[1415,507],[1530,503]]],
 ['Water',60,[[965,652],[1145,643],[1415,637],[1530,634]]],
 ['Water (west)',20,[[274,709],[366,694],[440,683],[540,671],[625,662]]],
 ['Olive',52,[[250,868],[640,870],[965,870],[1415,880],[1530,882]]],
 ['Pine',40,[[262,66],[640,54],[965,50],[1145,70],[1420,74]]],
 ['Main',54,[[262,-80],[258,316],[262,522],[257,656],[250,868],[248,950]]],
 ['Campbell',54,[[645,-80],[641,312],[640,522],[641,640],[640,870],[638,950]]],
 ['Boonville',62,[[954,-80],[962,300],[965,360],[965,440],[968,523],[971,600],[977,655],[983,700],[983,835],[975,885],[971,950]]],
 ['Robberson',42,[[1143,-80],[1144,294],[1143,515]]],
 ['Robberson (south)',42,[[1152,645],[1155,872],[1157,950]]],
 ['Jefferson',50,[[1424,-80],[1419,286],[1413,507],[1406,637],[1396,880],[1392,950]]],
 ['Patton Alley',18,[[816,725],[818,868]]]
];
const rails = [
 {w:'Frisco main',p:[[-90,509],[60,512],[250,517],[640,517.5],[965,518],[1060,514],[1150,507],[1300,503],[1530,497]]},
 {w:'Frisco second',p:[[-90,487],[0,488],[100,494],[200,510],[262,524],[330,525.5],[965,526],[1070,522],[1160,515],[1300,511],[1530,505]]},
 {w:'Frisco alley spur',p:[[-90,473],[0,475],[90,480],[150,466],[200,440],[240,421],[290,416],[420,416],[640,424],[895,423]]},
 {w:'Lumber yard spur',p:[[190,516],[270,530],[340,562],[430,608]]},
 {w:'Coal yard spur',p:[[370,525],[430,535],[500,562],[560,588],[624,601]]},
 {w:'Phelps track',p:[[-90,314],[262,311],[640,308],[965,302],[1145,289],[1530,279]]},
 {w:'Phelps track 2',p:[[-90,322],[262,319],[640,316],[965,310],[1145,297],[1530,287]]},
 {w:'Freight yard 1',p:[[-90,675],[155,675]]},{w:'Freight yard 2',p:[[-90,687],[155,686]]},
 {w:'Freight yard 3',p:[[-90,738],[214,740]]},{w:'Freight yard 4',p:[[-90,773],[216,775]]},
 {w:'Missouri Pacific main',p:[[-90,798],[60,800],[200,799],[273,795],[360,782],[440,762],[520,735],[600,702],[660,680],[740,666],[860,658],[965,653],[1145,645],[1415,638],[1530,634]]},
 {w:'Missouri Pacific second',p:[[-90,807],[60,809],[200,808],[273,804],[360,791],[440,771],[520,744],[600,711],[660,689],[740,675],[860,667],[965,661],[1145,653],[1415,646],[1530,642]]},
 {w:'Feed warehouse spur',p:[[560,733],[640,713],[880,713]]}
];

// Source keys used in the info cards and the table.
const S = {
 san:['1933 Sanborn map (Missouri State)','https://art.missouristate.edu/HistoryBrickCity2.htm'],
 s84:['1884 Sanborn map (Missouri State)','https://art.missouristate.edu/HistoryBrickCity.htm'],
 msu:['Missouri State, Brick City history','https://art.missouristate.edu/HistoryBrickCity2.htm'],
 msu1:['Missouri State, Brick City history, part 1','https://art.missouristate.edu/HistoryBrickCity.htm'],
 dahr:['Discography of American Historical Recordings','https://adp.library.ucsb.edu/index.php/matrix/refer/2000029466'],
 frs:['Frisco steam roster (American-Rails.com)','https://www.american-rails.com/friscosteam.html'],
 nr:['National Register, Warehouse and Industrial District','https://mostateparks.com/sites/mostateparks/files/Springfield%20Warehouse%20and%20Industrial%20HD.pdf'],
 fem:['Frisco Employes\' Magazine, March 1927','https://sgcld.thelibrary.org/lochist/frisco/depots/fem_1927_03_springfield_depot.pdf'],
 lib:['Springfield-Greene County Library, station page','https://thelibrary.org/lochist/postcards/frisco_passenger_station.cfm'],
 wood:['Library, Woodruff Building','https://thelibrary.org/lochist/postcards/woodruff_building.cfm'],
 fob:['Library, Frisco Office Building','https://thelibrary.org/lochist/postcards/frisco_office_building.cfm'],
 usgs:['USGS 3DEP elevation service','https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer'],
 osm:['OpenStreetMap','https://www.openstreetmap.org/#map=17/37.2114/-93.2935'],
 ky:['KSMU, The Frisco Depot','https://www.ksmu.org/show/archives/2025-09-29/the-frisco-depot'],
 land:['State of Missouri, Landers building','https://fmdc.oa.mo.gov/landers-state-office-building-springfield'],
 heer:['National Register, Heer\'s','https://mostateparks.com/sites/mostateparks/files/Heer%27s%20Dept.%20Store.pdf'],
 hap:['Library, Happy Hollow','https://www.thelibrary.org/post/ghostly-mother-goose'],
 hs:['Library, Springfield High School','https://sgcld.thelibrary.org/lochist/postcards/springfield_high_school.cfm'],
 sps:['Central High School, school history','https://central.sps.org/about/about-us/history'],
 hsa:['1933 aerial photo, Wikipedia','https://en.wikipedia.org/wiki/Central_High_School_(Springfield,_Missouri)'],
 ac:['Library, Academic Hall','https://sgcld.thelibrary.org/lochist/postcards/academic_hall.cfm'],
 gwh:['Greenwood Laboratory School, history','https://greenwood.missouristate.edu/page/history'],
 gwy:['Greenwood yearbook, 1956','https://www.e-yearbook.com/yearbooks/Greenwood_High_School_Under_the_Greenwood_Tree_Yearbook/1956/Page_8.html'],
 hill:['Missouri State, President Hill','https://www.missouristate.edu/President/hill.htm'],
 sci:['Missouri State, Siceluff Hall','https://map.missouristate.edu/location.aspx?id=57'],
 col:['Library, Colonial Hotel','https://thelibrary.org/lochist/postcards/colonial_hotel_1.cfm'],
 ken:['Library, Kentwood Arms','https://thelibrary.org/lochist/postcards/kentwood_hotel.cfm'],
 gil:['National Park Service, Gillioz Theatre','https://www.nps.gov/places/gillioz-theatre.htm'],
 stl:['Library, St. Louis Street','https://sgcld.thelibrary.org/lochist/postcards/st_louis.cfm'],
 r66:['TheRoute-66.com, Springfield','https://www.theroute-66.com/springfield-mo.html'],
 r66c:['City of Springfield, Route 66','https://springfieldmo.org/history-of-route-66'],
 cth:['National Register, Greene County Courthouse','https://mostateparks.com/sites/mostateparks/files/Greene%20Co.%20Courthouse.pdf'],
 pil:['Marker, Pillars on Public Square','https://www.hmdb.org/m.asp?m=311805'],
 cha:['Library, Stone Chapel','https://thelibrary.org/lochist/postcards/stone_chapel.cfm'],
 bur:['Library, Burnham Hall','https://sgcld.thelibrary.org/lochist/postcards/burnham_hall.cfm'],
 pea:['Library, Pearsons Hall','https://sgcld.thelibrary.org/lochist/postcards/pearson_hall.cfm'],
 dir:['1905 city directory, street list','https://greenecountymo.gov/files/file.php?id=207'],
 nrp:['National Register photos, Warehouse and Industrial District','https://mostateparks.com/sites/g/files/zuston361/files/media/pdf/2025/01/springfield-warehouse-and-industrial-hd.pdf'],
 pal:['1906 photo in the National Register file, Palace Hotel','https://mostateparks.com/sites/g/files/zuston361/files/media/pdf/2025/01/palace-hotel-greene-county.pdf#page=27'],
 pan:['1932 rooftop photo, Missouri State','https://art.missouristate.edu/HistoryBrickCity2.htm'],
 none:['No source found','']
};
// name, px rect, eave height ft, style, roof, front side, [1910 confidence|0, 1927 confidence|0], date, source, note
// D documented, I inferred, G guessed, 0 not standing. Styles: wh brick warehouse, sf brick shops, fp concrete frame,
// fr frame house, sh frame shed, st stone or block, ir iron clad, custom ones are built in world.js.
const B = [];
const b = (n, r, h, s, roof, f, c, d, src, note) => B.push({id:B.length, n, r, h, s, roof, f, c, d, src, note});
// Rail, west of Main
b('Frisco passenger station (new)',[49,541,199,592],16,'newdepot','','N',[0,'D'],'Rebuilt 1925 to 1926','fem','White stucco, mission gables, tile roof, garden and fountain at the east end. Outline from the 1933 map, shape from later photos.');
b('Old Frisco depot',[92,543,152,561.7],30,'olddepot','','N',['D',0],'1882','lib','Two-story frame depot, 103 by 32 ft, with one-story wings and a platform canopy. Exact position on the site is inferred.');
b('Frisco freight house',[-60,641,156,670],17,'freight','hip','N',['G','I'],'Before 1933','san','Brick, with a two-story office at the east end. A photo shows the creek running under it. Its building date was not found.');
b('Freight transfer shed',[-60,700,154,722],14,'sh','low','S',['G','I'],'Before 1933','san','Open frame shed between yard tracks.');
b('Seed warehouse',[105,742,165,768],22,'wh','flat','N',[0,'I'],'Before 1933','san','');
b('Missouri Pacific freight house',[46,836,228,858],16,'wh','low','N',['G','I'],'After 1907','san','The Missouri Pacific reached Water Street in 1907.');
b('Railroad office',[0,454,31,467],11,'sh','gable','S',['G','I'],'Before 1933','san','');
b('Supply house and office',[194,455,248,481],16,'sh','gable','E',['G','I'],'Before 1933','san','');
b('Locker room',[177,430,211,447],11,'sh','gable','S',['G','I'],'Before 1933','san','');
b('Farm implement warehouse',[96,432,146,457],16,'wh','flat','N',[0,'I'],'Before 1933','san','');
b('Phelps Street warehouse',[0,331,77,403],22,'wh','flat','N',['G','I'],'Before 1933','san','Marked vacant in 1933.');
b('General storage',[90,336,112,385],16,'wh','flat','N',['G','I'],'Before 1933','san','');
// Main to Campbell, north of Mill
b('Electric power house',[276,328,365,412],40,'power','flat','W',['I','I'],'Works founded 1886','msu1','The Electric Light Works stood off Phelps from 1886 and later at Main. The outline is the 1933 plant, so the 1910 plant was probably smaller.');
b('Power plant cooling tower',[279,428,376,458],25,'cool','flat','W',[0,'I'],'Before 1933','san','');
b('Laboratory and storage',[275,463,308,503],28,'sf','flat','W',['G','I'],'Before 1933','san','');
b('Feed warehouse',[390,438,428,503],26,'st','flat','S',[0,'I'],'Before 1933','san','Block walls, wood posts.');
b('Lipscomb Grain and Seed',[464,431,536,470],28,'wh','flat','S',[0,'I'],'Before 1933','san','');
b('Hardware warehouse',[536,424,573,503],28,'hardware','','S',['D','D'],'About 1910','nrp','411-417 W. Mill. Two-story brick with a corbelled cornice, matched to the National Register photo. Garage doors seen today are shown as freight doors.');
b('Andrew Rebori wholesale fruit',[573,424,627,503],17,'rebori','','S',['D','D'],'About 1900','nrp','One-story brick on a stone base, corner of Campbell and Mill, matched to the National Register photo.');
b('Factory, Phelps and Campbell',[448,328,627,360],28,'wh','flat','N',['G','I'],'Before 1933','san','Marked vacant factory buildings in 1933.');
b('Factory, Campbell wing',[572,360,627,410],28,'wh','flat','E',['G','I'],'Before 1933','san','');
b('Factory shed',[448,360,474,410],16,'sh','low','S',['G','I'],'Before 1933','san','');
// Main to Campbell, south of Mill
b('Corner shops, Main and Mill',[275,549,307,577],28,'sf','flat','W',['G','I'],'Before 1933','san','');
b('Club room',[347,539,387,552],16,'sf','flat','N',['G','I'],'Before 1933','san','');
b('Lumber sheds',[388,539,427,554],18,'sh','low','N',['G','I'],'Before 1933','san','Landers-Squires Lumber Co. in 1933.');
b('Lumber warehouse',[313,583,394,629],22,'sh','gable','S',['G','I'],'Before 1933','san','');
b('Lumber shed row',[411,598,427,662],16,'sh','low','E',['G','I'],'Before 1933','san','');
b('Lumber shed',[320,636,396,651],16,'sh','low','S',['G','I'],'Before 1933','san','');
b('Foundry',[437,554,463,610],24,'ir','gable','N',['G','I'],'Before 1933','san','Iron-clad, earth floor.');
b('Manuel Hotel',[274,639,312,665],38,'sf','flat','W',[0,'D'],'About 1913','msu','Known as the Hotel Texas by the 1940s.');
b('Main Avenue shops',[274,665,312,700],26,'sf','flat','W',[0,'I'],'Before 1933','san','');
b('Produce house',[583,607,627,634],18,'sh','gable','E',['G','I'],'Before 1933','san','');
b('Stable',[533,623,573,640],14,'sh','gable','S',['G','I'],'Before 1933','san','');
b('Coal sheds',[540,540,626,554],14,'sh','low','N',['G','I'],'Before 1933','san','');
b('General warehouse, Main',[273,716,315,763],28,'wh','flat','W',['G','I'],'Before 1933','san','');
b('Gas holder, west',[317,709,363,755],34,'gas','','S',['I','I'],'Before 1933','san','Marked "not used" in 1933, so probably older.');
b('Gas holder, east',[376,711,418,753],30,'gas','','S',['I','I'],'Before 1933','san','Marked "not used" in 1933, so probably older.');
b('Wholesale grocery, Water Street',[424,694,498,732],28,'wh','flat','N',['G','I'],'Before 1933','san','');
// Campbell to Boonville, north of Mill
b('Armour Creamery',[654,328,700,418],44,'armour','','N',['I','I'],'About 1900 onward','pan','Three-story brick with a rooftop penthouse. The big steel windows are in the 1932 rooftop photo. The 1910 windows are inferred.'); B[B.length-1].two=1;
b('Armour cold storage',[700,328,747,363],40,'armcold','','N',[0,'D'],'1919','nrp','326 W. Phelps. Blank brick walls with pilasters, loading platform and arched door, matched to the National Register photo. The 1933 map prints "built 1919". The register file says about 1910.');
b('Boiler house, now Brick 5',[704,390,740,416],27,'brick5','','S',['D','D'],'About 1900','nrp','Built for the Armour Creamery. Arched windows, rock-faced stone base and the words Boiler House on the parapet match the National Register photo. Brick color and the lower rear part come from current photos. The tall round stack is in the 1932 photo. The 1910 iron stack is a guess.'); B[B.length-1].two=1;
b('Springfield Ice and Refrigerating',[752,328,815,416],22,'iceplant','','N',['D','D'],'By 1896','pan','The oldest building on this block. Arched front, two light vent stacks and slim smokestack follow the 1932 rooftop photo.');
b('Crighton Provision Co.',[828,328,884,414],27,'crighton','','N',['D','D'],'About 1900','nrp','212 W. Phelps, later a stove works. Cut corners with iron columns, linked window arches and stone base match the National Register photo.');
b('429 Boonville',[894,328,951,357],17,'bv429','','E',['D','D'],'About 1910','nrp','One-story brick shops with corner piers, matched to the National Register photo.');
b('421-427 Boonville',[909,357,951,388],17,'bv421','','E',[0,'D'],'About 1925','nrp','One-story brick shops with a stepped parapet.');
b('415-419 Boonville',[909,388,951,418],17,'bv415','','E',['D','D'],'About 1905','nrp','Three shops with a stamped-metal upper front, matched to the National Register photo.'); B[B.length-1].two=1;
b('Central Hotel',[891,447,953,513],42,'chotel','','E',['D','D'],'1882 by one account, 1890s by another','pal','Three floors with a cut corner and small pediment, from a 1906 photo. The 1927 version is lighter, with the arched Mill Street front, mansard and fire escape seen in a 1915 photo. Its lobby doors were broken in the July 1909 flood. Replaced by 1956.'); B[B.length-1].two=1;
b('Cheese warehouse, now Brick 4',[825,436,877,512],36,'brick4','','S',[0,'D'],'About 1915','nrp','215-221 W. Mill. Recessed loading dock with concrete posts and five large windows, matched to the National Register photo.');
b('Cold storage, now Brick 3',[777,435,818,513],38,'brick3','','S',[0,'D'],'1914','nrp','305 W. Mill. Built for Springfield Ice and Refrigerating. Quoined arched doors, attic windows and corner piers match the National Register photo. The painted sign on the east wall is in a 1915 photo.');
b('Cold storage, now Brick 1',[674,442,727,506],48,'brick1','','S',[0,'D'],'1927','nrp','315-325 W. Mill. Blank walls with pilasters, corner elevator tower and covered dock match the National Register photo. The map prints "built 1927", so it may still have been under construction in October.');
// Campbell to Boonville, south of Mill
b('Box factory',[648,548,680,604],26,'wh','flat','W',[0,'I'],'Before 1933','san','');
b('Cooperage',[648,650,680,665],18,'st','flat','W',[0,0],'','san','');
b('Two shops, Mill Street',[866,551,892,576],15,'sf','flat','N',[0,'I'],'Before 1933','san','');
b('Corner shops, Mill and Boonville',[900,549,958,578],17,'sf','flat','E',['G','I'],'Before 1933','san','In 1884 small frame shops stood here.');
b('407-411 Boonville',[918,578,958,604],27,'sf','flat','E',['G','I'],'Before 1933','san','');
b('403-405 Boonville',[918,604,958,618],38,'sf','flat','E',['G','I'],'Before 1933','san','');
b('Livery stable',[734,551,772,574],16,'sh','gable','N',['G',0],'1884 map shows a smithy','s84','A blacksmith stood near here in 1884. Whether it lasted to 1910 is unknown.');
b('Warehouse, Campbell',[648,551,661,600],14,'sh','gable','W',['G',0],'1884 map','s84','Frame warehouse on the 1884 map. Whether it lasted to 1910 is unknown.');
// Boonville to Robberson, north of Mill
b('Corner shop, Phelps and Boonville',[976,336,1003,350],27,'sf','flat','W',['G','I'],'Before 1933','san','');
b('522-524 Boonville',[979,353,1013,376],16,'sf','flat','W',['G','I'],'Before 1933','san','');
b('518-520 Boonville',[979,376,1015,399],27,'sf','flat','W',['G','I'],'Before 1933','san','');
b('Frank B. Smith Laundry',[979,399,1092,440],27,'laundry','','W',['D','D'],'1903 to 1944','msu','Ran here from 1903 to 1944. The front, cornice, side windows and stack follow a 1919 photo. The outline is from 1933.'); B[B.length-1].two=1;
b('Wholesale grocery, Mill Street',[987,479,1137,509],28,'wh','flat','S',['G','I'],'Before 1933','san','');
b('Laundry stable',[1112,392,1130,440],15,'sh','gable','E',['G','I'],'Before 1933','san','');
b('House, Robberson',[1094,356,1116,366],12,'fr','gable','E',['G','I'],'Before 1933','san','');
b('Robberson shops',[1101,316,1131,346],26,'sf','flat','E',['G','I'],'Before 1933','san','');
// Boonville to Jefferson, Mill to Water
b('412 Boonville',[987,541,1053,560],46,'wh','flat','W',['G','I'],'Before 1933','san','Three stories.');
b('Coffee roaster and grocer',[987,560,1053,578],54,'wh','flat','W',['G','I'],'Before 1933','san','Four stories, coffee roasting on the top floor in 1933.');
b('Wholesale dry goods',[990,588,1015,641],62,'wh','flat','W',['G','I'],'Before 1933','san','Four stories, 62 ft tall on the map.');
b('Plumbing supply, west part',[1059,590,1101,636],16,'wh','flat','S',['G','I'],'Before 1933','san','');
b('Harry Cooper Supply Co.',[1101,557,1138,634],44,'fp','flat','S',[0,'D'],'1914','nr','223 E. Water. The map prints "built 1914".');
b('303-307 E. Water',[1149,545,1186,623],38,'wh','flat','S',['G','I'],'Before 1933','san','');
b('Older building, 309-315 E. Water',[1190,548,1243,622],28,'wh','flat','S',['G','G'],'Unknown','none','A five-story hardware warehouse replaced whatever stood here in 1930. The earlier building is a guess.');
b('Hardware warehouse, E. Water',[1269,541,1299,616],50,'wh','flat','S',['G','I'],'Before 1933','san','');
b('Headley Grocery Co.',[1341,524,1386,612],42,'wh','flat','S',['D','D'],'1891','nr','331 E. Water, three-story brick. Later the G. D. Milligan grocery.');
// North of Mill, east of Robberson
b('Laundry cleaning plant',[1154,403,1218,418],16,'wh','flat','W',[0,'I'],'Before 1933','san','');
b('Carpet cleaning shed',[1246,376,1270,420],15,'sh','gable','S',[0,'I'],'Before 1933','san','');
// South of Water, both sides of Boonville
b('Sigler Drug building',[898,691,965,705],54,'wh','flat','E',['G','I'],'Before 1933','san','A 1920s street photo shows it with a "Sigler Drug" sign.');
b('325-327 Boonville',[898,705,965,733],28,'sf','flat','E',['G','I'],'Before 1933','san','');
b('315-323 Boonville',[908,733,966,790],28,'sf','flat','E',['G','I'],'Before 1933','san','');
b('305-313 Boonville',[908,790,967,850],30,'sf','flat','E',['G','G'],'Before 1933','san','');
b('328 Boonville',[1001,689,1059,704],27,'sf','flat','W',['G','I'],'Before 1933','san','');
b('Gottfried Furniture',[1001,704,1060,722],41,'gottfried','','W',['D','D'],'About 1890','msu','Three stories with a sunburst pediment, from a photo of about 1960. The firm was on Boonville from 1858 to 1947.');
b('320-324 Boonville',[1001,722,1059,748],27,'sf','flat','W',['G','I'],'Before 1933','san','');
b('316-322 Boonville',[1001,748,1046,793],26,'sf','flat','W',['G','I'],'Before 1933','san','');
b('300 block Boonville, east side',[1002,803,1060,852],34,'sf','flat','W',['G','G'],'1880s onward','msu1','Headley Block area.');
b('House, Robberson south',[1114,714,1134,729],17,'fr','hip','E',['G','I'],'Before 1933','san','');
b('Flour and feed warehouse',[701,719,812,744],26,'wh','flat','N',['G','I'],'Before 1933','san','');
b('Hides and wool',[647,724,695,743],26,'wh','flat','W',['G','I'],'Before 1933','san','');
b('Implement garage',[824,727,888,790],38,'fp','flat','W',[0,'D'],'1927','san','The map prints "built 1927".');
b('Campbell Avenue garage',[650,767,698,850],20,'wh','flat','W',[0,'I'],'Before 1933','san','');
b('Truck terminal',[332,800,430,850],22,'wh','flat','S',[0,'I'],'Before 1933','san','');
b('Auto parking barn',[545,745,627,810],20,'sh','low','E',[0,'I'],'Before 1933','san','');
b('Lumber yard, E. Water',[1165,657,1377,692],18,'sh','low','N',['G','I'],'Before 1933','san','Pierce-Stigman Lumber Co. in 1933.');
b('Garages, Robberson',[1166,730,1246,850],22,'wh','flat','W',[0,'I'],'Before 1933','san','');
b('Frisco Office Building',[1259,736,1330,852],52,'fp','flat','S',['I','D'],'Built 1910, opened February 1911','fob','Headquarters of the railroad. Probably nearly finished in October 1910.');
// North of Phelps
b('Swift and Co. poultry and creamery',[660,236,742,282],28,'swift','','S',['G','I'],'Before 1933','pan','The steel windows and the timber cooling tower on the roof are in the 1932 photo. The 1910 version is a guess.'); B[B.length-1].two=1;
b('Junk warehouse',[754,232,767,292],14,'sh','low','S',['G','I'],'Before 1933','san','');
b('Bending works',[503,247,529,301],20,'sh','gable','S',['G','I'],'Before 1933','san','');
b('Boonville shops, north of Phelps',[883,264,940,289],26,'sf','flat','E',['G','I'],'Before 1933','san','');
b('Boonville shop',[908,218,939,241],24,'sf','flat','E',['G','I'],'Before 1933','san','');
b('E. Pine and Boonville shops',[975,125,1028,147],24,'sf','flat','W',['G','I'],'Before 1933','san','');
b('Smith\'s mill site',[1008,236,1083,286],30,'sh','gable','S',['G','G'],'Mill built 1858','msu1','A flour mill stood here from 1858. A new mill replaced it in 1928. What stood here in between is not confirmed.');
// Houses shown on the 1933 map, W. Pine to W. Phelps and Boonville
[[397,78,413,97,16],[418,78,436,97,18],[444,78,461,97,18],[491,83,508,110,16],[514,83,525,105,11],[550,80,564,99,16],[584,90,612,105,18],[582,115,612,142,18],[590,166,612,181,18],[683,69,712,96,20],[670,134,699,150,16],[671,162,696,176,14],[893,133,918,144,12],[390,276,402,299,11],[453,268,460,293,11],[787,249,803,279,12],[916,241,940,262,16],[469,166,478,181,11],[437,112,448,130,11],[1172,82,1190,110,14],[1300,30,1322,58,17],[1165,160,1180,180,12],[1340,150,1370,170,12],[1366,232,1398,250,12]]
 .forEach((q,i) => b('House '+(i+1), q.slice(0,4), q[4], 'fr', i%3 ? 'gable' : 'hip', q[1]<120?'N':'S', ['I','I'],'Before 1933','san','Frame dwelling on the 1933 map. Houses like this usually predate 1910, but the 1910 map must confirm it.'));
// Happy Hollow, east of Jefferson: neighbourhood documented, house positions not
[[1445,440],[1470,452],[1498,436],[1450,476],[1484,478],[1516,470],[1442,560],[1468,574],[1497,556],[1520,580],[1446,602],[1482,606],[1440,330],[1466,342],[1492,326],[1518,340],[1448,362],[1486,360]]
 .forEach((q,i) => b('Happy Hollow house '+(i+1), [q[0],q[1],q[0]+14+i%3*2,q[1]+11+i%2*3], 10+i%3, 'fr', 'gable', i%2?'N':'S', ['G','G'],'Unknown','hap','The neighborhood is documented as a center of Black Springfield. No map of its houses was available, so this position is a guess.'));
// Schools. Outlines in feet from modern coordinates, looks from period postcards and a 1933 aerial.
const ft = (x0, z0, x1, z1) => [x0 / K + OX, z0 / K + OY, x1 / K + OX, z1 / K + OY];
b('Springfield High School (now Central High)', ft(929,-2450,1056,-2368), 50, 'hsW', '', 'S', ['D','D'], 'Opened January 1894', 'hs', 'The original west section, on Jefferson at Central. Red brick on a limestone base, three gables. Renamed Central High in 1956-57.');
b('High school bell tower', ft(980,-2378,1004,-2354), 92, 'hsT', '', 'S', ['D',0], '1893 to 1916', 'sps', 'Taken down after May 1916. Shape from a postcard of 1907 to 1909. The height is estimated from it.');
b('High school center section', ft(1064,-2446,1163,-2368), 50, 'hsC', '', 'S', ['D','D'], '1907', 'hs', 'Added 11 rooms. Two gables and a pair of dormers.');
b('High school east wing', ft(1171,-2440,1303,-2362), 50, 'hsE', '', 'S', [0,'D'], '1913 to 1914', 'hs', 'About 20 rooms and a gymnasium. Its design mirrors the 1893 section.');
b('High school boiler room', ft(1096,-2520,1150,-2476), 18, 'hsB', '', 'S', [0,'I'], '1914', 'hs', 'The tall stack behind the school shows in the 1933 aerial. Its size here is approximate.');
b('Academic Hall (now Carrington Hall)', ft(3930,4560,4055,4792), 41, 'acad', '', 'W', ['D','D'], 'Finished January 1909', 'ac', 'First building of the Fourth District Normal School, now Missouri State University. Limestone facing and a four-column portico facing east, across the lawn to National.');
b('Academic Hall auditorium wing', ft(3922,4627,3990,4725), 40, 'aud', '', 'W', [0,'D'], '1912', 'ac', 'Seated 1,150. On the west side, behind the hall. Outline from the modern map, front from a photo of about 1939.');
b('Greenwood Training School (now Hill Hall)', ft(4150,4841,4373,4937), 46, 'quad', '', 'N', [0,'D'], '1923 to 1924', 'gwh', 'The laboratory school, all grades from kindergarten to high school under one roof. Built as the Education Building. Named for J. M. Greenwood, a Missouri educator. The school stayed here until its present building on Harrison opened in the mid-1960s. Front from photos of about 1939 and today.');
b('Greenwood School (1910 bungalow)', ft(3338,4562,3376,4608), 12, 'bung', '', 'E', ['G',0], 'In use from 1910', 'gwy', 'In 1910 the Normal School moved its practice school from Pickwick to a small bungalow on Kingshighway, just outside the campus, and named it Greenwood. That much comes from the school\'s 1956 yearbook. This spot, size and look are guesses. The bungalow was moved onto the campus in 1916.');
b('Science Building (now Siceluff Hall)', ft(4158,4427,4380,4522), 46, 'quad', '', 'S', [0,'D'], 'Built 1927', 'sci', 'Cornerstone 1925. With the Education Building it framed the quadrangle.');
// Route 66 and downtown landmarks
b('Colonial Hotel', ft(575,938,662,1062), 74, 'colonial', '', 'N', ['D','D'], 'Opened 1907', 'col', 'Six stories, at St. Louis and Jefferson. On April 30, 1926, the telegram proposing the number 66 was sent from here.');
b('Gillioz Theatre', ft(470,772,548,882), 44, 'theater', '', 'S', [0,'D'], 'Opened 1926', 'gil', 'On Route 66, just east of the square. Its look here is approximate.');
b('Shrine Mosque', ft(1690,712,1806,884), 52, 'shrine', '', 'S', [0,'D'], '1922 to 1923', 'stl', 'An auditorium, not a house of worship, at St. Louis and Kimbrough. Its look here is approximate.');
b('Kentwood Arms Hotel', ft(2140,985,2330,1046), 66, 'kentwood', '', 'N', [0,'D'], 'Opened 1926', 'ken', 'Built by John T. Woodruff on Route 66. The position along St. Louis Street is approximate.');
b('Filling station (representative)', ft(8760,690,8800,722), 13, 'fill', '', 'S', [0,'G'], 'Unknown', 'none', 'Stations like this lined the new highway. This one is not a specific record.');
b('Old Greene County Courthouse', ft(-172,768,-40,856), 46, 'oldct', '', 'S', ['D',0], '1861 to 1912', 'pil', 'Stood at the northwest corner of the square, with pillars in front. Its look here is approximate.');
b('Greene County Courthouse', ft(88,-2433,291,-2307), 62, 'court', '', 'S', [0,'D'], '1910 to 1912', 'cth', 'Four levels of rusticated stone with a low dome. In October 1910 construction was only getting started, so it is left out of that year.');
b('Stone Chapel, Drury College', ft(1502,-2353,1601,-2282), 34, 'chapel', '', 'W', ['D','D'], '1880 to 1892', 'cha', 'The first stone building in Springfield. Its look here is approximate.');
b('Burnham Hall, Drury College', ft(1606,-2666,1687,-2495), 44, 'college', '', 'W', ['D','D'], '1909', 'bur', 'First called Classical Hall. Its look here is approximate.');
b('Pearsons Hall, Drury College', ft(1614,-2867,1684,-2740), 44, 'college', '', 'W', ['D','D'], 'Completed February 1902', 'pea', 'The science hall. Its look here is approximate.');
// Skyline and context
b('Woodruff Building',[1303,975,1352,1010],125,'tall','flat','S',['I','D'],'Built 1910, opened February 1911','wood','Ten stories. Its frame was up by October 1910.');
b('Landers Building',[868,928,925,962],128,'tall','flat','E',[0,'D'],'1914','land','Position from modern coordinates. Height judged from the 1932 photo.');
b('Heer\'s department store',[772,945,846,985],96,'tall','flat','E',[0,'D'],'1915','heer','Cream terra cotta. Height judged from the 1932 photo.');
b('Immaculate Conception Church',[678,-24,712,24],36,'church','gable','E',['G','I'],'Before 1932','msu','The 1932 rooftop photos were taken from its tower.');
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const free = (a, c, e, f) => !B.some(q => { const [p, r, s, t] = q.r.map((v, i) => i % 2 ? fz(v) : fx(v)); return a < s + 1 && e > p - 1 && c < t + 1 && f > r - 1; });
const lot = (x0, z0, x1, z1, f) => { if (free(x0, z0, x1, z1)) b('Downtown block (context)', ft(x0, z0, x1, z1), 23 + rnd() * 24, rnd() > .25 ? 'sf' : 'wh', 'flat', f, ['G','G'], 'Unknown', 'none', 'Filler to show the scale of downtown. Not a specific building.'); };
const rowH = (xa, xb, zc, sides) => { for (const s of sides) for (let x = xa; x < xb - 18;) { const w = 22 + rnd() * 20, z = zc(x + w / 2); s < 0 ? lot(x, z - 122, x + w, z - 29, 'S') : lot(x, z + 29, x + w, z + 122, 'N'); x += w + (rnd() > .88 ? 26 : 0); } };
const rowV = (za, zb, xc, sides) => { for (const s of sides) for (let z = za; z < zb - 18;) { const w = 22 + rnd() * 20, x = xc(z + w / 2); s < 0 ? lot(x - 122, z, x - 29, z + w, 'E') : lot(x + 29, z, x + 122, z + w, 'W'); z += w + (rnd() > .88 ? 26 : 0); } };
rowH(130, 560, x => 912, [-1, 1]); rowH(-900, -140, x => 890 - (x + 570) * .122, [-1, 1]);
rowV(1035, 2100, z => -(z - 1020) * .0187, [-1, 1]); rowV(628, 772, () => 10, [-1, 1]); rowV(640, 1500, z => -560 - (z - 100) * .019, [-1, 1]);
rowH(-480, -60, x => 1574, [-1]); rowH(60, 600, x => 1590 + x * .06, [-1, 1]); rowH(740, 1500, x => 920, [1]);
rowH(-800, 3000, x => x < -830 ? -6510 : x < 1460 ? -6520 - (x + 830) * .096 : x < 1970 ? -6745 : -6750 - (x - 1970) * .113, [1]); rowH(-300, 1500, x => x < -830 ? -6510 : -6520 - (x + 830) * .096, [-1]);
B[B.findIndex(q=>q.n==='Cooperage')].skip = 1;

const signs = [
 ['Factory, Phelps and Campbell','N','PHONE 180  SPRINGFIELD',.72,70,27],
 
 ['Sigler Drug building','N','SIGLER DRUG CO.',.84,70,27],
 
 
 
 
 ['Harry Cooper Supply Co.','S','HARRY COOPER SUPPLY CO.',.92,54,27],['Headley Grocery Co.','S','HEADLEY GROCERY CO.',.9,66,10],['Headley Grocery Co.','S','G. D. MILLIGAN GROCERY CO.',.9,66,27],
 ['Headley Grocery Co.','E','HEADLEY GROCERY CO.',.9,90,10],['Headley Grocery Co.','E','G. D. MILLIGAN GROCERY CO.',.9,90,27],
 ['Manuel Hotel','W','MANUEL HOTEL',.8,36],['Lumber warehouse','E','LANDERS-SQUIRES LUMBER CO.',.7,60,27],['Lipscomb Grain and Seed','S','LIPSCOMB GRAIN & SEED CO.',.5,80,27]
];
const table = [
 ['Terrain','Whole city','Lidar survey: 2 m grid in the valley, 5 m elsewhere','Same','I','I','usgs','Modern bare-earth lidar. Stadium, parking and overpass earthworks were smoothed out, but older fill remains.'],
 ['Street grid','Phelps to Olive, Main to Jefferson','As mapped','As mapped','I','D','san','Matches modern street coordinates within a few feet.'],
 ['Jordan Creek, Campbell to Boonville','South of Mill Street','Open, about 22 ft wide','Still open. Covered in 1928','D','D','s84','Shape from the 1884 map.'],
 ['Jordan Creek, east and west ends','Main and Jefferson','Open','Open','I','D','san','Shape from the 1933 map. Width and depth are approximate.'],
 ['Campbell bridge','Campbell at the creek','Stone arch, on record by 1896','Stone arch assumed','D','I','msu1','Bridges were enlarged after the 1909 flood. No picture found.'],
 ['Other creek bridges','Main, Boonville, Mill, Jefferson','Stone and timber assumed','Same','G','G','none','An iron bridge was planned for Boonville in 1878 to 1879. A 1933 note says Jefferson was concrete by then.'],
 ['Passenger station','Mill and Main','Frame depot of 1882, 103 by 32 ft','White mission-style station','D','D','lib','Completed December 24, apparently 1926. Another source says 1927.'],
 ['Freight house','South of the station','Shown, date not found','Brick, over the creek','G','I','san','A photo at Missouri State shows the creek running beneath it.'],
 ['Frisco tracks','Mill and Phelps','Two main tracks and spurs','Same','I','D','san','The 1910 spurs may differ.'],
 ['Missouri Pacific tracks','Water Street','In place since 1907','Same','D','D','nr',''],
 ['Streetcar line','Boonville','Track and overhead wire','Track and overhead wire','I','D','msu1','A 1920s photo shows both. The horsecar line began in 1879.'],
 ['Central Hotel','Mill and Boonville','Dark brick, cut corner with pediment','Light walls, arched Mill Street front, mansard, fire escape','D','D','pal','1910 follows a 1906 photo. 1927 follows a 1915 photo. Colors are inferred.'],
 ['Rebori wholesale fruit','Campbell and Mill','One-story brick','Same','D','D','nr',''],
 ['Hardware warehouse','411-417 W. Mill','New two-story brick','Same','D','D','nr',''],
 ['Crighton Provision','212 W. Phelps','Two-story brick, cut corners','Same','D','D','nrp','Also spelled Creighton.'],
 ['Springfield Ice plant','Phelps, mid block','Standing by 1896','Same','I','D','pan','Front and stacks from a 1932 photo. The rest of the roof is inferred.'],
 ['Brick 5, boiler house','Behind Mill Street','Two-story brick, arched windows','Same, with a tall round stack','D','D','nrp','The stack is from a 1932 photo.'],
 ['Armour cold storage','Phelps, mid block','Not built','Three-story concrete and brick','D','D','san','Conflict settled: the map prints 1919, the National Register file says about 1910.'],
 ['Brick 3, cold storage','305 W. Mill','Not built','Built 1914','D','D','nrp','Painted sign from a 1915 photo. Only SPRINGFI and COLD are readable there. The rest of the wording is inferred.'],
 ['Brick 1, cold storage','315-325 W. Mill','Not built','Built 1927','D','D','nrp','Possibly unfinished in October 1927. The 1941 addition is left out.'],
 ['Brick 4, cheese warehouse','215-221 W. Mill','Not built','Built about 1915','D','D','nrp',''],
 ['Manuel Hotel','406 N. Main','Not built','Built about 1913','D','D','msu',''],
 ['Harry Cooper Supply','223 E. Water','Not built','Built 1914','D','D','nr',''],
 ['Headley Grocery','331 E. Water','Three-story brick, 1891','Later the Milligan grocery','D','D','nr',''],
 ['Frank B. Smith Laundry','Boonville, north of Mill','Open since 1903','Open, with rooftop sign','I','D','msu','From a 1919 photo. Outline from 1933.'],
 ['Gottfried Furniture','326 Boonville','Three stories, pediment','Same','I','I','msu','From a photo of about 1960.'],
 ['Electric power house','Phelps and Main','Smaller plant likely','Large plant with stack','I','I','msu1','Shown with the 1933 outline in both years.'],
 ['Other brick buildings','Whole district','Shown where plausible','On the 1933 map','G','I','san','No building dates. The 1910 map sheets will confirm or remove them.'],
 ['Houses north of Phelps','Pine to Phelps','Frame houses','Frame houses','I','I','san',''],
 ['Happy Hollow','East of Jefferson','Neighborhood shown, house positions guessed','Same','G','G','hap','One history says industry displaced much of it from the 1880s.'],
 ['Springfield High School','Jefferson and Central','1893 section with bell tower, plus 1907 center section','Tower gone, east wing added','D','D','hs','Now Central High School. The bell tower came down in 1916. A 1933 aerial photo guided the layout.'],
 ['Academic Hall','National, north of Grand','New limestone hall, opened January 1909','With 1912 auditorium wing','D','D','ac','Now Carrington Hall at Missouri State University. The name on its cornice is documented until 1945.'],
 ['Greenwood Laboratory School','Missouri State campus','Small bungalow on Kingshighway','New Education Building, now Hill Hall','G','D','gwh','The 1910 move to a bungalow is documented in the school\'s 1956 yearbook. Its exact spot is a guess. Kingshighway is taken to be today\'s Kings Avenue.'],
 ['Missouri State quadrangle','Between Academic Hall and National','Only Academic Hall','Education and Science buildings added','D','D','hill','Now Hill Hall and Siceluff Hall. Outlines from modern coordinates.'],
 ['Route 66','Glenstone, St. Louis Street, the square, College Street','Not yet named','One year old','D','D','stl','Named by telegram on April 30, 1926. Sources disagree on how it reached Glenstone before 1930, so the stretch by Division is a guess.'],
 ['Route 66 landmarks','St. Louis Street','Colonial Hotel','Colonial, Gillioz, Shrine Mosque, Kentwood Arms','D','D','col','Only the outlines are close. Fronts are simplified from postcards.'],
 ['Greene County Courthouse','Public Square, later Boonville and Central','Old courthouse on the square','New stone courthouse with dome','D','D','cth','Built 1910 to 1912.'],
 ['Drury College','Benton and Central','Stone Chapel, Pearsons and Burnham halls','Same','D','D','cha','Fairbanks Hall also stood here, but its outline was not found.'],
 ['City streets','Whole city','Streets named in the 1905 directory','Later streets added','I','I','dir','Shapes are modern. Some streets may have opened later or moved.'],
 ['City railroads','Whole city','Frisco and Missouri Pacific lines','Same','I','I','osm','Modern and abandoned track positions.'],
 ['Houses across the city','Whole city','Typical houses along real streets','More houses','G','G','none','About 7,400 in 1910 and 11,700 in 1927, scaled to the size of the city. Not specific homes.'],
 ['Skyline','Around the square','Woodruff and Frisco buildings nearly done','Woodruff, Landers and Heer\'s','I','D','wood',''],
 ['Street paving','All streets','Packed earth and gravel assumed','Brick at Boonville and Mill, smooth paving elsewhere on Boonville','G','I','msu1','A 1915 photo shows brick paving around the tracks. How far it ran is a guess. Nothing was found for 1910.'],
 ['People, carriages, autos, streetcar','Main streets, depot, schools, square','Walkers, buggies, wagons, a few autos','Walkers, mostly autos, a few wagons','G','G','none','Representative figures in the dress of each year. Not real people, and not a traffic record. Boonville did have a streetcar line.'],
 ['Steam trains','Frisco and Missouri Pacific lines','Ten-wheeler and 2-8-0 engines, wooden cars','4-8-2 and 2-8-2 engines, steel passenger cars','I','I','frs','Engine types follow the Frisco steam roster. Its 4-8-2 engines came in 1923 to 1926 and its steel coaches from 1912. Train makeup, timing and most car details are representative.'],
 ['Music','Heard from above','Three Scott Joplin rags, 1899 to 1910','Three dance band records, 1922 to 1924','I','I','dahr','The 1910 rags are newly rendered as a player piano. The 1927 records are real, a few years older than the scene, because newer ones are still protected. What was played in Springfield is not known.'],
 ['Street sounds','Whole valley','Recreated','Recreated','G','G','none','Voices, horns, hooves, engines and whistles are modern recreations. What people say is invented.'],
 ['Trees and parked cars','Whole valley','Representative','Representative','G','G','none','Set dressing for October.']
];
return {K,OX,OY,fx,fz,DEM,X0,DX,Z0,DZ,creek,crossings,streets,rails,B,signs,table,S};
})();
