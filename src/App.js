import Letterhead from './pages/Letterhead';
import Sections from './pages/Sections';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import AuthGate from './components/AuthGate';
import ArticlesPage from './pages/ArticlesPage';
import GalleryPage from './pages/GalleryPage';
import BioPage from './pages/BioPage';
import SponsorsPage from './pages/SponsorsPage';
import PackagesPage from './pages/PackagesPage';
import RankingsPage from './pages/RankingsPage';
import RankingRecordsPage from './pages/RankingRecordsPage';
import UpcomingPage from './pages/UpcomingPage';
import CoachClubPage from './pages/CoachClubPage';
import ContactPage from './pages/ContactPage';
import CareerAchievementsPage from './pages/CareerAchievementsPage';
import CareerHighlightsPage from './pages/CareerHighlightsPage';
import CompetencyBlueprintPage from './pages/CompetencyBlueprintPage';
import TrainingHistoryPage from './pages/TrainingHistoryPage';
import BiographyPage from './pages/BiographyPage';
import ProfilePhotoPage from './pages/ProfilePhotoPage';
import TestimonialsPage from './pages/TestimonialsPage';
import PressKitPage from './pages/PressKitPage';
import './styles/admin.css';

function App() {
  return (
    <AuthGate>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Navigate to="/sections" replace />} />
            <Route path="/sections" element={<Sections />} />
            <Route path="/letterhead" element={<Letterhead />} />
            <Route path="/articles" element={<ArticlesPage />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/bio" element={<BioPage />} />
            <Route path="/profile-photo" element={<ProfilePhotoPage />} />
            <Route path="/testimonials" element={<TestimonialsPage />} />
            <Route path="/press-kit" element={<PressKitPage />} />
            <Route path="/sponsors" element={<SponsorsPage />} />
            <Route path="/packages" element={<PackagesPage />} />
            <Route path="/rankings" element={<RankingsPage />} />
            <Route path="/ranking-records" element={<RankingRecordsPage />} />
            <Route path="/upcoming" element={<UpcomingPage />} />
            <Route path="/coach-club" element={<CoachClubPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/career-achievements" element={<CareerAchievementsPage />} />
            <Route path="/career-highlights" element={<CareerHighlightsPage />} />
            <Route path="/competency-blueprint" element={<CompetencyBlueprintPage />} />
            <Route path="/training-history" element={<TrainingHistoryPage />} />
            <Route path="/biography" element={<BiographyPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthGate>
  );
}

export default App;
