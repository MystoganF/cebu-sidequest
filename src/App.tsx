import { Route, Routes } from 'react-router';
import { HomePage } from '@/pages/HomePage';
import { ZonePage } from '@/pages/ZonePage';
import { SpotPage } from '@/pages/SpotPage';
import { GuidesIndexPage } from '@/pages/GuidesIndexPage';
import { GuideArticlePage } from '@/pages/GuideArticlePage';
import {
  AboutPage,
  ContactPage,
  NotFoundPage,
  PrivacyPolicyPage,
  TermsPage,
} from '@/pages/StaticPages';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/zone/:slug" element={<ZonePage />} />
      <Route path="/spot/:slug" element={<SpotPage />} />
      <Route path="/guides" element={<GuidesIndexPage />} />
      <Route path="/guides/:slug" element={<GuideArticlePage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
