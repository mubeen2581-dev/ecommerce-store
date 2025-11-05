import { Metadata } from 'next';
import { Header } from '@/components/header';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms of Service for E-Commerce Store',
};

export default function TermsPage() {
  return (
    <>
      <Header />
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <h1 className="text-4xl font-bold mb-8">Terms of Service</h1>
        
        <div className="prose prose-lg max-w-none space-y-6">
          <section>
            <h2 className="text-2xl font-semibold mb-4">1. Acceptance of Terms</h2>
            <p className="text-muted-foreground">
              By accessing and using this website, you accept and agree to be bound by the terms and provision of this agreement.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">2. Use License</h2>
            <p className="text-muted-foreground">
              Permission is granted to temporarily download one copy of the materials on our website for personal, non-commercial transitory viewing only.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">3. Products and Pricing</h2>
            <p className="text-muted-foreground">
              We reserve the right to change prices and product availability at any time. All prices are in the currency specified and are subject to applicable taxes.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">4. Payment and Billing</h2>
            <p className="text-muted-foreground">
              Payment is processed securely through our payment processor. By placing an order, you authorize us to charge your payment method.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">5. Returns and Refunds</h2>
            <p className="text-muted-foreground">
              Returns are accepted within 30 days of purchase. Refunds will be processed to the original payment method within 5-10 business days.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">6. Limitation of Liability</h2>
            <p className="text-muted-foreground">
              In no event shall our company or its suppliers be liable for any damages arising out of the use or inability to use the materials on our website.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">7. Contact Information</h2>
            <p className="text-muted-foreground">
              If you have any questions about these Terms of Service, please contact us at support@example.com.
            </p>
          </section>

          <p className="text-sm text-muted-foreground mt-8">
            Last updated: {new Date().toLocaleDateString()}
          </p>
        </div>
      </div>
    </>
  );
}

