import type { Types } from "mongoose";

export enum Gender {
  MALE = "MALE",
  FEMALE = "FEMALE",
  NOT_SPECIFIED = "N/A",
}

export enum Role {
  BAN = "BAN",
  USER = "USER",
  ADMIN = "ADMIN",
}

export enum AuthProvider {
  LOCAL = "local",
  GOOGLE = "google",
}

export enum FollowStatus {
  PENDING = "pending",
  ACCEPTED = "accepted",
}

export interface IUser {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password?: string;
  phone?: string;
  age?: number;
  gender: Gender;
  role: Role;
  isActive: boolean;
  isEmailVerified: boolean;
  authProvider: AuthProvider;
  googleId?: string;
  bio?: string;
  avatar?: string;
  coverImage?: string;
  isPrivate: boolean;
  followersCount: number;
  followingCount: number;
  tokenVersion: number;
}

export interface IFollow {
  follower: Types.ObjectId | string;
  following: Types.ObjectId | string;
  status: FollowStatus;
}
