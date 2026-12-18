import { copyPrint, cut, softCut } from './paper.js';

const openings = ['mid', 'wide', 'round'];

// Reconstruct the small area beneath the original nose using only adjacent
// fur from that head. Alpha and the printed silhouette stay untouched.
function removeLip(source, outline, [x0, y0, w, h]) {
  const result = copyPrint(source);
  const ctx = result.getContext('2d');
  const section = ctx.getImageData(x0, y0, w, h);
  const mask = copyPrint(source);
  const mark = mask.getContext('2d');
  mark.clearRect(0, 0, mask.width, mask.height);
  mark.fill(new Path2D(outline));
  const inside = mark.getImageData(x0, y0, w, h).data;
  const rgb = Float32Array.from(section.data);
  const pixels = [];
  for (let i = 0; i < inside.length; i += 4) {
    if (inside[i + 3] > 96 && section.data[i + 3] > 240) pixels.push(i);
  }
  // Diffuse the local ink colors into the erased stroke and retain paper grain.
  for (let pass = 0; pass < 84; pass++) {
    for (const i of pixels) {
      const neighbors = [i-4, i+4, i-4*w, i+4*w];
      for (let c = 0; c < 3; c++) {
        let sum = 0, n = 0;
        for (const j of neighbors) {
          if (j < 0 || j >= rgb.length || section.data[j+3] < 248) continue;
          sum += rgb[j+c];
          n++;
        }
        if (n) rgb[i+c] = sum / n;
      }
    }
  }
  for (const i of pixels) {
    const grain = 1.3 * Math.sin(i * 11.397);
    for (let c = 0; c < 3; c++) section.data[i+c] = rgb[i+c] + grain;
  }
  ctx.putImageData(section, x0, y0);
  const baked = copyPrint(source);
  baked.getContext('2d').drawImage(softCut(result, outline, 1.25), 0, 0);
  return baked;
}

const dogInk = {
  mid: ['M99 123Q111 111 121 135Q151 147 176 144Q202 144 226 133Q241 137 241 155Q275 173 269 194Q268 220 246 222Q215 223 202 212Q149 205 118 166Q104 153 99 123Z',
    [97,116,176,109]],
  wide: ['M111 139Q126 119 158 132L197 132Q219 124 240 113Q251 115 241 133Q234 150 247 164Q260 172 258 198Q255 226 232 228Q194 226 177 201Q141 185 124 163Z',
    [108,112,156,119]],
};
const bearInk = {
  mid: ['M136 124Q140 112 149 122Q169 136 188 138Q214 142 244 128Q254 126 267 143L264 163Q256 194 224 195Q187 190 165 163Z',
    [133,119,140,80]],
  wide: ['M124 119Q128 106 142 111Q163 119 180 132Q224 140 261 125L278 123Q283 135 267 152Q264 175 268 191Q272 229 239 234Q204 238 180 204Q146 163 124 119Z',
    [122,108,160,128]],
};
const roosterInk = {
  mid: ['M0 0H220V170L118 166Q85 165 55 146L0 124Z', [4,2,215,168]],
  wide: ['M0 0H220V222L96 222Q75 209 47 152L0 128Z', [4,2,213,220]],
  round: ['M0 0H160V200L81 202Q46 193 22 163L0 149Z', [4,2,147,200]],
};

function stamp(ctx, source, [outline, src], destination, mirror = false) {
  const [x,y,w,h] = destination;
  ctx.save();
  ctx.translate(x + (mirror ? w : 0), y);
  ctx.scale(mirror ? -1 : 1, 1);
  ctx.drawImage(softCut(source, outline, 1.6), ...src, 0, 0, w, h);
  ctx.restore();
}

function layerStates(id, source, art) {
  let clean;
  if (id === 'rooster') {
    // Leave the comb and the original red wattles on the head. The new
    // yellow ink starts at the same corner as the printed closed beak.
    clean = cut(source, 'M432 246Q448 236 454 224L473 222L510 224V254L479 253L456 256Z', true);
  } else if (id === 'bear') {
    clean = removeLip(source,
      'M190 172Q195 168 204 180Q219 190 233 177Q244 187 258 181L270 170Q278 172 272 181Q259 199 231 196Q203 198 190 181Z',
      [179,162,104,45]);
  } else {
    clean = removeLip(source,
      'M35 161Q51 160 67 165Q99 180 129 152Q141 143 145 154Q136 171 121 179Q98 190 70 186Q51 181 39 174Z',
      [29,143,124,54]);
  }
  return Object.fromEntries(openings.map(pose => {
    const result = copyPrint(clean);
    const ctx = result.getContext('2d');
    if (id === 'rooster') {
      const w = pose==='round' ? 48 : 64;
      const h = pose==='wide' ? 63 : pose==='round' ? 56 : 49;
      stamp(ctx, art['rooster_mouth_'+pose], roosterInk[pose], [433,220,w,h]);
    } else if (id === 'bear') {
      const shape = pose==='mid' ? 'mid' : 'wide';
      const w = pose==='round' ? 54 : pose==='wide' ? 76 : 73;
      stamp(ctx, art['bear_mouth_'+shape], bearInk[shape],
        [232-w/2,174,w,pose==='wide'?43:pose==='round'?30:26]);
    } else {
      const spotted = id==='dog_spotted';
      const shape = pose==='mid' ? 'mid' : 'wide';
      // The tongue and the edge of the lip are sufficient. Use the coat's
      // cream or honey color for a very narrow feather around the opening.
      ctx.fillStyle = spotted ? '#e4d4b7' : '#cfa46b';
      ctx.save();
      ctx.filter = 'blur(1.7px)';
      ctx.beginPath();
      ctx.ellipse(86, 177, 35, 12, -.14, 0, 2*Math.PI);
      ctx.fill();
      ctx.restore();
      stamp(ctx, art['dog_mouth_'+shape], dogInk[shape],
        [48, spotted?160:161, 78,pose==='mid'?35:43], true);
    }
    return [pose, result];
  }));
}

function expressionStates(source, expression) {
  const crying = expression === 'crying';
  const clean = crying
    ? removeLip(source,'M193 239 Q209 222 229 219 Q249 225 267 244Q259 256 245 248Q229 253 214 248Q204 256 193 250Z',[181,214,95,47])
    : removeLip(source,'M142 191Q168 184 204 186Q245 180 257 199L264 235Q257 257 203 253Q154 260 142 243Z',[133,180,138,84]);
  const jaw = crying ? null : ['M153 203 Q164 185 184 191 Q204 194 223 191 Q245 188 251 213 L254 234 Q248 247 205 239 Q168 248 153 233Z',[150,188,108,62]];
  return Object.fromEntries(['closed', ...openings].map(pose => {
    const result = copyPrint(clean);
    const ctx = result.getContext('2d');
    if (crying) {
      if (pose === 'closed') return [pose,source];
      // Small, downturned openings around the original frown. The nose,
      // whiskers and watercolor tears stay on the head art.
      const width = pose==='round'?10:pose==='wide'?24:17;
      const height = pose==='wide'?14:pose==='round'?11:8;
      ctx.save();
      ctx.translate(229,235);
      ctx.fillStyle='#54332b';
      ctx.beginPath();
      ctx.moveTo(-width,6);
      ctx.bezierCurveTo(-width*.75,-7,width*.7,-8,width,6);
      ctx.bezierCurveTo(width*.67,height+8,-width*.7,height+8,-width,6);
      ctx.fill();
      ctx.resetTransform();
      ctx.restore();
    } else if (pose === 'closed') {
      ctx.strokeStyle='#574039';
      ctx.lineWidth=3.1;
      ctx.lineCap='round';
      ctx.beginPath();
      ctx.moveTo(180,218);
      ctx.quadraticCurveTo(202,207,223,218);
      ctx.stroke();
    } else if (pose === 'wide') {
      return [pose, source];
    } else {
      const width = pose==='round'?57:95;
      stamp(ctx, source, jaw, [204-width/2,189,width,pose==='round'?45:39]);
    }
    return [pose,result];
  }));
}

export function registeredMouths(S, node, source, offset, height, id) {
  const states = new Map();
  const art = id==='crying' || id==='scared'
    ? expressionStates(source,id)
    : layerStates(id,source,S.art);
  for (const [pose, texture] of [['idle',source], ...Object.entries(art)]) {
    states.set(pose, S.print(node,texture,height,offset,{contact:0, thickness:.032}));
  }
  return pose => {
    const key=states.has(pose)?pose:'idle';
    for (const [state, print] of states) print.visible = key === state;
  };
}
