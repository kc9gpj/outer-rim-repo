const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),path=require('node:path');
const data={};vm.runInNewContext(fs.readFileSync(require.resolve('../sprite-bounds.js'),'utf8'),data);

test('offline sprite bounds match the exact source assets',()=>{
  for(const [file,hash] of Object.entries(data.SpriteBoundsSources))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'..',file))).digest('hex'),hash,'Regenerate sprite-bounds.js with scripts/build-sprite-bounds.py after changing '+file);
  for(let world=0;world<require('../engine.js').worlds.length;world++)assert.ok(data.SpriteBounds['sector-'+world]?.length);
  for(const rows of Object.values(data.SpriteBounds))for(const row of rows){assert.equal(row.length,4);assert.ok(row.every(Number.isInteger));assert.ok(row[0]>=0&&row[0]<=160&&row[1]>=0&&row[1]<=160&&row[2]>=0&&row[2]<=128&&row[3]>=0&&row[3]<=128)}
});
