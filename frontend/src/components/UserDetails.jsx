import React, { useEffect, useState } from 'react';
import useUserStore from '../store/useUserStore';
import useThemeStore from '../store/useThemeStore';
import { updateUserProfile } from '../services/user.service';
import { toast } from 'react-toastify';
import { motion } from 'framer-motion';
import { Layout } from './Layout';
import { FaCamera, FaCheck, FaPencilAlt, FaSmile } from 'react-icons/fa';
import { MdCancel } from 'react-icons/md';
import EmojiPicker from 'emoji-picker-react';

const UserDetails = () => {
  const [name, setName] = useState('');
  const [about, setAbout] = useState('');
  const [profilePicture, setProfilePicture] = useState(null);
  const [preview, setPreview] = useState(null);

  const [isEditingName, setISEditingName] = useState(false);
  const [isEditingAbout, setISEditingAbout] = useState(false);
  const [showNameEmoji, setShowNameEmoji] = useState(false);
  const [showAboutEmoji, setShowAboutEmoji] = useState(false);
  const [loading, setLoading] = useState(false);

  const { user, setUser } = useUserStore();
  const { theme } = useThemeStore();

  useEffect(() => {
    if (user) {
      setName(user.username || '');
      setAbout(user.about || '');
    }
  }, [user]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfilePicture(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async (field) => {
    try {
      const formData = new FormData();
      setLoading(true);

      if (field === 'name') {
        formData.append('username', name);
        setISEditingName(false);
        setShowNameEmoji(false);
      } else if (field === 'about') {
        formData.append('about', about);
        setISEditingAbout(false);
        setShowAboutEmoji(false);
      }

      if (profilePicture && field === 'profile') {
        formData.append('media', profilePicture);
      }

      const updated = await updateUserProfile(formData);
      setUser(updated?.data);
      setProfilePicture(null);
      setPreview(null);
      toast.success('Profile Updated');
      setLoading(false);
    } catch (error) {
      console.error(error);
      toast.error('failed to update profile');
    }
  };

  const handleEmojiSelect = (emoji, field) => {
    if (field === 'name') {
      setName((prev) => prev + emoji.emoji);
      setShowNameEmoji(false);
    } else {
      setAbout((prev) => prev + emoji.emoji);
      setShowAboutEmoji(false);
    }
  };

  return (
    <Layout>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className={`flex min-h-screen w-full border-r ${
          theme === 'dark'
            ? 'border-gray-600 bg-[rgb(17,27,33)] text-white'
            : 'border-gray-200 bg-gray-100 text-black'
          }`}
      >
        <div className="w-full rounded-lg p-6">
          <div className="mb-6 flex items-center">
            <h1 className="text-2xl font-bold">Profile</h1>
          </div>

          <div className="space-y-6">
            <div className="flex flex-col items-center">
              <div className="group relative">
                <img
                  src={preview || user?.profilePicture}
                  alt="Profile Picture"
                  className="mb-2 h-52 w-52 rounded-full object-cover"
                />

                <label
                  htmlFor="profileUpload"
                  className="bg-opacity-50 absolute inset-0 flex cursor-pointer
                    items-center justify-center rounded-full bg-black opacity-0
                    transition-opacity group-hover:opacity-100"
                >
                  <div className="text-center text-white">
                    <FaCamera className="mx-auto mb-2 h-8 w-8" />
                    <span className="text-sm">Change</span>
                  </div>
                  <input
                    type="file"
                    id="profileUpload"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {preview && (
              <div className="mt-4 flex justify-center gap-4">
                <button
                  onClick={() => {
                    handleSave('profile');
                  }}

                  className="rounded bg-green-600 px-4 py-2 text-white
                    hover:bg-green-700"
                >
                  {loading ? 'Saving...' : 'Change'}
                </button>

                <button
                  onClick={() => {
                    setProfilePicture(null);
                    setPreview(null);
                  }}

                  className="rounded bg-gray-400 px-4 py-2 text-white
                    hover:bg-gray-500"
                >
                  Discard
                </button>
              </div>
            )}

            <div
              className={`relative p-4
                ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} rounded-lg
                shadow-sm`}
            >
              <label
                htmlFor="name"
                className="mb-1 block text-start text-sm font-medium
                  text-gray-500"
              >
                Your Name
              </label>

              <div className="flex items-center">
                {isEditingName ? (
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                    }}
                    className={`w-full rounded-md border px-3 py-2 focus:ring-2
                      focus:ring-green-500 focus:outline-none
                      ${theme === 'dark' ? 'bg-gray-700 text-white' : 'bg-white text-black'}`}
                  />
                ) : (
                  <span className="w-full px-3 py-2">
                    {user?.username || name}
                  </span>
                )}

                {isEditingName ? (
                  <>
                    <button
                      onClick={() => handleSave('name')}
                      className="ml-2 focus:outline-none"
                    >
                      <FaCheck className="h-5 w-5 text-green-500" />
                    </button>

                    <button
                      onClick={() => setShowNameEmoji(!showNameEmoji)}
                      className="ml-2 focus:outline-none"
                    >
                      <FaSmile className="h-5 w-5 text-yellow-500" />
                    </button>

                    <button
                      onClick={() => {
                        setISEditingName(false);
                        setShowNameEmoji(false);
                      }}
                      className="ml-2 focus:outline-none"
                    >
                      <MdCancel className="h-5 w-5 text-gray-500" />
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setISEditingName(!isEditingName)}
                    className="ml-2 focus:outline-none"
                  >
                    <FaPencilAlt className="h-5 w-5 text-gray-500" />
                  </button>
                )}
              </div>

              {showNameEmoji && (
                <div className="absolute -top-80 z-10">
                  <EmojiPicker
                    onEmojiClick={(emoji) => handleEmojiSelect(emoji, 'name')}
                  />
                </div>
              )}
            </div>

            <div
              className={`relative p-4
                ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} rounded-lg
                shadow-sm`}
            >
              <label
                htmlFor="name"
                className="mb-1 block text-start text-sm font-medium
                  text-gray-500"
              >
                About
              </label>

              <div className="flex items-center">
                {isEditingAbout ? (
                  <input
                    id="about"
                    type="text"
                    value={about}
                    onChange={(e) => {
                      setAbout(e.target.value);
                    }}
                    className={`w-full rounded-md border px-3 py-2 focus:ring-2
                      focus:ring-green-500 focus:outline-none
                      ${theme === 'dark' ? 'bg-gray-700 text-white' : 'bg-white text-black'}`}
                  />
                ) : (
                  <span className="w-full px-3 py-2">
                    {user?.about || about}
                  </span>
                )}

                {isEditingAbout ? (
                  <>
                    <button
                      onClick={() => handleSave('about')}
                      className="ml-2 focus:outline-none"
                    >
                      <FaCheck className="h-5 w-5 text-green-500" />
                    </button>

                    <button
                      onClick={() => setShowAboutEmoji(!showAboutEmoji)}
                      className="ml-2 focus:outline-none"
                    >
                      <FaSmile className="h-5 w-5 text-yellow-500" />
                    </button>

                    <button
                      onClick={() => {
                        setISEditingAbout(false);
                        setShowAboutEmoji(false);
                      }}
                      className="ml-2 focus:outline-none"
                    >
                      <MdCancel className="h-5 w-5 text-gray-500" />
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setISEditingAbout(!isEditingAbout)}
                    className="ml-2 focus:outline-none"
                  >
                    <FaPencilAlt className="h-5 w-5 text-gray-500" />
                  </button>
                )}
              </div>

              {showAboutEmoji && (
                <div className="absolute -top-80 z-10">
                  <EmojiPicker
                    onEmojiClick={(emoji) => handleEmojiSelect(emoji, 'about')}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </Layout>
  );
};

export default UserDetails;
