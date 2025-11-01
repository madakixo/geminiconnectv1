
import React, { useState, useEffect, useCallback } from 'react';
import { User, Post, NavigateFunction } from '../types';
import { geminiService } from '../services/geminiService';
import PostCard from '../components/PostCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { MapPin, Cake, Calendar } from 'lucide-react';

interface ProfilePageProps {
    username: string;
    navigate: NavigateFunction;
}

const ProfileHeader: React.FC<{ user: User }> = ({ user }) => (
    <div className="bg-gray-800 border border-gray-700 rounded-lg p-6 mb-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6">
            <img src={user.profile_picture} alt={user.username} className="w-24 h-24 sm:w-32 sm:h-32 rounded-full border-4 border-cyan-500" />
            <div className="text-center sm:text-left">
                <h2 className="text-3xl font-bold">{user.username}</h2>
                <p className="text-gray-400 mt-1">{user.bio}</p>
                <div className="mt-4 flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-2 text-sm text-gray-400">
                    {user.location && <div className="flex items-center"><MapPin size={16} className="mr-2" />{user.location}</div>}
                    {user.age && <div className="flex items-center"><Cake size={16} className="mr-2" />{user.age} years old</div>}
                    {user.app_age !== undefined && <div className="flex items-center"><Calendar size={16} className="mr-2" />On ChirpStream for {user.app_age} years</div>}
                </div>
            </div>
        </div>
        <div className="mt-6 border-t border-gray-700 pt-4">
            <h4 className="font-semibold text-lg mb-2">About</h4>
            <p className="text-gray-300">{user.about}</p>
        </div>
    </div>
);


const ProfilePage: React.FC<ProfilePageProps> = ({ username, navigate }) => {
    const [profileData, setProfileData] = useState<{ user: User, posts: Post[] } | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchProfile = useCallback(async () => {
        setIsLoading(true);
        setError('');
        try {
            const data = await geminiService.getUserProfile(username);
            setProfileData(data);
        } catch (err) {
            setError('Failed to load profile. Please try again.');
        } finally {
            setIsLoading(false);
        }
    }, [username]);

    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);
    
    if (isLoading) {
        return <div className="text-center py-20"><LoadingSpinner size={16} /></div>;
    }

    if (error || !profileData) {
        return <p className="text-center text-red-500 py-20">{error || 'Profile not found.'}</p>;
    }

    const { user, posts } = profileData;

    return (
        <div className="container mx-auto px-4 py-6 md:py-8 max-w-3xl mb-16 md:mb-0">
            <ProfileHeader user={user} />
            <h3 className="text-xl font-bold mb-4">Posts</h3>
            {posts.length > 0 ? (
                posts.map(post => <PostCard key={post.id} post={post} navigate={navigate} />)
            ) : (
                <p className="text-gray-400 text-center py-10">This user hasn't posted anything yet.</p>
            )}
        </div>
    );
};

export default ProfilePage;
