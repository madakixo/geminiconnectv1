
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { geminiService } from '../services/geminiService';
import { Post, NavigateFunction } from '../types';
import PostCard from '../components/PostCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { Paperclip, MapPin } from 'lucide-react';

interface HomePageProps {
    navigate: NavigateFunction;
}

const CreatePostForm: React.FC = () => {
    const [content, setContent] = useState('');
    const { user } = useAuth();
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!content.trim()) return;
        alert(`New post created (simulation):\n\n${content}`);
        setContent('');
    };

    return (
        <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 mb-6">
            <div className="flex items-start space-x-4">
                <img src={user?.profile_picture} alt="profile" className="w-12 h-12 rounded-full" />
                <form onSubmit={handleSubmit} className="w-full">
                    <textarea
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        className="w-full bg-gray-700 p-2 rounded-md text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none"
                        rows={3}
                        placeholder={`What's on your mind, ${user?.username}?`}
                    />
                    <div className="flex justify-between items-center mt-2">
                        <div className="flex space-x-2 text-gray-400">
                            <button type="button" className="p-2 hover:bg-gray-600 rounded-full"><Paperclip size={20} /></button>
                            <button type="button" className="p-2 hover:bg-gray-600 rounded-full"><MapPin size={20} /></button>
                        </div>
                        <button type="submit" className="bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-full transition-colors disabled:bg-gray-500" disabled={!content.trim()}>
                            Post
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const HomePage: React.FC<HomePageProps> = ({ navigate }) => {
    const [posts, setPosts] = useState<Post[]>([]);
    const [recommendedPosts, setRecommendedPosts] = useState<Post[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const { user } = useAuth();

    const fetchData = useCallback(async () => {
        if (!user) return;
        setIsLoading(true);
        setError('');
        try {
            const [postsData, recommendedData] = await Promise.all([
                geminiService.getPosts(user),
                geminiService.getRecommendations(user)
            ]);
            setPosts(postsData);
            setRecommendedPosts(recommendedData);
        } catch (err) {
            setError('Failed to fetch posts. Please try again later.');
        } finally {
            setIsLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    return (
        <div className="container mx-auto px-4 py-6 md:py-8 max-w-4xl mb-16 md:mb-0">
             <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-2">
                    <CreatePostForm />
                    {isLoading ? (
                        <div className="text-center py-10"><LoadingSpinner size={12} /></div>
                    ) : error ? (
                        <p className="text-red-500 text-center">{error}</p>
                    ) : (
                        posts.map(post => <PostCard key={`${post.id}-${post.user.id}`} post={post} navigate={navigate} />)
                    )}
                </div>
                <div className="hidden md:block">
                     <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 sticky top-20">
                         <h3 className="text-lg font-bold mb-4 text-cyan-400">Recommended for you</h3>
                         {isLoading ? <LoadingSpinner /> : recommendedPosts.map(post => (
                            <div key={`rec-${post.id}`} className="mb-3 text-sm p-2 rounded-md hover:bg-gray-700 cursor-pointer" onClick={() => alert('Viewing post... (simulation)')}>
                                <p className="font-semibold">{post.user.username}</p>
                                <p className="text-gray-300 truncate">{post.content}</p>
                            </div>
                         ))}
                     </div>
                </div>
             </div>
        </div>
    );
};

export default HomePage;
