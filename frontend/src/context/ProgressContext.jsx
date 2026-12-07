import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import api from '../api/axios';

const ProgressContext = createContext();

export const useProgress = () => useContext(ProgressContext);

export const ProgressProvider = ({ children }) => {
  const { user } = useAuth();
  const [activeReport, setActiveReport] = useState(null);

  useEffect(() => {
    // Only student polls for active report
    if (!user || user.role !== 'student') {
      setActiveReport(null);
      return;
    }

    const fetchActiveReport = async () => {
      try {
        const { data } = await api.get('/student/active-report');
        setActiveReport(data || null);
      } catch (err) {
        console.warn('Failed to fetch active report', err);
      }
    };

    fetchActiveReport();
    const interval = setInterval(fetchActiveReport, 3000);
    return () => clearInterval(interval);
  }, [user]);

  return (
    <ProgressContext.Provider value={{ activeReport, setActiveReport }}>
      {children}
    </ProgressContext.Provider>
  );
};
