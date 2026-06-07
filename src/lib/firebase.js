import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  Timestamp 
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// Web App's Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// Check if we have valid configurations, otherwise load in Mock Mode
const isFirebaseConfigured = !!(firebaseConfig.apiKey && firebaseConfig.projectId);

let app;
let db;
let auth;

// Simulated Mock Database using LocalStorage for fallback
class MockFirestore {
  constructor() {
    this.listeners = [];
    // Seed initial matches if none exist
    if (!localStorage.getItem('gaa_matches')) {
      const initialMatches = getSeedMatches();
      localStorage.setItem('gaa_matches', JSON.stringify(initialMatches));
    }
    if (!localStorage.getItem('gaa_users')) {
      localStorage.setItem('gaa_users', JSON.stringify({}));
    }
  }

  getMatches() {
    const data = localStorage.getItem('gaa_matches');
    return data ? JSON.parse(data) : [];
  }

  saveMatches(matches) {
    localStorage.setItem('gaa_matches', JSON.stringify(matches));
    this.triggerListeners('matches', matches);
  }

  triggerListeners(collectionName, data) {
    this.listeners.forEach(l => {
      if (l.collection === collectionName) {
        l.callback(data);
      }
    });
  }
}

class MockAuth {
  constructor() {
    const storedUser = localStorage.getItem('gaa_current_user');
    const parsed = storedUser ? JSON.parse(storedUser) : null;
    if (parsed) {
      this.currentUser = {
        ...parsed,
        subscribed_matches: parsed.subscribed_matches || [],
        watched_history: parsed.watched_history || [],
        hidden_matches: parsed.hidden_matches || []
      };
    } else {
      this.currentUser = null;
    }
    this.listeners = [];
  }

  async signInWithEmailAndPassword(email, password) {
    const users = JSON.parse(localStorage.getItem('gaa_users') || '{}');
    const user = users[email];
    if (user && user.password === password) {
      this.currentUser = { 
        uid: user.uid, 
        email: user.email, 
        default_team: user.default_team || 'Ballygunner',
        subscribed_matches: user.subscribed_matches || [],
        watched_history: user.watched_history || [],
        hidden_matches: user.hidden_matches || []
      };
      localStorage.setItem('gaa_current_user', JSON.stringify(this.currentUser));
      this.notifyListeners();
      return { user: this.currentUser };
    }
    throw new Error('Invalid email or password');
  }

  async createUserWithEmailAndPassword(email, password) {
    const users = JSON.parse(localStorage.getItem('gaa_users') || '{}');
    if (users[email]) {
      throw new Error('Email already exists');
    }
    const uid = 'mock-' + Math.random().toString(36).substr(2, 9);
    const newUser = { 
      uid, 
      email, 
      password, 
      default_team: 'Ballygunner',
      subscribed_matches: [],
      watched_history: [],
      hidden_matches: []
    };
    users[email] = newUser;
    localStorage.setItem('gaa_users', JSON.stringify(users));

    this.currentUser = { 
      uid, 
      email, 
      default_team: 'Ballygunner',
      subscribed_matches: [],
      watched_history: [],
      hidden_matches: []
    };
    localStorage.setItem('gaa_current_user', JSON.stringify(this.currentUser));
    this.notifyListeners();
    return { user: this.currentUser };
  }

  async signOut() {
    this.currentUser = null;
    localStorage.removeItem('gaa_current_user');
    this.notifyListeners();
  }

  async sendPasswordResetEmail(email) {
    return true; // Mock success
  }

  async deleteCurrentUser() {
    if (this.currentUser) {
      const users = JSON.parse(localStorage.getItem('gaa_users') || '{}');
      delete users[this.currentUser.email];
      localStorage.setItem('gaa_users', JSON.stringify(users));
      this.currentUser = null;
      localStorage.removeItem('gaa_current_user');
      this.notifyListeners();
    }
  }

  onAuthStateChanged(callback) {
    this.listeners.push(callback);
    callback(this.currentUser);
    return () => {
      this.listeners = this.listeners.filter(c => c !== callback);
    };
  }

  notifyListeners() {
    this.listeners.forEach(c => c(this.currentUser));
  }
}

// Global instances for fallback
const mockDb = new MockFirestore();
const mockAuth = new MockAuth();

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = getFirestore(app);
    auth = getAuth(app);
  } catch (error) {
    console.error("Firebase failed to initialize. Falling back to Mock local storage mode.", error);
    db = mockDb;
    auth = mockAuth;
  }
} else {
  console.log("Firebase configuration is not present. Running in local Mock database mode.");
  db = mockDb;
  auth = mockAuth;
}

// Function to generate seed data matching firestore schema
export function getSeedMatches() {
  const makeTimestamp = (daysAgo) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return {
      seconds: Math.floor(d.getTime() / 1000),
      nanoseconds: 0,
      toDate: () => d
    };
  };

  return [
    {
      id: 'match-1',
      team_a_name: 'Ballygunner',
      team_b_name: 'DLS',
      team_a_goals: 3,
      team_a_points: 12,
      team_b_goals: 4,
      team_b_points: 8,
      team_a_color: '#EF4444',
      team_b_color: '#3B82F6',
      match_date: makeTimestamp(7),
      status: 'Final',
      score_events: [
        { minute: 5, type: 'Goal', team: 'Team B', runningScore: '0-00 vs 1-00' },
        { minute: 8, type: 'Point', team: 'Team A', runningScore: '0-01 vs 1-00' },
        { minute: 12, type: 'Point', team: 'Team A', runningScore: '0-02 vs 1-00' },
        { minute: 15, type: 'Goal', team: 'Team A', runningScore: '1-02 vs 1-00' },
        { minute: 22, type: 'Point', team: 'Team B', runningScore: '1-02 vs 1-01' },
        { minute: 29, type: 'Goal', team: 'Team B', runningScore: '1-02 vs 2-01' },
        { minute: 34, type: 'Point', team: 'Team A', runningScore: '1-03 vs 2-01' },
        { minute: 38, type: 'Goal', team: 'Team A', runningScore: '2-03 vs 2-01' },
        { minute: 42, type: 'Point', team: 'Team A', runningScore: '2-04 vs 2-01' },
        { minute: 45, type: 'Goal', team: 'Team B', runningScore: '2-04 vs 3-01' },
        { minute: 48, type: 'Point', team: 'Team B', runningScore: '2-04 vs 3-02' },
        { minute: 50, type: 'Point', team: 'Team A', runningScore: '2-05 vs 3-02' },
        { minute: 52, type: 'Goal', team: 'Team B', runningScore: '2-05 vs 4-02' },
        { minute: 53, type: 'Point', team: 'Team B', runningScore: '2-05 vs 4-03' },
        { minute: 54, type: 'Point', team: 'Team B', runningScore: '2-05 vs 4-04' },
        { minute: 55, type: 'Point', team: 'Team B', runningScore: '2-05 vs 4-05' },
        { minute: 56, type: 'Point', team: 'Team A', runningScore: '2-06 vs 4-05' },
        { minute: 57, type: 'Point', team: 'Team A', runningScore: '2-07 vs 4-05' },
        { minute: 58, type: 'Point', team: 'Team A', runningScore: '2-08 vs 4-05' },
        { minute: 58, type: 'Point', team: 'Team B', runningScore: '2-08 vs 4-06' },
        { minute: 59, type: 'Point', team: 'Team B', runningScore: '2-08 vs 4-07' },
        { minute: 60, type: 'Point', team: 'Team B', runningScore: '2-08 vs 4-08' },
        { minute: 61, type: 'Goal', team: 'Team A', runningScore: '3-08 vs 4-08' },
        { minute: 62, type: 'Point', team: 'Team A', runningScore: '3-09 vs 4-08' },
        { minute: 63, type: 'Point', team: 'Team A', runningScore: '3-10 vs 4-08' },
        { minute: 64, type: 'Point', team: 'Team A', runningScore: '3-11 vs 4-08' },
        { minute: 65, type: 'Point', team: 'Team A', runningScore: '3-12 vs 4-08' }
      ]
    },
    {
      id: 'match-2',
      team_a_name: 'Ballygunner',
      team_b_name: 'DLS',
      team_a_goals: 5,
      team_a_points: 5,
      team_b_goals: 6,
      team_b_points: 3,
      team_a_color: '#EF4444',
      team_b_color: '#3B82F6',
      match_date: makeTimestamp(14),
      status: 'Final',
      score_events: [
        { minute: 2, type: 'Goal', team: 'Team A', runningScore: '1-00 vs 0-00' },
        { minute: 10, type: 'Goal', team: 'Team B', runningScore: '1-00 vs 1-00' },
        { minute: 18, type: 'Goal', team: 'Team A', runningScore: '2-00 vs 1-00' },
        { minute: 22, type: 'Goal', team: 'Team B', runningScore: '2-00 vs 2-00' },
        { minute: 25, type: 'Point', team: 'Team A', runningScore: '2-01 vs 2-00' },
        { minute: 30, type: 'Goal', team: 'Team A', runningScore: '3-01 vs 2-00' },
        { minute: 32, type: 'Goal', team: 'Team B', runningScore: '3-01 vs 3-00' },
        { minute: 38, type: 'Point', team: 'Team B', runningScore: '3-01 vs 3-01' },
        { minute: 40, type: 'Goal', team: 'Team A', runningScore: '4-01 vs 3-01' },
        { minute: 44, type: 'Goal', team: 'Team B', runningScore: '4-01 vs 4-01' },
        { minute: 48, type: 'Point', team: 'Team A', runningScore: '4-02 vs 4-01' },
        { minute: 50, type: 'Point', team: 'Team A', runningScore: '4-03 vs 4-01' },
        { minute: 52, type: 'Goal', team: 'Team B', runningScore: '4-03 vs 5-01' },
        { minute: 55, type: 'Point', team: 'Team B', runningScore: '4-03 vs 5-02' },
        { minute: 56, type: 'Point', team: 'Team B', runningScore: '4-03 vs 5-03' },
        { minute: 58, type: 'Goal', team: 'Team A', runningScore: '5-03 vs 5-03' },
        { minute: 60, type: 'Point', team: 'Team A', runningScore: '5-04 vs 5-03' },
        { minute: 61, type: 'Point', team: 'Team A', runningScore: '5-05 vs 5-03' },
        { minute: 63, type: 'Goal', team: 'Team B', runningScore: '5-05 vs 6-03' }
      ]
    },
    {
      id: 'match-3',
      team_a_name: 'Ballygunner',
      team_b_name: 'ms',
      team_a_goals: 2,
      team_a_points: 6,
      team_b_goals: 2,
      team_b_points: 5,
      team_a_color: '#EF4444',
      team_b_color: '#D97706',
      match_date: makeTimestamp(21),
      status: 'Final',
      score_events: [
        { minute: 5, type: 'Point', team: 'Team A', runningScore: '0-01 vs 0-00' },
        { minute: 9, type: 'Point', team: 'Team B', runningScore: '0-01 vs 0-01' },
        { minute: 15, type: 'Goal', team: 'Team B', runningScore: '0-01 vs 1-01' },
        { minute: 21, type: 'Point', team: 'Team A', runningScore: '0-02 vs 1-01' },
        { minute: 28, type: 'Goal', team: 'Team A', runningScore: '1-02 vs 1-01' },
        { minute: 33, type: 'Point', team: 'Team B', runningScore: '1-02 vs 1-02' },
        { minute: 40, type: 'Point', team: 'Team A', runningScore: '1-03 vs 1-02' },
        { minute: 45, type: 'Point', team: 'Team A', runningScore: '1-04 vs 1-02' },
        { minute: 50, type: 'Goal', team: 'Team B', runningScore: '1-04 vs 2-02' },
        { minute: 52, type: 'Point', team: 'Team B', runningScore: '1-04 vs 2-03' },
        { minute: 54, type: 'Point', team: 'Team B', runningScore: '1-04 vs 2-04' },
        { minute: 56, type: 'Point', team: 'Team B', runningScore: '1-04 vs 2-05' },
        { minute: 57, type: 'Goal', team: 'Team A', runningScore: '2-04 vs 2-05' },
        { minute: 59, type: 'Point', team: 'Team A', runningScore: '2-05 vs 2-05' },
        { minute: 61, type: 'Point', team: 'Team A', runningScore: '2-06 vs 2-05' }
      ]
    },
    {
      id: 'match-4',
      team_a_name: 'Ballygunner',
      team_b_name: 'ms',
      team_a_goals: 3,
      team_a_points: 0,
      team_b_goals: 2,
      team_b_points: 2,
      team_a_color: '#EF4444',
      team_b_color: '#D97706',
      match_date: makeTimestamp(28),
      status: 'Final',
      score_events: [
        { minute: 12, type: 'Goal', team: 'Team A', runningScore: '1-00 vs 0-00' },
        { minute: 22, type: 'Goal', team: 'Team B', runningScore: '1-00 vs 1-00' },
        { minute: 31, type: 'Point', team: 'Team B', runningScore: '1-00 vs 1-01' },
        { minute: 44, type: 'Goal', team: 'Team A', runningScore: '2-00 vs 1-01' },
        { minute: 51, type: 'Goal', team: 'Team B', runningScore: '2-00 vs 2-01' },
        { minute: 55, type: 'Point', team: 'Team B', runningScore: '2-00 vs 2-02' },
        { minute: 59, type: 'Goal', team: 'Team A', runningScore: '3-00 vs 2-02' }
      ]
    }
  ];
}

// Run Firestore auto-seeding logic
export async function seedFirestoreIfNeeded() {
  if (!isFirebaseConfigured || db instanceof MockFirestore) return;

  try {
    const querySnapshot = await getDocs(collection(db, 'matches'));
    if (querySnapshot.empty) {
      console.log('Firestore is empty. Seeding historical matches...');
      const seedMatches = getSeedMatches();
      for (const match of seedMatches) {
        // Map native Date to firestore Timestamp
        const matchData = {
          ...match,
          match_date: Timestamp.fromMillis(match.match_date.seconds * 1000)
        };
        await setDoc(doc(db, 'matches', match.id), matchData);
      }
      console.log('Seeding finished successfully.');
    }
  } catch (error) {
    console.error('Failed to seed Firestore:', error);
  }
}

// Export dependencies and flags
export { db, auth, isFirebaseConfigured };
