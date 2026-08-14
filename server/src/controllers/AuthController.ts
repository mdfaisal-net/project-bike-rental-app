import { Response } from "express";
import { AuthService } from "../services/AuthService";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { Request } from "express";

export class AuthController {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  register = async (req: Request, res: Response) => {
    const result = await this.authService.register(req.body);
    res.status(201).json(result);
  };

  login = async (req: Request, res: Response) => {
    const result = await this.authService.login(req.body);
    res.status(200).json(result);
  };

  me = async (req: AuthenticatedRequest, res: Response) => {
    const profile = await this.authService.getProfile(req.user!.id);
    res.status(200).json(profile);
  };
}
