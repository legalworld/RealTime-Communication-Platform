// ! Global imports
import { useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// ! Local imports
import useLayoutStore from '../store/layoutStore';
import useThemeStore from '../store/useThemeStore';
import { Sidebar } from './Sidebar';
import { ChatWindow } from '../pages/ChatSection/ChatWindow';

export const Layout = ({
  children,
  isThemeDialogOpen,
  toggleThemeDialog,
  isStatusPreviewOpen,
  statusPreviewContent,
}) => {
  const selectedContact = useLayoutStore((state) => state.selectedContact);
  const setSelectedContact = useLayoutStore(
    (state) => state.setSelectedContact
  );
  const location = useLocation();
  const isSettingsPage = location.pathname === '/setting';
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const { theme, setTheme } = useThemeStore();

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div
      className={`h-screen
        ${theme === 'dark' ? 'bg-[#111b21] text-white' : 'bg-gray-100 text-black'}
        relative flex`}
    >
      {!isMobile && <Sidebar />}
      <div
        className={`flex flex-1 overflow-hidden ${isMobile ? 'flex-col' : ''}`}
      >
        <AnimatePresence initial={false}>
          {(!selectedContact || !isMobile) && (
            <motion.div
              key="chatlist"
              initial={{ x: isMobile ? '-100%' : 0 }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween' }}
              className={`h-full w-full shrink-0 md:w-90 ${
                isMobile ? 'pb-16' : ''
              }`}
            >
              {children}
            </motion.div>
          )}

          {(selectedContact || !isMobile) && (
            <motion.div
              key="chatWindow"
              initial={{ x: isMobile ? '-100%' : 0 }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween' }}
              className="h-full min-w-0 flex-1"
            >
              <ChatWindow
                selectedContact={selectedContact}
                setSelectedContact={setSelectedContact}
                isMobile={isMobile}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {isMobile && <Sidebar />}

      {isThemeDialogOpen && (
        <div
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              toggleThemeDialog();
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center
            bg-black/50"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className={`${theme === 'dark' ? 'bg-[#202c33] text-white' : 'bg-white text-black'}
            w-full max-w-sm rounded-lg p-6 shadow-lg`}
          >
            <h2 className="mb-4 text-2xl font-semibold">Choose a Theme</h2>
            <div className="space-y-4">
              <label className="flex cursor-pointer items-center space-x-3">
                <input
                  type="radio"
                  value="light"
                  checked={theme === 'light'}
                  onChange={() => setTheme('light')}
                  className="from-radio text-blue-600"
                />
                <span>Light</span>
              </label>

              <label className="flex cursor-pointer items-center space-x-3">
                <input
                  type="radio"
                  value="dark"
                  checked={theme === 'dark'}
                  onChange={() => setTheme('dark')}
                  className="from-radio text-blue-600"
                />
                <span>Dark</span>
              </label>
            </div>
            <button
              onClick={toggleThemeDialog}
              className="mt-6 w-full rounded bg-blue-500 py-2 text-white
                transition duration-200 hover:bg-blue-600"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* status preview */}

      {isStatusPreviewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center
            bg-black/50"
        >
          {statusPreviewContent}
        </div>
      )}
    </div>
  );
};
