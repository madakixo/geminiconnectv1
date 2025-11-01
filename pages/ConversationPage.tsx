
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { User, Message, NavigateFunction, Page } from '../types';
import { useAuth } from '../context/AuthContext';
import { geminiService } from '../services/geminiService';
import LoadingSpinner from '../components/LoadingSpinner';
import { Send, ArrowLeft } from 'lucide-react';

interface ConversationPageProps {
    user: User;
    navigate: NavigateFunction;
}

const ConversationPage: React.FC<ConversationPageProps> = ({ user: otherUser, navigate }) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [newMessage, setNewMessage] = useState('');
    const { user: currentUser } = useAuth();
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const fetchMessages = useCallback(async () => {
        if (!currentUser) return;
        setIsLoading(true);
        setError('');
        try {
            const data = await geminiService.getConversation(currentUser, otherUser);
            setMessages(data);
        } catch (err) {
            setError('Failed to load conversation.');
        } finally {
            setIsLoading(false);
        }
    }, [currentUser, otherUser]);

    useEffect(() => {
        fetchMessages();
    }, [fetchMessages]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !currentUser) return;
        const sentMessage: Message = {
            id: Date.now(),
            sender_id: currentUser.id,
            recipient_id: otherUser.id,
            content: newMessage,
            timestamp: 'Just now',
        };
        setMessages([...messages, sentMessage]);
        setNewMessage('');
    };

    return (
        <div className="container mx-auto max-w-2xl h-[calc(100vh-4rem)] md:h-screen flex flex-col">
            <header className="flex items-center p-4 border-b border-gray-700 bg-gray-800 sticky top-16 md:top-0 z-10">
                <button onClick={() => navigate(Page.Messages)} className="mr-4 p-2 rounded-full hover:bg-gray-700">
                    <ArrowLeft size={24} />
                </button>
                <img src={otherUser.profile_picture} alt={otherUser.username} className="w-10 h-10 rounded-full" />
                <h2 className="text-xl font-bold ml-4">{otherUser.username}</h2>
            </header>

            <div className="flex-1 overflow-y-auto p-4 mb-16 md:mb-0">
                {isLoading ? <LoadingSpinner /> : error ? <p className="text-red-500 text-center">{error}</p> :
                    messages.map(msg => (
                        <div key={msg.id} className={`flex my-2 ${msg.sender_id === currentUser?.id ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-2 rounded-2xl ${msg.sender_id === currentUser?.id ? 'bg-cyan-600' : 'bg-gray-700'}`}>
                                <p>{msg.content}</p>
                                <p className="text-xs text-gray-300 mt-1 text-right">{msg.timestamp}</p>
                            </div>
                        </div>
                    ))
                }
                <div ref={messagesEndRef} />
            </div>

            <div className="p-4 border-t border-gray-700 bg-gray-900 fixed bottom-16 left-0 right-0 md:static">
                 <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
                    <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type a message..."
                        className="flex-1 bg-gray-700 p-3 rounded-full text-gray-200 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                    <button type="submit" className="bg-cyan-600 text-white p-3 rounded-full hover:bg-cyan-700 transition-colors">
                        <Send size={24} />
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ConversationPage;
