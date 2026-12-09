'use client';
import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import MarqueeBanner from './MarqueeBanner';
import HomePopup from './HomePopup';
import 'aos/dist/aos.css';

const ProductModal = dynamic(() => import('./ProductModal'), { ssr: false });

export default function ClientLayout({ children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const initAos = () => {
      import('aos').then((AOS) => {
        AOS.default.init({
          duration: 500,
          once: true,
          offset: 30,
          easing: 'ease-in-out'
        });
      });
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const id = window.requestIdleCallback(initAos, { timeout: 300 });
      return () => window.cancelIdleCallback(id);
    } else {
      const timer = setTimeout(initAos, 50);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    if (isSidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isSidebarOpen]);

  return (
    <>
      <HomePopup />
      <MarqueeBanner />
      <Navbar onMenuClick={() => setIsSidebarOpen(true)} />
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      <ProductModal />
      <main className="page-transition-wrap">{children}</main>
    </>
  );
}
