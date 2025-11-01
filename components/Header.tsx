
import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Page, NavigateFunction } from '../types';
import { Home, MessageSquare, Clapperboard, Images, LogOut, User as UserIcon } from 'lucide-react';

interface HeaderProps {
    navigate: NavigateFunction;
}

const Header: React.FC<HeaderProps> = ({ navigate }) => {
    const { user, logout } = useAuth();

    const navItems = [
        { icon: Home, label: 'Home', page: Page.Home },
        { icon: MessageSquare, label: 'Messages', page: Page.Messages },
        { icon: Clapperboard, label: 'Live', page: Page.LiveStream },
        { icon: Images, label: 'Gallery', page: Page.MediaGallery },
    ];

    return (
        <header className="fixed top-0 left-0 right-0 bg-gray-900/80 backdrop-blur-sm border-b border-gray-700 h-16 z-50">
            <div className="container mx-auto px-4 h-full flex justify-between items-center">
                <div className="text-2xl font-bold text-cyan-400 cursor-pointer" onClick={() => navigate(Page.Home)}>
                    ChirpStream
                </div>

                {/* Desktop Nav */}
                <nav className="hidden md:flex items-center space-x-6">
                    {navItems.map((item) => (
                        <button
                            key={item.label}
                            onClick={() => navigate(item.page)}
                            className="flex items-center space-x-2 text-gray-300 hover:text-cyan-400 transition-colors"
                        >
                            <item.icon size={20} />
                            <span>{item.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="flex items-center space-x-4">
                    {user && (
                         <div className="flex items-center space-x-2 cursor-pointer" onClick={() => navigate(Page.Profile, { username: user.username })}>
                            <img src={user.profile_picture} alt={user.username} className="w-8 h-8 rounded-full" />
                            <span className="hidden sm:inline font-semibold text-gray-200">{user.username}</span>
                        </div>
                    )}
                    <button onClick={logout} className="p-2 rounded-full hover:bg-gray-700 transition-colors">
                        <LogOut size={20} className="text-gray-300" />
                    </button>
                </div>
            </div>
            
            {/* Mobile Nav */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-gray-900/80 backdrop-blur-sm border-t border-gray-700 h-16 flex justify-around items-center">
                 {navItems.map((item) => (
                    <button
                        key={item.label}
                        onClick={() => navigate(item.page)}
                        className="flex flex-col items-center space-y-1 text-gray-300 hover:text-cyan-400 transition-colors p-2"
                    >
                        <item.icon size={24} />
                        <span className="text-xs">{item.label}</span>
                    </button>
                ))}
                 <button
                    onClick={() => user && navigate(Page.Profile, { username: user.username })}
                    className="flex flex-col items-center space-y-1 text-gray-300 hover:text-cyan-400 transition-colors p-2"
                >
                    <UserIcon size={24} />
                    <span className="text-xs">Profile</span>
                </button>
            </nav>
        </header>
    );
};

export default Header;
