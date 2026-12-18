import { smooth } from '../../shared_stopmotion/studio.js';

// Eyes and mouth reference rectangles in the registered 448×640 pose sheets.
export const faceTracking = {
  rabbit: { blinkPeriod:3.83, blinkOffset:.74, speech:.63, hip:.334, limb:{sleeve:'#a95a48',hand:'#e4d7c2',shoulder:.464},
    legs:{leg:'#d7c2a1',shoe:'#6b4836',spacing:.143,radius:.113,matte:.228,boot:true}, poses:[
    [[180,232,15,16],[267,232,14,16],[224,272,24,16]],
    [[210,229,15,16],[289,229,9,14],[265,272,21,16]],
    [[273,229,15,16],[325,229,0,0],[309,274,15,13]],
  ] },
  goat: { blinkPeriod:4.51, blinkOffset:1.77, speech:.53, hip:.371, limb:{sleeve:'#c8b89a',hand:'#6b4f3e',shoulder:.562,paw:false},
    legs:{leg:'#cdbb96',shoe:'#4a352e',spacing:.145,radius:.119,matte:.324}, poses:[
    [[166,178,19,21],[275,177,18,20],[224,236,23,17]],
    [[224,176,18,20],[315,176,8,17],[270,238,21,17]],
    [[277,176,17,19],[341,174,0,0],[327,229,16,13]],
  ] },
  deer: { blinkPeriod:5.14, blinkOffset:2.48, speech:.46, hip:.379,
    limb:{sleeve:'#5b7787',hand:'#795039',shoulder:.554,paw:false},
    legs:{leg:'#a96f44',shoe:'#402d2a',spacing:.134,radius:.100,matte:.329}, poses:[
    [[174,184,18,20],[272,184,18,20],[225,230,23,14]],
    [[227,183,18,20],[306,183,10,17],[278,230,20,14]],
    [[271,178,17,20],[330,176,0,0],[315,229,15,13]],
  ] },
};

export function performance(id, beat, time) {
  const glance = Math.sin(time*1.57+faceTracking[id].blinkOffset)*.18;
  if(beat==='supper') {
    const offset={ rabbit:0,goat:-.64,deer:.63 }[id];
    const eating=smooth(168.4+offset,168.85+offset,time)*(1-smooth(171.4+offset,172.0+offset,time));
    const chew=eating*Math.max(0,Math.sin(time*6.4+offset*3));
    return {look:(id==='deer' ? .65 : .41)+glance,lookY:-.55*eating,smile:.48+glance*.11,chew};
  }
  if (id==='rabbit') {
    switch(beat) {
      case 'garden': return { alert:.51, smile:.21, look:-.58+glance, lookY:-.63 };
      case 'find': {
        const surprise=smooth(37.2,38.6,time)*(1-smooth(41,44.2,time));
        return { alert:.29+surprise*.62, smile:.36+surprise*.32, look:-.52, lookY:-.65,
          open:.29*smooth(37.9,38.12,time)*(1-smooth(38.25,38.41,time)) };
      }
      case 'rabbit-carry': return { alert:.25, smile:.64, look:.52+glance, lookY:.13 };
      case 'goat-door': return { alert:.25, smile:.33, look:.79, lookY:.31 };
      case 'found-again': return { alert:.49, smile:.57, look:-.43, lookY:-.52,
        open:.31*smooth(150,150.13,time)*(1-smooth(150.26,150.42,time)) };
    }
  }
  if (id==='goat') {
    switch(beat) {
      case 'goat-return': return { alert:.63, look:.64, lookY:-.60, smile:.55 };
      case 'goat-carry': return { alert:.11, look:.52+glance, smile:.65, lookY:.12 };
      case 'deer-door': return { alert:.12, look:.67, smile:.47, lookY:-.20 };
    }
  }
  if (id==='deer') {
    switch(beat) {
      case 'deer-decides': return { alert:.23, look:-.43, lookY:-.75, smile:.48 };
      case 'deer-carry': return { alert:.16, look:.76, lookY:-.23, smile:.45 };
      case 'rabbit-door': {
        const placing=smooth(138.9,141.7,time)*(1-smooth(142.4,144.2,time));
        return { alert:-.12-.33*placing, look:.68, lookY:-.34-.53*placing, smile:.61 };
      }
    }
  }
  return { look:glance, smile:.25 };
}
