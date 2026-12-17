import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Repository } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { User, UserRole } from "../entities/User";
import { AppError } from "../errors/AppError";
import { getJwtSecret } from "../config/auth";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: UserRole;
  };
}

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "8h";
const SALT_ROUNDS = 10;

export class AuthService {
  private userRepository: Repository<User>;

  constructor() {
    this.userRepository = AppDataSource.getRepository(User);
  }

  async register(input: RegisterInput): Promise<AuthResult> {
    const { name, email, password } = input;

    if (!name || !email || !password) {
      throw new AppError("Name, email and password are required", 400);
    }
    if (password.length < 6) {
      throw new AppError("Password must be at least 6 characters", 400);
    }

    const existing = await this.userRepository.findOne({ where: { email } });
    if (existing) {
      throw new AppError("An account with this email already exists", 409);
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = this.userRepository.create({
      name,
      email,
      passwordHash,
      role: UserRole.USER,
    });
    await this.userRepository.save(user);

    return this.buildAuthResult(user);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const { email, password } = input;
    if (!email || !password) {
      throw new AppError("Email and password are required", 400);
    }

    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) {
      throw new AppError("Invalid email or password", 401);
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new AppError("Invalid email or password", 401);
    }

    return this.buildAuthResult(user);
  }

  async getProfile(userId: number) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new AppError("User not found", 404);
    }
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
  }

  private buildAuthResult(user: User): AuthResult {
    let secret: string;
    try {
      secret = getJwtSecret();
    } catch (error) {
      throw new AppError(
        error instanceof Error ? error.message : "JWT configuration is invalid",
        500
      );
    }
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      secret,
      { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions
    );

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}
