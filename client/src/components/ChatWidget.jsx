import React, { useState, useRef, useEffect } from 'react';
import { ChatBubbleLeftRightIcon, XMarkIcon, PaperAirplaneIcon, UserCircleIcon } from '@heroicons/react/24/solid';
import { useAuth } from '../context/AuthContext';
import io from 'socket.io-client';

export default function ChatWidget() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { id: 1, text: "Hi there! 👋 I'm your support assistant. How can I help you today?", sender: 'admin' }
    ]);
    const [input, setInput] = useState('');
    const messagesEndRef = useRef(null);
    const { user } = useAuth();
    const socketRef = useRef();

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen]);

    useEffect(() => {
        if (user) {
            const userId = user._id || user.id;
            // Connect to socket
            socketRef.current = io('http://localhost:5000', {
                query: { userId, role: user.role }
            });

            socketRef.current.on('connect', () => {
                console.log('Connected to socket server');
            });

            socketRef.current.on('receive_message', (msg) => {
                // If it's an admin reply (or just a message for this user)
                if (msg.type === 'admin_reply') {
                    setMessages(prev => [...prev, { id: Date.now(), text: msg.text, sender: 'admin' }]);
                }
            });

            return () => {
                socketRef.current.disconnect();
            };
        }
    }, [user]);

    const handleSend = async (e) => {
        e.preventDefault();
        if (!input.trim()) return;

        // Optimistic UI update
        const userMessage = { id: Date.now(), text: input, sender: 'user' };
        setMessages(prev => [...prev, userMessage]);

        if (socketRef.current && user) {
            socketRef.current.emit('send_message', {
                text: input,
                senderId: user._id || user.id,
                senderName: user.name
            });
        } else if (!user) {
            // Fallback if not logged in
            setMessages(prev => [...prev, { id: Date.now() + 1, text: "Please login to chat with support.", sender: 'admin' }]);
        }

        setInput('');
    };

    return (
        <div className="fixed bottom-6 right-6 z-[100]">
            {/* Chat Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`${isOpen ? 'rotate-90 opacity-0 pointer-events-none' : 'rotate-0 opacity-100'} absolute bottom-0 right-0 transition-all duration-300 w-16 h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center`}
            >
                <ChatBubbleLeftRightIcon className="w-8 h-8" />
            </button>

            {/* Close Button (replaces chat button when open) */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`${isOpen ? 'rotate-0 opacity-100' : '-rotate-90 opacity-0 pointer-events-none'} absolute bottom-0 right-0 transition-all duration-300 w-16 h-16 bg-gray-800 hover:bg-gray-900 text-white rounded-full shadow-lg flex items-center justify-center`}
            >
                <XMarkIcon className="w-8 h-8" />
            </button>

            {/* Chat Window */}
            <div className={`${isOpen ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-10 opacity-0 scale-95 pointer-events-none'} origin-bottom-right transition-all duration-300 absolute bottom-20 right-0 w-[350px] sm:w-[380px] bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100 flex flex-col max-h-[600px] h-[80vh]`}>
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-blue-500 p-4 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-white">
                                <UserCircleIcon className="w-8 h-8" />
                            </div>
                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 border-2 border-blue-600 rounded-full"></div>
                        </div>
                        <div>
                            <h3 className="font-bold text-white">Support Team</h3>
                            <p className="text-blue-100 text-xs text-opacity-90">Live Chat</p>
                        </div>
                    </div>
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                    {messages.map((msg) => (
                        <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.sender === 'admin' && (
                                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 mr-2 shrink-0 self-end">
                                    <ChatBubbleLeftRightIcon className="w-5 h-5" />
                                </div>
                            )}
                            <div className={`max-w-[80%] p-3 rounded-2xl text-sm leading-relaxed ${msg.sender === 'user'
                                ? 'bg-blue-600 text-white rounded-br-none'
                                : 'bg-white border border-gray-200 text-gray-700 rounded-bl-none shadow-sm'
                                }`}>
                                {msg.text}
                            </div>
                        </div>
                    ))}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <form onSubmit={handleSend} className="p-4 bg-white border-t border-gray-100 shrink-0">
                    <div className="relative">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder={user ? "Type your message..." : "Please login to chat"}
                            disabled={!user}
                            className="w-full pl-4 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || !user}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 text-white rounded-lg transition-colors"
                        >
                            <PaperAirplaneIcon className="w-5 h-5" />
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
