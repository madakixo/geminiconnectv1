
import React, { useState, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Page, View } from './types';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HomePage from './pages/HomePage';
import ProfilePage from './pages/ProfilePage';
import MessagesPage from './pages/MessagesPage';
import ConversationPage from './pages/ConversationPage';
import LiveStreamPage from './pages/LiveStreamPage';
import MediaGalleryPage from './pages/MediaGalleryPage';
import Header from './components/Header';

const AppContent: React.FC = () => {
    const { isAuthenticated } = useAuth();
    const [view, setView] = useState<View>({ page: Page.Home });

    const navigate = useCallback((page: Page, params?: Record<string, any>) => {
        setView({ page, params });
    }, []);

    const renderPage = () => {
        if (!isAuthenticated) {
            switch (view.page) {
                case Page.Register:
                    return <RegisterPage navigate={navigate} />;
                default:
                    return <LoginPage navigate={navigate} />;
            }
        }

        switch (view.page) {
            case Page.Home:
                return <HomePage navigate={navigate} />;
            case Page.Profile:
                return <ProfilePage navigate={navigate} username={view.params?.username} />;
            case Page.Messages:
                return <MessagesPage navigate={navigate} />;
            case Page.Conversation:
                return <ConversationPage navigate={navigate} user={view.params?.user} />;
            case Page.LiveStream:
                return <LiveStreamPage />;
            case Page.MediaGallery:
                return <MediaGalleryPage />;
            default:
                return <HomePage navigate={navigate} />;
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 font-sans">
            {isAuthenticated && <Header navigate={navigate} />}
            <main className={`transition-all duration-300 ${isAuthenticated ? 'pt-16' : ''}`}>
                {renderPage()}
            </main>
        </div>
    );
};

const App: React.FC = () => {
    return (
        <AuthProvider>
            <AppContent />
        </AuthProvider>
    );
};

export default App;
