export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}

export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface AuthUser {
    id: number;
    username: string;
    role: "admin" | "technician" | "cashier";
}

export interface JwtPayload {
    userId: number;
    username: string;
    role: string;
    iat?: number;
    exp?: number;
}