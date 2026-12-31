// The places, in the order they are offered. music: what plays there, first one first. uses: which pictures of assets/tex it needs (woods:true for painted trees in the distance)
export const LEVELS=[
 {id:'wall',name:'Apeiron Arcade',note:'A mountain to fall off, a white wall without an end, and the sea',flashes:true,music:['process-blast'],uses:['plaster','wood','sand','dirt','stone','cobble','darktech',...[1,2,3,4,5,6,7,8,9].flatMap(i=>['crag'+i,'earth'+i]),'deep1','deep2','deep3','ruin1','ruin2',...[1,2,3,4,5,6,7,8].map(i=>'roof'+i),...['meadow1','meadow2','meadow3','meadow4','meadow5','meadow6'],...['road1','road2','road3','road4','road5','road6','road7','road8'],...['edge1','edge2','edge3','edge4','edge5']]},
];
export const MENU=['dreamy-pixel-horizons','dreamy-pixel-horizons-v2'];
