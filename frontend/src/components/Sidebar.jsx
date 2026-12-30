import React, { useEffect, useState } from 'react';
import { FaWhatsapp, FaUserCircle, FaCog } from 'react-icons/fa';
import { MdRadioButtonChecked } from 'react-icons/md';
import { useLocation, Link } from 'react-router-dom';
import useThemeStore from '../store/useThemeStore';
import useUserStore from '../store/useUserStore';
import useLayoutStore from '../store/layoutStore';
import { motion } from 'framer-motion';
export const Sidebar = () => {
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const { theme, setTheme } = useThemeStore();
  const { user } = useUserStore();
  const { activeTab, setActiveTab, selectedContact } = useLayoutStore();

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (location.pathname === '/') {
      setActiveTab('chats');
    } else if (location.pathname === '/status') {
      setActiveTab('status');
    } else if (location.pathname === '/user-profile') {
      setActiveTab('profile');
    } else if (location.pathname === '/setting') {
      setActiveTab('setting');
    }
  }, [location, setActiveTab]);

  if (isMobile && selectedContact) {
    return null;
  }

  const SidebarContent = (
    <>
      <Link
        to="/"
        className={`${isMobile ? '' : 'mb-8'}
          ${activeTab === 'chats' && 'rounded-full bg-gray-300 p-2 shadow-sm'}
          focus:outline-none`}
      >
        <FaWhatsapp
          className={`h-6 w-6
            ${activeTab === 'chats' ? (theme === 'dark' ? 'text-gray-800' : '') : theme === 'dark' ? 'text-gray-300' : 'text-gray-800'}`}
        />
      </Link>

      <Link
        to="/status"
        className={`${isMobile ? '' : 'mb-8'}
          ${activeTab === 'status' && 'rounded-full bg-gray-300 p-2 shadow-sm'}
          focus:outline-none`}
      >
        <MdRadioButtonChecked
          className={`h-6 w-6
            ${activeTab === 'status' ? (theme === 'dark' ? 'text-gray-800' : '') : theme === 'dark' ? 'text-gray-300' : 'text-gray-800'}`}
        />
      </Link>
      {!isMobile && <div className="grow" />}

      <Link
        to="/user-profile"
        className={`${isMobile ? '' : 'mb-8'}
          ${activeTab === 'profile' && 'rounded-full bg-gray-300 p-2 shadow-sm'}
          focus:outline-none`}
      >
        {user?.profilePicture ? (
          <img
            src={user?.profilePicture}
            alt="user"
            className="h-6 w-6 rounded-full"
          />
        ) : (
          <FaUserCircle
            className={`h-6 w-6
              ${activeTab === 'profile' ? (theme === 'dark' ? 'text-gray-800' : '') : theme === 'dark' ? 'text-gray-300' : 'text-gray-800'}`}
          />
        )}
      </Link>

      <Link
        to="/setting"
        className={`${isMobile ? '' : 'mb-8'}
          ${activeTab === 'setting' && 'rounded-full bg-gray-300 p-2 shadow-sm'}
          focus:outline-none`}
      >
        <FaCog
          className={`h-6 w-6
            ${activeTab === 'setting' ? (theme === 'dark' ? 'text-gray-800' : '') : theme === 'dark' ? 'text-gray-300' : 'text-gray-800'}`}
        />
      </Link>
    </>
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className={`${isMobile ? 'fixed right-9 bottom-0 left-0 h-16' : 'h-screen w-16 border-r-2'}
        ${
          theme === 'dark'
            ? 'border-gray-600 bg-gray-800'
            : 'border-gray-300 bg-[rgb(239,242,254)]'
        } bg-opacity-90 flex items-center py-4 shadow-lg
        ${isMobile ? 'flex-row justify-around' : 'flex-col justify-between'}`}
    >
      {SidebarContent}
    </motion.div>
  );
};
