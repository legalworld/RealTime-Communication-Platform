import React, { useEffect, useState, Fragment } from 'react';
import useThemeStore from '../../store/useThemeStore';
import useUserStore from '../../store/useUserStore';
import useStatusStore from '../../store/useStatusStore';
import { Layout } from '../../components/Layout';
import StatusPreview from './StatusPreview';
import { motion } from 'framer-motion';
import { RxCross2 } from 'react-icons/rx';
import { FaCamera, FaEllipsisH, FaPlus } from 'react-icons/fa';
import formatTimeStamp from '../../utils/formatTime';
import StatusList from './StatusList';

export const Status = () => {
  const [previewContact, setPreviewContact] = useState(null);
  const [currentStatusIndex, setCurrentStatusIndex] = useState(0);
  const [showOption, setShowOption] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [filePreview, setFilePreview] = useState(null);

  const { theme } = useThemeStore();
  const { user } = useUserStore();

  // * status store
  const {
    statuses,
    loading,
    error,
    fetchStatuses,
    createStatus,
    viewStatus,
    deleteStatus,
    getStatusViewers,
    getUserStatuses,
    getOtherStatuses,
    clearError,
    reset,
    initializeSocket,
    cleanupSocket,
  } = useStatusStore();

  const userStatuses = getUserStatuses(user?._id);
  const otherStatuses = getOtherStatuses(user?._id);

  useEffect(() => {
    fetchStatuses();
    initializeSocket();
    return () => {
      cleanupSocket();
    };
  }, [user?._id]);

  // * clear the error when the page is mounts
  useEffect(() => {
    return () => clearError();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
        setFilePreview(URL.createObjectURL(file));
      }
    }
  };

  const handleCreateStatus = async () => {
    if (!newStatus.trim() && !selectedFile) return;
    try {
      await createStatus({
        content: newStatus,
        file: selectedFile,
      });

      setNewStatus('');
      setSelectedFile(null);
      setFilePreview(null);
      setShowCreateModal(false);
    } catch (error) {
      console.error('Error creating status', error);
    }
  };

  const handleViewStatus = async (statusId) => {
    try {
      await viewStatus(statusId);
    } catch (error) {
      console.error('Error to view status', error);
    }
  };

  const handleDeleteStatus = async (statusId) => {
    try {
      await deleteStatus(statusId);
      setShowOption(false);
      handlePreviewClose();
    } catch (error) {
      console.error('Error to delete status', error);
    }
  };

  const handlePreviewClose = () => {
    setPreviewContact(null);
    setCurrentStatusIndex(0);
  };

  const handlePreviewNext = () => {
    if (currentStatusIndex < previewContact.statuses.length - 1) {
      setCurrentStatusIndex((prev) => prev + 1);
    } else {
      handlePreviewClose();
    }
  };

  const handlePreviewPrev = () => {
    setCurrentStatusIndex((prev) => Math.max(prev - 1, 0));
  };

  const handleStatusPreview = (contact, statusIndex = 0) => {
    setPreviewContact(contact);
    setCurrentStatusIndex(statusIndex);

    if (contact.statuses[statusIndex]) {
      handleViewStatus(contact.statuses[statusIndex].id);
    }
  };

  return (
    <Layout
      isStatusPreviewOpen={!!previewContact}
      statusPreviewContent={
        previewContact && (
          <StatusPreview
            contact={previewContact}
            currentIndex={currentStatusIndex}
            onClose={handlePreviewClose}
            onNext={handlePreviewNext}
            onPrev={handlePreviewPrev}
            onDelete={handleDeleteStatus}
            theme={theme}
            currentUser={user}
            loading={loading}
          />
        )
      }
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className={`h-full w-full flex-1 border-r ${
          theme === 'dark'
            ? 'border-gray-600 bg-[rgb(12,19,24)] text-white'
            : 'border-gray-200 bg-[#f0f2f5] text-black'
          }`}
      >
        {/* Header */}
        <div
          className={`flex items-center px-4 py-3 ${
            theme === 'dark' ? 'bg-[rgb(17,27,33)]' : 'bg-white'
          }`}
        >
          <h2 className="text-xl font-bold">Status</h2>
        </div>

        {/* Error */}
        {error && (
          <div
            className="mx-3 mt-2 rounded border border-red-400 bg-red-100 px-4
              py-3 text-red-700"
          >
            <span className="block sm:inline">{error}</span>
            <button
              onClick={clearError}
              className="float-right text-red-500 hover:text-red-700"
            >
              <RxCross2 className="h-5 w-5" />
            </button>
          </div>
        )}

        {/* Status List */}
        <div className="h-[calc(100vh-60px)] overflow-y-auto">
          {/* My Status */}
          <div
            className={`flex items-center gap-3 px-3 py-3 shadow-md ${
              theme === 'dark' ? 'bg-[rgb(17,27,33)]' : 'bg-white'
            }`}
          >
            {/* Avatar */}
            <div
              className="relative h-10 w-10 shrink-0 cursor-pointer"
              onClick={() => {
                userStatuses
                  ? handleStatusPreview(userStatuses)
                  : setShowCreateModal(true);
              }}
            >
              <img
                src={user?.profilePicture}
                alt={user?.username}
                className="h-10 w-10 rounded-full object-cover"
              />

              {/* Status Ring */}
              {userStatuses && (
                <svg
                  className="absolute inset-0 h-10 w-10"
                  viewBox="0 0 100 100"
                >
                  {userStatuses.statuses.map((_, index) => {
                    const circumference = 2 * Math.PI * 48;
                    const segmentLength =
                      circumference / userStatuses.statuses.length;
                    const offset = index * segmentLength;

                    return (
                      <circle
                        key={index}
                        cx="50"
                        cy="50"
                        r="48"
                        fill="none"
                        stroke="#25D366"
                        strokeWidth="4"
                        strokeDasharray={`${segmentLength - 5} 5`}
                        strokeDashoffset={-offset}
                        transform={`rotate(-90 50 50)`}
                      />
                    );
                  })}
                </svg>
              )}

              {/* Add Status Button */}
              <button
                className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center
                  justify-center rounded-full bg-[#25D366] text-white"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowCreateModal(true);
                }}
              >
                <FaPlus className="h-2 w-2" />
              </button>
            </div>

            {/* Status Information */}
            <div
              className="flex min-w-0 flex-1 flex-col items-start
                justify-center"
            >
              <p className="font-semibold">My Status</p>

              <p
                className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                }`}
              >
                {userStatuses
                  ? `${userStatuses.statuses.length} status${
                      userStatuses.statuses.length > 1 ? 'es' : ''
                    }  ${formatTimeStamp(
                      userStatuses.statuses[userStatuses.statuses.length - 1]
                        .timestamp
                    )}`
                  : 'Tap to add status update'}
              </p>
            </div>

            {userStatuses && (
              <button
                className="ml-auto"
                onClick={() => setShowOption(!showOption)}
              >
                <FaEllipsisH
                  className={`h-5 w-5 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`}
                />
              </button>
            )}
          </div>

          {/* options menu */}
          {showOption && userStatuses && (
            <div
              className={`p-2 shadow-md
              ${theme === 'dark' ? 'bg-[rgb(17,27,33)]' : 'bg-white'}`}
            >
              <button
                className="flex w-full items-center rounded px-2 py-2 text-left
                  text-green-500 hover:bg-gray-100"
                onClick={() => {
                  setShowCreateModal(true);
                  setShowOption(false);
                }}
              >
                <FaCamera className="mr-2 inline-block" /> Add Status
              </button>

              <button
                className="w-full rounded px-2 py-2 text-left text-blue-500
                  hover:bg-gray-100"
                onClick={() => {
                  handleStatusPreview(userStatuses);
                  setShowOption(false);
                }}
              >
                View Status
              </button>
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center p-8">
              <div
                className="h-8 w-8 animate-spin rounded-full border-b-2
                  border-green-500"
              ></div>
            </div>
          )}

          {/* recent update from other users */}
          {!loading && otherStatuses.length > 0 && (
            <div
              className={`mt-4 space-y-4 p-4 shadow-md
              ${theme === 'dark' ? 'bg-[rgb(17,27,33)]' : 'bg-white'}`}
            >
              <h3
                className={`font-semibold
                ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}
              >
                Recent Updates
              </h3>
              {otherStatuses.map((contact, index) => (
                <Fragment key={contact?.id}>
                  <StatusList
                    contact={contact}
                    onPreview={() => handleStatusPreview(contact)}
                    theme={theme}
                  />

                  {index < otherStatuses.length - 1 && (
                    <hr
                      className={`${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}
                    />
                  )}
                </Fragment>
              ))}
            </div>
          )}

          {/* empty state */}
          {!loading && statuses.length === 0 && (
            <div
              className="flex flex-col items-center justify-center p-8
                text-center"
            >
              <div
                className={`mb-4 text-6xl
                ${theme === 'dark' ? 'text-gray-600' : 'text-gray-300'}`}
              >
                📱
              </div>
              <h3
                className={`mb-2 text-lg font-semibold
                ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}
              >
                No Status Updates Yet
              </h3>
              <p
                className={`text-sm
                ${theme === 'dark' ? 'text-gray-500' : 'text-gray-600'}`}
              >
                Be the first to share a status update
              </p>
            </div>
          )}
        </div>

        {showCreateModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center
              bg-black/50"
          >
            <div
              className={`mx-4 w-full max-w-md rounded-lg p-6
              ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}
            >
              <h3
                className={`mb-4 text-lg font-semibold
                ${theme === 'dark' ? 'text-white' : 'text-black'}`}
              >
                Create Status
              </h3>

              {filePreview && (
                <div className="mb-4">
                  {selectedFile?.type.startsWith('video/') ? (
                    <video
                      src={filePreview}
                      controls
                      className="h-32 w-full rounded object-cover"
                    />
                  ) : (
                    <img
                      src={filePreview}
                      alt="file-preview"
                      className="h-32 w-full rounded object-cover"
                    />
                  )}
                </div>
              )}

              <textarea
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                placeholder="what's on your mind ?"
                className={`mb-4 w-full rounded-lg border p-3 ${
                  theme === 'dark'
                    ? 'border-gray-600 bg-gray-700 text-white'
                    : 'border-gray-300 bg-white text-black'
                }`}
                rows={3}
              />

              <input
                type="file"
                accept="image/*,video/*"
                onChange={handleFileChange}
                className={`mb-4 w-full text-sm file:mr-4 file:rounded-md
                file:border-0 file:bg-[#25D366] file:px-4 file:py-2 file:text-sm
                file:font-semibold file:text-white hover:file:bg-[#1da851] ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                }`}
              />

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    setNewStatus('');
                    setSelectedFile(null);
                    setFilePreview(null);
                  }}

                  disabled={loading}
                  className="px-4 py-2 text-gray-500 hover:text-gray-700"
                >
                  Cancel
                </button>

                <button
                  onClick={handleCreateStatus}
                  disabled={loading || (!newStatus.trim() && !selectedFile)}
                  className="rounded bg-green-500 px-4 py-2 text-white
                    hover:bg-green-600 disabled:opacity-50"
                >
                  {loading ? 'Creating...' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </Layout>
  );
};
