import type {
  CreateSimulatedBookingInput,
  SimulatedBooking,
} from '../types/booking';
import type { ApiSuccessResponse } from '../types/stay';
import { apiGet, apiPatch, apiPost } from './apiClient';

export async function createSimulatedBooking(
  accessToken: string,
  input: CreateSimulatedBookingInput
): Promise<SimulatedBooking> {
  const response = await apiPost<ApiSuccessResponse<SimulatedBooking>>(
    '/bookings',
    input,
    accessToken
  );
  return response.data;
}

export async function fetchMyBookings(
  accessToken: string
): Promise<SimulatedBooking[]> {
  const response = await apiGet<ApiSuccessResponse<SimulatedBooking[]>>(
    '/bookings',
    undefined,
    accessToken
  );
  return response.data;
}

export async function fetchBookingById(
  accessToken: string,
  bookingId: string
): Promise<SimulatedBooking> {
  const response = await apiGet<ApiSuccessResponse<SimulatedBooking>>(
    `/bookings/${encodeURIComponent(bookingId)}`,
    undefined,
    accessToken
  );
  return response.data;
}

export async function cancelSimulatedBooking(
  accessToken: string,
  bookingId: string
): Promise<SimulatedBooking> {
  const response = await apiPatch<ApiSuccessResponse<SimulatedBooking>>(
    `/bookings/${encodeURIComponent(bookingId)}/cancel`,
    {},
    accessToken
  );
  return response.data;
}
