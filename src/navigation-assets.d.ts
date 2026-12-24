declare module 'virtual:navigation-assets' {
  const assets: Record<string, string>;
  export default assets;
}
/** Each district's cut street ground, by district; empty where nothing is baked (baked-ground.ts). */
declare module 'virtual:ground-assets' {
  const assets: Partial<Record<string, string>>;
  export default assets;
}
