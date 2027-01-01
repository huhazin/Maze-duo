// 12층 「종이 도시」의 몬스터, 보스, 구역, 수치. 이름과 배치는 시나리오(dev/story-f12-draft.js), 수치는 기획팀.
// floors.js, traits.js, floor11.js 바로 뒤에 읽는다. looks의 색은 임시(디자인팀의 land12.js로 바꾼다)
window.FLOORS[12]={ n: '종이 도시', start: 6, boss: 2, amb: { c: '#8a8478', every: 3, R: 30 },
  looks: [[[0xe6dec8, 0xefe8d4, 0xd8cfb6, 0xf6f1e2, 'slab'], '#b8ad94', 'rock'], [[0xd9d0ba, 0xe4dcc6, 0xc9bfa6, 0xeee7d4, 'slab'], '#a89c84', 'rock'], [[0xece5d2, 0xf4eede, 0xdcd3bc, 0xfaf6ea, 'slab'], '#bcb198', 'rock']],
  mobs: [['가위게', 'charger', '#8e98a4', '*이 빠진 가윗날'], ['종이접기 학', 'ranged', '#f4f0e4', '접힌 깃'], ['먹물 고양이', 'leaper', '#3a3644', '*마르지 않는 먹'], ['오려 낸 기사', 'melee', '#d8d2c0', '빳빳한 종이 갑옷'], ['구겨진 사람', 'tank', '#c8c0ac', '*펴지지 않는 주름']],
  // 뒤의 숫자는 위 몬스터의 차례(0 가위게, 1 학, 2 고양이, 3 기사, 4 구겨진 사람)
  zones: ['먹구름 옥상|2|12', '오려 낸 거리|1|403', '마지막 쪽|2|', '접힌 골목|1|32', '펼친 광장|0|', '우산 다리|2|14', '첫 장|0|1', '젖은 성벽|1|3', '잉크 나루|0|20'],
  b: { n: '마지막 필경사 세필', c: '#2a2630', id: 'scribe', pats: [['stroke', 'white', 'fan', 'crane'], ['stroke', 'crane', 'white', 'ring', 'stroke', 'summon']], add: 3 } };
// 혼석의 힘: 가위게 = 출혈, 학 = 빠른 발, 고양이 = 은신, 기사 = 관통, 구겨진 사람 = 보호막
window.MONSTER_TRAITS+=`
12|가위게|bleed|피|싹둑, 지나간 자리가 오래 아프다
12|종이접기 학|swift|서리|종이 깃을 던지고 가볍게 물러난다
12|먹물 고양이|vanish|독|얼룩으로 엎드린 동안은 맞지 않는다
12|오려 낸 기사|pierce|힘|종이처럼 얇은 창이 길게 꿰뚫는다
12|구겨진 사람|barrier|힘|구겨진 겹이 첫 공격을 받아 낸다`;
// 비의 수치(규칙은 개발팀의 f12play.js가 이 값만 읽는다)
//   first 젖은 성벽에 처음 들어서서 첫 비까지, every 비가 그친 뒤 다음 비까지, warn 먹구름이 지는 예고, last 비가 내리는 시간(모두 초)
//   weak 비에 젖은 종이 몬스터: spd 걸음과 공격 빠르기의 배수, take 받는 피해의 배수, atk 주는 피해의 배수. crane 1이면 학은 비가 오는 동안 쏘지 못하고 바닥에서 파닥인다
//   wall 얼룩진 벽은 비가 올 때 hits번 치면 찢어진다. gap 이 시간 안의 연타는 한 번으로 센다. boss 보스가 이 체력 아래로 내려가면 비가 그치지 않는다
window.F12V={rain:{first:3,every:[20,28],warn:3,last:12},weak:{spd:.62,take:1.35,atk:.8},crane:1,wall:{hits:3,gap:.25},boss:.5,
  paper:['종이접기 학','오려 낸 기사','구겨진 사람']};
// 이 층이 게임의 공통 표에 더하는 값. patch_fnum.py가 층마다 이 표를 읽어 넣으니, 13층부터는 floorNN.js에 이 표만 쓰면 된다
(window.FNUM=window.FNUM||{})[12]={
  boss:[700000,1010],                 // [체력, 공격력]
  tier:'종이',                        // 이 층 장비의 이름
  rare:'마르지 않는 먹',rareN:[20,10,5], // 희귀 재료와 유물 깨우기에 드는 이 층·아래층 재료의 수
  hid:{ // 숨은 방의 보물
    '책등 사이':{c:{at:[20,6],g:4,it:['glove','먹물이 밴 골무','skill'],m:35},gift:['re',5],fx:'atk'},
    '그리다 만 바다':{c:{at:[20,6],g:4,st:2,m:60},gift:['pts',4],fx:'rest'}},
  // 보스의 혼석. b 단추의 글자, cd 다시 쓰기까지, pas 끼우는 동안의 힘, v 스킬의 세기(피해는 공격력의 배수)
  soul:{id:'scribe',n:'한 획',b:'한 획',cd:14,d:'2.6초 동안 지나온 길이 먹선으로 남고, 끝나는 순간 그 길이 통째로 베인다. 여러 번 지난 적은 더 깊이 베인다',pas:{crit:8,cool:10},
    v:{t:2.6,still:.5,spd:1.2,w:40,tail:150,cut:4.6,more:1.2,max:3}} };
