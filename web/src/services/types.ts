import type {
  AppointmentInput,
  Article,
  Car,
  InquiryInput,
  SellRequestInput,
  Video,
} from '@nexa/shared';

export interface DataService {
  /** Autos publicados, sin los vendidos. */
  getCars(): Promise<Car[]>;
  /** Por slug; basta con que coincida el código. Incluye vendidos. */
  getCar(slug: string): Promise<Car | null>;
  getArticles(): Promise<Article[]>;
  getArticle(slug: string): Promise<Article | null>;
  getVideos(): Promise<Video[]>;
  createSellRequest(request: SellRequestInput): Promise<void>;
  createAppointment(appointment: AppointmentInput): Promise<void>;
  createInquiry(inquiry: InquiryInput): Promise<void>;
  /** Devuelve el photoId que viaja en la solicitud. */
  uploadPhoto(file: File): Promise<string>;
}
