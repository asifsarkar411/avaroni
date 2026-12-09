'use client';
import { createContext, useContext, useState, useEffect } from 'react';

const StoreDataContext = createContext({
    categories: [],
    settings: {},
    banners: [],
    flashSale: null,
    reviews: [],
    topSelling: [],
    latestProducts: [],
    loading: true,
});

export function StoreDataProvider({ children }) {
    const [data, setData] = useState({
        categories: [],
        settings: {},
        banners: [],
        flashSale: null,
        reviews: [],
        topSelling: [],
        latestProducts: [],
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        // Fetch live bootstrap payload once with no-store so prices & stock always match admin
        async function fetchHomeData() {
            try {
                const res = await fetch('/api/home-data', {
                    cache: 'no-store',
                    headers: { 'ngrok-skip-browser-warning': 'true' }
                });
                if (!res.ok) throw new Error(`API returned ${res.status}`);
                const json = await res.json();
                if (isMounted && json.success) {
                    const payload = {
                        categories: Array.isArray(json.categories) ? json.categories : [],
                        settings: json.settings || {},
                        banners: Array.isArray(json.banners) ? json.banners : [],
                        flashSale: json.flashSale || null,
                        reviews: Array.isArray(json.reviews) ? json.reviews : [],
                        topSelling: Array.isArray(json.topSelling) ? json.topSelling : [],
                        latestProducts: Array.isArray(json.latestProducts) ? json.latestProducts : [],
                    };
                    setData(payload);
                }
            } catch (err) {
                console.error('Error fetching store bootstrap data:', err);
            } finally {
                if (isMounted) setLoading(false);
            }
        }

        fetchHomeData();
        return () => { isMounted = false; };
    }, []);

    return (
        <StoreDataContext.Provider value={{ ...data, loading }}>
            {children}
        </StoreDataContext.Provider>
    );
}

export function useStoreData() {
    return useContext(StoreDataContext);
}
