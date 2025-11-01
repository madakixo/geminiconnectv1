
export enum Page {
    Login,
    Register,
    Home,
    Profile,
    Messages,
    Conversation,
    LiveStream,
    MediaGallery,
}

export interface View {
    page: Page;
    params?: Record<string, any>;
}

export type NavigateFunction = (page: Page, params?: Record<string, any>) => void;

export interface User {
    id: number;
    username: string;
    profile_picture: string;
    bio?: string;
    about?: string;
    location?: string;
    age?: number;
    app_age?: number;
}

export interface Post {
    id: number;
    content: string;
    media?: string;
    media_type?: 'image' | 'video';
    user: User;
    likes_count: number;
    reposts_count: number;
    is_liked_by_me: boolean;
    is_repost: boolean;
    original_post?: Post;
    timestamp: string;
}

export interface Message {
    id: number;
    sender_id: number;
    recipient_id: number;
    content: string;
    media?: string;
    media_type?: 'audio';
    timestamp: string;
}

export interface MediaItem {
    id: number;
    filename: string;
    media_type: 'image' | 'video';
    upload_date: string;
}
