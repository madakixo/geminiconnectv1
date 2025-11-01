
import React, { useState } from 'react';
import { Post, NavigateFunction, Page } from '../types';
import { Heart, Repeat, MessageCircle, User as UserIcon } from 'lucide-react';

interface PostCardProps {
    post: Post;
    navigate: NavigateFunction;
}

const PostCard: React.FC<PostCardProps> = ({ post, navigate }) => {
    const [isLiked, setIsLiked] = useState(post.is_liked_by_me);
    const [likesCount, setLikesCount] = useState(post.likes_count);

    const handleLike = () => {
        setIsLiked(!isLiked);
        setLikesCount(isLiked ? likesCount - 1 : likesCount + 1);
        // In a real app, you would call an API here.
    };

    const handleProfileClick = (e: React.MouseEvent, username: string) => {
        e.stopPropagation();
        navigate(Page.Profile, { username });
    }

    const renderPostContent = (p: Post) => (
        <div className={`w-full ${post.is_repost ? 'border border-gray-700 rounded-lg p-3 mt-2' : ''}`}>
             <div className="flex items-center space-x-3">
                <img
                    src={p.user.profile_picture}
                    alt={p.user.username}
                    className="w-10 h-10 rounded-full cursor-pointer"
                    onClick={(e) => handleProfileClick(e, p.user.username)}
                />
                <div>
                    <p 
                        className="font-bold cursor-pointer hover:underline"
                        onClick={(e) => handleProfileClick(e, p.user.username)}
                    >
                        {p.user.username}
                    </p>
                    <p className="text-sm text-gray-400">{p.timestamp}</p>
                </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap">{p.content}</p>
            {p.media && p.media_type === 'image' && (
                <img src={p.media} alt="Post media" className="mt-3 rounded-lg w-full object-cover" />
            )}
             {p.media && p.media_type === 'video' && (
                <div className="mt-3 rounded-lg w-full bg-black aspect-video flex items-center justify-center text-gray-400">
                    <p>Video Placeholder</p>
                </div>
            )}
        </div>
    );

    return (
        <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 mb-4">
           {post.is_repost && (
                 <div className="flex items-center space-x-2 text-sm text-gray-400 mb-2">
                    <Repeat size={16} />
                    <span>{post.user.username} reposted</span>
                </div>
           )}
           
           {post.is_repost && post.original_post ? renderPostContent(post.original_post) : renderPostContent(post)}

            <div className="flex justify-around items-center mt-4 pt-3 border-t border-gray-700">
                <button className="flex items-center space-x-2 text-gray-400 hover:text-blue-400 transition-colors">
                    <MessageCircle size={20} />
                    <span className="text-sm">Comment</span>
                </button>
                <button
                    onClick={() => alert('Reposted! (simulation)')} 
                    className="flex items-center space-x-2 text-gray-400 hover:text-green-400 transition-colors">
                    <Repeat size={20} />
                    <span className="text-sm">{post.reposts_count} Repost</span>
                </button>
                <button onClick={handleLike} className={`flex items-center space-x-2 transition-colors ${isLiked ? 'text-red-500' : 'text-gray-400 hover:text-red-500'}`}>
                    <Heart size={20} fill={isLiked ? 'currentColor' : 'none'} />
                    <span className="text-sm">{likesCount} Like</span>
                </button>
            </div>
        </div>
    );
};

export default PostCard;
