const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
function music(){
  const players=[],timers=new Map();let now=0,id=0;
  class Audio{
    constructor(src){this.src=src;this.volume=0;this.paused=true;this.currentTime=0;players.push(this)}
    play(){this.paused=false;return Promise.resolve()}
    pause(){this.paused=true}
  }
  const context=vm.createContext({Audio,performance:{now:()=>now},setInterval:fn=>{timers.set(++id,fn);return id},clearInterval:key=>timers.delete(key)});
  const source=fs.readFileSync(path.join(__dirname,'../music.js'),'utf8');
  vm.runInContext(source.slice(0,source.indexOf('const MenuMusic='))+';globalThis.music=SectorMusic;',context);
  return {api:context.music,players,advance:ms=>{now+=ms;for(const fn of [...timers.values()])fn()}};
}
test('every planet has its own available recording',()=>{
  const m=music(),hashes=new Set();
  for(let world=0;world<15;world++){
    m.api.update(null,world);m.advance(1000);
    const player=m.players.at(-1),file=path.join(__dirname,'..',player.src);
    assert.equal(player.loop,true);assert.equal(player.paused,false);assert.ok(player.volume>0&&player.volume<=1);
    assert.equal(m.players.filter(p=>!p.paused).length,1);
    hashes.add(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
  }
  assert.equal(m.players.length,15);assert.equal(new Set(m.players.map(p=>p.src)).size,15);assert.equal(hashes.size,15);
});
test('Naboo keeps Duel of the Fates separate from Felucia',()=>{
  const m=music();m.api.update(null,6);m.advance(1000);const naboo=m.players.at(-1);
  m.api.update(null,6,true);m.advance(1000);const duel=m.players.at(-1);
  assert.match(duel.src,/theed-duel-of-the-fates/);assert.equal(naboo.paused,true);
  m.api.update(null,7);m.advance(1000);assert.match(m.players.at(-1).src,/felucia-swamp/);assert.equal(duel.paused,true);
  m.api.update(null,6);m.advance(1000);assert.equal(naboo.paused,false);assert.equal(m.players.length,3);
});
test('pause, resume, muting and stopping preserve playback controls',()=>{
  const m=music();m.api.update(null,14);m.advance(1000);const player=m.players[0];player.currentTime=25;
  m.api.update(null,null);assert.equal(player.paused,true);assert.equal(player.currentTime,25);
  m.advance(1500);m.api.update(null,14);m.advance(1000);assert.equal(player.paused,false);assert.equal(m.players.length,1);
  m.api.setMuted(true);assert.equal(player.muted,true);m.api.setMuted(false);assert.equal(player.muted,false);
  m.api.stop();assert.equal(player.paused,true);assert.equal(player.currentTime,0);assert.equal(player.volume,0);
});
