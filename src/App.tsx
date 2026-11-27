import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { Layout } from './components/Layout';
import { MotivaProvider } from './context/MotivaContext';
import { AdminPage } from './pages/AdminPage';
import { CreativeDnaPage } from './pages/CreativeDnaPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { GrowthMapPage } from './pages/GrowthMapPage';
import { HomePage } from './pages/HomePage';
import { IntelligencePage } from './pages/IntelligencePage';
import { MySpacePage } from './pages/MySpacePage';
import { OpportunityDetailPage } from './pages/OpportunityDetailPage';
import { PlaygroundPage } from './pages/PlaygroundPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <MotivaProvider>
          <ScrollToTop />
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/discover" element={<DiscoverPage />} />
              <Route path="/opportunity/:id" element={<OpportunityDetailPage />} />
              <Route path="/creative-dna" element={<CreativeDnaPage />} />
              <Route path="/intelligence" element={<IntelligencePage />} />
              <Route path="/playground" element={<PlaygroundPage />} />
              <Route path="/my-space" element={<MySpacePage />} />
              <Route path="/growth-map" element={<GrowthMapPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </MotivaProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
