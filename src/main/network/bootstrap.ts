/**
 * Bootstrap node multiaddrs for WAN peer discovery. LAN peers find each other
 * via mDNS without any of this. Configure via env, comma-separated:
 *
 *   MUSIC_APP_BOOTSTRAP=/dns4/vps.example.com/tcp/4001/p2p/12D3Koo...,...
 */
export function getBootstrapAddrs(): string[] {
  const raw = process.env.MUSIC_APP_BOOTSTRAP ?? ''
  return raw
    .split(',')
    .map((addr) => addr.trim())
    .filter((addr) => addr.length > 0)
}
