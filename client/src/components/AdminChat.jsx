import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import io from 'socket.io-client';
import { ChatBubbleLeftRightIcon, XMarkIcon, PaperAirplaneIcon, UserCircleIcon } from '@heroicons/react/24/solid';

export default function AdminChat() {
    const { user } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const [activeChat, setActiveChat] = useState(null); // The user ID we are chatting with
    const [activeChatName, setActiveChatName] = useState('');
    const [chats, setChats] = useState([]); // List of users who messaged: { userId, userName, lastMessage, unreadCount }
    const [messages, setMessages] = useState({}); // Map userId -> [messages]
    const [input, setInput] = useState('');

    const socketRef = useRef();
    const messagesEndRef = useRef(null);
    const activeChatRef = useRef(null); // Ref to track active chat in event listener

    // Sync ref with state
    useEffect(() => {
        activeChatRef.current = activeChat;
    }, [activeChat]);

    // Initial connection
    useEffect(() => {
        if (user && user.role === 'admin') {
            const userId = user._id || user.id;
            socketRef.current = io('http://localhost:5000', {
                query: { userId, role: 'admin' }
            });

            socketRef.current.on('connect', () => {
                console.log('Admin connected to socket');
            });

            // Receive message from any user
            socketRef.current.on('receive_message', (msg) => {
                if (msg.type === 'user_msg') {
                    handleIncomingUserMessage(msg);
                }
            });

            return () => {
                socketRef.current.disconnect();
            };
        }
    }, [user]);

    // Auto scroll
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, activeChat, isOpen]);

    const handleIncomingUserMessage = (msg) => {
        console.log('Admin received message:', msg);
        const { fromUser, text, senderName } = msg;

        if (!fromUser) {
            console.error("Received message without fromUser ID:", msg);
            return;
        }

        // Update Messages Map
        setMessages(prev => {
            const userMsgs = prev[fromUser] || [];
            return {
                ...prev,
                [fromUser]: [...userMsgs, { id: Date.now(), text, sender: 'user', timestamp: new Date() }]
            };
        });

        // Update Chat List (Move to top, update preview)
        setChats(prev => {
            const existingChatIndex = prev.findIndex(c => c.userId === fromUser);
            // Use ref to check current active chat avoiding stale closure
            const isChatActive = activeChatRef.current === fromUser;

            const newChatEntry = {
                userId: fromUser,
                userName: senderName || `User ${fromUser ? fromUser.slice(-4) : 'Unknown'}`,
                lastMessage: text,
                unreadCount: (existingChatIndex !== -1 && isChatActive) ? 0 : ((existingChatIndex !== -1 ? prev[existingChatIndex].unreadCount : 0) + 1),
                timestamp: new Date()
            };

            // Remove existing if present
            const others = prev.filter(c => c.userId !== fromUser);
            return [newChatEntry, ...others];
        });
    };

    const handleSendReply = (e) => {
        e.preventDefault();
        if (!input.trim() || !activeChat) return;

        // Emit to server
        socketRef.current.emit('admin_reply', {
            targetUserId: activeChat,
            text: input
        });

        // Update Local State
        const adminMsg = { id: Date.now(), text: input, sender: 'admin', timestamp: new Date() };
        setMessages(prev => ({
            ...prev,
            [activeChat]: [...(prev[activeChat] || []), adminMsg]
        }));

        // Update Chat List preview
        setChats(prev => prev.map(c =>
            c.userId === activeChat ? { ...c, lastMessage: `You: ${input}`, timestamp: new Date() } : c
        ));

        setInput('');
    };

    const selectChat = (chatId, chatName) => {
        setActiveChat(chatId);
        setActiveChatName(chatName);
        // Reset unread count
        setChats(prev => prev.map(c => c.userId === chatId ? { ...c, unreadCount: 0 } : c));
    };

    if (!user || user.role !== 'admin') return null;

    return (
        <div className="fixed bottom-6 right-6 z-[100]">
            {/* Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`${isOpen ? 'hidden' : 'flex'} w-14 h-14 bg-gray-900 border-2 border-white hover:bg-gray-700 text-white rounded-full shadow-xl items-center justify-center relative`}
            >
                <ChatBubbleLeftRightIcon className="w-7 h-7" />
                {/* Total Unread Badge */}
                {chats.reduce((acc, c) => acc + c.unreadCount, 0) > 0 && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-xs font-bold border-2 border-gray-900">
                        {chats.reduce((acc, c) => acc + c.unreadCount, 0)}
                    </div>
                )}
            </button>

            {/* Chat Interface */}
            <div className={`${isOpen ? 'flex' : 'hidden'} flex-col w-[800px] h-[600px] max-w-[90vw] max-h-[80vh] bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200`}>
                {/* Header */}
                <div className="bg-gray-900 text-white p-4 flex justify-between items-center shrink-0">
                    <h3 className="font-bold text-lg flex items-center gap-2">
                        <ChatBubbleLeftRightIcon className="w-6 h-6" />
                        Admin Support Hub
                    </h3>
                    <button onClick={() => setIsOpen(false)} className="hover:bg-gray-700 p-1 rounded transition">
                        <XMarkIcon className="w-6 h-6" />
                    </button>
                </div>

                <div className="flex flex-1 overflow-hidden">
                    {/* Sidebar: User List */}
                    <div className="w-1/3 border-r border-gray-200 bg-gray-50 overflow-y-auto">
                        <div className="p-3 font-semibold text-gray-500 text-sm uppercase tracking-wider sticky top-0 bg-gray-50 z-10 border-b border-gray-100">
                            Recent Chats
                        </div>
                        {chats.length === 0 ? (
                            <div className="p-8 text-center text-gray-400 text-sm">
                                No active chats yet.
                            </div>
                        ) : (
                            chats.map(chat => (
                                <div
                                    key={chat.userId}
                                    onClick={() => selectChat(chat.userId, chat.userName)}
                                    className={`p-4 cursor-pointer hover:bg-gray-100 transition-colors border-b border-gray-100 ${activeChat === chat.userId ? 'bg-blue-50 hover:bg-blue-50 border-l-4 border-l-blue-500' : 'border-l-4 border-l-transparent'}`}
                                >
                                    <div className="flex justify-between items-start mb-1">
                                        <span className={`font-semibold text-sm ${activeChat === chat.userId ? 'text-blue-700' : 'text-gray-800'}`}>
                                            {chat.userName}
                                        </span>
                                        {chat.unreadCount > 0 && (
                                            <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                                                {chat.unreadCount}
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xs text-gray-500 truncate font-medium">
                                        {chat.lastMessage}
                                    </div>
                                    <div className="text-[10px] text-gray-400 mt-1 text-right">
                                        {new Date(chat.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Chat Area */}
                    <div className="flex-1 flex flex-col bg-white">
                        {activeChat ? (
                            <>
                                {/* Chat Header */}
                                <div className="p-3 border-b border-gray-100 flex items-center gap-2 bg-white shadow-sm z-10">
                                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                                        <UserCircleIcon className="w-6 h-6" />
                                    </div>
                                    <span className="font-bold text-gray-800">{activeChatName}</span>
                                </div>

                                {/* Messages */}
                                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                                    {(messages[activeChat] || []).map(msg => (
                                        <div key={msg.id} className={`flex ${msg.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                                            <div className={`max-w-[70%] p-3 rounded-2xl text-sm shadow-sm ${msg.sender === 'admin'
                                                ? 'bg-gray-800 text-white rounded-br-none'
                                                : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none'
                                                }`}>
                                                {msg.text}
                                            </div>
                                        </div>
                                    ))}
                                    <div ref={messagesEndRef} />
                                </div>

                                {/* Input */}
                                <form onSubmit={handleSendReply} className="p-3 border-t border-gray-100 bg-white">
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={input}
                                            onChange={(e) => setInput(e.target.value)}
                                            placeholder="Type a reply..."
                                            className="flex-1 bg-gray-100 border-0 rounded-xl px-4 py-2 focus:ring-2 focus:ring-gray-400 outline-none"
                                        />
                                        <button
                                            type="submit"
                                            disabled={!input.trim()}
                                            className="bg-gray-900 hover:bg-gray-700 disabled:opacity-50 text-white p-2 rounded-xl transition-colors"
                                        >
                                            <PaperAirplaneIcon className="w-5 h-5" />
                                        </button>
                                    </div>
                                </form>
                            </>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                                <ChatBubbleLeftRightIcon className="w-16 h-16 mb-4 opacity-20" />
                                <p>Select a conversation to start chatting</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
