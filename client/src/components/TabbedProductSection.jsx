'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useStoreData } from '@/context/StoreDataContext';
import { getImageUrl } from '@/utils/image';
import { calculateDiscountedPrice, formatDiscountTag } from '@/utils/price';
import { getProductUrl } from '@/utils/product';
import { getProductColors } from '@/utils/color';

function getStableReviewCount(id) {
  if (!id) return 12;
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return (sum % 45) + 5;
}

export default function TabbedProductSection({ title, tabs, defaultTab = 0 }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const tabCacheRef = useRef({});
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { topSelling, latestProducts, loading: storeLoading } = useStoreData();

  useEffect(() => {
    const activeSection = tabs[activeTab].sectionFilter;

    // Serve default tabs immediately from StoreDataContext without extra API call
    if (activeSection === 'topSelling' && !storeLoading) {
      setProducts(topSelling.slice(0, 10));
      setLoading(false);
      return;
    }
    if (!activeSection && !storeLoading) {
      setProducts(latestProducts.slice(0, 10));
      setLoading(false);
      return;
    }

    // Serve from in-memory tab cache if already fetched
    const cacheKey = activeSection || '__all__';
    if (tabCacheRef.current[cacheKey]) {
      setProducts(tabCacheRef.current[cacheKey]);
      setLoading(false);
      return;
    }

    if (storeLoading && (activeSection === 'topSelling' || !activeSection)) {
      setLoading(true);
      return;
    }

    let cancelled = false;
    async function fetchProducts() {
      setLoading(true);
      try {
        const url = activeSection ? `/api/products?section=${activeSection}&limit=10` : '/api/products?limit=10';
        const res = await fetch(url, { cache: 'no-store', headers: { 'ngrok-skip-browser-warning': 'true' } });
        const data = await res.json();
        if (!cancelled && data.success) {
          const sliced = data.products.slice(0, 10);
          tabCacheRef.current[cacheKey] = sliced;
          setProducts(sliced);
        }
      } catch (err) {
        console.error("Error fetching tab products:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchProducts();
    return () => { cancelled = true; };
  }, [activeTab, tabs, storeLoading, topSelling, latestProducts]);

  const openProduct = (prod) => {
    router.push(getProductUrl(prod));
  };

  return (
    <div className="tabbed-section">
      <div className="section-header-centered">
        <h2>{title}</h2>
        <div className="tabs-container">
          {tabs.map((tab, idx) => (
            <button
              key={idx}
              className={`tab-btn ${activeTab === idx ? 'active' : ''}`}
              onClick={() => setActiveTab(idx)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      
      {loading ? (
        <div className="product-grid">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton-card">
              <div className="skeleton-shimmer skeleton-image" style={{ height: '240px' }}></div>
              <div className="skeleton-shimmer skeleton-tag" style={{ width: '40%', height: '12px' }}></div>
              <div className="skeleton-shimmer skeleton-title" style={{ width: '85%', height: '16px' }}></div>
              <div className="skeleton-shimmer skeleton-price" style={{ width: '50%', height: '18px' }}></div>
              <div className="skeleton-shimmer skeleton-btn" style={{ width: '100%', height: '38px', marginTop: '10px' }}></div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div style={{textAlign: 'center', padding: '40px', color: '#666'}}>
          No products found in this section.
        </div>
      ) : (
        <div className="product-grid">
          {products.map(prod => {
            const displayPrice = (Number(prod.price) > 0)
              ? Number(prod.price)
              : (Array.isArray(prod.colorVariations) && prod.colorVariations[0]?.price > 0 ? Number(prod.colorVariations[0].price) : 0);
            const finalPrice = calculateDiscountedPrice(displayPrice, prod.discountType, prod.discountValue);
            const discountTag = formatDiscountTag(prod.discountType, prod.discountValue);
            return (
              <div key={prod._id} className="product-card" data-aos="fade-up">
                <div className="product-image-wrap img-skeleton-wrap" onClick={() => openProduct(prod)} style={{ cursor: 'pointer' }}>
                  {discountTag && (
                    <div className="discount-badge">{discountTag}</div>
                  )}
                  <button 
                    className="wishlist-card-btn" 
                    title="Save to Wishlist" 
                    onClick={(e) => { e.stopPropagation(); toggleWishlist(prod); }} 
                    style={{ color: isInWishlist(prod._id) ? '#e60050' : '#888' }}
                  >
                    <i className={isInWishlist(prod._id) ? "fas fa-heart" : "far fa-heart"}></i>
                  </button>
                  <img 
                    src={getImageUrl(prod.imageUrl)} 
                    alt={prod.name} 
                    className="product-image fast-img" 
                    loading="lazy" 
                    decoding="async" 
                    onLoad={(e) => { e.target.classList.add('loaded'); e.target.parentElement?.classList.add('loaded'); }}
                    onError={(e) => { e.target.classList.add('loaded'); e.target.parentElement?.classList.add('loaded'); }}
                  />
                </div>
                <div className="product-info-wrap" onClick={() => openProduct(prod)} style={{ cursor: 'pointer' }}>
                  <h3 className="product-name">{prod.name}</h3>
                  {(() => {
                    const colors = getProductColors(prod);
                    if (colors.length === 0) return null;
                    return (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', margin: '6px 0', flexWrap: 'wrap' }}>
                        {colors.slice(0, 6).map((c, idx) => (
                          <span
                            key={`${c.name}-${idx}`}
                            title={c.name}
                            style={{
                              width: '15px',
                              height: '15px',
                              backgroundColor: c.hex,
                              border: '1px solid rgba(0,0,0,0.22)',
                              borderRadius: '2px',
                              display: 'inline-block',
                              flexShrink: 0
                            }}
                          />
                        ))}
                      </div>
                    );
                  })()}
                  <div className="product-rating">
                    <i className="fas fa-star"></i>
                    <i className="fas fa-star"></i>
                    <i className="fas fa-star"></i>
                    <i className="fas fa-star"></i>
                    <i className="far fa-star"></i>
                    <span>({getStableReviewCount(prod._id)})</span>
                  </div>
                  <p className="price">
                    {discountTag ? (
                      <>
                        <span>৳ {finalPrice}</span>
                        <span className="old-price">৳ {displayPrice}</span>
                      </>
                    ) : (
                      <span>৳ {displayPrice}</span>
                    )}
                  </p>
                </div>
                <div className="card-action-bottom">
                  <button className="btn add-to-cart-btn" onClick={() => addToCart(prod)}>
                    Add to Cart
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
