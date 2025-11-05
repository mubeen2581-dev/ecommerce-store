import { Metadata } from 'next';
import { ProductDetailContent } from './product-detail-content';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  // This will be called at build time for ISR
  try {
    const { api } = await import('@/lib/api');
    const product = await api.getProduct(params.slug);
    const productData = product as any;
    
    return {
      title: productData.title,
      description: productData.description || productData.title,
      openGraph: {
        title: productData.title,
        description: productData.description || productData.title,
        images: productData.images?.[0]?.url ? [productData.images[0].url] : [],
      },
    };
  } catch {
    return {
      title: 'Product',
      description: 'Product details',
    };
  }
}

export const revalidate = 3600; // Revalidate every hour (ISR)

export default function ProductDetailPage({ params }: { params: { slug: string } }) {
  return <ProductDetailContent slug={params.slug} />;
}
