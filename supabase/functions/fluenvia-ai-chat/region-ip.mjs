// Local ranges only. Never transmit or log a visitor IP to resolve a country.
const EDGE_PROXY_SENTINEL = 0x2a0698c0360000000000000000000103n;
const IPV4_MAPPED = 0xffffn;
function parseIp(raw) {
  if (typeof raw !== 'string' || !raw || raw.length>45) return null;
  if (/^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}$/.test(raw)) {
    const octets = raw.split('.').map(Number);
    if (octets.some(o=>o>255)) return null;
    return [4,octets.reduce((n,o)=>n*256+o,0)];
  }
  if (!raw.includes(':') || !/^[a-f0-9:.]+$/i.test(raw)) return null;
  try {
    const canonical = new URL('http://['+raw+']/').hostname.slice(1,-1);
    const [a,b] = canonical.split('::');
    const left = a ? a.split(':') : [], right = b ? b.split(':') : [];
    const groups = b===undefined ? left : [...left,...Array(8-left.length-right.length).fill('0'),...right];
    if (groups.length!==8) return null;
    const address = groups.reduce((n,g)=>(n<<16n)+BigInt(parseInt(g,16)),0n);
    if (address===EDGE_PROXY_SENTINEL) return null;
    return address>>32n===IPV4_MAPPED ? [4,Number(address&0xffffffffn)] : [6,address];
  } catch { return null; }
}
function inRanges(bytes,address,version) {
  const rowSize = version===4 ? 8 : 32;
  if (!bytes.byteLength || bytes.byteLength%rowSize!==0) return false;
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const endpoint = version===4 ? (p)=>view.getUint32(p) :
    (p)=>(view.getBigUint64(p)<<64n)+view.getBigUint64(p+8);
  let low=0, high=bytes.byteLength/rowSize;
  while (low<high) {
    const mid=(low+high)>>>1, pos=mid*rowSize;
    if (address<endpoint(pos)) high=mid;
    else if (address>endpoint(pos+rowSize/2)) low=mid+1;
    else return true;
  }
  return false;
}
export function makeLocalIpEligibility({versionExpiresAt,loadRanges,now=Date.now}) {
  const cache = new Map();
  return async raw => {
    if (now()>=versionExpiresAt) return false;
    const ip=parseIp(raw);
    if (!ip) return false;
    try {
      if (!cache.has(ip[0])) cache.set(ip[0],Promise.resolve().then(()=>loadRanges(ip[0])));
      return inRanges(await cache.get(ip[0]),ip[1],ip[0]);
    } catch {return false;}
  };
}
