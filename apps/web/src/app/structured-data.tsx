import { Product } from '@ecommerce/types';

// Structured data (JSON-LD) for SEO
export function ProductStructuredData({ product }: { product: any }) {
  const variant = product.variants?.[0];
  const image = product.images?.[0];

  const structuredData = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.title,
    description: product.description,
    image: image?.url || '',
    sku: variant?.sku || '',
    brand: product.brand ? {
      '@type': 'Brand',
      name: product.brand.name,
    } : undefined,
    offers: {
      '@type': 'Offer',
      url: `${process.env.NEXT_PUBLIC_SITE_URL || ''}/products/${product.slug}`,
      priceCurrency: variant?.currency || 'USD',
      price: variant ? (variant.priceMinor / 100).toFixed(2) : '0.00',
      availability: 'https://schema.org/InStock',
    },
    aggregateRating: product.reviewStats ? {
      '@type': 'AggregateRating',
      ratingValue: product.reviewStats.averageRating,
      reviewCount: product.reviewStats.totalReviews,
    } : undefined,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}

export function OrganizationStructuredData() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'E-Commerce Store',
    url: process.env.NEXT_PUBLIC_SITE_URL || 'https://your-store.com',
    logo: `${process.env.NEXT_PUBLIC_SITE_URL || ''}/logo.png`,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Service',
      email: 'support@example.com',
    },
    sameAs: [
      // Add social media links
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}

