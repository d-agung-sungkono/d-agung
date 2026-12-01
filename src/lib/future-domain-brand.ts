export const futureDomainBrand = [
  { key: 'career', name: 'Career', shortName: 'Career', color: '#365fc4', tint: '#edf2ff' },
  { key: 'business_wealth', name: 'Business & Wealth', shortName: 'Business', color: '#a96d0b', tint: '#fff5df' },
  { key: 'knowledge_growth', name: 'Knowledge & Growth', shortName: 'Knowledge', color: '#7650b9', tint: '#f3eeff' },
  { key: 'personal_brand', name: 'Personal Brand', shortName: 'Brand', color: '#be4e7a', tint: '#fff0f5' },
  { key: 'health_fitness', name: 'Health & Fitness', shortName: 'Health', color: '#16815e', tint: '#e9f7ef' },
  { key: 'personal_life', name: 'Personal Life', shortName: 'Personal', color: '#bd6638', tint: '#fff1e9' },
] as const

export type FutureDomainKey = (typeof futureDomainBrand)[number]['key']
