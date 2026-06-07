import { 
  db, 
  auth, 
  isFirebaseConfigured, 
  seedFirestoreIfNeeded 
} from '../lib/firebase';
import { 
  collection, 
  doc, 
  getDocs, 
  getDoc,
  addDoc, 
  setDoc,
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  limit, 
  onSnapshot 
} from 'firebase/firestore';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail, 
  deleteUser,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';

// Helper to normalize any format of match_date to an ISO string
function normalizeMatchDate(match_date) {
  if (!match_date) return new Date().toISOString();
  if (typeof match_date === 'string') return match_date;
  if (match_date instanceof Date) return match_date.toISOString();
  if (typeof match_date.toDate === 'function') {
    return match_date.toDate().toISOString();
  }
  if (typeof match_date.seconds === 'number') {
    return new Date(match_date.seconds * 1000).toISOString();
  }
  if (match_date && typeof match_date === 'object' && 'seconds' in match_date) {
    return new Date(match_date.seconds * 1000).toISOString();
  }
  const parsed = new Date(match_date);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }
  return new Date().toISOString();
}

// Helper to convert Firebase Timestamps to ISO Strings or Dates for React Components
function formatFirestoreDoc(docSnap) {
  if (!docSnap.exists()) return null;
  const data = docSnap.data();
  return {
    id: docSnap.id,
    ...data,
    match_date: normalizeMatchDate(data.match_date)
  };
}

// Call seeding on startup
if (isFirebaseConfigured && !(db.constructor.name === 'MockFirestore')) {
  seedFirestoreIfNeeded();
}

export const baseClient = {
  entities: {
    Match: {
      list: async (sortBy = '-match_date', limitCount = 100) => {
        // Mock fallback
        if (!isFirebaseConfigured || db.constructor.name === 'MockFirestore') {
          let list = db.getMatches();
          // Sort by match_date (newest first if -)
          list.sort((a, b) => {
            const dateA = new Date(normalizeMatchDate(a.match_date));
            const dateB = new Date(normalizeMatchDate(b.match_date));
            return sortBy.startsWith('-') ? dateB - dateA : dateA - dateB;
          });
          
          return list.slice(0, limitCount).map(m => ({
            ...m,
            match_date: normalizeMatchDate(m.match_date)
          }));
        }

        // Native Firebase
        try {
          const colRef = collection(db, 'matches');
          const isDesc = sortBy.startsWith('-');
          const field = isDesc ? sortBy.slice(1) : sortBy;
          const q = query(colRef, orderBy(field, isDesc ? 'desc' : 'asc'), limit(limitCount));
          const snap = await getDocs(q);
          return snap.docs.map(doc => formatFirestoreDoc(doc));
        } catch (error) {
          console.error("Firestore Match.list error:", error);
          return [];
        }
      },

      filter: async ({ id }) => {
        if (!isFirebaseConfigured || db.constructor.name === 'MockFirestore') {
          const match = db.getMatches().find(m => m.id === id);
          if (match) {
            return [{
              ...match,
              match_date: normalizeMatchDate(match.match_date)
            }];
          }
          return [];
        }

        try {
          const docRef = doc(db, 'matches', id);
          const snap = await getDoc(docRef);
          const formatted = formatFirestoreDoc(snap);
          return formatted ? [formatted] : [];
        } catch (error) {
          console.error("Firestore Match.filter error:", error);
          return [];
        }
      },

      create: async (data) => {
        const currentUser = auth.currentUser;
        const docData = {
          ...data,
          creator_uid: currentUser ? currentUser.uid : null,
          match_date: data.match_date ? new Date(data.match_date) : new Date(),
          score_events: data.score_events || []
        };

        if (!isFirebaseConfigured || db.constructor.name === 'MockFirestore') {
          const newId = 'match-' + Math.random().toString(36).substr(2, 9);
          const newMatch = { 
            id: newId, 
            ...docData,
            match_date: docData.match_date.toISOString() 
          };
          const current = db.getMatches();
          db.saveMatches([newMatch, ...current]);
          return newMatch;
        }

        // Native Firebase
        const colRef = collection(db, 'matches');
        const docRef = await addDoc(colRef, docData);
        return { 
          id: docRef.id, 
          ...docData,
          match_date: docData.match_date.toISOString() 
        };
      },

      update: async (id, data) => {
        const updateData = { ...data };
        if (data.match_date) {
          updateData.match_date = new Date(data.match_date);
        }

        if (!isFirebaseConfigured || db.constructor.name === 'MockFirestore') {
          const current = db.getMatches();
          const updated = current.map(m => {
            if (m.id === id) {
              const merged = { ...m, ...updateData };
              if (updateData.match_date instanceof Date) {
                merged.match_date = updateData.match_date.toISOString();
              }
              return merged;
            }
            return m;
          });
          db.saveMatches(updated);
          return { 
            id, 
            ...updateData,
            match_date: updateData.match_date ? updateData.match_date.toISOString() : undefined 
          };
        }

        const docRef = doc(db, 'matches', id);
        await updateDoc(docRef, updateData);
        return { 
          id, 
          ...updateData,
          match_date: updateData.match_date ? updateData.match_date.toISOString() : undefined 
        };
      },

      delete: async (id) => {
        if (!isFirebaseConfigured || db.constructor.name === 'MockFirestore') {
          const current = db.getMatches();
          const filtered = current.filter(m => m.id !== id);
          db.saveMatches(filtered);
          return true;
        }

        const docRef = doc(db, 'matches', id);
        await deleteDoc(docRef);
        return true;
      },

      subscribe: (callback) => {
        if (!isFirebaseConfigured || db.constructor.name === 'MockFirestore') {
          const listener = {
            collection: 'matches',
            callback: (matches) => {
              // Trigger a synthetic event that mimics real-time updates
              // Finding the recently modified match or triggering update
              matches.forEach(m => {
                callback({
                  id: m.id,
                  type: 'update',
                  data: {
                    ...m,
                    match_date: normalizeMatchDate(m.match_date)
                  }
                });
              });
            }
          };
          db.listeners.push(listener);
          return () => {
            db.listeners = db.listeners.filter(l => l !== listener);
          };
        }

        // Native Firebase real-time subscription for individual match views
        // Note: subscribe expects a general listener. We can listen to the full matches collection and fire events
        const q = collection(db, 'matches');
        return onSnapshot(q, (snapshot) => {
          snapshot.docChanges().forEach((change) => {
            const formatted = formatFirestoreDoc(change.doc);
            callback({
              id: change.doc.id,
              type: change.type, // 'added', 'modified', or 'removed'
              data: formatted
            });
          });
        });
      }
    }
  },

  auth: {
    me: async () => {
      if (!isFirebaseConfigured || auth.constructor.name === 'MockAuth') {
        return auth.currentUser;
      }
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) return null;

      // Get profile default team and subscription history from Firestore
      try {
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        const userData = userDoc.exists() ? userDoc.data() : {};
        const defaultTeam = userData.default_team || 'Ballygunner';
        return {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          default_team: defaultTeam,
          subscribed_matches: userData.subscribed_matches || [],
          watched_history: userData.watched_history || [],
          hidden_matches: userData.hidden_matches || []
        };
      } catch (e) {
        return {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          default_team: 'Ballygunner',
          subscribed_matches: [],
          watched_history: [],
          hidden_matches: []
        };
      }
    },

    login: async (email, password) => {
      if (!isFirebaseConfigured || auth.constructor.name === 'MockAuth') {
        return auth.signInWithEmailAndPassword(email, password);
      }
      return signInWithEmailAndPassword(auth, email, password);
    },

    loginWithGoogle: async () => {
      if (!isFirebaseConfigured || auth.constructor.name === 'MockAuth') {
        const mockEmail = 'google-user-' + Math.random().toString(36).substr(2, 5) + '@gmail.com';
        const mockUser = {
          uid: 'google-mock-' + Math.random().toString(36).substr(2, 9),
          email: mockEmail,
          default_team: 'Ballygunner',
          subscribed_matches: [],
          watched_history: [],
          hidden_matches: []
        };
        
        auth.currentUser = mockUser;
        localStorage.setItem('gaa_current_user', JSON.stringify(mockUser));
        auth.notifyListeners();
        return { user: mockUser };
      }

      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      
      try {
        const userDocRef = doc(db, 'users', userCredential.user.uid);
        const userDoc = await getDoc(userDocRef);
        if (!userDoc.exists()) {
          await setDoc(userDocRef, {
            uid: userCredential.user.uid,
            email: userCredential.user.email,
            default_team: 'Ballygunner',
            subscribed_matches: [],
            watched_history: [],
            hidden_matches: []
          });
        }
      } catch (e) {
        console.warn("Could not check/create user doc in Firestore:", e);
      }
      
      return userCredential;
    },

    register: async (email, password, defaultTeam = 'Ballygunner') => {
      if (!isFirebaseConfigured || auth.constructor.name === 'MockAuth') {
        const res = await auth.createUserWithEmailAndPassword(email, password);
        // Save default team to mock store
        const users = JSON.parse(localStorage.getItem('gaa_users') || '{}');
        if (users[email]) {
          users[email].default_team = defaultTeam;
          users[email].subscribed_matches = [];
          users[email].watched_history = [];
          users[email].hidden_matches = [];
          localStorage.setItem('gaa_users', JSON.stringify(users));
        }
        return res;
      }

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      // Create user document in firestore
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        uid: userCredential.user.uid,
        email,
        default_team: defaultTeam,
        subscribed_matches: [],
        watched_history: [],
        hidden_matches: []
      });
      return userCredential;
    },

    logout: async () => {
      if (!isFirebaseConfigured || auth.constructor.name === 'MockAuth') {
        return auth.signOut();
      }
      return signOut(auth);
    },

    forgotPassword: async (email) => {
      if (!isFirebaseConfigured || auth.constructor.name === 'MockAuth') {
        return auth.sendPasswordResetEmail(email);
      }
      return sendPasswordResetEmail(auth, email);
    },

    deleteAccount: async () => {
      if (!isFirebaseConfigured || auth.constructor.name === 'MockAuth') {
        return auth.deleteCurrentUser();
      }
      const user = auth.currentUser;
      if (user) {
        // Delete user doc from firestore
        try {
          await deleteDoc(doc(db, 'users', user.uid));
        } catch (e) {
          console.warn("Could not delete user collection document:", e);
        }
        return deleteUser(user);
      }
    },

    subscribeToMatch: async (matchId) => {
      if (!isFirebaseConfigured || auth.constructor.name === 'MockAuth') {
        const currentUser = auth.currentUser;
        if (!currentUser) throw new Error("User not authenticated");
        
        const subs = currentUser.subscribed_matches || [];
        if (!subs.includes(matchId)) {
          auth.currentUser = {
            ...currentUser,
            subscribed_matches: [...subs, matchId]
          };
          localStorage.setItem('gaa_current_user', JSON.stringify(auth.currentUser));
          
          const users = JSON.parse(localStorage.getItem('gaa_users') || '{}');
          if (users[currentUser.email]) {
            users[currentUser.email].subscribed_matches = auth.currentUser.subscribed_matches;
            localStorage.setItem('gaa_users', JSON.stringify(users));
          }
          auth.notifyListeners();
        }
        return true;
      }

      const user = auth.currentUser;
      if (!user) throw new Error("User not authenticated");
      const userDocRef = doc(db, 'users', user.uid);
      try {
        const userDoc = await getDoc(userDocRef);
        const data = userDoc.exists() ? userDoc.data() : {};
        const subs = data.subscribed_matches || [];
        if (!subs.includes(matchId)) {
          await updateDoc(userDocRef, {
            subscribed_matches: [...subs, matchId]
          });
        }
      } catch (e) {
        console.error("Firebase subscribeToMatch error:", e);
      }
      return true;
    },

    unsubscribeFromMatch: async (matchId) => {
      if (!isFirebaseConfigured || auth.constructor.name === 'MockAuth') {
        const currentUser = auth.currentUser;
        if (!currentUser) throw new Error("User not authenticated");
        
        const subs = currentUser.subscribed_matches || [];
        auth.currentUser = {
          ...currentUser,
          subscribed_matches: subs.filter(id => id !== matchId)
        };
        localStorage.setItem('gaa_current_user', JSON.stringify(auth.currentUser));
        
        const users = JSON.parse(localStorage.getItem('gaa_users') || '{}');
        if (users[currentUser.email]) {
          users[currentUser.email].subscribed_matches = auth.currentUser.subscribed_matches;
          localStorage.setItem('gaa_users', JSON.stringify(users));
        }
        auth.notifyListeners();
        return true;
      }

      const user = auth.currentUser;
      if (!user) throw new Error("User not authenticated");
      const userDocRef = doc(db, 'users', user.uid);
      try {
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const subs = userDoc.data().subscribed_matches || [];
          await updateDoc(userDocRef, {
            subscribed_matches: subs.filter(id => id !== matchId)
          });
        }
      } catch (e) {
        console.error("Firebase unsubscribeFromMatch error:", e);
      }
      return true;
    },

    addToWatchedHistory: async (matchId) => {
      if (!isFirebaseConfigured || auth.constructor.name === 'MockAuth') {
        const currentUser = auth.currentUser;
        if (!currentUser) throw new Error("User not authenticated");
        
        const subs = currentUser.subscribed_matches || [];
        const history = currentUser.watched_history || [];
        
        auth.currentUser = {
          ...currentUser,
          subscribed_matches: subs.filter(id => id !== matchId),
          watched_history: history.includes(matchId) ? history : [...history, matchId]
        };
        
        localStorage.setItem('gaa_current_user', JSON.stringify(auth.currentUser));
        
        const users = JSON.parse(localStorage.getItem('gaa_users') || '{}');
        if (users[currentUser.email]) {
          users[currentUser.email].subscribed_matches = auth.currentUser.subscribed_matches;
          users[currentUser.email].watched_history = auth.currentUser.watched_history;
          localStorage.setItem('gaa_users', JSON.stringify(users));
        }
        auth.notifyListeners();
        return true;
      }

      const user = auth.currentUser;
      if (!user) throw new Error("User not authenticated");
      const userDocRef = doc(db, 'users', user.uid);
      try {
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const data = userDoc.data();
          const subs = data.subscribed_matches || [];
          const history = data.watched_history || [];
          
          const updateData = {
            subscribed_matches: subs.filter(id => id !== matchId)
          };
          if (!history.includes(matchId)) {
            updateData.watched_history = [...history, matchId];
          }
          await updateDoc(userDocRef, updateData);
        }
      } catch (e) {
        console.error("Firebase addToWatchedHistory error:", e);
      }
      return true;
    },

    removeFromWatchedHistory: async (matchId) => {
      if (!isFirebaseConfigured || auth.constructor.name === 'MockAuth') {
        const currentUser = auth.currentUser;
        if (!currentUser) throw new Error("User not authenticated");
        
        const history = currentUser.watched_history || [];
        currentUser.watched_history = history.filter(id => id !== matchId);
        
        localStorage.setItem('gaa_current_user', JSON.stringify(currentUser));
        
        const users = JSON.parse(localStorage.getItem('gaa_users') || '{}');
        if (users[currentUser.email]) {
          users[currentUser.email].watched_history = currentUser.watched_history;
          localStorage.setItem('gaa_users', JSON.stringify(users));
        }
        auth.notifyListeners();
        return true;
      }

      const user = auth.currentUser;
      if (!user) throw new Error("User not authenticated");
      const userDocRef = doc(db, 'users', user.uid);
      try {
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const data = userDoc.data();
          const history = data.watched_history || [];
          await updateDoc(userDocRef, {
            watched_history: history.filter(id => id !== matchId)
          });
        }
      } catch (e) {
        console.error("Firebase removeFromWatchedHistory error:", e);
      }
      return true;
    },

    hideMatch: async (matchId) => {
      if (!isFirebaseConfigured || auth.constructor.name === 'MockAuth') {
        const currentUser = auth.currentUser;
        if (!currentUser) throw new Error("User not authenticated");
        
        const hidden = currentUser.hidden_matches || [];
        if (!hidden.includes(matchId)) {
          currentUser.hidden_matches = [...hidden, matchId];
          localStorage.setItem('gaa_current_user', JSON.stringify(currentUser));
          
          const users = JSON.parse(localStorage.getItem('gaa_users') || '{}');
          if (users[currentUser.email]) {
            users[currentUser.email].hidden_matches = currentUser.hidden_matches;
            localStorage.setItem('gaa_users', JSON.stringify(users));
          }
          auth.notifyListeners();
        }
        return true;
      }

      const user = auth.currentUser;
      if (!user) throw new Error("User not authenticated");
      const userDocRef = doc(db, 'users', user.uid);
      try {
        const userDoc = await getDoc(userDocRef);
        const data = userDoc.exists() ? userDoc.data() : {};
        const hidden = data.hidden_matches || [];
        if (!hidden.includes(matchId)) {
          await updateDoc(userDocRef, {
            hidden_matches: [...hidden, matchId]
          });
        }
      } catch (e) {
        console.error("Firebase hideMatch error:", e);
      }
      return true;
    },

    onAuthStateChanged: (callback) => {
      if (!isFirebaseConfigured || auth.constructor.name === 'MockAuth') {
        return auth.onAuthStateChanged(callback);
      }
      let userDocUnsubscribe = null;
      const authUnsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
        if (userDocUnsubscribe) {
          userDocUnsubscribe();
          userDocUnsubscribe = null;
        }
        if (!firebaseUser) {
          callback(null);
          return;
        }
        try {
          // Listen to user document in real time
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          userDocUnsubscribe = onSnapshot(userDocRef, (snap) => {
            const userData = snap.exists() ? snap.data() : {};
            const defaultTeam = userData.default_team || 'Ballygunner';
            callback({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              default_team: defaultTeam,
              subscribed_matches: userData.subscribed_matches || [],
              watched_history: userData.watched_history || [],
              hidden_matches: userData.hidden_matches || []
            });
          }, (err) => {
            console.warn("Error in user doc real-time listener:", err);
            callback({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              default_team: 'Ballygunner',
              subscribed_matches: [],
              watched_history: [],
              hidden_matches: []
            });
          });
        } catch (e) {
          console.error("Failed to initialize user doc snapshot listener:", e);
          callback({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            default_team: 'Ballygunner',
            subscribed_matches: [],
            watched_history: [],
            hidden_matches: []
          });
        }
      });

      return () => {
        if (userDocUnsubscribe) userDocUnsubscribe();
        authUnsubscribe();
      };
    }
  }
};

// Aliasing baseClient as base44 to match reference components
export { baseClient as base44 };
