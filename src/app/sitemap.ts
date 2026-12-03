import type { MetadataRoute } from 'next'

import { systems } from '@/data/systems'
import { writings } from '@/data/writings'

const baseUrl = 'https://d-agung.com'

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ['', '/systems', '/thinking', '/proof', '/off-code', '/affiliate']
  const entries = staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    changeFrequency: route === '' ? 'weekly' as const : 'monthly' as const,
    priority: route === '' ? 1 : .7,
  }))

  return [
    ...entries,
    ...systems.map((system) => ({
      url: `${baseUrl}/systems/${system.slug}`,
      changeFrequency: 'monthly' as const,
      priority: system.featured ? .8 : .6,
    })),
    ...writings.map((writing) => ({
      url: `${baseUrl}/thinking/${writing.slug}`,
      lastModified: new Date(writing.publishedAt),
      changeFrequency: 'yearly' as const,
      priority: writing.featured ? .8 : .6,
    })),
  ]
}
