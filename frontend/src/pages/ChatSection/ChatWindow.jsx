import { useEffect, useRef, useState, Fragment } from 'react';
import EmojiPicker from 'emoji-picker-react';
import useThemeStore from '../../store/useThemeStore';
import useUserStore from '../../store/useUserStore';
import { useChatStore } from '../../store/chatStore';
import { isToday, isYesterday, format } from 'date-fns';
import whatsappImage from '../../images/whatsapp_image.png';
import {
  FaArrowLeft,
  FaEllipsisV,
  FaFile,
  FaImage,
  FaLock,
  FaPaperclip,
  FaPaperPlane,
  FaSmile,
  FaTimes,
  FaVideo,
} from 'react-icons/fa';
import MessageBubble from './MessageBubble';
import VideoCallManager from '../VideoCall/VideoCallManager';
import { getSocket } from '../../services/chat.service';
import useVideoCallStore from '../../store/videoCallStore';

const isValidate = (date) => {
  return date instanceof Date && !isNaN(date);
};

export const ChatWindow = ({ selectedContact, setSelectedContact }) => {
  const [message, setMessage] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showFileMenu, setShowFileMenu] = useState(false);
  const [filePreview, setFilePreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [activeReactionMessageId, setActiveReactionMessageId] = useState(null);

  const typingTimeoutRef = useRef(null);
  const messageEndRef = useRef(null);
  const emojiPickerRef = useRef(null);
  const fileInputRef = useRef(null);

  const { theme } = useThemeStore();
  const { user } = useUserStore();
  const socket = getSocket();

  const {
    messages,
    loading,
    sendMessage,
    receiveMessage,
    fetchMassages,
    fetchConversations,
    conversations,
    isUserTyping,
    startTyping,
    stopTyping,
    getUserLastSeen,
    isUserOnline,
    requestUserStatus,
    deleteMessage,
    addReaction,
    cleanup,
  } = useChatStore();

  // * get online status and lastseen
  const online = isUserOnline(selectedContact?._id);
  const lastSeen = getUserLastSeen(selectedContact?._id);
  const isTyping = isUserTyping(selectedContact?._id);

  useEffect(() => {
    if (selectedContact?._id && conversations?.data?.length > 0) {
      const conversation = conversations?.data?.find((conv) =>
        conv.participants.some(
          (participant) => participant._id === selectedContact?._id
        )
      );
      if (conversation?._id) {
        fetchMassages(conversation._id);
      }
    }
  }, [selectedContact, conversations]);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (selectedContact?._id) {
      requestUserStatus(selectedContact._id);
    }
  }, [selectedContact?._id, requestUserStatus]);

  const scrollToBottom = () => {
    messageEndRef.current?.scrollIntoView({ behavior: 'auto' });
  };
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (message && selectedContact) {
      startTyping(selectedContact?._id);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        stopTyping(selectedContact?._id);
      }, 2000);
    }
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [message, selectedContact, startTyping, stopTyping]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setShowFileMenu(false);
      if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
        setFilePreview(URL.createObjectURL(file));
      }
    }
  };

  const handleSendMessage = async () => {
    if (!selectedContact) return;
    setFilePreview(null);
    try {
      const formData = new FormData();
      formData.append('senderId', user?._id);
      formData.append('receiverId', selectedContact?._id);

      const status = online ? 'delivered' : 'send';
      formData.append('messageStatus', status);
      if (message.trim()) {
        formData.append('content', message.trim());
      }

      //* if there is file  include that too
      if (selectedFile) {
        formData.append('media', selectedFile, selectedFile.name);
      }

      if (!message.trim() && !selectedFile) return;
      await sendMessage(formData);

      // * clear state
      setMessage('');
      setFilePreview(null);
      setSelectedFile(null);
      setShowFileMenu(false);
    } catch (error) {
      console.error('Failed to send message', error);
    }
  };

  const renderDateSeparator = (date) => {
    if (!isValidate(date)) {
      return null;
    }

    let dateString;
    if (isToday(date)) {
      dateString = 'Today';
    } else if (isYesterday(date)) {
      dateString = 'Yesterday';
    } else {
      dateString = format(date, 'EEEE, MMMM d');
    }

    return (
      <div className="my-4 flex justify-center">
        <span
          className={`rounded-full px-4 py-2 text-sm
            ${theme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-600'}`}
        >
          {dateString}
        </span>
      </div>
    );
  };

  //* Group message
  const groupedMessages = Array.isArray(messages)
    ? messages.reduce((acc, message) => {
        if (!message.createdAt) return acc;
        const date = new Date(message.createdAt);
        if (isValidate(date)) {
          const dateString = format(date, 'yyyy-MM-dd');
          if (!acc[dateString]) {
            acc[dateString] = [];
          }
          acc[dateString].push(message);
        } else {
          console.error('Invalid date for message', message);
        }
        return acc;
      }, {})
    : {};

  const handleReaction = (messageId, emoji) => {
    addReaction(messageId, emoji);
  };

  const handleVideoCall = () => {
    if (setSelectedContact && online) {
      const { initiateCall } = useVideoCallStore.getState();

      const avatar = selectedContact?.profilePicture;

      initiateCall(
        selectedContact?._id,
        selectedContact?.username,
        avatar,
        'video'
      );
    } else {
      alert('user is offline. Cannot initiate the call');
    }
  };

  if (!selectedContact) {
    return (
      <div
        className="mx-auto flex h-screen flex-1 flex-col items-center
          justify-center text-center"
      >
        <div className="max-w-md">
          <img src={whatsappImage} alt="chat-app" className="h-auto w-full" />
          <h2
            className={`mb-4 text-3xl font-semibold
              ${theme === 'dark' ? 'text-white' : 'text-black'}`}
          >
            Select a conversation to start chatting
          </h2>

          <p
            className={` ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}
              mb-6`}
          >
            Choose a contact from the list on the left to begin messaging
          </p>

          <p
            className={` ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}
              mt-8 flex items-center justify-center gap-2 text-sm`}
          >
            <FaLock className="h-4 w-4" /> your personal messages are end-to-end
            encrypted
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex h-screen w-full flex-1 flex-col">
        <div
          className={`p-4 ${
            theme === 'dark'
              ? 'bg-[#303430] text-white'
              : 'bg-[rgb(239, 242, 245)] text-gray-600'
            } flex items-center`}
        >
          <button
            className="mr-2 focus:outline-none"
            onClick={() => {
              setSelectedContact(null);
            }}
          >
            <FaArrowLeft className="h-6 w-6" />
          </button>

          <img
            src={selectedContact?.profilePicture}
            alt={selectedContact?.username}
            className="h-10 w-10 rounded-full"
          />

          <div className="ml-3 grow">
            <h2 className="text-start font-semibold">
              {selectedContact?.username}
            </h2>

            {isTyping ? (
              <div>Typing...</div>
            ) : (
              <p
                className={`text-sm
                  ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}
              >
                {online
                  ? 'Online'
                  : lastSeen
                    ? `Last Seen ${format(new Date(lastSeen), 'HH:mm')}`
                    : 'offline'}
              </p>
            )}
          </div>

          <div className="flex items-center space-x-4">
            <button
              className="focus:outline-none"
              onClick={handleVideoCall}
              title={online ? 'Start Video Call' : 'User is Offline'}
            >
              <FaVideo className="h-5 w-5 text-green-500 hover:text-green-600" />
            </button>
            <button className="focus:outline-none">
              <FaEllipsisV className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div
          className={`flex-1 overflow-y-auto p-4
            ${theme === 'dark' ? 'bg-[#191a1a]' : 'bg-[rgb(241,236,229)]'}`}
        >
          {Object.entries(groupedMessages).map(([date, msgs]) => {
            return (
              <Fragment key={date}>
                {renderDateSeparator(new Date(date))}
                {msgs
                  .filter(
                    (msg) =>
                      msg.conversation === selectedContact?.conversation?._id
                  )
                  .map((msg) => (
                    <MessageBubble
                      key={msg._id || msg.tempId}
                      message={msg}
                      theme={theme}
                      currentUser={user}
                      onReact={handleReaction}
                      deleteMessage={deleteMessage}
                      activeReactionMessageId={activeReactionMessageId}
                      setActiveReactionMessageId={setActiveReactionMessageId}
                    />
                  ))}
              </Fragment>
            );
          })}

          <div ref={messageEndRef} />
        </div>
        {filePreview && (
          <div className="relative p-2">
            {selectedFile?.type.startsWith('video/') ? (
              <video
                src={filePreview}
                controls
                className="mx-auto w-80 rounded object-cover shadow-lg"
              />
            ) : (
              <img
                src={filePreview}
                alt="file-preview"
                className="mx-auto w-80 rounded object-cover shadow-lg"
              />
            )}

            <button
              onClick={() => {
                setSelectedFile(null);
                setFilePreview(null);
              }}
              className="absolute top-1 right-1 rounded-full bg-red-500 p-1
                text-white hover:bg-red-600"
            >
              <FaTimes className="h-4 w-4" />
            </button>
          </div>
        )}

        <div
          className={`p-4 ${theme === 'dark' ? 'bg-[#303430]' : 'bg-white'}
            relative flex items-center space-x-2`}
        >
          <button
            className="focus:outline-none"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
          >
            <FaSmile
              className={`h-6 w-6
                ${theme === 'dark' ? 'text-gray-400 ' : 'text-gray-500'}`}
            />
          </button>

          {showEmojiPicker && (
            <div
              ref={emojiPickerRef}
              className="absolute bottom-16 left-0 z-50"
            >
              <EmojiPicker
                onEmojiClick={(emojiObject) => {
                  setMessage((prev) => prev + emojiObject.emoji);
                  setShowEmojiPicker(false);
                }}
                theme={theme}
              />
            </div>
          )}
          <div className="relative">
            <button
              className="focus:outline-none"
              onClick={() => setShowFileMenu(!showFileMenu)}
            >
              <FaPaperclip
                className={`h-6 w-6
                  ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'} mt-1`}
              />
            </button>

            {showFileMenu && (
              <div
                className={`absolute bottom-full left-0 mb-2
                ${theme === 'dark' ? 'bg-gray-700' : 'bg-white'} rounded-lg
                shadow-lg`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*,video/*"
                  className="hidden"
                />
                <button
                  onClick={() => {
                    fileInputRef.current.click();
                  }}

                  className={`flex w-full items-center px-4 py-2
                  transition-colors
                  ${theme === 'dark' ? 'hover:bg-gray-500' : 'hover:bg-gray-100'}`}
                >
                  <FaImage className="mr-2" /> Image/video
                </button>

                <button
                  onClick={() => {
                    fileInputRef.current.click();
                  }}

                  className={`flex w-full items-center px-4 py-2
                  transition-colors
                  ${theme === 'dark' ? 'hover:bg-gray-500' : 'hover:bg-gray-100'}`}
                >
                  <FaFile className="mr-2" /> Documents
                </button>
              </div>
            )}
          </div>

          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleSendMessage();
              }
            }}
            placeholder="Type a message"
            className={`grow rounded-full border px-4 py-2 focus:ring-2
              focus:ring-green-500 focus:outline-none ${
                theme === 'dark'
                  ? 'border-gray-600 bg-gray-700 text-white'
                  : 'border-gray-300 bg-white text-black'
              }`}
          />
          <button onClick={handleSendMessage} className="focus:outline-none">
            <FaPaperPlane className="h-6 w-6 text-green-500" />
          </button>
        </div>
      </div>

      <VideoCallManager socket={socket} />
    </>
  );
};
