import axios, { AxiosInstance } from 'axios';
import { authConfig } from '../config';

export class PPointServiceClient {
  private client: AxiosInstance;
  private baseURL: string;

  constructor() {
    this.baseURL = (authConfig as any).ppointServiceUrl || 'http://localhost:7009';
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 5000,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Auth-Service/1.0.0'
      }
    });
  }

  async claimDailyPoints(accessToken: string): Promise<void> {
    try {
      await this.client.post('/api/daily-points/claim', undefined, {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });
    } catch (error: any) {
      // Ignore if already claimed or service not available; login flow must not be blocked
      const status = error?.response?.status;
      if (status === 409) return; // already claimed today
      // Swallow other errors silently
    }
  }
}

export const ppointServiceClient = new PPointServiceClient();
export default ppointServiceClient;


