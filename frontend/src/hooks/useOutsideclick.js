import { useEffect, useRef } from 'react';

const useOutsideclick = (ref, callback) => {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    const handleoutsideclick = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        callbackRef.current();
      }
    };

    document.addEventListener('mousedown', handleoutsideclick);
    return () => {
      document.removeEventListener('mousedown', handleoutsideclick);
    };
  }, [ref]);
};
export default useOutsideclick;
