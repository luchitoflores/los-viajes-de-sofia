import { runtimeAssets } from '../generated/runtime-assets.ts';
/** Unrecognized/custom URLs, data URLs and editor resources retain their own source. */
export const runtimeAssetUrl = (source: string) => runtimeAssets[source] ?? source;
