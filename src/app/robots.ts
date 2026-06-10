
import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/seller/dashboard/', '/settings/', '/cart/', '/orders/'],
    },
    sitemap: 'https://janahid-market.firebaseapp.com/sitemap.xml',
  }
}
