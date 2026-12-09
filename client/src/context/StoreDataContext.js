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

const CACHE_KEY = 'avaroni_home_data_v1';
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes stale-while-revalidate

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

        // 1. Hydrate immediately from sessionStorage if available for instant paint
        try {
            const cachedRaw = sessionStorage.getItem(CACHE_KEY);
            if (cachedRaw) {
                const cached = JSON.parse(cachedRaw);
                if (cached && cached.payload && Date.now() - cached.ts < CACHE_TTL_MS) {
                    setData(cached.payload);
                    setLoading(false);
                }
            }
        } catch (e) {
            // Ignore storage errors
        }

        // 2. Fetch fresh bootstrap payload once in a single request
        async function fetchHomeData() {
            try {
                const res = await fetch('/api/home-data', {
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
                    try {
                        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), payload }));
                    } catch (e) {
                        // Ignore quota errors
                    }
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
