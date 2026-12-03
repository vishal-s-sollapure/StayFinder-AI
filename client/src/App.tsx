import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { WishlistProvider } from './context/WishlistContext';
import { MainLayout } from './layouts/MainLayout';
import { AssistantPage } from './pages/AssistantPage';
import { BookingConfirmationPage } from './pages/BookingConfirmationPage';
import { BookingDetailPage } from './pages/BookingDetailPage';
import { BookingReviewPage } from './pages/BookingReviewPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProfilePage } from './pages/ProfilePage';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { RegisterPage } from './pages/RegisterPage';
import { SearchResultsPage } from './pages/SearchResultsPage';
import { WishlistPage } from './pages/WishlistPage';

export function App() {
  return (
    <AuthProvider>
      <WishlistProvider>
        <BrowserRouter>
          <MainLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/search" element={<SearchResultsPage />} />
              <Route path="/assistant" element={<AssistantPage />} />
              <Route path="/stays/:slug" element={<PropertyDetailPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/booking/review" element={<BookingReviewPage />} />
              <Route
                path="/booking/confirmation/:id"
                element={<BookingConfirmationPage />}
              />
              <Route path="/my-bookings" element={<MyBookingsPage />} />
              <Route path="/my-bookings/:id" element={<BookingDetailPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </MainLayout>
        </BrowserRouter>
      </WishlistProvider>
    </AuthProvider>
  );
}

export default App;
