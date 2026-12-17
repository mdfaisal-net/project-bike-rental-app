import { Navigate, Route, Routes } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { BikeSearchPage } from "./pages/BikeSearchPage";
import { BikeDetailsPage } from "./pages/BikeDetailsPage";
import { BookingConfirmationPage } from "./pages/BookingConfirmationPage";
import { BookingHistoryPage } from "./pages/BookingHistoryPage";
import { UpcomingBookingsPage } from "./pages/UpcomingBookingsPage";
import { BookingLifecyclePage } from "./pages/BookingLifecyclePage";
import { AdminBikesPage } from "./pages/AdminBikesPage";
import { FaqPage } from "./pages/FaqPage";
import { TermsPage } from "./pages/TermsPage";

function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-content">
        <Routes>
          <Route path="/" element={<Navigate to="/bikes" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/bikes" element={<BikeSearchPage />} />
          <Route path="/bikes/:id" element={<BikeDetailsPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/terms" element={<TermsPage />} />

          <Route
            path="/bookings/:id/confirmation"
            element={
              <ProtectedRoute>
                <BookingConfirmationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings/history"
            element={
              <ProtectedRoute>
                <BookingHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings/upcoming"
            element={
              <ProtectedRoute>
                <UpcomingBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings/lifecycle"
            element={
              <ProtectedRoute>
                <BookingLifecyclePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/bikes"
            element={
              <ProtectedRoute adminOnly>
                <AdminBikesPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/bikes" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
