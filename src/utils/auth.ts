import bcrypt from "bcrypt";
import jwt from "@elysiajs/jwt";

export const hashPassword = async (password: string): Promise<string> => {
    return await bcrypt.hash(password, 10);
};

export const comparePassword = async (password: string, hashedPassword: string): Promise<boolean> => {
    return await bcrypt.compare(password, hashedPassword);
};

export const createJwtConfig = () => {
    return jwt({
        name: "jwt",
        secret: process.env.JWT_SECRET || "your-secret-key-change-in-production",
        exp: "7d",
    });
};