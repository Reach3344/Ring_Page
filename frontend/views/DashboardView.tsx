import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getUserScopedLocalStorageItem, setUserScopedSessionStorageItem } from '../lib/userStorage';

const PURCHASED_RING_STORAGE_KEY = 'bondKeeper_purchased_ring';
const FALLBACK_RING_IMAGE =
  'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=600&q=80';

interface RecentlyViewedRing {
  id: number;
  name: string;
  material: string;
  image: string;
}

interface QuickAccessCard {
  title: string;
  description: string;
  cta: string;
  icon: string;
  to?: string;
  action?: string;
}

const Dashboard: React.FC = () => {
  const [memberName, setMemberName] = useState<string>('Alexander');
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const hasPurchasedRing =
    typeof window !== 'undefined' && Boolean(getUserScopedLocalStorageItem(PURCHASED_RING_STORAGE_KEY));

  const recentlyViewedRings: RecentlyViewedRing[] = [
    {
      id: 1,
      name: 'Elysian Halo',
      material: '18k white gold',
      image: 'https://jewelemarket.com/cdn/shop/products/1506902.jpg?v=1749642089&width=900',
    },
    {
      id: 2,
      name: 'Midnight Sapphire',
      material: 'platinum',
      image: 'https://loforay.com/cdn/shop/products/O1CN01yJYHgs1uzyLnogHKq__3222026109-0-cib.jpg?v=1677245225',
    },
    {
      id: 3,
      name: 'Rose Pave',
      material: 'rose gold',
      image:
        'https://esdomera.com/cdn/shop/files/classic-pink-morganite-leaf-floral-engagement-his-and-hers-wedding-ring-pink-yellow-gold-promise-couple-rings-esdomera-2_1800x1800.png?v=1743672938',
    },
    {
      id: 4,
      name: 'Platinum Solitaire',
      material: '950 platinum',
      image: 'https://m.media-amazon.com/images/I/61btVGnRO6L._AC_UF894,1000_QL80_.jpg',
    },
  ];

  useEffect(() => {
    const authName = sessionStorage.getItem('auth_name')?.trim();
    if (authName) {
      setMemberName(authName);
    }
  }, []);

  useEffect(() => {
    if (!notification) return undefined;

    const timer = window.setTimeout(() => {
      setNotification(null);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [notification]);

  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setNotification({ message, type });
  };

  const handleNavClick = (event: React.MouseEvent<HTMLAnchorElement>, section: string) => {
    event.preventDefault();
    showNotification(`${section} is coming soon.`, 'info');
  };

  const quickAccessCards = useMemo<QuickAccessCard[]>(
    () => [
      {
        title: 'Couple shop',
        description: 'Discover matching bands, gifts & certificates',
        cta: 'enter boutique',
        icon: 'storefront',
        to: '/shop',
      },
      {
        title: 'My Ring',
        description: hasPurchasedRing ? 'View certification, resizing, story' : 'Your ring details will appear here after purchase',
        cta: hasPurchasedRing ? 'inspect' : 'view ring',
        icon: 'diamond',
        to: '/myring',
      },
      {
        title: 'Couple profile',
        description: 'Anniversary, story, partner details',
        cta: 'manage',
        icon: 'people',
        to: '/couple-profile',
      },
      {
        title: 'Settings',
        description: 'Notifications, privacy, linked accounts',
        cta: 'configure',
        icon: 'settings',
        to: '/settings',
      },
    ],
    [hasPurchasedRing],
  );

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-primary/10 bg-white/75 premium-blur dark:bg-charcoal/80">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-8">
          <div className="flex items-center gap-12">
            <Link to="/dashboard" className="flex items-center gap-2 group">
              <span className="material-symbols-outlined text-3xl text-primary">diamond</span>
              <span className="heading-serif text-2xl font-semibold tracking-wide text-primary">BondKeeper</span>
            </Link>
            <nav className="hidden items-center gap-8 text-sm font-medium tracking-wide md:flex">
              <Link to="/dashboard" className="border-b border-primary/40 pb-1 text-primary">
                Dashboard
              </Link>
              <Link to="/shop" className="transition-colors hover:text-primary">
                Couple Shop
              </Link>
              <Link to="/myring" className="transition-colors hover:text-primary">
                My Ring
              </Link>
              <Link to="/couple-profile" className="transition-colors hover:text-primary">
                Couple Profile
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1180px] px-5 pb-16 pt-8 md:px-8 md:pb-24 md:pt-12">
        <section className="px-1 py-4 md:px-2 md:py-6">
          <div>
            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-3xl">
                <div className="mb-4 flex items-center gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.34em] text-primary/80">
                    Eternal membership
                  </span>
                  <span className="h-px w-12 bg-primary/30" />
                </div>

                <h1 className="heading-serif text-[3.2rem] font-light leading-[0.94] tracking-[-0.04em] text-slate-900 md:text-[4.5rem] dark:text-white">
                  Welcome back, <span className="font-semibold text-primary">{memberName}</span>
                </h1>

                <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300">
                  Your bond, your rings, your story curated with timeless elegance.
                </p>
              </div>

              <a
                href="#"
                onClick={(event) => handleNavClick(event, 'Account preferences')}
                className="inline-flex items-center gap-3 self-start rounded-full border border-slate-200 bg-white px-7 py-4 text-sm font-semibold text-slate-700 shadow-[0_18px_40px_rgba(184,165,143,0.16)] transition-all hover:-translate-y-0.5 hover:border-primary hover:text-primary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <span className="material-symbols-outlined text-primary">tune</span>
                <span>Account preferences</span>
              </a>
            </div>

            <div className="mt-14">
              <h2 className="heading-serif text-[2.1rem] font-medium text-slate-900 dark:text-white">Quick access</h2>

              <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                {quickAccessCards.map((card) => {
                  const cardContent = (
                    <>
                      <div className="mb-10 flex h-14 w-14 items-center justify-center rounded-full bg-primary/[0.08] text-primary">
                        <span className="material-symbols-outlined text-[26px]">{card.icon}</span>
                      </div>
                      <h3 className="heading-serif text-[2rem] leading-none text-slate-900 dark:text-white">{card.title}</h3>
                      <p className="mt-4 min-h-[58px] text-base leading-7 text-slate-500 dark:text-slate-400">
                        {card.description}
                      </p>
                      <span className="mt-7 inline-flex items-center gap-2 text-sm font-semibold lowercase text-primary">
                        {card.cta}
                        <span className="material-symbols-outlined text-[17px] transition-transform group-hover:translate-x-1">
                          arrow_forward
                        </span>
                      </span>
                    </>
                  );

                  if (card.to) {
                    return (
                      <Link
                        key={card.title}
                        to={card.to}
                        className="group rounded-[28px] border border-[#f1ece4] bg-white px-7 py-9 shadow-[0_12px_30px_rgba(194,177,152,0.12)] transition-all hover:-translate-y-1 hover:border-primary/15 dark:border-slate-800 dark:bg-slate-900"
                      >
                        {cardContent}
                      </Link>
                    );
                  }

                  return (
                    <a
                      key={card.title}
                      href="#"
                      onClick={(event) => handleNavClick(event, card.action || card.title)}
                      className="group rounded-[28px] border border-[#f1ece4] bg-white px-7 py-9 shadow-[0_12px_30px_rgba(194,177,152,0.12)] transition-all hover:-translate-y-1 hover:border-primary/15 dark:border-slate-800 dark:bg-slate-900"
                    >
                      {cardContent}
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-14">
          <div className="mb-8 flex items-center justify-between gap-4">
            <h3 className="heading-serif text-[2rem] font-medium text-slate-900 dark:text-white">Recently admired</h3>
            <Link to="/shop" className="text-sm font-semibold text-primary transition-colors hover:text-primary-dark">
              explore all rings
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {recentlyViewedRings.map((ring) => (
              <Link
                key={ring.id}
                to={`/shop?ring=${ring.id}`}
                onClick={() => {
                  setUserScopedSessionStorageItem(
                    'currentRing',
                    JSON.stringify({
                      name: ring.name,
                      metal: ring.material,
                      img: ring.image,
                    }),
                  );
                }}
                className="group"
              >
                <div className="overflow-hidden rounded-[26px] bg-[#f5ece9] shadow-[0_18px_50px_rgba(196,143,163,0.14)] dark:bg-slate-900">
                  <img
                    src={ring.image}
                    alt={ring.name}
                    loading="lazy"
                    onError={(event) => {
                      (event.currentTarget as HTMLImageElement).src = FALLBACK_RING_IMAGE;
                    }}
                    className="h-[290px] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="px-1 pt-4">
                  <p className="heading-serif text-[1.65rem] leading-none text-slate-900 dark:text-white">{ring.name}</p>
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{ring.material}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      {notification ? (
        <div
          className={`fixed bottom-6 left-1/2 z-50 min-w-[280px] max-w-md -translate-x-1/2 rounded-full px-5 py-3 text-white shadow-lg animate-slide-up-bottom ${
            notification.type === 'error' ? 'bg-red-500' : notification.type === 'success' ? 'bg-primary' : 'bg-slate-900'
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-sm">
              {notification.type === 'success' ? 'check_circle' : notification.type === 'error' ? 'error' : 'info'}
            </span>
            <p className="flex-1 text-sm font-medium">{notification.message}</p>
            <button
              type="button"
              className="rounded-full p-1 transition-colors hover:bg-white/20"
              onClick={() => setNotification(null)}
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </div>
        </div>
      ) : null}

      <footer className="mt-24 border-t border-primary/10 bg-white py-12 dark:bg-charcoal">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 md:grid-cols-4">
          <div>
            <div className="mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">diamond</span>
              <span className="heading-serif text-xl font-semibold">BondKeeper</span>
            </div>
            <p className="text-sm leading-7 text-charcoal/60 dark:text-white/60">
              Eternal rings, eternal story. Crafted for bonds that last beyond time.
            </p>
          </div>

          <div>
            <h4 className="heading-serif mb-4 text-lg font-medium">Experience</h4>
            <ul className="flex flex-col gap-3 text-sm text-charcoal/60 dark:text-white/60">
              <li>
                <Link to="/shop" className="transition-colors hover:text-primary">
                  Couple shop
                </Link>
              </li>
              <li>
                <Link to="/myring" className="transition-colors hover:text-primary">
                  My Ring
                </Link>
              </li>
              <li>
                <Link to="/couple-profile" className="transition-colors hover:text-primary">
                  Couple profile
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="heading-serif mb-4 text-lg font-medium">Support</h4>
            <ul className="flex flex-col gap-3 text-sm text-charcoal/60 dark:text-white/60">
              <li>
                <Link to="/settings" className="transition-colors hover:text-primary">
                  Account settings
                </Link>
              </li>
              <li>
                <Link to="/relationship" className="transition-colors hover:text-primary">
                  Relationship page
                </Link>
              </li>
              <li>
                <a href="#" onClick={(event) => handleNavClick(event, 'Help center')} className="transition-colors hover:text-primary">
                  Help center
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="heading-serif mb-4 text-lg font-medium">Mailing list</h4>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="your@email.com"
                className="flex-1 rounded-full border border-primary/20 bg-transparent px-5 py-2.5 text-sm placeholder:text-charcoal/40 focus:border-primary/70 focus:outline-none dark:placeholder:text-white/30"
              />
              <button className="rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-dark">
                join
              </button>
            </div>
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes slideUpBottom {
          from {
            transform: translate(-50%, 100%);
            opacity: 0;
          }
          to {
            transform: translate(-50%, 0);
            opacity: 1;
          }
        }

        .animate-slide-up-bottom {
          animation: slideUpBottom 0.3s ease-out forwards;
        }
      `}</style>
    </>
  );
};

export default Dashboard;
