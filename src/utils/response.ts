import { ApiResponse, PaginatedResponse } from "../types";

export const successResponse = <T>(data: T, message?: string): ApiResponse<T> => ({
    success: true,
    data,
    message,
});

export const errorResponse = (error: string, message?: string): ApiResponse => ({
    success: false,
    error,
    message,
});

export const paginatedResponse = <T>(
    data: T[],
    total: number,
    page: number,
    limit: number
): PaginatedResponse<T> => ({
    data,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
});