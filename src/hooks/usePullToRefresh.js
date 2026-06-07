import { useState, useEffect, useRef } from 'react';

export default function usePullToRefresh(onRefresh, threshold = 80) {
  const [pulling, setPulling] = useState(false);
  const [pullY, setPullY] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  
  const startY = useRef(0);
  const currentY = useRef(0);
  const active = useRef(false);

  useEffect(() => {
    const handleTouchStart = (e) => {
      // Only trigger if at the top of the page
      if (window.scrollY === 0 && !refreshing) {
        startY.current = e.touches[0].screenY;
        active.current = true;
      }
    };

    const handleTouchMove = (e) => {
      if (!active.current) return;
      currentY.current = e.touches[0].screenY;
      
      const diff = currentY.current - startY.current;
      
      // Only trigger if pulling down
      if (diff > 0) {
        setPulling(true);
        // Apply friction to the pull movement
        const friction = 0.4;
        const calculatedY = Math.min(diff * friction, threshold * 1.5);
        setPullY(calculatedY);
        
        // Prevent default browser refresh/scroll behavior when pulling
        if (e.cancelable) {
          e.preventDefault();
        }
      }
    };

    const handleTouchEnd = async () => {
      if (!active.current) return;
      active.current = false;
      setPulling(false);

      if (pullY >= threshold) {
        setRefreshing(true);
        setPullY(threshold);
        try {
          await onRefresh();
        } catch (error) {
          console.error("Refresh failed:", error);
        } finally {
          setRefreshing(false);
          setPullY(0);
        }
      } else {
        setPullY(0);
      }
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [pullY, refreshing, onRefresh, threshold]);

  return { pulling, pullY, refreshing };
}
