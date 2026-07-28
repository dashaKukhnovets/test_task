import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import { existsSync } from 'fs';
import { join } from 'path';
import { AppConfig, CONFIG_TOKEN } from '@screening-platform/shared-config';

interface ReportClient {
  GenerateReport: (
    request: { from: string; to: string },
    callback: (err: grpc.ServiceError | null, response: { pdf: Buffer }) => void,
  ) => void;
}

function resolveProtoPath(): string {
  const candidates = [
    join(process.cwd(), 'proto', 'report.proto'),
    join(__dirname, 'proto', 'report.proto'),
    join(__dirname, '..', 'proto', 'report.proto'),
  ];
  const found = candidates.find((path) => existsSync(path));
  if (!found) {
    throw new Error(
      `report.proto not found (tried: ${candidates.join(', ')})`,
    );
  }
  return found;
}

@Injectable()
export class GrpcReportClient implements OnModuleInit {
  private readonly logger = new Logger(GrpcReportClient.name);
  private client!: ReportClient;

  constructor(@Inject(CONFIG_TOKEN) private readonly config: AppConfig) {}

  onModuleInit(): void {
    const protoPath = resolveProtoPath();
    this.logger.log(`Loading gRPC proto from ${protoPath}`);

    const packageDefinition = protoLoader.loadSync(protoPath, {
      keepCase: true,
      longs: String,
      enums: String,
      defaults: true,
      oneofs: true,
    });
    const proto = grpc.loadPackageDefinition(packageDefinition) as unknown as {
      report: {
        ReportService: new (
          url: string,
          creds: grpc.ChannelCredentials,
        ) => ReportClient;
      };
    };
    this.client = new proto.report.ReportService(
      this.config.grpcReportUrl,
      grpc.credentials.createInsecure(),
    );
  }

  generateReport(from: string, to: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      this.client.GenerateReport({ from, to }, (err, response) => {
        if (err) return reject(err);
        resolve(Buffer.from(response.pdf));
      });
    });
  }
}
