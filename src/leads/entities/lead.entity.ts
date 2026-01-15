export class Lead {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  gender: string | null;
  phone: string | null;
  city: string | null;
  country: string | null;
  picture: string | null;
  summary: string | null;
  nextAction?: string | null;
  source: string;
  createdAt: Date;
  updatedAt: Date;
}