import React, { useEffect, useState, useRef } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import type { Message } from '../types';
import api from '../api/axios';
import { Send, Image as ImageIcon, Smile, MoreVertical, MessageSquare, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import { EVENTS } from '../socket/events';

interface ChatWindowProps {
    selectedChat: { id: string; name: string } | null;
    onBack?: () => void;
}

export default function ChatWindow({ selectedChat, onBack }: ChatWindowProps) {
    const { socket } = useSocket();
    const { user } = useAuth();
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const typingTimeoutRef = useRef<number | null>(null);

    useEffect(() => {
        if (!selectedChat || !socket) return;

        // Fetch previous messages
        const fetchMessages = async () => {
            try {
                const { data } = await api.get(`/chat/${selectedChat.id}`);
                setMessages(data);
                scrollToBottom();
            } catch (error) {
                console.error('Failed to load messages');
            }
        };
        fetchMessages();

        // Join new room
        socket.emit(EVENTS.JOIN_ROOM, selectedChat.id);

        // Socket Listeners for the room
        const handleReceiveMessage = (message: Message) => {
            if (message.roomId === selectedChat.id) {
                setMessages((prev) => [...prev, message]);
                scrollToBottom();
            }
        };

        const handleUserTyping = ({ userId, name, roomId }: any) => {
            if (userId !== user?._id && roomId === selectedChat.id) {
                setTypingUsers((prev) => {
                    const newSet = new Set(prev);
                    newSet.add(name);
                    return newSet;
                });
            }
        };

        const handleUserStopTyping = ({ userId, roomId }: any) => {
            if (userId !== user?._id && roomId === selectedChat.id) {
                setTypingUsers(() => {
                    // Note: Since we only have the name in the Set when it was typing, we might need a mapping or we can just clear it 
                    // For simplicity, we can just clear if it's a 1v1, or keep track of mapping. 
                    // A quick hack: clear all for now if it's DM
                    return new Set();
                });
            }
        };

        socket.on(EVENTS.RECEIVE_MESSAGE, handleReceiveMessage);
        socket.on(EVENTS.USER_TYPING, handleUserTyping);
        socket.on(EVENTS.USER_STOP_TYPING, handleUserStopTyping);

        return () => {
            socket.emit(EVENTS.LEAVE_ROOM, selectedChat.id);
            socket.off(EVENTS.RECEIVE_MESSAGE, handleReceiveMessage);
            socket.off(EVENTS.USER_TYPING, handleUserTyping);
            socket.off(EVENTS.USER_STOP_TYPING, handleUserStopTyping);
        };
    }, [selectedChat, socket, user?._id]);

    const scrollToBottom = () => {
        setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    };

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !socket || !selectedChat) return;

        socket.emit(EVENTS.NEW_MESSAGE, {
            roomId: selectedChat.id,
            content: newMessage,
            receiverId: selectedChat.id === 'global' ? null : selectedChat.id.split('_').find(id => id !== user?._id)
        });

        setNewMessage('');

        // Stop typing immediately
        socket.emit(EVENTS.USER_STOP_TYPING, { roomId: selectedChat.id });
        setIsTyping(false);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };

    const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
        setNewMessage(e.target.value);

        if (!socket || !selectedChat) return;

        if (!isTyping) {
            setIsTyping(true);
            socket.emit(EVENTS.USER_TYPING, { roomId: selectedChat.id });
        }

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

        typingTimeoutRef.current = setTimeout(() => {
            socket.emit(EVENTS.USER_STOP_TYPING, { roomId: selectedChat.id });
            setIsTyping(false);
        }, 2000);
    };

    if (!selectedChat) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center bg-gray-900 text-gray-400">
                <div className="bg-gray-800 p-6 rounded-full shadow-lg mb-4">
                    <MessageSquare className="h-12 w-12 text-blue-500 opacity-50" />
                </div>
                <h3 className="text-xl font-medium text-white">Select a chat to begin messaging</h3>
                <p className="mt-2 text-sm">Choose from global chat or your direct messages</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-gray-900 w-full relative">
            {/* Header */}
            <div className="px-6 py-4 flex items-center justify-between border-b border-gray-800 bg-gray-900 backdrop-blur-md sticky top-0 z-10">
                <div className="flex items-center space-x-3">
                    {onBack && (
                        <button onClick={onBack} className="md:hidden text-gray-400 hover:text-white mr-1 rounded-full hover:bg-gray-800 p-1 transition-colors">
                            <ArrowLeft className="h-5 w-5" />
                        </button>
                    )}
                    <div className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center font-bold shadow-lg shadow-blue-500/20">
                        {selectedChat.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold text-white">{selectedChat.name}</h2>
                        {typingUsers.size > 0 ? (
                            <p className="text-xs text-blue-400 animate-pulse">
                                {Array.from(typingUsers).join(', ')} is typing...
                            </p>
                        ) : (
                            <p className="text-xs text-gray-400">
                                {selectedChat.id === 'global' ? 'Public Room' : 'Direct Message'}
                            </p>
                        )}
                    </div>
                </div>
                <button className="text-gray-400 hover:text-white transition-colors p-2 rounded-full hover:bg-gray-800">
                    <MoreVertical className="h-5 w-5" />
                </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide scroll-smooth">
                {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-gray-500">
                        <p>No messages yet.</p>
                        <p className="text-sm">Be the first to say hi!</p>
                    </div>
                ) : (
                    messages.map((msg, idx) => {
                        const isMe = msg.sender._id === user?._id;
                        // Group messages conceptually
                        const showSenderName = !isMe && selectedChat.id === 'global';

                        return (
                            <div
                                key={msg._id || idx}
                                className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}
                            >
                                <div className={`max-w-[70%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                                    {showSenderName && (
                                        <span className="text-xs text-gray-400 mb-1 ml-1 font-medium">{msg.sender.name}</span>
                                    )}
                                    <div
                                        className={`relative px-4 py-2.5 rounded-2xl shadow-sm ${isMe
                                            ? 'bg-blue-600 text-white rounded-tr-sm shadow-blue-500/10'
                                            : 'bg-gray-800 text-gray-200 border border-gray-700/50 rounded-tl-sm'
                                            }`}
                                    >
                                        <p className="text-[15px] leading-relaxed break-words">{msg.content}</p>
                                        <span
                                            className={`text-[10px] mt-1 block opacity-70 ${isMe ? 'text-blue-100 text-right' : 'text-gray-400'}`}
                                        >
                                            {msg.createdAt && format(new Date(msg.createdAt), 'h:mm a')}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 bg-gray-900 border-t border-gray-800">
                <form onSubmit={handleSendMessage} className="flex items-center space-x-2 bg-gray-800 p-1.5 rounded-full border border-gray-700/50 shadow-inner">
                    <button type="button" className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-full transition-colors hidden sm:block">
                        <Smile className="h-5 w-5" />
                    </button>
                    <button type="button" className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-full transition-colors hidden sm:block">
                        <ImageIcon className="h-5 w-5" />
                    </button>
                    <input
                        type="text"
                        className="flex-1 bg-transparent border-none text-white focus:outline-none focus:ring-0 px-2 placeholder-gray-500"
                        placeholder="Type your message..."
                        value={newMessage}
                        onChange={handleTyping}
                    />
                    <button
                        type="submit"
                        disabled={!newMessage.trim()}
                        className="p-2.5 bg-blue-600 text-white rounded-full hover:bg-blue-500 disabled:opacity-50 disabled:hover:bg-blue-600 transition-colors shadow-lg shadow-blue-500/20"
                    >
                        <Send className="h-4 w-4 ml-0.5" />
                    </button>
                </form>
            </div>
        </div>
    );
}
