export interface AppConfig {
  mongoUri: string;
  redisUrl: string;
  rickMortyApiUrl: string;
  serviceAPort: number;
  serviceBPort: number;
  grpcReportUrl: string;
  dataDir: string;
  nodeEnv: string;
}

export const defaultConfig = (): AppConfig => ({
  mongoUri: process.env['MONGO_URI'] ?? 'mongodb://localhost:27017/screening',
  redisUrl: process.env['REDIS_URL'] ?? 'redis://localhost:6379',
  rickMortyApiUrl:
    process.env['RICK_MORTY_API_URL'] ?? 'https://rickandmortyapi.com/api',
  serviceAPort: parseInt(process.env['SERVICE_A_PORT'] ?? '3000', 10),
  serviceBPort: parseInt(process.env['SERVICE_B_PORT'] ?? '3001', 10),
  grpcReportUrl: process.env['GRPC_REPORT_URL'] ?? 'report-service:50051',
  dataDir: process.env['DATA_DIR'] ?? './data',
  nodeEnv: process.env['NODE_ENV'] ?? 'development',
});

export const CONFIG_TOKEN = 'APP_CONFIG';
