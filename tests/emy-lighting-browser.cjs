const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function main() {
 const { createServer } = await import('vite');
 const server = await createServer({
  configFile: false,
  logLevel: 'silent',
  server: { host: '127.0.0.1', port: 0 },
  plugins: [{
   name: 'emy-lighting-fixture',
   configureServer({ middlewares }) {
    middlewares.use('/__emy_lighting', (_req, res) => {
     res.setHeader('Content-Type', 'text/html');
     res.end('<!doctype html><canvas style="width:760px;height:500px"></canvas>');
    });
   },
  }],
 });
 let browser;
 try {
  await server.listen();
  browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 780, height: 520 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/__emy_lighting');
  const results = await page.evaluate(async () => {
   const { createHouse } = await import('/src/lab/world.js');
   const { poseEmy } = await import('/src/lab/emy-cat.js');
   const { HouseRenderer } = await import('/src/lab/renderer.js');
   const world = createHouse();
   const cat = world.emy;
   Object.assign(cat, { x: 6.25, y: 0, z: 9.6, yaw: 0, age: 1 });
   poseEmy(cat, { reduced: true });
   const dx = 1.28, dz = .48, dy = 1.03;
   const camera = {
    x: cat.x + dx, y: cat.y + dy, z: cat.z + dz,
    yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(.37 - dy, Math.hypot(dx, dz)),
   };
   const renderer = new HouseRenderer(document.querySelector('canvas'), 'low');
   renderer.rebuild(world.boxes);
   for (let attempt = 0; !renderer.emyCoatTexture.ready && attempt < 120; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
   }
   if (!renderer.emyCoatTexture.ready) throw Error('Emy atlas did not load');
   if (!renderer.shadows.available) throw Error('WebGL shadow atlas is required');
   function capture(flash, shadows) {
    renderer.shadows.available = shadows;
    renderer.lightPose = '';
    renderer.updateVisibility();
    const gl = renderer.gl;
    let pixels;
    renderer.render(camera, flash, 0, false, {
     reduced: true,
     onWorldFrame: () => {
      const width = gl.drawingBufferWidth, height = gl.drawingBufferHeight;
      pixels = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
     },
    });
    if (gl.getError() !== gl.NO_ERROR) throw Error('Emy material produced a WebGL error');
    return pixels;
   }
   // An unpowered room isolates ambient light from the flashlight.
   renderer.fixtures = [];
   const frames = [];
   for (const quality of ['low', 'medium']) {
    renderer.quality = quality;
    cat.age = 1;
    poseEmy(cat, { reduced: true });
    for (const { box } of cat.parts) box.hiddenGeometry = true;
    const background = capture(1, false);
    for (const { box } of cat.parts) box.hiddenGeometry = false;
    const unshadowed = capture(1, false);
    const ambient = capture(0, true);
    const flashlight = capture(1, true);
    cat.age = 4.51;
    poseEmy(cat, { reduced: true });
    const blink = capture(1, true);
    const width = renderer.canvas.width;
    const delta = (a, b, i) => Math.max(...[0, 1, 2].map(k => Math.abs(a[i+k] - b[i+k])));
    const luminance = (rgb, i) => .299*rgb[i] + .587*rgb[i+1] + .114*rgb[i+2];
    const values = [];
    let count = 0, sum = 0, lit = 0, clipped = 0, shadowSpots = 0, golden = 0;
    for (let i = (width+1)*4; i < unshadowed.length-(width+1)*4; i += 4) {
     // Select only the inside of the visible cat, away from background edges.
     if ([0, -4, 4, -width*4, width*4].some(offset => delta(background, unshadowed, i+offset) < 8)) continue;
     count++;
     sum += luminance(ambient, i);
     values.push(luminance(flashlight, i));
     lit += values[values.length-1];
     if (Math.max(flashlight[i], flashlight[i+1], flashlight[i+2]) >= 248) clipped++;
     if (luminance(unshadowed, i) - luminance(flashlight, i) > 22) shadowSpots++;
     if (delta(blink, flashlight, i) > 10 && flashlight[i+1] - flashlight[i+2] > 16 &&
         Math.abs(flashlight[i] - flashlight[i+1]) < 17) golden++;
    }
    values.sort((a,b)=>a-b);
    const spread=values[Math.floor(count*.85)]-values[Math.floor(count*.15)];
    frames.push({ quality, count, ambient: sum/count, lit: lit/count, spread, clipped: clipped/count, shadowSpots: shadowSpots/count, golden });
   }
   renderer.destroy();
   return frames;
  });
  assert.deepEqual(errors, []);
  for (const frame of results) {
   console.log(frame);
   assert(frame.count > 800, 'The camera sees enough of Emy to measure her coat');
   assert(frame.ambient < 24 && frame.lit > frame.ambient*4, 'An unpowered room leaves the coat dark until lit');
   assert(frame.spread > 38, 'The silver and dark regions remain distinct at game resolution');
   assert(frame.clipped < .01, 'The flashlight preserves highlights in Emy’s coat');
   assert(frame.shadowSpots < .10, 'Fine fur does not create a field of self-shadow specks');
   assert(frame.golden > 0, 'The golden iris remains visible and responds to the blink');
  }
 } finally {
  await browser?.close();
  await server.close();
 }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
