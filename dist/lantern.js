// Public doorways and loading bays use the existing street and landmark coordinates.
const Lantern = {
 contact:{id:'mika',name:'Mika · Yoru Night Market',x:-13,z:26},
 shop:{id:'pantry',name:'Corner Pantry',x:10,z:21},
 garage:{id:'motor',name:'Lantern Motor Works',x:50,z:8},
 home:{id:'flat',name:'Lantern Apartments',x:-12,z:50},
 drop:{id:'dispatch',name:'East Quay loading bay',x:286,z:62},
 stages:['new','delivery','pursuit','home','failed','done'],
 lines:{
  new:'Meet Mika at Yoru Night Market.',
  failed:'Return to Mika to restart the delivery.',
  delivery:'Drive to the East Quay loading bay and stop.',
  pursuit:'Lose the patrols on the streets or take the metro.',
  home:'Return to Lantern Apartments on foot.'
 }
};
