import api from "./api";

export type EnquiryApiStatus = "PENDING" | "ACCEPTED" | "REJECTED";

export interface CreateEnquiryPayload {
  message: string;
}

export interface UpdateEnquiryStatusPayload {
  status: "ACCEPTED" | "REJECTED";
}

export async function createEnquiry(
  propertyId: string,
  payload: CreateEnquiryPayload,
) {
  const response = await api.post(`/enquiries/${propertyId}`, payload);
  return response.data.enquiry;
}

export async function getMyEnquiries() {
  const response = await api.get("/enquiries/my-enquiries");
  return response.data.enquiries;
}

export async function getReceivedEnquiries() {
  const response = await api.get("/enquiries/received");
  return response.data.enquiries;
}

export async function updateEnquiryStatus(
  enquiryId: string,
  status: UpdateEnquiryStatusPayload["status"],
) {
  const response = await api.patch(`/enquiries/${enquiryId}/status`, {
    status,
  });

  return response.data.enquiry;
}
