// UNISSUED pricing model: what would the token be worth if it existed today?
// Implied value = TVL x the mcap/TVL multiple that already-tokened peers in
// the same category actually trade at (median, shrunk toward the global
// median when a category has few peers), then adjusted for 7-day momentum,
// listing age, and chain breadth. Every number derives from the snapshot
// itself — no outside data, no invented protocols.
export interface Protocol {
  slug: string; name: string; category: string | null; chains: string[];
  tvl_usd: number; change_7d: number | null; mcap_usd: number | null;
  listed_at: string | null; gecko_id: string | null; symbol: string | null;
}
export interface Snapshot {
  as_of: string; source: string; floor_usd: number;
  protocols: Protocol[]; watchlist: string[];
}
export interface BoardRow {
  slug: string; name: string; rank: number; implied_value_usd: number;
  farm_steps: string[];
  category: string; chains: string[]; tvl_usd: number;
  change_7d: number | null; listed_at: string | null;
  multiple: number; peer_count: number; momentum: number;
  age_factor: number; breadth: number; confidence: string;
  thesis: string; watchlist: boolean;
}

const median = (xs: number[]): number => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export function categoryMultiples(snap: Snapshot) {
  const byCat = new Map<string, number[]>();
  const all: number[] = [];
  for (const p of snap.protocols) {
    if (p.mcap_usd && p.tvl_usd >= 20_000_000) {
      const ratio = clamp(p.mcap_usd / p.tvl_usd, 0.005, 4);
      all.push(ratio);
      const cat = p.category || 'Uncategorised';
      if (!byCat.has(cat)) byCat.set(cat, []);
      byCat.get(cat)!.push(ratio);
    }
  }
  const globalMedian = median(all);
  const table = new Map<string, { multiple: number; peers: number }>();
  for (const [cat, ratios] of byCat) {
    // shrink thin categories toward the global median: weight n/(n+4)
    const w = ratios.length / (ratios.length + 4);
    table.set(cat, {
      multiple: w * median(ratios) + (1 - w) * globalMedian,
      peers: ratios.length,
    });
  }
  return { table, globalMedian, peerTotal: all.length };
}

function ageFactor(listedAt: string | null, asOf: string): number {
  if (!listedAt) return 1;
  const days = (Date.parse(asOf) - Date.parse(listedAt)) / 86_400_000;
  if (!isFinite(days) || days < 0) return 1.12; // brand new: launch optionality
  // young protocols carry more unissued-token optionality; old ones have
  // had their chance and the market has stopped waiting
  return clamp(1.18 - Math.log10(days + 10) * 0.14, 0.78, 1.18);
}

const money = (n: number) =>
  n >= 1e9 ? `$${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(0)}M`
    : `$${Math.round(n / 1e3)}K`;

const CATEGORY_PLAY: Record<string, string[]> = {
  'Risk Curators': [
    'Deposit into the vaults {name} curates on {chain} — curator fee share is the natural token sink',
    'Hold the curated vault shares through a full rebalance cycle so your balance is in the snapshot window',
    'Vote or delegate in any governance forum {name} opens; early voters are the cheapest cohort to reward',
  ],
  'RWA': [
    'Buy and hold the tokenised asset {name} issues on {chain}; RWA points programmes reward duration, not churn',
    'Complete the issuer KYC once and keep the same wallet — identity-linked wallets survive sybil filters',
    'Provide exit liquidity on the secondary pool so your address shows two-sided usefulness',
  ],
  'Lending': [
    'Supply the main collateral market on {name} ({chain}) and borrow a small amount against it — both sides count',
    'Keep utilisation healthy: repay before liquidation zones and never let the position sit idle at zero',
    'Loop once at conservative leverage rather than ten sybil wallets; size beats count in every retroactive drop',
  ],
  'Dexs': [
    'Provide liquidity to the deepest {name} pool on {chain} and leave it through at least one volatile week',
    'Route real swaps weekly so volume, not just TVL, attaches to your address',
    'Stake the LP token if a gauge exists — locked LP is the classic pre-token signal',
  ],
  'Yield': [
    'Deposit into the flagship {name} vault on {chain} and let auto-compounding run untouched for 30+ days',
    'Claim nothing early; unclaimed yield is the cleanest proof of a real user',
    'Add a second, smaller position on another chain {name} supports to show breadth',
  ],
  'Restaking': [
    'Restake through {name} on {chain} and delegate to an operator with real AVS exposure',
    'Hold through an unbonding cycle instead of exiting at the first points snapshot',
    'Keep the same withdrawal address from day one — address churn reads as farming',
  ],
  'Chain': [
    'Bridge a working balance onto {name} and transact weekly: swaps, mints, and one contract deployment',
    'Hold a native stablecoin balance so your address is not a pass-through',
    'Use three different apps on the chain; ecosystem breadth is what chain airdrops measure',
  ],
  'Payments': [
    'Route real payments through {name} on {chain} — volume with counterparties beats self-transfers',
    'Keep a float balance in the payment asset between transactions',
    'Onboard one counterparty who also transacts; referral graphs are scored',
  ],
  'Insurance': [
    'Buy a small cover policy on {name} ({chain}) and renew it once — renewals signal real demand',
    'Stake in the underwriting pool so you sit on both sides of the risk',
    'File no claims you do not need; a clean record is its own credential',
  ],
  'Basis Trading': [
    'Deposit into the {name} basis vault on {chain} and hold through a funding-rate flip',
    'Size for duration: a steady balance for 60 days outranks a weekend whale',
    'Withdraw partially once and redeposit — round trips prove the exit works and you stayed',
  ],
  'Onchain Capital Allocator': [
    'Allocate into {name} strategies on {chain} and keep the position through a strategy rotation',
    'Hold the allocator receipt token rather than the underlying — the receipt is the snapshot surface',
    'Diversify across two strategies so your wallet reads as a client, not a tourist',
  ],
  'CeDeFi': [
    'Use the {name} product on {chain} with the same identity you verified with — CeDeFi drops are KYC-gated',
    'Keep a balance parked between uses instead of sweeping to zero',
    'Enable every security feature offered; verified, secured accounts are the reward cohort',
  ],
};

const GENERIC_PLAY = [
  'Use {name} on {chain} with real size and leave the position open for 30+ days — duration is the universal signal',
  'Touch the product weekly from the same wallet: deposits, claims, and one governance or forum action',
  'Keep a second small position on another supported chain so the address shows breadth, not a single snapshot grab',
];

export function farmSteps(p: Protocol, implied: number): string[] {
  const chain = p.chains[0] || 'its home chain';
  const fill = (s: string) => s.replaceAll('{name}', p.name).replaceAll('{chain}', chain);
  const play = (CATEGORY_PLAY[p.category || ''] || GENERIC_PLAY).map(fill);
  const steps = [
    `Start from the number: {name} records ${money(p.tvl_usd)} TVL and no token, priced here at ${money(implied)} implied — size your farm to a position you can hold for a quarter, not a weekend.`.replace('{name}', p.name),
    ...play,
    `Watch the tells weekly: a points page, a foundation account, or a governance forum from ${p.name} usually precedes any snapshot by 4–8 weeks — be positioned before the announcement, not after.`,
  ];
  return steps.slice(0, 6).map((s) => s.slice(0, 600));
}

export function buildBoard(snap: Snapshot): { rows: BoardRow[]; meta: object } {
  const { table, globalMedian, peerTotal } = categoryMultiples(snap);
  const watch = new Set(snap.watchlist);
  // Board = every watchlist protocol (required) plus every other protocol
  // that records no token — minus the categories and shapes whose "missing"
  // token is an artefact of the record: bridges, wrapped/staked products of
  // tokened parents, and centralised exchanges that already issued equity
  // or tokens elsewhere. Pricing WBTC as an unissued ghost would be a lie.
  const EXCLUDED_CATEGORIES = new Set([
    'Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking',
    'CEX', 'Restaking',
  ]);
  const WRAPPED_SHAPE = /wrapped|staked|bridge|^w[a-z]{2,5}$|bitcoin$|ethereum$/i;
  const subjects = snap.protocols.filter((p) => {
    if (watch.has(p.slug)) return true;
    // Above the floor but off the watchlist means the house rule excluded it
    // for a reason (wrapped, staked, or tokened elsewhere) — trust that.
    if (p.tvl_usd >= snap.floor_usd) return false;
    if (p.symbol || p.gecko_id || p.mcap_usd) return false;
    if (EXCLUDED_CATEGORIES.has(p.category || '')) return false;
    if (WRAPPED_SHAPE.test(p.name) || WRAPPED_SHAPE.test(p.slug)) return false;
    return true;
  });
  const scored = subjects.map((p) => {
    const cat = p.category || 'Uncategorised';
    const peer = table.get(cat);
    const multiple = peer ? peer.multiple : globalMedian;
    const momentum = p.change_7d === null ? 1
      : clamp(1 + p.change_7d / 220, 0.82, 1.22);
    const age = ageFactor(p.listed_at, snap.as_of);
    const breadth = 1 + Math.min(p.chains.length, 8) * 0.012;
    const implied = Math.max(1, Math.round(p.tvl_usd * multiple * momentum * age * breadth));
    const confidence = peer && peer.peers >= 6 ? 'high'
      : peer && peer.peers >= 2 ? 'medium' : 'low';
    return { p, cat, multiple, peers: peer ? peer.peers : 0, momentum, age, breadth, implied, confidence };
  });
  scored.sort((a, b) => b.implied - a.implied);
  const rows: BoardRow[] = scored.map((s, i) => ({
    slug: s.p.slug, name: s.p.name, rank: i + 1,
    implied_value_usd: s.implied,
    farm_steps: farmSteps(s.p, s.implied),
    category: s.cat, chains: s.p.chains, tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d, listed_at: s.p.listed_at,
    multiple: Number(s.multiple.toFixed(4)), peer_count: s.peers,
    momentum: Number(s.momentum.toFixed(3)),
    age_factor: Number(s.age.toFixed(3)),
    breadth: Number(s.breadth.toFixed(3)),
    confidence: s.confidence,
    watchlist: watch.has(s.p.slug),
    thesis: `${money(s.p.tvl_usd)} TVL × ${s.multiple.toFixed(2)} ${s.cat} peer multiple`
      + ` (${s.peers} tokened peers) × ${s.momentum.toFixed(2)} momentum`
      + ` × ${s.age.toFixed(2)} age × ${s.breadth.toFixed(2)} chain breadth.`,
  }));
  return {
    rows,
    meta: {
      as_of: snap.as_of, source: snap.source, floor_usd: snap.floor_usd,
      global_median_multiple: Number(globalMedian.toFixed(4)),
      tokened_peers: peerTotal, board_rows: rows.length,
      watchlist_covered: rows.filter((r) => r.watchlist).length,
      method: 'Implied value = TVL x category mcap/TVL peer median (shrunk to global) x momentum x age x chain breadth.',
    },
  };
}
