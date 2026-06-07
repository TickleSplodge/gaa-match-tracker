import React, { createContext, useContext, useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate, useLocation, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { base44 } from './api/baseClient';
import { Home, History as HistoryIcon, BarChart2, LogOut, User, Trash2, Sun, Moon, Smartphone, Tablet, Monitor } from 'lucide-react';

// Pages
import Dashboard from './pages/Dashboard';
import NewMatch from './pages/NewMatch';
import MatchDetail from './pages/MatchDetail';
import LiveMatch from './pages/LiveMatch';
import History from './pages/History';
import Compare from './pages/Compare';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';

// Auth Context
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// Theme Context
const ThemeContext = createContext(null);
export const useTheme = () => useContext(ThemeContext);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = base44.auth.onAuthStateChanged((u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    // Global real-time listener for match updates
    const unsubscribeMatches = base44.entities.Match.subscribe(event => {
      if (event && event.data) {
        // Update the general 'matches' query cache
        queryClient.setQueryData(['matches'], (oldMatches = []) => {
          const exists = oldMatches.some(m => m.id === event.id);
          if (exists) {
            if (event.type === 'removed') {
              return oldMatches.filter(m => m.id !== event.id);
            }
            return oldMatches.map(m => m.id === event.id ? event.data : m);
          } else {
            if (event.type !== 'removed') {
              const updated = [event.data, ...oldMatches];
              return updated.sort((a, b) => {
                const dateA = new Date(a.match_date);
                const dateB = new Date(b.match_date);
                return dateB - dateA; // Sort newest first
              });
            }
            return oldMatches;
          }
        });

        // Also update individual 'match' details cache if anyone is viewing it
        queryClient.setQueryData(['match', event.id], event.data);
      }
    });

    return unsubscribeMatches;
  }, []);

  // Background auto-archiver for completed subscribed matches
  useEffect(() => {
    if (user && user.subscribed_matches && user.subscribed_matches.length > 0) {
      base44.entities.Match.list('-match_date', 100)
        .then(allMatches => {
          user.subscribed_matches.forEach(subId => {
            const match = allMatches.find(m => m.id === subId);
            if (match && match.status === 'Final') {
              base44.auth.addToWatchedHistory(subId)
                .then(() => {
                  console.log(`Auto-archived completed subscribed match: ${subId}`);
                })
                .catch(err => {
                  console.error("Failed to auto-archive completed match:", err);
                });
            }
          });
        })
        .catch(err => {
          console.error("Failed to fetch matches for auto-archive check:", err);
        });
    }
  }, [user?.subscribed_matches, user?.uid]);

  const value = {
    user,
    loading,
    login: base44.auth.login,
    register: base44.auth.register,
    logout: base44.auth.logout,
    deleteAccount: base44.auth.deleteAccount,
    loginWithGoogle: base44.auth.loginWithGoogle
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Protected Route Wrapper
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

// Layout wrapper for Authenticated users
function AuthenticatedLayout({ viewport }) {
  const { user, logout, deleteAccount } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    try {
      await deleteAccount();
      setShowDeleteModal(false);
      navigate('/login');
    } catch (e) {
      alert("Failed to delete account. You may need to log in again to perform this action.");
    }
  };

  const navItems = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/history', label: 'History', icon: HistoryIcon },
    { path: '/compare', label: 'Compare', icon: BarChart2 },
  ];

  const isSimulated = viewport === 'mobile' || viewport === 'tablet';

  return (
    <div className={isSimulated ? "h-full flex flex-col bg-background text-foreground select-none-tapping overflow-hidden" : "min-h-screen flex flex-col bg-background text-foreground select-none-tapping"}>
      {/* Top Header */}
      <header className={isSimulated ? "w-full border-b border-border/40 bg-background/95 backdrop-blur flex-shrink-0 z-40" : "sticky top-0 z-40 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"}>
        <div className="flex h-14 items-center justify-between px-4 max-w-5xl mx-auto w-full">
          <Link to="/" className="font-display font-bold text-lg tracking-tight">
            GAA Match <span className="text-primary">Tracker</span>
          </Link>

          {/* Top Header Actions */}
          <div className="flex items-center gap-3">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="flex items-center justify-center h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/10 transition-all"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4.5 h-4.5 text-amber-500" /> : <Moon className="w-4.5 h-4.5 text-primary" />}
            </button>

            {/* User profile dropdown container */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-1.5 h-8 w-8 rounded-full bg-primary/10 border border-primary/20 text-primary justify-center hover:bg-primary/20 transition-all font-display text-xs font-bold"
                aria-label="User profile menu"
              >
                {user?.email ? user.email.slice(0, 2).toUpperCase() : <User className="w-4 h-4" />}
              </button>

            {/* Profile Dropdown */}
            {showProfileMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowProfileMenu(false)} />
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-border/80 bg-card p-1 shadow-lg z-50 text-card-foreground">
                  <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground border-b border-border/40 truncate">
                    {user?.email}
                  </div>
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      setShowDeleteModal(true);
                    }}
                    className="flex w-full items-center gap-2 px-2 py-1.5 text-xs text-red-500 hover:bg-red-50 rounded-lg font-semibold transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Account
                  </button>
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted/10 rounded-lg font-semibold transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>

      {/* Main Canvas */}
      <main className={isSimulated ? "flex-1 w-full max-w-5xl mx-auto px-4 py-6 overflow-y-auto" : "flex-1 w-full max-w-5xl mx-auto px-4 py-6 pb-24 sm:pb-10"}>
        <Outlet />
      </main>

      {/* 56px sticky bottom tab navigation bar for Mobile */}
      <nav className={isSimulated ? "h-[56px] border-t border-border/40 bg-background/95 backdrop-blur flex justify-around items-center px-6 flex-shrink-0 z-40" : "fixed bottom-0 left-0 right-0 z-40 h-[56px] border-t border-border/40 bg-background/95 backdrop-blur flex justify-around items-center px-6"}>
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl transition-all ${
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[9px] font-bold mt-0.5">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Delete Account Validation Dialog Box */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-2xl border border-border/80 bg-card p-6 shadow-xl text-card-foreground">
            <h3 className="font-display font-bold text-md text-foreground">Delete Account?</h3>
            <p className="text-xs text-muted-foreground mt-2">
              This action is permanent and will remove all custom user profile data.
            </p>
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted/10"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                className="flex-1 py-2 rounded-xl bg-red-500 text-white text-xs font-semibold hover:bg-red-600 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('gaa_theme') || 'dark';
  });
  const [viewport, setViewport] = useState('desktop');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light');
    } else {
      root.classList.remove('light');
    }
    localStorage.setItem('gaa_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <div className={`min-h-screen transition-all duration-300 ${
              viewport !== 'desktop' ? 'bg-slate-950 flex items-center justify-center py-8 px-4 overflow-y-auto' : ''
            }`}>
              <div 
                className={`transition-all duration-300 relative viewport-container ${
                  viewport === 'mobile' 
                    ? 'w-[375px] h-[812px] border-[12px] border-slate-800 rounded-[40px] shadow-2xl bg-background scrollbar-none flex flex-col overflow-hidden'
                    : viewport === 'tablet'
                      ? 'w-[768px] h-[1024px] border-[12px] border-slate-800 rounded-[24px] shadow-2xl bg-background flex flex-col overflow-hidden'
                      : 'w-full min-h-screen bg-background'
                }`}
                style={viewport !== 'desktop' ? { transform: 'translate(0, 0)' } : undefined}
              >
                {/* Simulated Notch for mobile */}
                {viewport === 'mobile' && (
                  <div className="absolute top-2 left-1/2 -translate-x-1/2 w-32 h-4 bg-slate-800 rounded-full z-50 flex items-center justify-center">
                    <div className="w-2.5 h-2.5 bg-slate-900 rounded-full border border-slate-700/50" />
                  </div>
                )}
                
                <Routes>
                  {/* Public Real-Time Spectator Routing (Zero Authentication) */}
                  <Route path="/live/:id" element={<LiveMatch />} />
                  
                  {/* Auth flow routes */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />

                  {/* Authenticated Dashboard / Side-by-Side scoring pages */}
                  <Route
                    element={
                      <ProtectedRoute>
                        <AuthenticatedLayout viewport={viewport} />
                      </ProtectedRoute>
                    }
                  >
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/new-match" element={<NewMatch />} />
                    <Route path="/match/:id" element={<MatchDetail />} />
                    <Route path="/history" element={<History />} />
                    <Route path="/compare" element={<Compare />} />
                  </Route>

                  {/* Fallback route */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>

              {/* Floating Viewport Simulator Controls (Hidden on mobile itself) */}
              <div className="fixed bottom-4 right-4 z-50 hidden md:flex items-center gap-1 bg-card/90 backdrop-blur border border-border/80 p-1.5 rounded-xl shadow-xl text-card-foreground select-none">
                <button
                  onClick={() => setViewport('mobile')}
                  className={`p-2 rounded-lg transition-all ${viewport === 'mobile' ? 'bg-primary text-primary-foreground font-bold' : 'hover:bg-muted/10 text-muted-foreground'}`}
                  title="Mobile View"
                >
                  <Smartphone className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewport('tablet')}
                  className={`p-2 rounded-lg transition-all ${viewport === 'tablet' ? 'bg-primary text-primary-foreground font-bold' : 'hover:bg-muted/10 text-muted-foreground'}`}
                  title="Tablet View"
                >
                  <Tablet className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewport('desktop')}
                  className={`p-2 rounded-lg transition-all ${viewport === 'desktop' ? 'bg-primary text-primary-foreground font-bold' : 'hover:bg-muted/10 text-muted-foreground'}`}
                  title="Desktop View"
                >
                  <Monitor className="w-4 h-4" />
                </button>
              </div>
            </div>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeContext.Provider>
  );
}
