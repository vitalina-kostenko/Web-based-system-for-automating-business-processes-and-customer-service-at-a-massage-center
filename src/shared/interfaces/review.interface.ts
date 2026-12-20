// interface
export type ReviewView = {
  id: string;
  rating: number;
  comment: string | null;
  masterName: string;
  serviceName: string;
  serviceDescription: string;
  durationMin: number;
  createdAt: Date;
};
