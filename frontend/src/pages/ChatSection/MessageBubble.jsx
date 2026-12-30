import React, { useRef, useState } from 'react';
import { format } from 'date-fns';
import {
  FaCheck,
  FaCheckDouble,
  FaPlus,
  FaRegCopy,
  FaSmile,
} from 'react-icons/fa';
import { HiDotsVertical } from 'react-icons/hi';
import useOutsideclick from '../../hooks/useOutsideclick';
import EmojiPicker from 'emoji-picker-react';
import { RxCross2 } from 'react-icons/rx';

const MessageBubble = ({
  message,
  theme,
  onReact,
  currentUser,
  deleteMessage,
  activeReactionMessageId,
  setActiveReactionMessageId,
}) => {
  console.log('this is my message', message);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const messageRef = useRef(null);
  const [showOptions, setShowOptions] = useState(false);
  const optionRef = useRef(null);

  const emojiPickerRef = useRef(null);
  const reactionsMenuRef = useRef(null);
  const isUserMessage = message.sender._id === currentUser?._id;
  const showReactions = activeReactionMessageId === message._id;

  const bubbleClass = isUserMessage ? `chat-end` : `chat-start`;

  const bubbleContentClass = isUserMessage
    ? `chat-bubble md:max-w-[50%] min-w-[130px] ${theme === 'dark' ? 'bg-[#144d38] text-white' : 'chat-bubble-success text-gray-150'}`
    : `chat-bubble md:max-w-[50%] min-w-[130px] ${theme === 'dark' ? 'bg-[#144d38] text-white' : 'chat-bubble-success text-gray-150'}`;

  const quickReactions = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

  const handleReact = (emoji) => {
    onReact(message._id, emoji);
    setActiveReactionMessageId(null);
    setShowEmojiPicker(false);
    setShowOptions(false);
  };

  useOutsideclick(emojiPickerRef, () => {
    if (showEmojiPicker) setShowEmojiPicker(false);
  });

  useOutsideclick(reactionsMenuRef, () => {
    if (showReactions) setActiveReactionMessageId(null);
  });

  useOutsideclick(optionRef, () => {
    if (showOptions) setShowOptions(false);
  });

  if (message === 0) return;

  return (
    <div
      className={`chat ${bubbleClass} ${
        message.reactions?.length > 0 ? 'pb-6' : ''
      }`}
    >
      <div className={`group relative ${bubbleContentClass}`} ref={messageRef}>
        <div className="flex justify-center gap-2">
          {message.contentType === 'text' && (
            <p className="mr-2">{message.content}</p>
          )}

          {message.contentType === 'image' && (
            <div>
              <img
                src={message.imageOrVideoUrl}
                alt="image-video"
                className="max-w-xs rounded-lg"
              />
              <p className="mt-1">{message.content}</p>
            </div>
          )}

          {message.contentType === 'video' && (
            <div>
              <video
                src={message.imageOrVideoUrl}
                alt="image-video"
                controls
                className="max-w-xs rounded-lg"
              />
              <p className="mt-1">{message.content}</p>
            </div>
          )}
        </div>

        <div
          className="mt-2 ml-2 flex items-center justify-end gap-1 self-end
            text-xs opacity-60"
        >
          <span>{format(new Date(message.createdAt), 'HH:mm')}</span>

          {isUserMessage && (
            <>
              {message.messageStatus === 'send' && <FaCheck size={12} />}
              {message.messageStatus === 'delivered' && (
                <FaCheckDouble size={12} />
              )}
              {message.messageStatus === 'read' && (
                <FaCheckDouble size={12} className="text-blue-900" />
              )}
            </>
          )}
        </div>

        <div
          className="absolute top-1 right-1 z-20 opacity-0 transition-opacity
            group-hover:opacity-100"
        >
          <button
            onClick={() => {
              setShowOptions((prev) => !prev);
            }}
            className={`rounded-full p-1
              ${theme === 'dark' ? 'text-white' : 'text-gray-800'}`}
          >
            <HiDotsVertical size={18} />
          </button>
        </div>

        <div
          className={`absolute ${isUserMessage ? '-left-10' : '-right-10'}
            top-1/2 flex -translate-y-1/2 transform flex-col gap-2 opacity-0
            transition-opacity group-hover:opacity-100`}
        >
          <button
            onClick={() =>
              setActiveReactionMessageId((activeId) =>
                activeId === message._id ? null : message._id
              )
            }
            className={`rounded-full p-2 ${
              theme === 'dark'
                ? 'bg-[#202c33] hover:bg-[#202c33]/80'
                : 'bg-white shadow-lg hover:bg-gray-100'
              }`}
          >
            <FaSmile
              className={`${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}
            />
          </button>
        </div>

        {showReactions && (
          <div
            ref={reactionsMenuRef}
            className={`absolute bottom-full mb-2
            ${isUserMessage ? 'right-0' : 'left-0'} z-50 flex items-center gap-1
            rounded-full bg-[#202c33]/90 px-2 py-1.5 whitespace-nowrap
            shadow-lg`}
          >
            {quickReactions.map((emoji, index) => (
              <button
                key={index}
                onClick={() => handleReact(emoji)}
                className="p-1 transition-transform hover:scale-125"
              >
                {emoji}
              </button>
            ))}
            <div className="mx-1 h-5 w-px shrink-0 bg-gray-600" />
            <button
              className="shrink-0 rounded-full p-1 hover:bg-[#ffffff1a]"
              onClick={() => setShowEmojiPicker(true)}
            >
              <FaPlus className="h-4 w-4 shrink-0 text-gray-300" />
            </button>
          </div>
        )}

        {showEmojiPicker && (
          <div ref={emojiPickerRef} className="absolute left-0 z-50 mb-6">
            <div className="relative">
              <EmojiPicker
                onEmojiClick={(emojiObject) => handleReact(emojiObject.emoji)}
                theme={theme}
              />

              <button
                onClick={() => setShowEmojiPicker(false)}
                className="absolute top-2 right-2 text-gray-500
                  hover:text-gray-700"
              >
                <RxCross2 />
              </button>
            </div>
          </div>
        )}

        {message.reactions && message.reactions.length > 0 && (
          <div
            className={`absolute -bottom-5 z-20
            ${isUserMessage ? 'right-2' : 'left-2'}
            ${theme === 'dark' ? 'bg-[#2a3942]' : 'bg-gray-200'} rounded-full
            px-2 shadow-md`}
          >
            {message.reactions.map((reaction, index) => (
              <span key={index} className="mr-1">
                {reaction.emoji}
              </span>
            ))}
          </div>
        )}

        {showOptions && (
          <div
            ref={optionRef}
            className={`absolute top-8 right-1 z-50 w-36 rounded-xl py-2 text-sm
            shadow-lg
            ${theme === 'dark' ? 'bg-[#1d1f1f] text-white' : 'bg-gray-100 text-black'}`}
          >
            <button
              onClick={() => {
                if (message.contentType === 'text') {
                  navigator.clipboard.writeText(message.content);
                }
                setShowOptions(false);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-4 py-2"
            >
              <FaRegCopy size={14} />
              <span>Copy</span>
            </button>

            {isUserMessage && (
              <button
                onClick={() => {
                  deleteMessage(message?._id);
                  setShowOptions(false);
                }}
                className="flex w-full items-center gap-3 rounded-lg px-4 py-2
                  text-red-600"
              >
                <FaRegCopy className="text-red-600" size={14} />
                <span>Delete</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MessageBubble;

/*

! see, what happens is when i delete a message and then refresh , from the chat list the  time show NaN days ago and what message is last  not showing there ... and why i have to refresh everytime for the chat list also ??? i means what happens in the whole app , everyhing should be in real time right ???

*/
