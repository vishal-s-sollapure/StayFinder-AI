import type { Property } from './stay';

export type BookingApiStatus = 'confirmed_demo' | 'cancelled';
export type BookingTimelineStatus = 'upcoming' | 'completed' | 'cancelled';

export interface SimulatedBooking {
  id: string;
  bookingReference: string;
  propertyId: string;
  userId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  nightlyRateInr: number;
  subtotalInr: number;
  preparationFeeInr: number;
  serviceFeeInr: number;
  estimatedGstInr: number;
  totalEstimateInr: number;
  status: BookingApiStatus;
  timelineStatus: BookingTimelineStatus;
  isDemoBooking: true;
  disclaimer: string;
  schemaMode: '004-full' | '001-compat';
  createdAt: string;
  updatedAt: string;
  cancelledAt: string | null;
  property: Property;
}

export interface CreateSimulatedBookingInput {
  propertyId?: string;
  slug?: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  idempotencyKey?: string;
}
