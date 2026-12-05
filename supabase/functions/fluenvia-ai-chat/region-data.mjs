import region_v4_0 from './region-v4-0.mjs';
import region_v4_1 from './region-v4-1.mjs';
import region_v4_2 from './region-v4-2.mjs';
import region_v4_3 from './region-v4-3.mjs';
import region_v6_0 from './region-v6-0.mjs';
import region_v6_1 from './region-v6-1.mjs';
import region_v6_2 from './region-v6-2.mjs';

// DB-IP Country Lite, Dec 2026. Allowed ranges derived from verified CSV in this release.
const encoded = {4:[region_v4_0,region_v4_1,region_v4_2,region_v4_3], 6:[region_v6_0,region_v6_1,region_v6_2]};
export const versionExpiresAt = Date.UTC(2027,2,1);
export async function loadRanges(version) {
  if (!Object.hasOwn(encoded,version)) throw new Error('Unknown IP version');
  const bytes = Uint8Array.from(atob(encoded[version].join('')), ch=>ch.charCodeAt(0));
  const decompressed = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(decompressed).arrayBuffer());
}
