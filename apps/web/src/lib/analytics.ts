// Analytics integration utilities
// Supports Google Analytics, PostHog, and other analytics providers

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    posthog?: any;
  }
}

export function trackEvent(eventName: string, properties?: Record<string, any>) {
  // Google Analytics 4
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', eventName, properties);
  }

  // PostHog
  if (typeof window !== 'undefined' && window.posthog) {
    window.posthog.capture(eventName, properties);
  }
}

export function trackPageView(path: string) {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('config', process.env.NEXT_PUBLIC_GA_ID, {
      page_path: path,
    });
  }

  if (typeof window !== 'undefined' && window.posthog) {
    window.posthog.capture('$pageview', {
      $current_url: window.location.href,
    });
  }
}

export function trackPurchase(orderId: string, value: number, currency: string, items: any[]) {
  trackEvent('purchase', {
    transaction_id: orderId,
    value,
    currency,
    items: items.map((item) => ({
      item_id: item.variantId,
      item_name: item.product?.title,
      price: item.unitPriceMinor / 100,
      quantity: item.quantity,
    })),
  });
}

export function trackAddToCart(productId: string, variantId: string, value: number) {
  trackEvent('add_to_cart', {
    items: [{
      item_id: variantId,
      item_name: productId,
      price: value / 100,
      quantity: 1,
    }],
  });
}

