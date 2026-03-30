import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../lib/api';
import {
  getUserScopedLocalStorageItem,
  setUserScopedLocalStorageItem,
  setUserScopedSessionStorageItem,
} from '../lib/userStorage';

interface Ring {
  id: number;
  ring_identifier: string;
  ring_name: string;
  representative_ring_id?: number | null;
  available_units?: number;
  model_id: string | null;
  batch_id: string | null;
  size: string;
  material: string;
  status: string;
  location_type: string;
  location_label: string | null;
  battery_level: number | null;
  last_seen_at: string | null;
  last_seen_lat: number | null;
  last_seen_lng: number | null;
  price: number;
  image_url: string | null;
  created_at: string;
  updated_at: string;
  img: string | null;
  name: string;
  metal: string;
  cert: string;
  type: string;
  isNew: boolean;
  model_name: string;
  collection: string;
  identifier: string;
}

interface Filters {
  material: string;
  minPrice: string;
  maxPrice: string;
  sort: string;
}

const INITIAL_VISIBLE_COUNT = 9;
const LOAD_MORE_COUNT = 6;
const FALLBACK_RING_IMAGE =
  'https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=900&q=80';

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function getStatusDotClass(status: string) {
  const normalizedStatus = String(status || '').toUpperCase();

  if (normalizedStatus === 'AVAILABLE') return 'bg-emerald-400';
  if (normalizedStatus === 'RESERVED') return 'bg-amber-400';
  if (normalizedStatus === 'SOLD') return 'bg-rose-400';
  return 'bg-slate-300';
}

const CoupleShopView: React.FC = () => {
  const navigate = useNavigate();
  const [allRings, setAllRings] = useState<Ring[]>([]);
  const [filteredRings, setFilteredRings] = useState<Ring[]>([]);
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_VISIBLE_COUNT);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [materials, setMaterials] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<{ min: number; max: number }>({ min: 0, max: 0 });
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [favoriteVersion, setFavoriteVersion] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [priceDraft, setPriceDraft] = useState({ min: '', max: '' });
  const [filters, setFilters] = useState<Filters>({
    material: '',
    minPrice: '',
    maxPrice: '',
    sort: 'featured',
  });

  useEffect(() => {
    if (!notification) return undefined;

    const timer = window.setTimeout(() => {
      setNotification(null);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [notification]);

  const showNotification = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setNotification({ message, type });
  }, []);

  const loadRingsFromAPI = useCallback(async () => {
    setIsLoading(true);

    try {
      const queryParams = new URLSearchParams();

      if (filters.material) queryParams.append('material', filters.material);
      if (filters.minPrice) queryParams.append('minPrice', filters.minPrice);
      if (filters.maxPrice) queryParams.append('maxPrice', filters.maxPrice);

      const url = `${API_BASE_URL}/rings/shop${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error('Failed to load rings.');
      }

      const data = await response.json();
      const apiRings = Array.isArray(data.data) ? data.data : [];

      const mappedRings = apiRings.map((ring: any) => ({
        id: ring.id,
        ring_identifier: ring.ring_identifier || '',
        representative_ring_id: ring.representative_ring_id ?? null,
        available_units: Number(ring.available_units || 0),
        ring_name: ring.model_name || ring.ring_name || '',
        model_id: ring.model_id,
        batch_id: ring.batch_id,
        size: ring.size || '',
        material: ring.material || '',
        status: ring.status || 'AVAILABLE',
        location_type: ring.location_type || 'WAREHOUSE',
        location_label: ring.location_label,
        battery_level: ring.battery_level,
        last_seen_at: ring.last_seen_at,
        last_seen_lat: ring.last_seen_lat,
        last_seen_lng: ring.last_seen_lng,
        price: parseFloat(ring.price) || 0,
        image_url: ring.image_url || null,
        created_at: ring.created_at,
        updated_at: ring.updated_at,
        img: ring.image_url || null,
        name: ring.model_name || ring.ring_name || '',
        metal: ring.material || '',
        cert: ring.status || 'AVAILABLE',
        type: String(ring.material || '').toLowerCase(),
        isNew: isNewRing(ring.created_at),
        model_name: ring.model_name || '',
        collection: ring.collection_name || '',
        identifier: ring.ring_identifier || '',
      }));

      setAllRings(mappedRings);
    } catch (error) {
      console.error('Error loading rings:', error);
      setAllRings([]);
      showNotification('Failed to load rings from the database.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [filters.material, filters.maxPrice, filters.minPrice, showNotification]);

  const loadFilterOptions = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/rings/filter-options`);
      if (!response.ok) throw new Error('Failed to load filter options');

      const data = await response.json();

      if (Array.isArray(data.data?.materials)) {
        setMaterials(data.data.materials);
      } else {
        setMaterials([]);
      }

      if (data.data?.priceRange) {
        setPriceRange({
          min: data.data.priceRange.min_price || 0,
          max: data.data.priceRange.max_price || 0,
        });
      } else {
        setPriceRange({ min: 0, max: 0 });
      }
    } catch (error) {
      console.error('Error loading filter options:', error);
      setMaterials([]);
      setPriceRange({ min: 0, max: 0 });
    }
  }, []);

  const applySearchAndSort = useCallback(() => {
    const searchValue = searchTerm.trim().toLowerCase();
    let nextRings = [...allRings];

    if (searchValue) {
      nextRings = nextRings.filter((ring) =>
        [
          ring.ring_name,
          ring.material,
          ring.collection,
          ring.ring_identifier,
          ring.location_label,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(searchValue)),
      );
    }

    switch (filters.sort) {
      case 'low-high':
        nextRings.sort((a, b) => a.price - b.price);
        break;
      case 'high-low':
        nextRings.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        nextRings.sort((a, b) => {
          if (!a.created_at && !b.created_at) return 0;
          if (!a.created_at) return 1;
          if (!b.created_at) return -1;
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });
        break;
      default:
        nextRings.sort((a, b) => {
          if (b.isNew !== a.isNew) return Number(b.isNew) - Number(a.isNew);
          return a.id - b.id;
        });
    }

    setFilteredRings(nextRings);
    setVisibleCount(INITIAL_VISIBLE_COUNT);
  }, [allRings, filters.sort, searchTerm]);

  function isNewRing(createdAt: string) {
    if (!createdAt) return false;

    const created = new Date(createdAt);
    const now = new Date();
    const daysDiff = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);

    return daysDiff <= 30;
  }

  const handleMaterialChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setFilters((previous) => ({ ...previous, material: event.target.value }));
  };

  const handleSortChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setFilters((previous) => ({ ...previous, sort: event.target.value }));
  };

  const handleApplyPriceFilter = () => {
    const min = priceDraft.min ? Number(priceDraft.min) : null;
    const max = priceDraft.max ? Number(priceDraft.max) : null;

    if (min !== null && max !== null && min > max) {
      showNotification('Minimum price cannot be higher than maximum price.', 'error');
      return;
    }

    setFilters((previous) => ({
      ...previous,
      minPrice: priceDraft.min,
      maxPrice: priceDraft.max,
    }));
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setPriceDraft({ min: '', max: '' });
    setFilters({
      material: '',
      minPrice: '',
      maxPrice: '',
      sort: 'featured',
    });
  };

  const handleDiscoverMore = () => {
    if (visibleCount < filteredRings.length) {
      setVisibleCount((previous) => Math.min(previous + LOAD_MORE_COUNT, filteredRings.length));
    }
  };

  const addToCart = async (ring: Ring) => {
    try {
      if (!ring.representative_ring_id) {
        showNotification('This ring model is not in stock yet.', 'error');
        return;
      }

      let sessionId = getUserScopedLocalStorageItem('sessionId');

      const response = await fetch(`${API_BASE_URL}/cart/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(sessionId ? { 'x-session-id': sessionId } : {}),
        },
        body: JSON.stringify({
          ringId: ring.representative_ring_id,
          quantity: 1,
          size: ring.size || '7',
          material: ring.material,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to add to cart');
      }

      if (data.sessionId && !sessionId) {
        sessionId = data.sessionId;
        setUserScopedLocalStorageItem('sessionId', sessionId);
      }

      showNotification(`${ring.ring_name} added to cart.`, 'success');
      window.dispatchEvent(new Event('cartUpdated'));
    } catch (error) {
      console.error('Error adding to cart:', error);
      showNotification('Error adding to cart.', 'error');
    }
  };

  const toggleFavorite = (ringId: number) => {
    const favoriteKey = `favorite_ring_${ringId}`;
    const isFavorite = getUserScopedLocalStorageItem(favoriteKey) === 'true';
    setUserScopedLocalStorageItem(favoriteKey, String(!isFavorite));
    setFavoriteVersion((previous) => previous + 1);
  };

  const viewRingDetail = (ring: Ring) => {
    setUserScopedSessionStorageItem('currentRing', JSON.stringify(ring));
    navigate(`/shop/rings/${ring.id}`);
  };

  useEffect(() => {
    void loadFilterOptions();
  }, [loadFilterOptions]);

  useEffect(() => {
    void loadRingsFromAPI();
  }, [loadRingsFromAPI]);

  useEffect(() => {
    applySearchAndSort();
  }, [applySearchAndSort]);

  const limit = Math.min(visibleCount, filteredRings.length);
  const visibleRings = filteredRings.slice(0, limit);
  const availableNowCount = useMemo(
    () => filteredRings.filter((ring) => String(ring.status).toUpperCase() === 'AVAILABLE').length,
    [filteredRings],
  );
  const percent = filteredRings.length ? (limit / filteredRings.length) * 100 : 0;
  const activeFilters = useMemo(() => {
    const entries: string[] = [];

    if (searchTerm.trim()) entries.push(`Search: ${searchTerm.trim()}`);
    if (filters.material) entries.push(`Material: ${filters.material}`);
    if (filters.minPrice) entries.push(`Min ${formatCurrency(Number(filters.minPrice))}`);
    if (filters.maxPrice) entries.push(`Max ${formatCurrency(Number(filters.maxPrice))}`);
    if (filters.sort !== 'featured') {
      entries.push(
        filters.sort === 'low-high'
          ? 'Price: Low to High'
          : filters.sort === 'high-low'
            ? 'Price: High to Low'
            : 'Newest Arrivals',
      );
    }

    return entries;
  }, [filters.material, filters.maxPrice, filters.minPrice, filters.sort, searchTerm]);

  return (
    <div className="min-h-screen bg-[#fffafb] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <main className="mx-auto max-w-[1040px] px-5 pb-16 pt-8 md:px-6 md:pb-24 md:pt-10">
        <section>
          <div className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
            <div className="max-w-2xl">
              <nav className="mb-5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-slate-400 dark:text-slate-500">
                <Link to="/dashboard" className="transition-colors hover:text-primary">
                  Home
                </Link>
                <span>/</span>
                <span className="text-primary">Shop</span>
              </nav>

              <h1 className="heading-serif max-w-3xl text-[3rem] font-light leading-[0.95] tracking-[-0.03em] text-slate-900 md:text-[4.15rem] dark:text-white">
                The Signature <span className="font-semibold text-primary">Collection</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-8 text-slate-600 md:text-[1.12rem] dark:text-slate-300">
                Explore our curated selection of handcrafted rings, where timeless elegance meets modern ethical sourcing.
              </p>
            </div>

            <div className="flex max-w-[308px] flex-col gap-4 pt-4 lg:ml-auto">
              <label className="flex items-center gap-3 rounded-full border border-[#f3e4ea] bg-white px-5 py-3 shadow-[0_8px_22px_rgba(233,196,211,0.18)] transition-colors focus-within:border-primary dark:border-slate-700 dark:bg-slate-900">
                <span className="material-symbols-outlined text-[18px] text-primary">search</span>
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search by name, material, or collection"
                  className="w-full border-0 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center rounded-xl border border-[#f3e4ea] bg-white px-4 py-2.5 shadow-[0_8px_22px_rgba(233,196,211,0.12)] transition-colors focus-within:border-primary dark:border-slate-700 dark:bg-slate-900">
                  <select
                    value={filters.material}
                    onChange={handleMaterialChange}
                    className="w-full border-0 bg-transparent text-sm font-medium text-primary outline-none"
                  >
                    <option value="">All Materials</option>
                    {materials.map((material) => (
                      <option key={material} value={material}>
                        {material}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center rounded-xl border border-[#f3e4ea] bg-white px-4 py-2.5 shadow-[0_8px_22px_rgba(233,196,211,0.12)] transition-colors focus-within:border-primary dark:border-slate-700 dark:bg-slate-900">
                  <select
                    value={filters.sort}
                    onChange={handleSortChange}
                    className="w-full border-0 bg-transparent text-sm font-medium text-primary outline-none"
                  >
                    <option value="featured">Sort by: Featured</option>
                    <option value="low-high">Price: Low to High</option>
                    <option value="high-low">Price: High to Low</option>
                    <option value="newest">Newest Arrivals</option>
                  </select>
                </label>
              </div>
            </div>
          </div>

          <div className="mt-14 flex flex-wrap items-center gap-3.5 text-sm">
            <span className="mr-1 font-semibold text-slate-700 dark:text-slate-200">Price Range:</span>

            <input
              type="number"
              value={priceDraft.min}
              onChange={(event) => setPriceDraft((previous) => ({ ...previous, min: event.target.value }))}
              placeholder={`Min $${priceRange.min}`}
              className="w-[128px] rounded-[14px] border border-[#efe4e8] bg-white px-4 py-3 text-sm text-slate-500 shadow-[0_4px_12px_rgba(229,218,223,0.22)] outline-none transition-colors focus:border-primary focus:shadow-[0_0_0_4px_rgba(236,19,128,0.08)] dark:border-slate-700 dark:bg-slate-900"
            />

            <span className="px-0.5 text-base text-slate-400">-</span>

            <input
              type="number"
              value={priceDraft.max}
              onChange={(event) => setPriceDraft((previous) => ({ ...previous, max: event.target.value }))}
              placeholder={`Max $${priceRange.max}`}
              className="w-[128px] rounded-[14px] border border-[#efe4e8] bg-white px-4 py-3 text-sm text-slate-500 shadow-[0_4px_12px_rgba(229,218,223,0.22)] outline-none transition-colors focus:border-primary focus:shadow-[0_0_0_4px_rgba(236,19,128,0.08)] dark:border-slate-700 dark:bg-slate-900"
            />

            <button
              type="button"
              onClick={handleApplyPriceFilter}
              className="inline-flex min-w-[104px] items-center justify-center rounded-[14px] bg-[linear-gradient(180deg,#ff4fb5_0%,#ec1380_100%)] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(236,19,128,0.3)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(236,19,128,0.34)]"
            >
              Apply
            </button>

            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex min-w-[118px] items-center justify-center rounded-[14px] border border-[#efe4e8] bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-[0_4px_12px_rgba(229,218,223,0.18)] transition-colors hover:border-primary hover:text-primary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Clear All
            </button>
          </div>

          {activeFilters.length > 0 ? (
            <div className="relative mt-5 flex flex-wrap gap-2">
              {activeFilters.map((filter) => (
                <span
                  key={filter}
                  className="rounded-full border border-primary/15 bg-primary/[0.08] px-3 py-1.5 text-xs font-medium text-primary"
                >
                  {filter}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-8 flex flex-col gap-4 text-sm md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <span className="material-symbols-outlined text-[18px] text-primary">database</span>
              <span>
                <strong className="font-semibold text-slate-900 dark:text-white">{filteredRings.length}</strong> rings found
              </span>
            </div>

            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <span className="material-symbols-outlined text-[18px] text-primary">inventory_2</span>
              <span>
                <strong className="font-semibold text-slate-900 dark:text-white">{availableNowCount}</strong> available now
              </span>
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="loading-spinner mb-4" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Loading the collection...
              </p>
            </div>
          ) : visibleRings.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-[#edd9e1] bg-white/70 px-6 py-20 text-center dark:border-slate-700 dark:bg-slate-900/40">
              <span className="material-symbols-outlined mb-4 text-5xl text-slate-300 dark:text-slate-600">search_off</span>
              <h2 className="heading-serif text-3xl text-slate-900 dark:text-white">No rings match these filters</h2>
              <p className="mt-3 max-w-md text-sm leading-7 text-slate-500 dark:text-slate-400">
                Try clearing the filters or search text to explore the full collection again.
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-6 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 hover:bg-primary-dark"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="mt-6 grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
                {visibleRings.map((ring) => {
                  const isFavorite = getUserScopedLocalStorageItem(`favorite_ring_${ring.id}`) === 'true';
                  const materialLine = [ring.material, ring.size ? `Size ${ring.size}` : null].filter(Boolean).join(' • ');
                  const statusLabel = String(ring.status || '').toUpperCase();
                  const showAvailableBadge = !ring.isNew && statusLabel === 'AVAILABLE';

                  return (
                    <article key={`${ring.id}-${favoriteVersion}`} className="group flex h-full flex-col">
                      <div className="relative overflow-hidden rounded-[14px] bg-[#f2e3e8] shadow-[0_8px_22px_rgba(197,164,178,0.18)] dark:bg-slate-900">
                        <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
                          <span className={`h-3 w-3 rounded-full ${getStatusDotClass(ring.status)}`} />
                        </div>

                        <div className="absolute left-10 top-4 z-10 flex items-center gap-2">
                          {ring.isNew ? (
                            <span className="inline-flex items-center justify-center rounded-full bg-primary px-3 py-2 text-[9px] font-bold uppercase tracking-[0.16em] text-white shadow-lg shadow-primary/25">
                              New
                            </span>
                          ) : null}
                          {showAvailableBadge ? (
                            <span className="inline-flex items-center justify-center rounded-md bg-primary px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white shadow-lg shadow-primary/20">
                              Available
                            </span>
                          ) : null}
                        </div>

                        <div className="absolute right-4 top-4 z-10 flex items-center gap-2">
                          <button
                            type="button"
                            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                            onClick={() => toggleFavorite(ring.id)}
                            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/92 text-slate-700 shadow-md backdrop-blur transition-colors hover:text-primary dark:bg-slate-800/90 dark:text-slate-100"
                          >
                            <span
                              className={`material-symbols-outlined text-[20px] ${isFavorite ? 'text-primary' : ''}`}
                              style={{ fontVariationSettings: isFavorite ? "'FILL' 1" : "'FILL' 0" }}
                            >
                              favorite
                            </span>
                          </button>
                        </div>

                        {ring.image_url || ring.img ? (
                          <img
                            src={ring.image_url || ring.img || undefined}
                            alt={ring.ring_name}
                            loading="lazy"
                            onError={(event) => {
                              (event.currentTarget as HTMLImageElement).src = FALLBACK_RING_IMAGE;
                            }}
                            className="h-[320px] w-full object-cover transition-transform duration-700 group-hover:scale-[1.045] md:h-[340px]"
                          />
                        ) : (
                          <img
                            src={FALLBACK_RING_IMAGE}
                            alt={ring.ring_name}
                            loading="lazy"
                            className="h-[320px] w-full object-cover transition-transform duration-700 group-hover:scale-[1.045] md:h-[340px]"
                          />
                        )}
                      </div>

                      <div className="flex flex-1 flex-col px-2 pb-1 pt-4">
                        <div className="flex items-start justify-between gap-4">
                          <h2 className="text-[1.05rem] font-semibold leading-none text-primary md:text-[1.15rem]">
                            {ring.ring_name}
                          </h2>
                          <span className="text-sm font-medium text-slate-300 dark:text-slate-500">
                            #{ring.ring_identifier || ring.id}
                          </span>
                        </div>

                        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{materialLine || ring.status}</p>

                        <p className="mt-3 text-[1.15rem] font-bold text-primary md:text-[1.2rem]">
                          {formatCurrency(ring.price)}
                        </p>

                        {ring.location_label ? (
                          <p className="mt-2 flex items-center gap-1 text-sm text-slate-400 dark:text-slate-500">
                            <span className="material-symbols-outlined text-[14px]">location_on</span>
                            {ring.location_label}
                          </p>
                        ) : null}

                        <div className="mt-5 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => addToCart(ring)}
                            disabled={!ring.representative_ring_id}
                            className={`flex-1 rounded-xl px-4 py-3 text-sm font-bold uppercase tracking-[0.12em] transition-all ${
                              ring.representative_ring_id
                                ? 'bg-[linear-gradient(180deg,#ff4fb5_0%,#ec1380_100%)] text-white shadow-[0_10px_24px_rgba(236,19,128,0.28)] hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(236,19,128,0.34)]'
                                : 'cursor-not-allowed border border-[#f2dbe5] bg-[#fff6fa] text-[#d887ab] shadow-[0_8px_20px_rgba(236,19,128,0.08)] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {ring.representative_ring_id ? 'Add to Cart' : 'Out of Stock'}
                          </button>

                          <button
                            type="button"
                            onClick={() => viewRingDetail(ring)}
                            className="flex-1 rounded-xl border border-[#ece2e8] bg-white px-5 py-3 text-sm font-bold uppercase tracking-[0.12em] text-slate-900 shadow-[0_8px_20px_rgba(25,35,55,0.05)] transition-all hover:-translate-y-0.5 hover:border-primary hover:text-primary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          >
                            See More
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {limit < filteredRings.length ? (
                <div className="mt-14 flex flex-col items-center gap-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400 dark:text-slate-500">
                    Showing {limit} of {filteredRings.length} rings
                  </p>

                  <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[#f0dfe5] dark:bg-slate-700">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleDiscoverMore}
                    className="flex items-center gap-2 rounded-full border border-[#edd9e1] bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-all hover:-translate-y-0.5 hover:border-primary hover:text-primary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    Discover More
                    <span className="material-symbols-outlined text-[18px]">expand_more</span>
                  </button>
                </div>
              ) : null}

              {limit >= filteredRings.length && filteredRings.length > INITIAL_VISIBLE_COUNT ? (
                <p className="mt-12 text-center text-sm text-slate-400 dark:text-slate-500">
                  You have seen the full collection.
                </p>
              ) : null}
            </>
          )}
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

        .loading-spinner {
          border: 3px solid rgba(236, 19, 128, 0.12);
          border-top: 3px solid #ec1380;
          border-radius: 50%;
          width: 40px;
          height: 40px;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
};

export default CoupleShopView;
