import {HOGWARTS_OBSERVATORY_HEARTH} from './hogwarts-observatory-room.mjs';
import {MOVING_GALLERY_ENTRANCE} from './hogwarts-moving-stairs.mjs';
import {DIVINATION_TOWER_ENTRANCE} from './hogwarts-divination-room.mjs';
import {HOGWARTS_ENTRY_BLUEPRINT,HOGWARTS_PLAN_SCALE} from './hogwarts-coordinates.mjs';
import {HOGWARTS_DUELLING_CLUB} from './hogwarts-duelling-club-layout.mjs';
import {POTIONS_CLASSROOM} from './hogwarts-potions-classroom.mjs';

// Plan coordinates follow the 1254 px aligned castle blueprints supplied with the feature.
export const CASTLE_PLAN_SIZE = 1254;
export const CASTLE_SCALE = HOGWARTS_PLAN_SCALE;
export const DUMBLEDORE_OFFICE = 'Dumbledore’s Office';
const rect = (x1, y1, x2, y2) => ({type: 'rect', x1, y1, x2, y2});
const circle = (x, y, rx, ry = rx) => ({type: 'circle', x, y, rx, ry, x1:x-rx, y1:y-ry, x2:x+rx, y2:y+ry});
const polygon = (...points) => ({type:'polygon', points, x1:Math.min(...points.map(p=>p[0])), y1:Math.min(...points.map(p=>p[1])), x2:Math.max(...points.map(p=>p[0])), y2:Math.max(...points.map(p=>p[1]))});
const room = (name, shape, material = 'oak', feature = null, displayName = name) => ({name, displayName, shape, material, feature});
const path = (width, points, material = 'stone') => ({width, points, material});
const port = (id, x, y, arrivalX, arrivalY, label, to, toPort, style = 'steps') => ({id,x,y,arrival:{x:arrivalX,y:arrivalY},label,to,toPort,style});
const vault = (x1,y1,x2,y2,westInset=14) => polygon([x1,y1],[x1+27,y1],[x1+30,y1+11],[x1+62,y1+11],[x1+75,y1+24],[x2-75,y1+24],[x2-61,y1+11],[x2-33,y1+11],[x2-29,y1],[x2,y1],[x2,y1+78],[x2-15,y1+86],[x2-15,y2],[x1+westInset,y2],[x1+westInset,y1+84],[x1,y1+78]);
const B2 = 'hogwarts-b2', B1 = 'hogwarts-b1', F1 = 'hogwarts-floor-1', F2 = 'hogwarts-floor-2', F3 = 'hogwarts-floor-3';

export const CASTLE_COAST = polygon([0,0],[1164,0],[1187,19],[1195,54],[1177,94],[1181,122],[1154,143],[1156,160],[1113,184],[1083,187],[1067,223],[1050,234],[1052,270],[1078,287],[1062,331],[1091,358],[1088,386],[1124,414],[1116,441],[1133,479],[1114,512],[1118,545],[1098,577],[1076,594],[1061,628],[1022,649],[1004,671],[958,691],[936,725],[904,756],[904,795],[880,817],[846,817],[811,790],[778,766],[754,788],[755,822],[738,853],[738,880],[771,891],[791,919],[822,938],[862,943],[886,957],[928,943],[960,934],[998,950],[1034,967],[1051,952],[1099,954],[1130,974],[1151,969],[1190,990],[1178,1024],[1210,1045],[1254,1060],[1254,1135],[1212,1150],[1193,1168],[1159,1179],[1125,1175],[1080,1203],[1019,1210],[982,1230],[909,1240],[869,1254],[0,1254]);
export const CASTLE_CLIFFS = [polygon([0,860],[85,900],[170,896],[220,926],[285,930],[319,979],[377,1010],[443,1062],[464,1123],[501,1254],[295,1254],[265,1174],[241,1157],[228,1106],[194,1112],[163,1069],[120,1082],[83,1027],[52,1030],[0,1055]), polygon([175,682],[175,637],[199,617],[217,592],[274,591],[321,610],[369,591],[435,571],[466,584],[515,553],[552,543],[572,569],[626,581],[653,561],[730,572],[794,554],[869,549],[895,585],[957,576],[975,551],[1041,541],[1117,515],[1120,550],[1072,606],[1045,640],[966,672],[925,726],[916,781],[880,827],[841,819],[782,772],[750,795],[752,853],[789,913],[849,943],[916,944],[971,937],[1019,960],[1047,945],[1104,955],[1150,971],[1191,988],[1182,1021],[1215,1042],[1254,1062],[1254,1136],[1196,1172],[1124,1180],[1078,1204],[1018,1214],[923,1254],[717,1254],[720,1209],[778,1148],[784,1077],[737,1045],[640,1043],[620,966],[581,936],[551,897],[530,863],[526,810],[503,733],[459,747],[417,720],[383,706],[345,714],[325,677],[284,668],[258,680],[230,700],[205,696])];
const grounds = [polygon([0,0],[1152,0],[1181,42],[1145,115],[1095,149],[1055,190],[1034,203],[1034,524],[987,560],[925,587],[916,560],[886,541],[613,541],[539,534],[455,570],[344,583],[306,590],[264,574],[215,578],[187,616],[158,656],[162,711],[222,750],[256,750],[255,875],[230,938],[186,924],[140,899],[53,907],[0,836]), polygon([203,703],[258,692],[306,691],[352,696],[392,688],[425,669],[469,675],[494,721],[517,750],[534,781],[534,822],[566,883],[586,913],[603,949],[581,980],[516,965],[483,951],[445,947],[347,949],[292,969],[264,945],[229,918],[222,860],[190,811],[196,764])];
export const CASTLE_GROUNDS = grounds;
export const CASTLE_GROUND_WALKS = [path(15,[[418,2],[410,80],[383,139],[344,183],[329,231],[332,287],[315,349],[279,406],[243,469],[229,517]],'gravel'), path(14,[[375,153],[508,152],[598,143],[602,109],[668,109],[810,109],[941,110],[969,121],[969,443],[944,479],[907,486]],'gravel'), path(11,[[903,286],[973,285],[1039,290]],'gravel'), path(11,[[897,439],[971,438],[1034,436]],'gravel')];
export const CASTLE_ROOFS = [room('',polygon([394,206],[482,206],[496,175],[526,162],[551,173],[572,207],[630,207],[630,517],[495,517],[495,430],[608,430],[608,302],[484,302],[484,437],[394,437]),'roof','west-tower'), room('',rect(215,462,286,526),'roof'), room('',polygon([451,1180],[630,1000],[773,1051],[595,1229],[500,1249],[452,1228]),'roof'), ...[[609,37,739,95],[761,37,891,95],[902,135,955,270],[977,135,1031,270],[901,290,956,422],[977,291,1030,423]].map(box=>room('',rect(...box),'greenhouse'))];

const ground = {
 name:'Floor 1',
 outdoors:true,
 rooms:[
  room('Training Grounds',grounds[0],'grass'),room('Western Grounds',grounds[1],'grass'),
  room('Tea Room',rect(393,208,462,284),'oak','tea'),
  room('Courtyard',rect(484,305,609,429),'grass','fountain'),
  room('Astronomy Tower',circle(548,445,40,41),'oak','stars'),
  room('Library',vault(607,123,890,491),'oak','library'),
  room('Library Corridor',rect(725,307,772,486),'marble'),
  room('Dining Tower',circle(748,490,39,41),'oak','gathering-hall','Gathering Hall'),
  room('Staff Dormitories',rect(342,439,495,567),'oak','beds'),
  room('Watch Tower',rect(217,462,284,526),'stone','watch','Gate Watch'),
  room('Armory',rect(633,550,726,619),'stone','armor'),
  room('West Reception',rect(604,493,723,544),'stone','honors'),
  room('Boys Bathroom',rect(778,497,837,546),'marble','washroom-oak','Boys’ Washroom'),
  room('Girls Bathroom',rect(840,497,911,546),'marble','washroom-teal','Girls’ Washroom'),
  room('Attendance Offices',rect(775,546,867,619),'oak','office'),
  room('Main Entry',polygon([635,616],[864,616],[886,640],[866,660],[782,660],[761,678],[722,678],[700,659],[634,659],[615,642]),'marble','foyer'),
  room('Clock Tower',rect(155,752,222,896),'oak','clock'),
  room('Clock Tower Courtyard',rect(19,771,153,889),'stone','fountain'),
  room('North Stair',circle(264,693,35),'stone','spiral'),
  room('Training Chamber',polygon([267,679],[344,679],[344,705],[389,705],[389,674],[478,674],[478,704],[504,704],[504,791],[533,791],[533,876],[472,876],[472,934],[258,934],[258,740],[267,740]),'stone','training'),
  room('Equipment Store',rect(347,715,389,788),'oak','stores'),
  room('Study Hall',rect(267,854,352,913),'oak','study'),
  room('Herbarium and Greenhouse',rect(275,915,348,945),'oak','plants'),
  room('Mechanical Workshop',rect(353,897,464,939),'stone','workshop'),
  room('Stair Hall',circle(520,957,72,73),'stone','spiral'),
  room('Training Yard',polygon([700,905],[790,989],[713,1087],[609,1005]),'stone','yard'),
  room('Chamber of Registration',circle(693,1139,36),'oak','office'),
  room('Boathouse',polygon([1117,1073],[1217,1047],[1232,1094],[1131,1123]),'oak','stores'),
 ],
 paths:[...CASTLE_GROUND_WALKS,path(18,[[484,528],[617,528]],'stone'),path(17,[[253,489],[348,489]],'stone'),path(21,[[451,244],[476,244],[475,350],[491,350]],'stone'),path(23,[[484,333],[484,447],[471,450]],'stone'),path(21,[[546,392],[548,446]],'stone'),path(25,[[627,420],[603,420],[598,401]],'stone'),path(44,[[750,265],[750,637]],'marble'),path(15,[[682,514],[743,514],[803,519],[868,519]],'marble'),path(17,[[687,523],[687,601],[677,631]],'stone'),path(16,[[817,509],[817,621]],'stone'),path(30,[[749,645],[710,742],[682,831],[671,882],[699,923],[700,968]],'viaduct'),path(27,[[638,640],[503,691],[480,715]],'viaduct'),path(15,[[433,544],[433,651],[432,705]],'bridge'),path(19,[[70,829],[269,830]],'stone'),path(18,[[269,694],[318,725]],'stone'),path(20,[[367,753],[425,753]],'stone'),path(18,[[299,830],[303,880],[311,930]],'stone'),path(18,[[415,872],[414,922]],'stone'),path(22,[[490,851],[504,908],[527,941],[611,948],[660,911]],'viaduct'),path(19,[[700,1050],[693,1140]],'stone'),path(20,[[755,987],[810,1043],[778,1083],[777,1113],[803,1130],[832,1101],[919,1101],[940,1064],[924,1017],[924,966],[958,954],[996,962],[998,1021],[1051,1075],[1084,1069],[1104,1025],[1143,1030],[1149,1070],[1170,1090]],'bridge')],
 voids:[],
 ports:[port('grounds',HOGWARTS_ENTRY_BLUEPRINT.x,HOGWARTS_ENTRY_BLUEPRINT.y-16,749,643,'Leave through the main doors',null,null,'gate'),port('boathouse-exit',1174,1094,1170,1075,'Leave the Boathouse',null,null,'gate'),port('clock-exit',164,831,188,833,'Leave for the clock courtyard',null,null,'gate'),port('library-down',749,382,749,410,'Descend to the Library Stacks',B1,'library-up'),port('staff-up',475,494,475,517,'Climb to the Research Room',F2,'research-down'),port('astronomy-up',544,448,545,470,'Climb the Astronomy Stair',F2,'astronomy-down','spiral'),port('entry-down',755,600,755,573,'Descend to the Service Level',B1,'service-up'),port('gallery-up',851,643,826,642,'Climb to the Upper Gallery',F2,'gallery-down','spiral'),port('clock-up',262,694,289,711,'Climb to the Academic Hall',F2,'clock-down','spiral')],
 hearths:[{id:'hogwarts-main-entry', name:'Hogwarts Main Entry', x:660, y:635, approach:{x:660,y:644}, landing:{x:660,y:650}}],
};

const upper = {
 name:'Floor 2',
 rooms:[
  room('Library Balcony',vault(602,104,900,443),'oak','balcony'),
  room('Research Room',rect(272,433,398,532),'oak','office'),
  room('Archives',rect(272,529,398,579),'oak','archives'),
  room('Research Stair',polygon([394,431],[426,431],[426,458],[469,458],[469,438],[488,438],[488,575],[394,575]),'oak'),
  room('Astronomy Tower',circle(537,451,46,49),'oak','stars'),
  room('Upper Gallery',polygon([476,500],[592,500],[592,440],[689,440],[709,441],[709,560],[475,560]),'oak','gallery'),
  room('Directions Tower',circle(752,495,55,58),'oak','stars'),
  room('Reading Room',rect(804,426,934,564),'oak','study'),
  room('Study Carrels',rect(935,421,1045,574),'oak','carrels'),
  room('Art Studio',rect(484,561,599,678),'oak','studio'),
  room('West Balcony',rect(593,559,690,693),'oak','gallery'),
  room('Main Hall Balcony',rect(683,560,827,692),'oak'),
  room('East Balcony',rect(820,559,893,692),'oak','gallery'),
  room('Music Room',rect(884,561,991,678),'oak','music'),
  room('Clock Stair',circle(240,708,38),'stone','spiral'),
  room('Academic Hall',polygon([273,704],[333,704],[333,719],[411,719],[411,705],[444,705],[444,719],[513,719],[513,748],[411,748],[411,952],[428,952],[428,972],[319,972],[319,952],[336,952],[336,749],[273,749]),'marble','academic'),
  room('Classroom A',rect(240,750,337,844),'oak','classroom','Transfiguration Classroom'),
  room('Classroom B',rect(240,845,337,948),'oak','classroom','Defence Classroom'),
  room('Classroom C',rect(407,750,513,844),'oak','classroom','Charms Classroom'),
  room('Classroom D',rect(407,845,513,948),'oak','classroom','Arithmancy Classroom'),
  room('Lecture Hall',polygon([505,898],[550,905],[596,944],[596,998],[555,1048],[510,1052],[472,1024],[447,976],[450,955]),'oak','lecture'),
 ],
 paths:[path(19,[[331,492],[434,492]],'oak'),path(18,[[336,506],[336,552]],'oak'),path(23,[[451,526],[601,530],[752,534],[988,525]],'oak'),path(21,[[495,519],[521,491],[540,445]],'oak'),path(24,[[752,414],[752,564]],'oak'),path(24,[[825,532],[851,573],[851,661]],'oak'),path(20,[[553,544],[553,592],[549,642]],'oak'),path(20,[[619,540],[635,611],[641,676],[584,680],[504,729],[425,733]],'viaduct'),path(19,[[637,672],[754,673],[855,673],[928,642]],'oak'),path(19,[[901,536],[942,578],[943,610]],'oak'),path(18,[[426,557],[425,731]],'bridge'),path(23,[[246,709],[296,732],[375,732],[376,932]],'stone'),path(17,[[296,804],[465,804]],'oak'),path(18,[[293,897],[458,897],[514,974]],'oak')],
 voids:[room('Library, open below',polygon([637,174],[870,174],[870,384],[856,402],[831,402],[818,394],[692,394],[676,406],[650,403],[637,385]),'oak','overlook'),room('Main Hall, open below',rect(690,590,818,657),'oak','overlook')],
 ports:[port('research-down',429,504,449,503,'Descend to the Staff Dormitories',F1,'staff-up'),port('west-up',433,526,451,527,'Climb to the West Tower',F3,'west-down'),port('astronomy-down',525,447,533,474,'Descend the Astronomy Stair',F1,'astronomy-up','spiral'),port('astronomy-up',550,449,555,477,'Climb to the Astronomy Tower',F3,'astronomy-down','spiral'),port('observation-up',752,479,751,518,'Climb to the Observation Tower',F3,'observation-down','spiral'),port('gallery-down',896,680,872,676,'Descend to the Main Entry',F1,'gallery-up','spiral'),port('clock-down',228,708,249,727,'Descend to the Training Chamber',F1,'clock-up','spiral'),port('clock-up',245,694,267,712,'Climb to the Clock Tower',F3,'clock-down','spiral'),port('registration-up',518,992,527,963,'Climb to the Registration Tower',F3,'registration-down','spiral'),port('statue',1008,441,995,453,'Open the passage behind the statue','hogwarts-tunnel','castle','statue'),MOVING_GALLERY_ENTRANCE],
 hearths:[{id:'hogwarts-reading-room',name:'Hogwarts Reading Room',x:874,y:454,approach:{x:874,y:463},landing:{x:874,y:474}}],
};

const towers = {
 name:'Floor 3 | Towers',
 rooms:[
  room('Upper Gallery',rect(425,485,899,526),'oak','gallery'),
  room('Watch Tower',polygon([217,456],[277,456],[277,465],[285,465],[285,518],[274,518],[274,529],[217,529],[217,519],[207,519],[207,468],[217,468]),'oak','stars'),
  room(DUMBLEDORE_OFFICE,rect(344,443,481,554),'oak','office'),
  room('Astronomy Tower',circle(550,463,61,69),'oak','astronomy'),
  room('Observation and Dining Tower',circle(752,496,63,73),'oak','dining'),
  room('South Reading Nook',polygon([718,594],[786,594],[799,607],[799,638],[786,651],[718,651],[705,638],[705,607]),'oak','reading-nook'),
  room('East Tower',rect(833,440,907,535),'oak','office'),
  room('Clock Tower',rect(128,744,233,899),'oak','clock'),
  room('Registration Tower',circle(676,1118,55,58),'oak','office'),
 ],
 paths:[path(14,[[247,490],[344,490],[432,503]],'viaduct'),path(20,[[468,503],[545,502],[750,516],[885,505]],'stone'),path(21,[[541,465],[545,507]],'oak'),path(21,[[753,467],[753,543],[752,615]],'oak'),path(18,[[881,468],[881,518]],'oak')],
 voids:[],
 ports:[port('west-down',435,479,439,503,'Descend to the Research Room',F2,'west-up'),port('astronomy-down',525,489,547,476,'Descend the Astronomy Stair',F2,'astronomy-up','spiral'),port('observation-down',736,544,754,522,'Descend to the Directions Tower',F2,'observation-up','spiral'),port('clock-down',157,868,179,842,'Descend to the Academic Hall',F2,'clock-up','spiral'),port('registration-down',650,1131,670,1109,'Descend to the Lecture Hall',F2,'registration-up','spiral'),DIVINATION_TOWER_ENTRANCE],
 hearths:[HOGWARTS_OBSERVATORY_HEARTH],
};

const basement = {
 name:'Basement B1',
 rooms:[
  room('Archive Vault',rect(393,204,539,302),'oak','archives'),
  room('Archive Stair',circle(529,206,40,46),'stone','spiral'),
  room('Cistern and Pumps',rect(479,308,632,436),'stone','pumps'),
  room('Storage',rect(393,301,475,442),'stone','stores','Archive Supply Store'),
  room('Astronomy Sub-Level',circle(546,442,38,39),'stone','stars'),
  room('Library Stacks',vault(603,124,895,494,29),'oak','stacks'),
  room('Watch Tower Cellar',rect(214,462,284,528),'stone','watch-store','Watch Equipment Cellar'),
  room('West Cellar Stair',polygon([347,439],[442,439],[442,481],[479,481],[479,549],[347,549]),'stone','spiral','West Service Stair'),
  room('Service Gallery',rect(431,485,900,526),'stone','gallery'),
  room('Service Stair',rect(638,519,762,631),'stone','spiral'),
  room('Kitchen',rect(328,614,449,708),'stone','kitchen'),
  room('Cold Storage',rect(458,632,543,706),'stone','cold-stores','Cold Stores'),
  room('Supplies and Provisions',rect(548,624,667,709),'stone','stores'),
  room('Laundry and Linen',rect(696,633,786,727),'stone','laundry'),
  room('Maintenance and Utilities',polygon([785,613],[890,613],[911,645],[911,700],[890,727],[781,727]),'stone','pumps'),
  room('Kitchen Annex',circle(246,680,38),'stone','scullery','Kitchen Scullery'),
  room('Cellar',rect(347,711,547,793),'oak','stores','Bulk Stores'),
  room(HOGWARTS_DUELLING_CLUB.roomName,polygon([17,770],[147,770],[147,754],[233,754],[233,900],[17,900]),'stone','duelling-club'),
  room('Repair Workshop',polygon([251,847],[284,847],[284,820],[420,820],[420,958],[274,958],[238,933],[238,897],[251,889]),'stone','workshop'),
  room('Subterranean Training Ring',circle(501,950,80,76),'stone','yard'),
  room('Waterworks Reservoir',polygon([680,910],[804,1019],[702,1104],[602,1004]),'stone','pumps'),
  room('Registration Archive',circle(697,1137,44),'oak','archives'),
 ],
 paths:[path(15,[[248,497],[349,497],[434,512]],'stone'),path(17,[[528,202],[529,276],[619,276],[659,293]],'stone'),path(18,[[442,269],[442,468],[432,515],[431,659],[305,680],[242,680]],'stone'),path(17,[[435,422],[460,421],[493,426],[547,430],[550,500]],'stone'),path(18,[[541,503],[750,502],[848,505]],'stone'),path(19,[[652,504],[651,590]],'stone'),path(23,[[749,274],[749,643],[750,670],[836,672]],'stone'),path(18,[[437,669],[750,671]],'stone'),path(17,[[400,690],[399,746],[401,803],[455,805],[485,873],[493,930]],'stone'),path(24,[[193,820],[309,821],[311,747],[353,742]],'stone'),path(18,[[307,810],[307,884],[389,884],[457,910]],'stone'),path(23,[[759,655],[680,664],[680,849],[679,894],[640,936],[574,884],[541,896]],'stone'),path(16,[[565,935],[612,972],[651,1008],[701,1069],[698,1140]],'stone')],
 voids:[room('Cistern',rect(498,329,610,397),'water'),room('Reservoir',polygon([686,933],[774,1011],[703,1078],[631,1006]),'water')],
 ports:[port('library-up',749,363,752,391,'Climb to the Library',F1,'library-down'),port('library-down',753,460,744,432,'Descend to the Lower Stacks',B2,'library-up'),port('service-up',652,548,651,575,'Climb to the Main Entry',F1,'entry-down'),port('service-down',683,665,684,686,'Descend to the Service Corridor',B2,'service-up'),port('workshop-down',311,785,314,812,'Descend to the Alchemy Lab',B2,'alchemy-up')],
 hearths:[],
};

const lower = {
 name:'Lower Level B2',
 rooms:[
  room('Lower Archives',polygon([388,200],[489,200],[489,183],[508,163],[541,163],[561,182],[561,201],[612,201],[612,288],[435,288],[435,441],[388,441]),'stone','archives'),
  room('Fountain Cistern',rect(470,293,617,429),'stone','pumps'),
  room('Lower Astronomy Tower',circle(545,456,49,50),'stone','stars'),
  room('Lower Library Stacks',vault(605,124,887,451),'oak','stacks'),
  room('Dormitory Storage and Laundry',rect(336,437,494,565),'oak','linen','Dormitory Linen Store'),
  room('Watch Tower Foundation',rect(214,459,280,528),'stone','watch-foundation','Watch Foundation'),
  room('Dining Tower Cellar',circle(748,489,43,44),'stone','stars'),
  room('Cellar Gallery',rect(594,445,909,493),'stone','gallery'),
  room('Pantry',rect(603,492,730,568),'stone','stores'),
  room('Kitchen Cold Storage',rect(774,491,907,577),'stone','cold-stores','Ice Larder'),
  room('Larder',rect(910,543,972,586),'stone','stores'),
  room('Service Corridor',polygon([634,567],[824,567],[824,615],[872,615],[872,688],[651,688],[651,643],[628,643]),'stone','gallery'),
  room('Staff Lockers',rect(787,619,871,686),'oak','lockers'),
  room('Plant Utilities',rect(871,582,972,692),'stone','pumps'),
  room('Caves and Storage',rect(294,627,383,678),'rock','stores'),
  room('North Stair',circle(263,693,31),'stone','spiral'),
  room('Alchemy Lab',rect(299,704,440,828),'oak','alchemy'),
  room(POTIONS_CLASSROOM.name,rect(445,704,573,829),'stone','potions-classroom'),
  room('Apothecary and Herb Processing',rect(257,848,372,948),'oak','plants'),
  room('Lower Animal Care',polygon([373,847],[514,847],[514,887],[487,899],[466,923],[456,947],[373,947]),'oak','animal-care'),
  room('Waterworks',polygon([22,770],[145,770],[145,734],[212,734],[212,907],[145,907],[145,887],[22,887]),'stone','pumps'),
  room('Museum of Lost Relics',circle(530,965,76,72),'stone'),
  room('Lower Training Pit',polygon([701,908],[810,1015],[707,1111],[604,1012]),'stone','yard'),
 ],
 paths:[path(16,[[242,492],[343,492],[425,494],[545,491]],'stone'),path(22,[[405,262],[405,454],[443,471]],'stone'),path(18,[[550,264],[606,263],[664,267]],'stone'),path(21,[[541,490],[609,469],[748,469]],'stone'),path(19,[[438,451],[462,437],[475,421]],'stone'),path(21,[[748,257],[747,466],[745,607]],'stone'),path(23,[[677,534],[739,532],[831,530],[917,562],[936,621],[936,648]],'stone'),path(23,[[669,556],[667,604],[818,599],[825,645],[906,643]],'stone'),path(21,[[433,542],[432,681],[430,737]],'bridge'),path(24,[[341,650],[336,686],[340,745]],'rock'),path(23,[[263,692],[274,816],[274,909],[324,915]],'stone'),path(22,[[165,819],[275,820],[357,840],[485,837],[544,827]],'stone'),path(18,[[347,754],[493,756],[518,813]],'stone'),path(26,[[320,836],[320,886],[441,886],[532,924],[533,964]],'stone'),path(22,[[709,666],[719,730],[690,792],[670,851],[672,883],[703,929],[707,1004]],'viaduct'),path(24,[[545,814],[551,863],[583,889],[619,928],[666,901]],'stone')],
 // Keep a full walking lane between the masonry and the cistern rim.
 voids:[room('Fountain Cistern',rect(485,307,601,415),'water'),room('Water ducts',rect(33,786,107,869),'water')],
 ports:[port('library-up',749,357,748,389,'Climb to the Library Stacks',B1,'library-down'),port('service-up',695,654,709,623,'Climb to the Service Level',B1,'service-down'),port('alchemy-up',266,694,267,721,'Climb to the Repair Workshop',B1,'workshop-down','spiral')],
 hearths:[],
};

export const HOGWARTS_CASTLE_PLANS = {[B2]:lower,[B1]:basement,[F1]:ground,[F2]:upper,[F3]:towers};
