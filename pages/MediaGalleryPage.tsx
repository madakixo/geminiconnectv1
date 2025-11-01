
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { MediaItem } from '../types';
import { geminiService } from '../services/geminiService';
import LoadingSpinner from '../components/LoadingSpinner';
import { UploadCloud, Video, Image } from 'lucide-react';

const MediaGalleryPage: React.FC = () => {
    const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const { user } = useAuth();

    const fetchMedia = useCallback(async () => {
        if (!user) return;
        setIsLoading(true);
        setError('');
        try {
            const data = await geminiService.getMediaGallery(user);
            setMediaItems(data);
        } catch (err) {
            setError('Failed to load media gallery.');
        } finally {
            setIsLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchMedia();
    }, [fetchMedia]);

    return (
        <div className="container mx-auto px-4 py-6 md:py-8 max-w-5xl mb-16 md:mb-0">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-cyan-400">Media Gallery</h1>
                <button onClick={() => alert('File upload simulation!')} className="flex items-center space-x-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                    <UploadCloud size={20} />
                    <span>Upload</span>
                </button>
            </div>
            
            {isLoading ? (
                <div className="text-center py-20"><LoadingSpinner size={16} /></div>
            ) : error ? (
                <p className="text-red-500 text-center py-20">{error}</p>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {mediaItems.map(item => (
                        <div key={item.id} className="relative aspect-square bg-gray-800 rounded-lg overflow-hidden group border border-gray-700">
                            <img src={item.filename} alt="media" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-2 text-white">
                                <div className="flex items-center bg-black/50 p-1 rounded-full w-fit">
                                    {item.media_type === 'image' ? <Image size={16} className="mr-1" /> : <Video size={16} className="mr-1" />}
                                    <span className="text-xs font-semibold">{item.media_type}</span>
                                </div>
                                <p className="text-xs mt-1">{item.upload_date}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default MediaGalleryPage;
