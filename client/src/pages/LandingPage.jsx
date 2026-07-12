import { useState, useEffect } from 'react';
import useAdaptiveFontScale from '../hooks/useAdaptiveFontScale';
import Loader from '../components/landing/Loader';
import Hero from '../components/landing/Hero';
import Trust from '../components/landing/Trust';
import Modules from '../components/landing/Modules';
import Platform from '../components/landing/Platform';
import Stats from '../components/landing/Stats';
import Testimonials from '../components/landing/Testimonials';
import Footer from '../components/landing/Footer';
import DemoModal from '../components/landing/DemoModal';
import MenuOverlay from '../components/landing/MenuOverlay';
import styles from './LandingPage.module.css';

export default function LandingPage() {
  useAdaptiveFontScale();
  const [ready, setReady] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Set document title and meta for SEO on mount
  useEffect(() => {
    document.title = 'AssetFlow — Enterprise Asset & Resource Management';
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      {/* Intro Loader */}
      <Loader onReady={setReady} />

      {/* Main Page Layout */}
      <main className={styles.main}>
        {/* Hero Section */}
        <Hero
          ready={ready}
          onDemoOpen={() => setDemoOpen(true)}
          onMenuOpen={() => setMenuOpen(true)}
        />

        {/* Trust Section */}
        <Trust />

        {/* Modules Section */}
        <Modules />

        {/* Platform Section */}
        <Platform />

        {/* Stats Section */}
        <Stats />

        {/* Testimonials Section */}
        <Testimonials />

        {/* Footer */}
        <Footer onDemoOpen={() => setDemoOpen(true)} />
      </main>

      {/* Portaled Modals & Overlays */}
      <DemoModal open={demoOpen} onClose={() => setDemoOpen(false)} />
      <MenuOverlay
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onDemoOpen={() => setDemoOpen(true)}
      />
    </>
  );
}
