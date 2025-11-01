
import { GoogleGenAI, Type } from "@google/genai";
import { User, Post, Message, MediaItem } from '../types';

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const model = 'gemini-2.5-flash';

const userSchema = {
    type: Type.OBJECT,
    properties: {
        id: { type: Type.INTEGER },
        username: { type: Type.STRING },
        profile_picture: { type: Type.STRING, description: "A URL from picsum.photos" },
        bio: { type: Type.STRING },
        about: { type: Type.STRING, description: "A longer about me section, around 2-3 sentences." },
        location: { type: Type.STRING, description: "e.g., San Francisco, CA" },
        age: { type: Type.INTEGER, description: "A realistic age between 18 and 50" },
        app_age: { type: Type.INTEGER, description: "Number of years on the app, between 0 and 5" },
    },
    required: ["id", "username", "profile_picture", "bio", "about", "location", "age", "app_age"]
};

const postSchema = {
    type: Type.OBJECT,
    properties: {
        id: { type: Type.INTEGER },
        content: { type: Type.STRING, description: "A social media post, between 10 and 280 characters. Occasionally include @username tags." },
        media: { type: Type.STRING, description: "Optional. A URL from picsum.photos/500/300" },
        media_type: { type: Type.STRING, enum: ['image', 'video'] },
        user: userSchema,
        likes_count: { type: Type.INTEGER },
        reposts_count: { type: Type.INTEGER },
        is_liked_by_me: { type: Type.BOOLEAN },
        is_repost: { type: Type.BOOLEAN, default: false },
        original_post: { 
            type: Type.OBJECT,
            properties: { /* Recursive definition not fully supported, but this hints structure */
                id: { type: Type.INTEGER },
                content: { type: Type.STRING },
                user: userSchema,
            },
        },
        timestamp: {type: Type.STRING, description: "A human readable time ago string, e.g., '2h ago', '1 day ago'"}
    },
    required: ["id", "content", "user", "likes_count", "reposts_count", "is_liked_by_me", "is_repost", "timestamp"]
};

const callGeminiWithSchema = async <T,>(prompt: string, schema: any): Promise<T> => {
    try {
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: schema,
            },
        });
        const jsonText = response.text.trim();
        return JSON.parse(jsonText) as T;
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("Failed to fetch data from Gemini API.");
    }
};


export const geminiService = {
    login: (username: string): Promise<User> => {
        const prompt = `You are an authentication server. A user is logging in with username "${username}". For this simulation, always succeed. Generate a JSON object for this user following the provided schema.`;
        return callGeminiWithSchema<User>(prompt, userSchema);
    },

    register: (username: string): Promise<User> => {
        const prompt = `You are a user registration server. A new user is registering with username "${username}". Generate a JSON object for this new user following the provided schema. Set their app_age to 0.`;
        return callGeminiWithSchema<User>(prompt, userSchema);
    },

    getPosts: (currentUser: User): Promise<Post[]> => {
        const prompt = `You are a social media backend. Generate a JSON array of 10 diverse social media posts for the user "${currentUser.username}". One post must be a repost (is_repost: true) and should contain an original_post object. Ensure a variety of users, content, and media. The 'is_liked_by_me' should be true for about 20% of posts. Follow the schema.`;
        return callGeminiWithSchema<Post[]>(prompt, { type: Type.ARRAY, items: postSchema });
    },

    getUserProfile: (username: string): Promise<{ user: User, posts: Post[] }> => {
        const prompt = `You are a social media backend. Generate a JSON object for the profile page of user "${username}". The object should contain a 'user' object (following the user schema) and a 'posts' array (following the post schema) of 5 posts created by this specific user.`;
        const schema = {
            type: Type.OBJECT,
            properties: {
                user: userSchema,
                posts: { type: Type.ARRAY, items: postSchema }
            },
            required: ["user", "posts"]
        }
        return callGeminiWithSchema<{ user: User, posts: Post[] }>(prompt, schema);
    },
    
    getRecommendations: (currentUser: User): Promise<Post[]> => {
        const prompt = `You are a recommendation engine for a social media app. For the user "${currentUser.username}", generate a JSON array of 3 recommended posts. These posts should be engaging and tailored to potential interests like technology, art, and travel. Follow the post schema.`;
         return callGeminiWithSchema<Post[]>(prompt, { type: Type.ARRAY, items: postSchema });
    },

    getContacts: (currentUser: User): Promise<User[]> => {
        const prompt = `You are a messaging backend. For the user "${currentUser.username}", generate a JSON array of 8 users they have had conversations with. Follow the user schema.`;
        return callGeminiWithSchema<User[]>(prompt, { type: Type.ARRAY, items: userSchema });
    },

    getConversation: (currentUser: User, otherUser: User): Promise<Message[]> => {
        const prompt = `You are a messaging backend. Generate a realistic JSON array of 15 chat messages for a conversation between "${currentUser.username}" (id: ${currentUser.id}) and "${otherUser.username}" (id: ${otherUser.id}). Vary the sender. Occasionally include an audio file URL for the 'media' field. Timestamps should be human-readable time-ago strings and in ascending order.`;
        const messageSchema = {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    id: { type: Type.INTEGER },
                    sender_id: { type: Type.INTEGER },
                    recipient_id: { type: Type.INTEGER },
                    content: { type: Type.STRING },
                    media: { type: Type.STRING, description: "Optional audio file URL" },
                    media_type: { type: Type.STRING, enum: ['audio'] },
                    timestamp: { type: Type.STRING, description: "e.g., '5m ago'" }
                },
                required: ["id", "sender_id", "recipient_id", "content", "timestamp"]
            }
        };
        return callGeminiWithSchema<Message[]>(prompt, messageSchema);
    },

    getMediaGallery: (currentUser: User): Promise<MediaItem[]> => {
        const prompt = `You are a media gallery backend. For the user "${currentUser.username}", generate a JSON array of 12 media items. Alternate between 'image' and 'video' types. Use picsum.photos for filenames. Dates should be recent and human-readable.`;
        const mediaItemSchema = {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    id: { type: Type.INTEGER },
                    filename: { type: Type.STRING, description: "A URL from picsum.photos/400" },
                    media_type: { type: Type.STRING, enum: ['image', 'video'] },
                    upload_date: { type: Type.STRING, description: "e.g., 'July 20, 2024'"}
                },
                required: ["id", "filename", "media_type", "upload_date"]
            }
        };
        return callGeminiWithSchema<MediaItem[]>(prompt, mediaItemSchema);
    }
};
