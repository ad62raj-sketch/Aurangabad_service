import { ShoppingBag } from 'lucide-react';

interface HeaderProps {
  totalCartItems: number;
  onOpenCart: () => void;
  onSelectCategory: (category: string) => void;
}

export function Header({ totalCartItems, onOpenCart, onSelectCategory }: HeaderProps) {
  const handleNavClick = (category: string) => {
    onSelectCategory(category);
    const catalog = document.getElementById('services');
    if (catalog) {
      catalog.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FAFAFA]/95 backdrop-blur-sm border-b border-zinc-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded"
        >
          Aurangabad Service
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => handleNavClick('All')}
            className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Services
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('Plumbing')}
            className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Plumbing
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('Electric')}
            className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Electric
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('Cleaning')}
            className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cleaning
          </button>
          <a
            href="#products"
            className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Products
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#18181B] hover:bg-[#0F766E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cart</span>
            <span className="font-mono tabular-nums text-xs bg-white/15 px-1.5 py-0.5 rounded">
              {totalCartItems}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
