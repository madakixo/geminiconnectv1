
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, NavigateFunction, Page } from '../types';
import { geminiService } from '../services/geminiService';
import LoadingSpinner from '../components/LoadingSpinner';

interface MessagesPageProps {
    navigate: NavigateFunction;
}

const MessagesPage: React.FC<MessagesPageProps> = ({ navigate }) => {
    const [contacts, setContacts] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const { user } = useAuth();

    const fetchContacts = useCallback(async () => {
        if (!user) return;
        setIsLoading(true);
        setError('');
        try {
            const data = await geminiService.getContacts(user);
            setContacts(data);
        } catch (err) {
            setError('Failed to load contacts.');
        } finally {
            setIsLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchContacts();
    }, [fetchContacts]);

    return (
        <div className="container mx-auto px-4 py-6 md:py-8 max-w-2xl mb-16 md:mb-0">
            <h1 className="text-3xl font-bold mb-6 text-cyan-400">Messages</h1>
            <div className="bg-gray-800 border border-gray-700 rounded-lg">
                {isLoading ? (
                    <div className="p-10"><LoadingSpinner /></div>
                ) : error ? (
                    <p className="text-red-500 p-10 text-center">{error}</p>
                ) : (
                    <ul className="divide-y divide-gray-700">
                        {contacts.map((contact) => (
                            <li
                                key={contact.id}
                                className="p-4 flex items-center space-x-4 hover:bg-gray-700/50 cursor-pointer transition-colors"
                                onClick={() => navigate(Page.Conversation, { user: contact })}
                            >
                                <img src={contact.profile_picture} alt={contact.username} className="w-12 h-12 rounded-full" />
                                <div className="flex-1">
                                    <p className="font-bold">{contact.username}</p>
                                    <p className="text-sm text-gray-400">{contact.bio}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
};

export default MessagesPage;
