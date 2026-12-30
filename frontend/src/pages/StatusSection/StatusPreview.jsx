import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import formatTimeStamp from '../../utils/formatTime';
import { FaChevronDown, FaEye, FaTrash } from 'react-icons/fa';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

const StatusPreview = ({
  contact,
  currentIndex,
  onClose,
  onNext,
  theme,
  onDelete,
  currentUser,
  loading,
  onPrev,
}) => {
  const [progress, setProgress] = useState(0);
  const currentStatus = contact?.statuses[currentIndex];

  const [showViewers, setShowViewers] = useState(false);
  const isOwnerStatus = contact?.id === currentUser?._id;

  const handleViewersToggle = () => {
    setShowViewers(!showViewers);
  };

  const handleDeleteStatus = () => {
    if (onDelete && currentStatus?.id) {
      onDelete(currentStatus.id);
    }

    if (contact.statuses.length === 1) {
      onClose();
    } else {
      onPrev();
    }
  };

  useEffect(() => {
    setProgress(0);
    let current = 0;

    const interval = setInterval(() => {
      current += 2;
      setProgress(current);
      if (current >= 100) {
        clearInterval(interval);
        onNext();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [currentIndex]);

  if (!currentStatus) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="fixed inset-0 z-50 flex items-center justify-center
        bg-black/90"
      onClick={onClose}
    >
      <div
        className={`relative h-full w-full max-w-4xl ${
          theme === 'dark' ? 'bg-[#202c33]' : 'bg-gray-800'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* white progress bar */}
        <div className="absolute top-0 right-0 left-0 z-10 flex gap-1 p-4">
          {contact.statuses.map((_, index) => (
            <div
              key={index}
              className="h-1 flex-1 overflow-hidden rounded-full bg-gray-500"
            >
              <div
                className="h-full bg-white transition-all duration-100
                  ease-linear"
                style={{
                  width:
                    index < currentIndex
                      ? '100%'
                      : index === currentIndex
                        ? `${progress}%`
                        : '0%',
                }}
              />
            </div>
          ))}
        </div>

        {/* header: picture, name, time */}
        <div className="absolute top-9 left-4 z-20 flex items-center gap-3">
          <img
            src={contact.avatar}
            alt={contact.name}
            className="h-12 w-12 rounded-full border-2 border-white
              object-cover"
          />
          <div>
            <p className="font-semibold text-white">{contact.name}</p>
            <p className="text-sm text-gray-400">
              {formatTimeStamp(currentStatus.timestamp)}
            </p>
          </div>
        </div>

        {/* close button */}
        <button
          onClick={onClose}
          className="absolute top-9 right-4 z-20 text-2xl text-white"
        >
          ✕
        </button>

        {/* status actions: only on your own status */}
        {isOwnerStatus && (
          <div className="absolute top-9 right-16 z-20">
            <button
              onClick={handleDeleteStatus}
              className="bg-opacity-70 hover:bg-opacity-90 rounded-full
                bg-red-500 p-2 text-white transition-all"
            >
              <FaTrash className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* the status itself */}
        <div
          className="relative flex h-full w-full items-center justify-center
            px-16 pt-24 pb-4"
        >
          {/* left arrow */}
          {currentIndex > 0 && (
            <button
              onClick={onPrev}
              aria-label="Previous status"
              className="absolute top-1/2 left-3 z-20 flex h-10 w-10
                -translate-y-1/2 cursor-pointer items-center justify-center
                rounded-full bg-black/40 text-white hover:bg-black/70"
            >
              <FaChevronLeft />
            </button>
          )}

          {currentStatus.contentType === 'image' ? (
            <img
              src={currentStatus.media}
              alt="status"
              className="max-h-full max-w-full object-contain"
            />
          ) : currentStatus.contentType === 'video' ? (
            <video
              src={currentStatus.media}
              autoPlay
              controls
              className="max-h-full max-w-full"
            />
          ) : (
            <p className="text-2xl text-white">{currentStatus.media}</p>
          )}

          {/* right arrow */}
          {currentIndex < contact.statuses.length - 1 && (
            <button
              onClick={onNext}
              aria-label="Next status"
              className="absolute top-1/2 right-3 z-20 flex h-10 w-10
                -translate-y-1/2 cursor-pointer items-center justify-center
                rounded-full bg-black/40 text-white hover:bg-black/70"
            >
              <FaChevronRight />
            </button>
          )}

          {isOwnerStatus && (
            <div className="absolute right-4 bottom-4 left-4">
              <button
                onClick={handleViewersToggle}
                className="bg-opacity-50 hover:bg-opacity-70 flex w-full
                  items-center justify-between rounded-lg bg-black px-4 py-2
                  text-white transition-all"
              >
                <div className="flex items-center space-x-2">
                  <FaEye className="h-4 w-4" />
                  <span>{currentStatus?.viewers.length}</span>
                </div>
                <FaChevronDown
                  className={`h-4 w-4 transition-transform
                  ${showViewers ? 'rotate-180' : ''}`}
                />
              </button>

              <AnimatePresence>
                {showViewers && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-opacity-70 mt-2 max-h-40 overflow-y-auto
                      rounded-lg bg-black p-4"
                  >
                    {loading ? (
                      <p className="text-center text-white">Loading Viewers</p>
                    ) : currentStatus.viewers.length > 0 ? (
                      <div className="space-y-2">
                        {currentStatus?.viewers.map((viewer) => (
                          <div
                            key={viewer?._id}
                            className="flex items-center space-x-2"
                          >
                            <img
                              src={viewer.profilePicture}
                              alt={viewer.username}
                              className="h-8 w-8 rounded-full object-cover"
                            />

                            <span className="text-white">
                              {viewer.username}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-center text-white">No Viewers Yet</p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default StatusPreview;
