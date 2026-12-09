'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import HeroSlider from '@/components/HeroSlider';
import FlashSaleBanner from '@/components/FlashSaleBanner';
import ReviewsSlider from '@/components/ReviewsSlider';
import TabbedProductSection from '@/components/TabbedProductSection';
import { useStoreData } from '@/context/StoreDataContext';
import { getImageUrl } from '@/utils/image';
import { getCategoryUrl } from '@/utils/category';

const FEATURED_TABS = [
    { label: "Top Selling", sectionFilter: "topSelling" },
    { label: "Trending", sectionFilter: "trending" },
    { label: "Top Rated", sectionFilter: "topRated" }
];

const PRODUCT_TABS = [
    { label: "All Products", sectionFilter: "" },
    { label: "New Arrival", sectionFilter: "newArrival" }
];

export default function Home() {
  const { categories, loading } = useStoreData();
  const [subtitleIndex, setSubtitleIndex] = useState(0);
  const [fadeKey, setFadeKey] = useState(0);

  const dynamicSubtitles = [
    "Step into a world of curated elegance. Discover exclusive designs crafted just for you.",
    "Upgrade your wardrobe with stunning women's wear, sparkling jewellery, and cute kids' outfits.",
    "Find your perfect style. Experience premium quality and unparalleled elegance every single day."
  ];

  useEffect(() => {
      const interval = setInterval(() => {
          setFadeKey(prev => prev + 1);
          setSubtitleIndex(prev => (prev + 1) % dynamicSubtitles.length);
      }, 5000);
      return () => clearInterval(interval);
  }, []);

  return (
    <div className="home-container">
        <div className="welcome-section" style={{textAlign: 'center', padding: '20px'}}>
            <h2 data-aos="fade-down" style={{color: '#000000', fontWeight: '700', fontSize: 'clamp(1.5rem, 4vw, 2.5rem)', marginBottom: '12px', textAlign: 'center', lineHeight: '1.2'}}>
                Elegance Redefined for Every Moment
            </h2>
            <h3 key={fadeKey} data-aos="fade-up" data-aos-delay="200" style={{color: '#000000', fontWeight: '400', fontSize: 'clamp(0.95rem, 2vw, 1.25rem)', textAlign: 'center', lineHeight: '1.6', maxWidth: '750px', margin: '0 auto', minHeight: '60px', animation: 'fadeIn 1s ease-in-out'}}>
                {dynamicSubtitles[subtitleIndex]}
            </h3>
            
            <HeroSlider />
        </div>

        <section className="category-section">
            <div className="category-header">
                <div className="category-header-line"></div>
                <div className="category-header-text">
                    <h2 data-aos="fade-up">CATEGORIES</h2>
                    <p data-aos="fade-up" data-aos-delay="100">Browse all the exclusive categories</p>
                </div>
            </div>
            {loading ? (
                <div style={{display:'flex', gap:'20px', justifyContent:'center', flexWrap:'wrap', padding: '20px 0'}}>
                    {[...Array(6)].map((_, i) => (
                        <div key={i} className="skeleton-category-item">
                            <div className="skeleton-shimmer skeleton-category-circle"></div>
                            <div className="skeleton-shimmer skeleton-category-text"></div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="category-grid" id="category-grid">
                    {categories.map(cat => (
                        <Link key={cat._id} href={getCategoryUrl(cat)} className="category-card" data-aos="zoom-in" style={{ textDecoration: 'none', color: 'inherit' }}>
                            <div className="category-image-wrap img-skeleton-wrap">
                                <img 
                                    src={getImageUrl(cat.imageUrl || cat.image || cat.iconUrl || cat.icon)} 
                                    alt={cat.name} 
                                    className="fast-img" 
                                    loading="lazy" 
                                    decoding="async" 
                                    onLoad={(e) => { e.target.classList.add('loaded'); e.target.parentElement?.classList.add('loaded'); }}
                                />
                            </div>
                            <p className="category-title">{cat.name}</p>
                        </Link>
                    ))}
                </div>
            )}
        </section>
        
        <TabbedProductSection 
            title="FEATURED SECTIONS" 
            tabs={FEATURED_TABS} 
            defaultTab={0} 
        />

        <FlashSaleBanner />

        <TabbedProductSection 
            title="OUR PRODUCTS" 
            tabs={PRODUCT_TABS} 
            defaultTab={0} 
        />

        <ReviewsSlider />
    </div>
  );
}
