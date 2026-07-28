export enum EventAction {
  FETCH = 'FETCH',
  UPLOAD = 'UPLOAD',
  IMPORT = 'IMPORT',
  SEARCH = 'SEARCH',
  ERROR = 'ERROR',
}

export enum EventStatus {
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE',
  PARTIAL = 'PARTIAL',
}

export interface ServiceEvent {
  id: string;
  timestamp: number;
  service: string;
  endpoint: string;
  action: EventAction;
  status: EventStatus;
  metadata?: Record<string, unknown>;
}

export const SERVICE_A_EVENTS_CHANNEL = 'service-a:events';
