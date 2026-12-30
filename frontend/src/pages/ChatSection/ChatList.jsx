import React, { useState } from 'react';
import useLayoutStore from '../../store/layoutStore';
import useThemeStore from '../../store/useThemeStore';
import useUserStore from '../../store/useUserStore';
import { FaPlus, FaSearch } from 'react-icons/fa';
import { motion } from 'framer-motion';
import formatTimestamp from '../../pages/../utils/formatTime';

export const ChatList = ({ contacts }) => {
  const setSelectedContact = useLayoutStore(
    (state) => state.setSelectedContact
  );

  const selectedContact = useLayoutStore((state) => state.selectedContact);
  const { theme } = useThemeStore();
  const { user } = useUserStore();
  const [searchTerms, setSearchTerms] = useState('');
  const filteredContacts = contacts?.filter((contact) =>
    contact?.username?.toLowerCase().includes(searchTerms.toLowerCase())
  );

  return (
    <div
      className={`h-screen w-full border-r ${
        theme === 'dark'
          ? 'border-gray-600 bg-[rgb(17,27,33)]'
          : 'border-gray-200 bg-white'
        }`}
    >
      <div
        className={`flex justify-between p-4
          ${theme === 'dark' ? 'text-white' : 'text-gray-800'}`}
      >
        <h2 className="text-xl font-semibold">Chats</h2>
        <button
          className="rounded-full bg-green-500 p-2 text-white transition-colors
            hover:bg-green-600"
        >
          <FaPlus />
        </button>
      </div>
      <div className="p-2">
        <div className="relative">
          <FaSearch
            className={`absolute top-1/2 left-3 -translate-y-1/2 transform
              ${theme === 'dark' ? 'text-gray-400' : 'text-gray-800'}`}
          />
          <input
            type="text"
            placeholder="Search or Start new Chat"
            className={`w-full rounded-lg border py-2 pr-4 pl-10 focus:ring-2
              focus:ring-green-500 focus:outline-none ${
                theme === 'dark'
                  ? `border-gray-700 bg-gray-800 text-white
                    placeholder-gray-500`
                  : `border-gray-200 bg-gray-100 text-black
                    placeholder-gray-400`
              }`}
            value={searchTerms}
            onChange={(e) => setSearchTerms(e.target.value)}
          />
        </div>
      </div>

      <div className="h-[calc(100vh-120px)] overflow-y-auto">
        {filteredContacts.map((contact) => {
          return (
            <motion.div
              key={contact?._id}
              onClick={() => {
                setSelectedContact(contact);
              }}
              className={`flex cursor-pointer items-center p-3
              ${theme === 'dark' ? (selectedContact?._id === contact?._id ? 'bg-gray-700' : 'hover:bg-gray-800') : selectedContact?._id === contact?._id ? 'bg-gray-200' : 'hover:bg-gray-100'}`}
            >
              <img
                src={contact?.profilePicture}
                alt={contact?.username}
                className="h-12 w-12 rounded-full"
              />

              <div className="ml-3 flex-1">
                <div className="flex items-baseline justify-between">
                  <h2
                    className={`font-semibold
                    ${theme === 'dark' ? 'text-white ' : 'text-black'}`}
                  >
                    {contact?.username}
                  </h2>
                  {contact?.conversation && (
                    <span
                      className={`text-xs
                      ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}
                    >
                      {formatTimestamp(
                        contact?.conversation?.lastMessage?.createdAt
                      )}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline justify-between">
                  <p
                    className={`text-sm
                    ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}
                    truncate`}
                  >
                    {contact?.conversation?.lastMessage?.content}
                  </p>
                  {contact?.conversation &&
                    contact?.conversation?.unreadCount > 0 &&
                    contact?.conversation?.lastMessage?.receiver ===
                      user?._id && (
                      <p
                        className={`flex h-6 w-6 items-center justify-center
                        bg-yellow-500 text-sm font-semibold
                        ${theme === 'dark' ? 'text-gray-800' : 'text-gray-500'}
                        rounded-full`}
                      >
                        {contact?.conversation?.unreadCount}
                      </p>
                    )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
