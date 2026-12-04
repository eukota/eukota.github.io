const test = require('node:test'), assert = require('node:assert/strict');
const load = require('./load');

function fresh() { const t = load(); t.resetSettings(); return t; }
function price(t, partsSpec, opts = {}) {
  t.setParts(partsSpec.map(p => Object.assign(t.makePart(p.name || 'part'), p)));
  const pr = t.partRows();
  const laborH = t.autoLaborMin(pr.rows) / 60;
  return { pr, q: t.quote(pr.rows, { laborH, tierKey: 'std', minimum: 10, ...opts }) };
}

// A cube as a binary STL (12 triangles), optionally with trailing bytes.
function cubeSTL(size, trailing = 0) {
  const s = size, v = [[0,0,0],[s,0,0],[s,s,0],[0,s,0],[0,0,s],[s,0,s],[s,s,s],[0,s,s]];
  const f = [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
  const buf = new ArrayBuffer(84 + f.length * 50 + trailing), dv = new DataView(buf);
  dv.setUint32(80, f.length, true);
  f.forEach((tri, i) => { let o = 84 + i * 50 + 12; for (const k of tri) for (const c of v[k]) { dv.setFloat32(o, c, true); o += 4 } });
  return buf;
}

test('Graham case: a 4-minute part at quantity 100 is not nearly free', () => {
  const t = fresh();
  const { q } = price(t, [{ qty: 100, grams: 2, hours: 4 / 60 }]);
  assert.ok(q.printing > 40, `expected labor to scale with quantity, got $${q.printing}`);
});

test('spacer rings: 5 copies cost clearly more than 1', () => {
  const t = fresh();
  const one = price(t, [{ qty: 1, grams: 3, hours: 0.2 }]).q.printing;
  const five = price(t, [{ qty: 5, grams: 3, hours: 0.2 }]).q.printing;
  assert.ok(five - one >= 4, `5 copies should add at least ~$4 of handling, added $${five - one}`);
});

test('extra-copy labor is capped, and plates override it', () => {
  const t = fresh(), s = t.getSettings();
  assert.equal(t.extraLaborMin({ qty: 1000, plates: null }), s.laborCopyCapMin);
  assert.equal(t.extraLaborMin({ qty: 1000, plates: 5 }), 4 * s.laborPlateMin);
});

test('minimum job fee applies to tiny jobs', () => {
  const t = fresh();
  assert.equal(price(t, [{ qty: 1, grams: 0.5, hours: 0.05 }], { laborH: 0 }).q.printing, 10);
});

test('Prusament costs more than Creality', () => {
  const t = fresh();
  const spec = [{ qty: 1, grams: 500, hours: 5 }];
  const std = price(t, spec).q.printing;
  const plus = price(t, spec, { tierKey: 'plus' }).q.printing;
  assert.ok(plus > std);
});

test('shipping is added after the printing price', () => {
  const t = fresh();
  const { q } = price(t, [{ qty: 1, grams: 50, hours: 3 }], { shipping: 8 });
  assert.equal(q.total, q.printing + 8);
});

test('zero grams or zero hours counts as missing, not free', () => {
  const t = fresh();
  assert.equal(price(t, [{ grams: 0, hours: 2 }]).pr.missing, true);
  assert.equal(price(t, [{ grams: 20, hours: 0 }]).pr.missing, true);
  assert.equal(price(t, [{ grams: 20, hours: 2 }]).pr.missing, false);
});

test('blank manual part is missing', () => {
  const t = fresh();
  assert.equal(price(t, [{}]).pr.missing, true);
});

test('binary STL parses', () => {
  const t = fresh();
  const m = t.parseSTL(cubeSTL(20));
  assert.equal(m.triangles, 12);
  assert.ok(Math.abs(m.volumeMm3 - 8000) < 1);
});

test('binary STL with trailing bytes still parses', () => {
  const t = fresh();
  assert.equal(t.parseSTL(cubeSTL(20, 37)).triangles, 12);
});

test('ASCII STL parses', () => {
  const t = fresh();
  const txt = 'solid x\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 10 0 0\nvertex 0 10 0\nendloop\nendfacet\nendsolid x\n';
  assert.equal(t.parseSTL(new TextEncoder().encode(txt).buffer).triangles, 1);
});

test('empty or garbage files are rejected', () => {
  const t = fresh();
  assert.throws(() => t.parseSTL(new ArrayBuffer(10)));
  const empty = new TextEncoder().encode('solid empty\nendsolid empty\n'.padEnd(120, ' ')).buffer;
  assert.throws(() => t.parseSTL(empty), /No STL triangles/);
});

test('a part under 5 mm is flagged as a possible inch export', () => {
  const t = fresh();
  assert.equal(t.parseSTL(cubeSTL(2)).small, true);
  assert.equal(t.parseSTL(cubeSTL(20)).small, false);
});

test('attendance labor scales with print hours', () => {
  const t = fresh(), s = t.getSettings();
  assert.equal(t.attendMin({ hours: 3, qty: 1 }), 3 * s.laborAttendMinPerHour);
  assert.equal(t.attendMin({ hours: 1, qty: 2 }), 2 * s.laborAttendMinPerHour);
});

test('attendance labor is capped per part', () => {
  const t = fresh(), s = t.getSettings();
  assert.equal(t.attendMin({ hours: 13, qty: 1 }), s.laborAttendCapMin);
  assert.equal(t.attendMin({ hours: 500, qty: 1 }), s.laborAttendCapMin);
});

test('a long print costs more labor than a short one, but not without limit', () => {
  const t = fresh();
  const short = price(t, [{ grams: 50, hours: 1 }]).q.labor;
  const long = price(t, [{ grams: 50, hours: 13 }]).q.labor;
  const huge = price(t, [{ grams: 50, hours: 100 }]).q.labor;
  assert.ok(long > short);
  assert.equal(huge, long);
});

test('tube example: labor is the majority of cost before markup', () => {
  const t = fresh();
  const { q } = price(t, [{ qty: 1, grams: 70.4, hours: 3.1 }]);
  assert.ok(q.labor / q.base > 0.5, `labor share ${Math.round(q.labor / q.base * 100)}%`);
});

// ---- sliced files ----
const fs = require('fs');
// A small hand-built PrusaSlicer binary G-code: header, metadata blocks, then a G-code block (never read).
const zlib = require('zlib');
const bgBlock = (type, text, deflate = false) => {
  const raw = Buffer.from(text), data = deflate ? zlib.deflateSync(raw) : raw;
  const h = Buffer.alloc(deflate ? 12 : 8);
  h.writeUInt16LE(type, 0); h.writeUInt16LE(deflate ? 1 : 0, 2); h.writeUInt32LE(raw.length, 4);
  if (deflate) h.writeUInt32LE(data.length, 8);
  return Buffer.concat([h, Buffer.alloc(2), data, Buffer.alloc(4)]);   // 2 parameter bytes, 4 checksum bytes
};
const bgcode = (printMeta, deflate = false) => {
  const head = Buffer.alloc(10); head.write('GCDE'); head.writeUInt32LE(1, 4); head.writeUInt16LE(1, 8);
  const b = Buffer.concat([head, bgBlock(0, 'Producer=PrusaSlicer 2.9.7\n'), bgBlock(4, printMeta, deflate), bgBlock(1, 'G1 X1')]);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const RING_META = 'filament used [g]=10.62\ntotal filament used [g]=10.62\nestimated printing time (normal mode)=17m 48s\nobjects_info={"objects":[{"name":"C5_Spacer_Ring_10mm.stl"}]}\n';
const ringBgcode = () => bgcode(RING_META);
const textBuf = s => new TextEncoder().encode(s).buffer;

test('PrusaSlicer .bgcode: reads grams, time and object name', async () => {
  const t = fresh();
  const s = await t.parseSliced(ringBgcode());
  assert.equal(s.grams, 10.62);
  assert.ok(Math.abs(s.hours - (17 + 48 / 60) / 60) < 1e-6, `hours ${s.hours}`);
  assert.deepEqual([...s.objects], ['C5_Spacer_Ring_10mm.stl']);
  assert.match(s.producer, /PrusaSlicer/);
});

test('time strings with days, hours, minutes and seconds', () => {
  const t = fresh();
  assert.ok(Math.abs(t.hoursFrom('1d 2h 30m 36s') - (24 + 2 + 0.5 + 0.01)) < 1e-9);
  assert.ok(Math.abs(t.hoursFrom('17m 48s') - 0.2966667) < 1e-6);
});

test('PrusaSlicer text G-code: summary at the end of a large file', async () => {
  const t = fresh();
  const body = 'G1 X1 Y1 E1\n'.repeat(60000);   // ~720 KB, so only the tail is read
  const s = await t.parseSliced(textBuf('; generated by PrusaSlicer 2.9\n' + body + '; filament used [g] = 42.5\n; estimated printing time (normal mode) = 2h 5m 0s\n'));
  assert.equal(s.grams, 42.5);
  assert.ok(Math.abs(s.hours - (2 + 5 / 60)) < 1e-9);
});

test('Orca/Bambu-style header is understood', async () => {
  const t = fresh();
  const s = await t.parseSliced(textBuf('; total filament weight [g] : 7.25\n; total estimated time: 1h 10m 0s\nG1 X1\n'));
  assert.equal(s.grams, 7.25);
  assert.ok(Math.abs(s.hours - (1 + 10 / 60)) < 1e-9);
});

test('G-code without a summary is rejected with a helpful message', async () => {
  const t = fresh();
  await assert.rejects(() => t.parseSliced(textBuf('G1 X1 Y1\nG1 X2 Y2\n')), /No filament weight/);
});

test('sliced numbers fill the matching STL part', async () => {
  const t = fresh();
  const stl = Object.assign(t.makePart('C5_Spacer_Ring_10mm.stl'), { mesh: t.parseSTL(cubeSTL(20)) });
  t.setParts([stl]);
  t.applySliced('C5_Spacer_Ring_10mm_0.4n_0.2mm_PETG_MK4S_18m.bgcode', await t.parseSliced(ringBgcode()));
  const parts = t.getParts();
  assert.equal(parts.length, 1);
  assert.equal(parts[0].grams, 10.62);
  assert.equal(parts[0].sliced, true);
});

test('a sliced file with no matching STL becomes its own part', async () => {
  const t = fresh();
  t.setParts([]);
  t.applySliced('plate1.gcode', { grams: 12, hours: 1.5, objects: [], producer: 'x' });
  const [p] = t.getParts();
  assert.equal(p.name, 'plate1');
  assert.equal(p.grams, 12);
  assert.equal(p.hours, 1.5);
});

test('copies on one plate are stored per copy', () => {
  const t = fresh();
  t.setParts([Object.assign(t.makePart('ring.stl'), { mesh: t.parseSTL(cubeSTL(20)) })]);
  t.applySliced('plate.gcode', { grams: 30, hours: 3, objects: ['ring.stl', 'ring.stl', 'ring.stl'], producer: 'x' });
  const [p] = t.getParts();
  assert.equal(p.grams, 10);
  assert.equal(p.hours, 1);
});

test('spacer ring at real slicer numbers: 5 separate plates', () => {
  const t = fresh();
  const { q } = price(t, [{ qty: 5, plates: 5, grams: 10.62, hours: 17.8 / 60 }]);
  assert.ok(q.printing > 0);
});

test('STL estimate never uses more plastic than the part holds', () => {
  const t = fresh();
  const m = t.parseSTL(cubeSTL(10));   // 1 cm³ solid cube: all shell, so the estimate hits the cap
  const e = t.estimate({ mesh: m });
  assert.ok(e.grams <= m.volumeMm3 / 1000 * t.getSettings().density + 1e-9, `${e.grams} g from ${m.volumeMm3} mm³`);
});

test('top and bottom layers come from the real horizontal surface', () => {
  const t = fresh();
  const m = t.parseSTL(cubeSTL(40));
  assert.ok(Math.abs(m.flatMm2 - 2 * 40 * 40) < 1, `flat area ${m.flatMm2}`);
});

test('STL estimate stays sane for the real tube and ring (within 30% on grams)', () => {
  const t = fresh(), dir = process.env.HOME + '/Downloads/Heat-N-Clean_Print_Set_2026-11-12_no-core/';
  const cases = [['02_Outer_Perforated_Tube.stl', 57.78], ['C5_Spacer_Ring_10mm.stl', 10.62]];
  for (const [f, real] of cases) {
    if (!fs.existsSync(dir + f)) continue;   // sample files live in Downloads; skip when absent
    const b = fs.readFileSync(dir + f), m = t.parseSTL(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
    const g = t.estimate({ mesh: m }).grams;
    assert.ok(Math.abs(g - real) / real < 0.30, `${f}: estimate ${g.toFixed(1)} g vs real ${real} g`);
  }
});

test('PrusaSlicer .bgcode with a deflate-compressed metadata block', async () => {
  const t = fresh();
  const s = await t.parseSliced(bgcode(RING_META, true));
  assert.equal(s.grams, 10.62);
  assert.deepEqual([...s.objects], ['C5_Spacer_Ring_10mm.stl']);
});
