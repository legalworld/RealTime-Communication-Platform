import React, { useEffect, useMemo, useRef, useState } from 'react';
import useVideoCallStore from '../../store/videoCallStore';
import useUserStore from '../../store/useUserStore';
import useThemeStore from '../../store/useThemeStore';
import {
  FaMicrophone,
  FaMicrophoneSlash,
  FaPhoneSlash,
  FaTimes,
  FaVideo,
  FaVideoSlash,
} from 'react-icons/fa';

const VideoCallModal = ({ socket }) => {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const {
    callType,
    currentCall,
    incomingCall,
    isCallActive,
    localStream,
    remoteStream,
    isVideoEnabled,
    isAudioEnabled,
    peerConnection,
    iceCandidatesQueue,
    isCallModalOpen,
    callStatus,
    setIncomingCall,
    setCurrentCall,
    setCallType,
    setCallModalOpen,
    endCall,
    setCallStatus,
    setCallActive,
    setLocalStream,
    setRemoteStream,
    setPeerConnection,
    addIceCandidate,
    processQueuedIceCandidates,
    clearIncomingCall,
  } = useVideoCallStore();

  const { user } = useUserStore();
  const { theme } = useThemeStore();
  const [localVideoEnabled, setLocalVideoEnabled] = useState(isVideoEnabled);
  const [localAudioEnabled, setLocalAudioEnabled] = useState(isAudioEnabled);

  const rtcConfig = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
    ],
  };

  const displayInfo = useMemo(() => {
    if (incomingCall && !isCallActive) {
      return {
        name: incomingCall.callerName,
        avatar: incomingCall.callerAvatar,
      };
    } else if (currentCall) {
      return {
        name: currentCall.participantName,
        avatar: currentCall.participantAvatar,
      };
    }
    return null;
  }, [incomingCall, currentCall, isCallActive]);

  // * Connection detection
  useEffect(() => {
    if (peerConnection && remoteStream) {
      console.log('both peer connection and remote stream is available');
      setCallStatus('connected');
      setCallActive(true);
    }
  }, [peerConnection, remoteStream, setCallStatus, setCallActive]);

  // * setup local video stream when localstream change
  useEffect(() => {
    if (localStream && localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  // * setup remote video stream when remote stream changes
  useEffect(() => {
    if (remoteStream && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  useEffect(() => {
    if (localStream) {
      setLocalVideoEnabled(
        localStream.getVideoTracks()[0]?.enabled ?? isVideoEnabled
      );
      setLocalAudioEnabled(
        localStream.getAudioTracks()[0]?.enabled ?? isAudioEnabled
      );
    } else {
      setLocalVideoEnabled(true);
      setLocalAudioEnabled(true);
    }
  }, [localStream, isVideoEnabled, isAudioEnabled]);

  const handleToggleVideo = () => {
    const videoTrack = localStream?.getVideoTracks()[0];
    if (!videoTrack) return;

    const enabled = !videoTrack.enabled;
    videoTrack.enabled = enabled;
    setLocalVideoEnabled(enabled);
  };

  const handleToggleAudio = () => {
    const audioTrack = localStream?.getAudioTracks()[0];
    if (!audioTrack) return;

    const enabled = !audioTrack.enabled;
    audioTrack.enabled = enabled;
    setLocalAudioEnabled(enabled);
  };

  // * Initialize media stream
  const initializeMedia = async (video = true) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: video ? { width: 640, height: 480 } : false,
        audio: true,
      });
      console.log('Local media stream', stream.getTracks());
      setLocalStream(stream);
      return stream;
    } catch (error) {
      console.error('Media error', error);
      throw error;
    }
  };

  //   * create peer connection
  const createPeerConnection = (stream, role) => {
    const pc = new RTCPeerConnection(rtcConfig);

    // * add local tracks immediately
    if (stream) {
      stream.getTracks().forEach((track) => {
        console.log(`${role} adding ${track.kind} track`, track.id.slice(0, 8));
        pc.addTrack(track, stream);
      });
    }

    // * handle ice candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        const participantId =
          currentCall?.participantId || incomingCall?.callerId;
        const callId = currentCall?.callId || incomingCall?.callId;

        if (participantId && callId) {
          socket.emit('webrtc_ice_candidate', {
            candidate: event.candidate,
            receiverId: participantId,
            callId: callId,
          });
        }
      }
    };

    // * handle remote stream
    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        setRemoteStream(event.streams[0]);
      } else {
        const stream = new MediaStream([event.track]);
        setRemoteStream(stream);
      }
    };
    pc.onconnectionstatechange = () => {
      console.log(`role: ${role} : connection state`, pc.connectionState);
      if (pc.connectionState === 'failed') {
        setCallStatus('failed');
        setTimeout(handleEndCall, 2000);
      }
    };

    pc.oniceconnectionstatechange = () => {
      console.log(`${role} : ICE state`, pc.iceConnectionState);
    };

    pc.onsignalingstatechange = () => {
      console.log(`${role} : Signaling state`, pc.signalingState);
    };

    setPeerConnection(pc);
    return pc;
  };

  // * caller: Initialize call after acceptance
  const initializeCallerCall = async () => {
    try {
      setCallStatus('connecting');

      // * get media
      const stream = await initializeMedia(callType === 'video');

      // * create peer connection with offer
      const pc = createPeerConnection(stream, 'CALLER');

      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: callType === 'video',
      });

      await pc.setLocalDescription(offer);

      socket.emit('webrtc_offer', {
        offer,
        receiverId: currentCall?.participantId,
        callId: currentCall?.callId,
      });
    } catch (error) {
      console.error('Caller Error', error);
      setCallStatus('failed');
      setTimeout(handleEndCall, 2000);
    }
  };

  // * Receiver : Answer call
  const handleAnswerCall = async () => {
    try {
      setCallStatus('connecting');

      // * get media
      const stream = await initializeMedia(callType === 'video');

      // * create peer connection with offer
      createPeerConnection(stream, 'RECEIVER');

      socket.emit('accept_call', {
        callerId: incomingCall?.callerId,
        callId: incomingCall?.callId,
        receiverInfo: {
          username: user?.username,
          profilePicture: user?.profilePicture,
        },
      });

      setCurrentCall({
        callId: incomingCall?.callId,
        participantId: incomingCall?.callerId,
        participantName: incomingCall?.callerName,
        participantAvatar: incomingCall?.callerAvatar,
      });

      clearIncomingCall();
    } catch (error) {
      console.error('Receiver Error:', error);
      handleEndCall();
    }
  };

  const cleanupMedia = () => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    localStream?.getTracks().forEach((track) => track.stop());
    peerConnection?.getSenders().forEach((sender) => {
      if (sender.track) {
        sender.track.stop();
      }
    });
    peerConnection?.close();
  };

  const handleRejectCall = () => {
    if (incomingCall) {
      socket.emit('reject_call', {
        callerId: incomingCall?.callerId,
        callId: incomingCall?.callId,
      });
    }
    cleanupMedia();
    endCall();
  };

  const handleEndCall = () => {
    const participantId = currentCall?.participantId || incomingCall?.callerId;
    const callId = currentCall?.callId || incomingCall?.callId;

    if (participantId && callId) {
      socket.emit('end_call', {
        callId: callId,
        participantId: participantId,
      });
    }

    cleanupMedia();
    endCall();
  };

  // * socket event listeners
  useEffect(() => {
    if (!socket) return;

    // * call accepted start caller flow
    const handleCallAccepted = ({ receiverName }) => {
      if (currentCall) {
        setTimeout(() => {
          initializeCallerCall();
        });
      }
    };

    const handleCallRejected = () => {
      setCallStatus('rejected');
      setTimeout(endCall, 2000);
    };

    const handleCallEnded = () => {
      cleanupMedia();
      endCall();
    };

    const handleWebRTCOffer = async ({ offer, senderId, callId }) => {
      if (!peerConnection) return;
      try {
        await peerConnection.setRemoteDescription(
          new RTCSessionDescription(offer)
        );

        // * process queued ICE candidates
        await processQueuedIceCandidates();

        // * create answer
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);

        socket.emit('webrtc_answer', {
          answer,
          receiverId: senderId,
          callId,
        });

        console.log('Receiver: Answer send waiting for ice candidates');
      } catch (error) {
        console.error('Receiver offer error', error);
      }
    };

    // * Receiver answer (caller)
    const handleWebRTCAnswer = async ({ answer, senderId, callId }) => {
      if (!peerConnection) return;

      if (peerConnection.signalingState === 'closed') {
        console.log('caller: Peer connection is closed');
        return;
      }

      try {
        // * current caller signaling...
        await peerConnection.setRemoteDescription(
          new RTCSessionDescription(answer)
        );

        // * process queued the ICE candidates...
        await processQueuedIceCandidates();

        // * check receiver
        const receivers = peerConnection.getReceivers();
        console.log('Receiver', receivers);
      } catch (error) {
        console.error('caller answer error', error);
      }
    };

    // * Receiver ICE Candidates
    const handleWebRTCIcecandidates = async ({ candidate, senderId }) => {
      if (peerConnection && peerConnection.signalingState !== 'closed') {
        if (peerConnection.setRemoteDescription) {
          try {
            await peerConnection.addIceCandidate(
              new RTCIceCandidate(candidate)
            );
            console.log('ICE candidate added');
          } catch (error) {
            console.log('ICE candidate error', error);
          }
        } else {
          console.log('queuing ice candidates');
          addIceCandidate(candidate);
        }
      }
    };

    // * register all event listeners
    socket.on('call_accepted', handleCallAccepted);
    socket.on('call_rejected', handleCallRejected);
    socket.on('call_ended', handleCallEnded);
    socket.on('webrtc_offer', handleWebRTCOffer);
    socket.on('webrtc_answer', handleWebRTCAnswer);
    socket.on('webrtc_ice_candidate', handleWebRTCIcecandidates);

    console.log('socket listeners registers');
    return () => {
      socket.off('call_accepted', handleCallAccepted);
      socket.off('call_rejected', handleCallRejected);
      socket.off('call_ended', handleCallEnded);
      socket.off('webrtc_offer', handleWebRTCOffer);
      socket.off('webrtc_answer', handleWebRTCAnswer);
      socket.off('webrtc_ice_candidate', handleWebRTCIcecandidates);
    };
  }, [socket, peerConnection, currentCall, incomingCall, user]);

  if (!isCallModalOpen && !incomingCall) return null;

  const shouldShowActiveCall =
    isCallActive || callStatus === 'calling' || callStatus === 'connecting';

  return (
    <div
      className="bg-opacity-75 fixed inset-0 z-50 flex items-center
        justify-center bg-black"
    >
      <div
        className={`max-h-3xl relative h-full w-full max-w-4xl overflow-hidden
          rounded-lg ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'}`}
      >
        {/* incoming call ui */}

        {incomingCall && !isCallActive && (
          <div className="flex h-full flex-col items-center justify-center p-8">
            <div className="mb-8 text-center">
              <div
                className="mx-auto mb-4 h-32 w-32 overflow-hidden rounded-full
                  bg-gray-300"
              >
                <img
                  src={displayInfo?.avatar}
                  alt={displayInfo?.name}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.target.src = '/placeholder.svg';
                  }}
                />
              </div>

              <h2
                className={`mb-2 text-2xl font-semibold
                ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}
              >
                {displayInfo?.name}
              </h2>
              <p
                className={`text-lg
                ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}
              >
                Incoming {callType} call...
              </p>
            </div>

            <div className="flex space-x-6">
              <button
                onClick={handleRejectCall}
                className="flex h-16 w-16 items-center justify-center
                  rounded-full bg-red-500 text-white transition-colors
                  hover:bg-red-600"
              >
                <FaPhoneSlash className="h-6 w-6" />
              </button>

              <button
                onClick={handleAnswerCall}
                className="flex h-16 w-16 items-center justify-center
                  rounded-full bg-green-500 text-white transition-colors
                  hover:bg-green-600"
              >
                <FaVideo className="h-6 w-6" />
              </button>
            </div>
          </div>
        )}

        {/* active call ui */}

        {shouldShowActiveCall && (
          <div className="relative h-full w-full">
            {callType === 'video' && (
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className={`h-full w-full bg-gray-800 object-cover
                ${remoteStream ? 'block' : 'hidden'}`}
              />
            )}

            {/* Avatar / Status display */}

            {(!remoteStream || callType !== 'video') && (
              <div
                className="flex h-full w-full items-center justify-center
                  bg-gray-800"
              >
                <div className="text-center">
                  <div
                    className="mx-auto mb-4 h-32 w-32 overflow-hidden
                      rounded-full bg-gray-600"
                  >
                    <img
                      src={displayInfo?.avatar}
                      alt={displayInfo?.name}
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        e.target.src = '/placeholder.svg';
                      }}
                    />
                  </div>
                  <p className="text-xl text-white">
                    {callStatus === 'calling'
                      ? `Calling ${displayInfo?.name}...`
                      : callStatus === 'connecting'
                        ? 'connecting...'
                        : callStatus === 'connected'
                          ? displayInfo?.name
                          : callStatus === 'failed'
                            ? 'Connection failed'
                            : displayInfo?.name}
                  </p>
                </div>
              </div>
            )}

            {/* local video (picture in picture) */}

            {callType === 'video' && localStream && (
              <div
                className="absolute top-4 right-4 h-36 w-48 overflow-hidden
                  rounded-lg border-2 border-white bg-gray-800"
              >
                <video
                    ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            {/* call Status */}
            <div className="absolute top-4 left-4">
              <div
                className={`rounded-full px-4 py-2
                ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} bg-opacity-75`}
              >
                <p
                  className={`text-sm
                  ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}
                >
                  {callStatus === 'connected' ? 'Connected' : callStatus}
                </p>
              </div>
            </div>

            {/* call controls */}
            <div
              className="absolute bottom-8 left-1/2 -translate-x-1/2 transform"
            >
              <div className="flex space-x-4">
                {callType === 'video' && (
                  <button
                    onClick={handleToggleVideo}
                    className={`flex h-12 w-12 items-center justify-center
                    rounded-full transition-colors ${
                      localVideoEnabled
                        ? 'bg-gray-600 text-white hover:bg-gray-700'
                        : 'bg-red-500 text-white hover:bg-red-600'
                    }`}
                  >
                    {localVideoEnabled ? (
                      <FaVideo className="h-5 w-5" />
                    ) : (
                      <FaVideoSlash className="h-5 w-5" />
                    )}
                  </button>
                )}

                <button
                  onClick={handleToggleAudio}
                  className={`flex h-12 w-12 items-center justify-center
                  rounded-full transition-colors ${
                    localAudioEnabled
                      ? 'bg-gray-600 text-white hover:bg-gray-700'
                      : 'bg-red-500 text-white hover:bg-red-600'
                  }`}
                >
                  {localAudioEnabled ? (
                    <FaMicrophone className="h-5 w-5" />
                  ) : (
                    <FaMicrophoneSlash className="h-5 w-5" />
                  )}
                </button>

                <button
                  onClick={handleEndCall}
                  className="flex h-12 w-12 items-center justify-center
                    rounded-full bg-red-500 text-white transition-colors
                    hover:bg-red-600"
                >
                  <FaPhoneSlash className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {callStatus === 'calling' && (
          <button
            onClick={handleEndCall}
            className="absolute top-4 right-4 flex h-8 w-8 items-center
              justify-center rounded-full bg-gray-600 text-white
              transition-colors hover:bg-red-700"
          >
            <FaTimes className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
};

export default VideoCallModal;
