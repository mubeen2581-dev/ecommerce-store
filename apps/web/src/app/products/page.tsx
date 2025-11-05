import { Metadata } from 'next';
import { ProductsContent } from './products-content';

export const metadata: Metadata = {
  title: 'Products',
  description: 'Browse our product catalog',
};

export const revalidate = 3600; // Revalidate every hour (ISR)

export default function ProductsPage() {
  return <ProductsContent />;
}
