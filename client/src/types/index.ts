export interface User {
    _id: string;
    name: string;
    email: string;
    createdAt: string;
}

export interface Message {
    _id: string;
    roomId: string;
    content: string;
    sender: {
        _id: string;
        name: string;
        email: string;
    };
    receiver?: {
        _id: string;
        name: string;
        email: string;
    } | null;
    createdAt: string;
}

export interface AuthResponse {
    _id: string;
    name: string;
    email: string;
    createdAt: string;
}
