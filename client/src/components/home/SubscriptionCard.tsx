import { Link } from 'react-router-dom';
import { buildProductMarketplacePath } from '@/lib/product-deep-link';
import { ProductIcon } from '@/components/common/ProductIcon';
import { useAuth } from '@/contexts/AuthContext';
import { useFormatDisplayPrice } from '@/hooks/useFormatDisplayPrice';
import type { Product } from '@/types';

interface SubscriptionCardProps {
  product: Product;
  priority?: boolean;
  /** When false, Purchase is visual-only (admin site preview). */
  interactive?: boolean;
}

export function SubscriptionCard({
  product,
  priority = false,
  interactive = true,
}: SubscriptionCardProps) {
  const { user } = useAuth();
  const { formatProductPrice } = useFormatDisplayPrice();
  const purchasePath = buildProductMarketplacePath(product.slug);

  return (
    <div className="flex w-[min(82vw,300px)] shrink-0 snap-start flex-col rounded-xl border border-gray-200 bg-white p-4 transition-colors dark:border-dm-border dark:bg-dm-surface dark:hover:bg-dm-product-row-hover sm:w-[300px]">
      <div className="flex items-start gap-3">
        <ProductIcon product={product} size="sm" className="mt-0.5 shrink-0" priority={priority} />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold leading-snug break-words text-gray-900 dark:text-gray-100 sm:line-clamp-3">
            {product.title}
          </h3>
        </div>
      </div>

      <p className="mt-4 text-sm font-semibold text-[#1b5e20] dark:text-emerald-400">{formatProductPrice(product.price)}</p>
      {interactive ? (
        <Link
          to={user ? purchasePath : '/login'}
          state={user ? undefined : { from: { pathname: purchasePath } }}
          className="btn-orange mt-3 w-full py-2 text-center text-sm"
        >
          Purchase
        </Link>
      ) : (
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="btn-orange mt-3 w-full cursor-default py-2 text-center text-sm opacity-90"
        >
          Purchase
        </button>
      )}
    </div>
  );
}
