// 전설 장비 100개. 한 줄 = 칸|이름|필요 스탯(앞이 주, 뒤가 보조)|효과
// 칸: W 무기(이름 뒤에 종족 무기 이름이 붙는다) A 갑옷 R 반지 / 스탯: s 힘 a 민첩 i 지능 v 체력
// 숫자 열쇠는 이름의 배경이 된 구역(ZONES 순서). 세기와 필요 스탯은 그 구역의 위험도를 따르고, 떨어뜨리는 것은 수호자뿐이다
window.LEGEND_DATA={
13:`W|첫 사냥의|s|first:40,xp:15
W|초원 바람의|a|as:12,speed:6
A|점액으로 빚은 외투|v|regen:.6,low:12
A|뿔토끼 가죽옷|a|roll:20,speed:6
R|네 잎 토끼풀 반지|i|gold:50,xp:10
R|들개 송곳니 반지|s|leech:2,crit:6`,
8:`W|고블린 왕의 녹슨|sa|gold:40,echo:12
W|숲그늘에 숨은|a|crit:10,critd:30
A|주인을 잃은 망토|a|speed:8,gold:30
A|이끼 낀 갑옷|v|regen:.7,hp:8
R|도둑 두목의 금반지|a|gold:60,as:8
R|천 년 옹이 반지|i|cool:8,skill:12`,
14:`W|밀밭을 가르는|s|boom:40,atk:6
W|허수아비의 마지막|vs|exec:35,hp:8
A|까마귀 깃 망토|a|roll:24,crit:6
A|황금 지푸라기 갑옷|v|thorn:60,hp:10
R|풍년의 반지|i|xp:20,gold:40
R|농부의 맹세|v|feast:4,regen:.5`,
9:`W|독이 마르지 않는|a|poison:25,slow:15
W|늪 여왕의|i|nova:60,poison:15
A|거머리 가죽 갑옷|v|leech:3,hp:8
A|도마뱀 비늘옷|a|guard:8,speed:6
R|두꺼비 눈 반지|i|poison:20,skill:12
R|시들지 않는 연꽃|v|regen:.9,low:12`,
4:`W|우두머리 늑대의|a|as:15,leech:2
W|곰을 쓰러뜨린|s|big:25,hp:8
A|은빛 늑대 망토|a|speed:9,crit:6
A|늙은 곰의 외투|v|hp:15,thorn:50
R|보름달 반지|a|critd:40,full:10
R|도적 두건의 매듭|s|first:45,gold:30`,
15:`W|묘비를 깎아 만든|s|exec:45,boom:35
W|이름 없는 망자의|i|echo:15,leech:2
A|뼈로 엮은 갑옷|v|thorn:90,guard:6
A|장의사의 검은 외투|i|cool:12,low:15
R|손가락뼈 반지|a|crit:10,critd:35
R|묘지기의 등불|i|nova:70,xp:15`,
10:`W|여덟 눈이 지켜보는|a|crit:12,poison:20
W|거미줄을 끊는|s|slow:25,as:10
A|거미 여왕의 비단옷|i|roll:28,skill:15
A|알주머니 갑옷|v|revive:1,hp:8
R|독니 반지|a|poison:30,first:30
R|은빛 실 반지|i|slow:25,cool:10`,
5:`W|피로 물든 족장의|s|atk:14,full:12
W|전쟁북을 울리는|sv|bolt:70,atk:6
A|어금니 흉갑|s|thorn:80,atk:8
A|멧돼지 가죽 갑주|v|hp:16,speed:5
R|주술사의 부적 반지|i|skill:20,burn:15
R|투사의 인장|s|big:30,feast:4`,
0:`W|녹지 않는 얼음|i|slow:30,nova:80
W|서릿발을 두른|a|as:14,slow:20
A|설인의 털외투|v|guard:10,hp:10
A|얼음 결정 갑옷|i|nova:70,low:15
R|겨울 여왕의 눈물|i|cool:14,skill:12
R|얼어붙은 심장|v|revive:1,regen:.5`,
1:`W|마녀가 저주한|i|skill:25,poison:25
W|뒤틀린 고목|is|leech:4,slow:15
A|밤까마귀 로브|i|cool:15,speed:8
A|살아 있는 나무껍질|v|regen:1.2,thorn:80
R|마녀의 세 번째 눈|i|crit:12,skill:18
R|검은 깃털 반지|a|roll:32,first:50`,
6:`W|영혼을 거두는|a|exec:60,feast:5
W|통곡하는|i|bolt:90,slow:15
A|수의로 지은 로브|i|low:22,cool:10
A|뼈 사냥꾼의 흉갑|s|critd:50,hp:10
R|망자의 동전|a|gold:80,leech:3
R|끝나지 않는 밤|v|revive:1,guard:8`,
11:`W|갱도를 무너뜨린|s|boom:70,big:20
W|화약 냄새 밴|a|trail:1,burn:20
A|광부왕의 강철 작업복|v|guard:12,hp:12
A|박쥐 날개 망토|a|speed:12,leech:3
R|빛을 잃지 않는 금강석|s|atk:12,critd:35
R|무너진 갱도의 반지|v|thorn:100,low:15`,
2:`W|맹세를 저버린|s|atk:18,exec:40
W|망령 마법사의|i|skill:32,nova:90
A|기사단장의 판금 갑옷|sv|guard:15,thorn:90
A|유령 기사의 망토|a|roll:36,echo:15
R|부서진 문장의 반지|s|big:40,atk:8
R|깨진 수정 반지|i|cool:18,bolt:70`,
7:`W|꺼지지 않는 불씨의|s|burn:45,boom:50
W|용암 심장을 품은|i|burn:35,skill:25
A|재의 거인 갑주|v|hp:22,guard:10
A|불길을 걷는 외투|a|trail:1,speed:12
R|화산의 눈|i|burn:40,crit:12
R|식지 않는 숯|s|full:22,leech:3`,
3:`W|골렘을 부순|s|big:50,atk:15
W|천둥을 삼킨|sa|bolt:140,as:15
W|별을 떨어뜨린|i|nova:140,skill:30
W|시간을 베는|a|as:28,echo:20
W|백층을 꿈꾸는|sv|full:30,leech:5
W|마지막 수호자의|vi|exec:90,guard:10
A|움직이는 강철 갑주|v|guard:20,hp:20
A|태초의 룬 갑옷|i|cool:22,nova:100
A|불사조의 깃옷|v|revive:1,trail:1
A|그림자 없는 망토|a|roll:45,speed:15
A|거인왕의 흉갑|sv|thorn:160,atk:12
R|미궁의 열쇠|i|xp:40,cool:15
R|수호자의 심장|v|hp:25,regen:1.2
R|천 번 벼린 반지|s|critd:80,crit:12
R|왕을 고르는 반지|sa|atk:20,full:20
R|별 하나를 가둔 반지|ai|bolt:110,crit:15`};
